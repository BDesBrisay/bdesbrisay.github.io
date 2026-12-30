import SwiftUI
import WebKit

/// The web app in `lifting/`, bundled so it opens with no connection, plus a bridge to Apple Health.
@main
struct PlateADayApp: App {
    @Environment(\.scenePhase) private var phase
    @StateObject private var web = WebApp()

    var body: some Scene {
        WindowGroup {
            WebAppView(web: web)
                .ignoresSafeArea()
                .background(Color(red: 0.09, green: 0.098, blue: 0.106))
        }
        .onChange(of: phase) { _, now in
            if now == .active { web.sync() }
        }
    }
}

struct WebAppView: UIViewRepresentable {
    let web: WebApp
    func makeUIView(context: Context) -> WKWebView { web.view }
    func updateUIView(_ view: WKWebView, context: Context) {}
}

@MainActor
final class WebApp: NSObject, ObservableObject {
    let view: WKWebView
    private let health = HealthReader()

    override init() {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(BundledFiles(), forURLScheme: "plateaday")
        view = WKWebView(frame: .zero, configuration: config)
        super.init()
        config.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "plate")
        view.uiDelegate = self
        view.navigationDelegate = self
        view.isOpaque = false
        view.backgroundColor = .clear
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.load(URLRequest(url: URL(string: "plateaday://app/index.html")!))
    }

    func sync() { view.evaluateJavaScript("window.plateSync && window.plateSync(); 0") }

    /// A copy of the log outside the web view's storage. The web app asks for it if its own is ever gone.
    private var backup: URL {
        URL.applicationSupportDirectory.appending(path: "plate-a-day.json")
    }

    private func save(_ text: String) throws {
        try FileManager.default.createDirectory(at: .applicationSupportDirectory, withIntermediateDirectories: true)
        try Data(text.utf8).write(to: backup, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }

    private func share(name: String, text: String) throws {
        let file = URL.temporaryDirectory.appending(path: (name as NSString).lastPathComponent)
        try Data(text.utf8).write(to: file, options: .atomic)
        let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = view
        view.window?.rootViewController?.present(sheet, animated: true)
    }
}

extension WebApp: WKScriptMessageHandlerWithReply {
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) async -> (Any?, String?) {
        guard message.frameInfo.isMainFrame, message.frameInfo.securityOrigin.protocol == "plateaday",
              let body = message.body as? [String: Any], let type = body["type"] as? String else { return (nil, "Not allowed") }
        do {
            switch type {
            case "health":
                return (["workouts": try await health.workouts()], nil)
            case "save":
                try save(body["state"] as? String ?? "")
                return (true, nil)
            case "load":
                return ((try? String(contentsOf: backup, encoding: .utf8)) ?? NSNull(), nil)
            case "export":
                try share(name: body["name"] as? String ?? "plate-a-day.json", text: body["text"] as? String ?? "")
                return (true, nil)
            default:
                return (nil, "Unknown message")
            }
        } catch {
            return (nil, error.localizedDescription)
        }
    }
}

extension WebApp: WKUIDelegate, WKNavigationDelegate {
    func webView(_ webView: WKWebView, decideMediaCapturePermissionsFor origin: WKSecurityOrigin, initiatedBy frame: WKFrameInfo, type: WKMediaCaptureType) async -> WKPermissionDecision {
        origin.protocol == "plateaday" && type == .microphone ? .grant : .deny
    }

    /// Only bundled pages open in here. Links to the web go to Safari.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let url = action.request.url else { return .cancel }
        if url.scheme == "plateaday" { return .allow }
        if url.scheme == "https", action.navigationType == .linkActivated { await UIApplication.shared.open(url) }
        return .cancel
    }
}

/// Serves the files that the build copied into the app's `web` folder.
final class BundledFiles: NSObject, WKURLSchemeHandler {
    private let types = ["html": "text/html", "js": "text/javascript", "css": "text/css", "json": "application/json", "svg": "image/svg+xml", "png": "image/png", "ico": "image/x-icon"]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let root = Bundle.main.bundleURL.appending(path: "web").standardizedFileURL
        guard let url = task.request.url else { return }
        let file = root.appending(path: url.path()).standardizedFileURL
        guard file.path().hasPrefix(root.path()), let data = try? Data(contentsOf: file),
              let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": types[file.pathExtension] ?? "application/octet-stream", "Content-Length": String(data.count)])
        else { task.didFailWithError(URLError(.fileDoesNotExist)); return }
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}
