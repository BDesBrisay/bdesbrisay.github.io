import Foundation
import HealthKit

/// Reads finished workouts from Apple Health in the shape `importHealth` in core.js expects. It never writes to Health.
struct HealthReader {
    private let store = HKHealthStore()
    private static let energy = HKQuantityType(.activeEnergyBurned)
    private static let heart = HKQuantityType(.heartRate)
    private static let distances = [HKQuantityType(.distanceWalkingRunning), HKQuantityType(.distanceCycling), HKQuantityType(.distanceSwimming)]

    func workouts(days: Int = 90) async throws -> [[String: Any]] {
        guard HKHealthStore.isHealthDataAvailable() else { return [] }
        // iOS shows the permission sheet once. After that this returns right away.
        try await store.requestAuthorization(toShare: [], read: Set<HKObjectType>([HKObjectType.workoutType(), Self.energy, Self.heart] + Self.distances))
        let since = Calendar.current.date(byAdding: .day, value: -days, to: .now)
        let query = HKSampleQueryDescriptor(predicates: [.workout(HKQuery.predicateForSamples(withStart: since, end: nil))], sortDescriptors: [SortDescriptor(\.startDate)])
        return try await query.result(for: store).map(Self.describe)
    }

    static func describe(_ workout: HKWorkout) -> [String: Any] {
        let day = DateFormatter()
        day.locale = Locale(identifier: "en_US_POSIX")
        day.dateFormat = "yyyy-MM-dd"
        let (kind, label) = kind(of: workout.workoutActivityType)
        var out: [String: Any] = [
            "id": workout.uuid.uuidString, "kind": kind, "label": label,
            "start": workout.startDate.ISO8601Format(), "date": day.string(from: workout.startDate),
            "minutes": workout.duration / 60,
        ]
        let beats = HKUnit.count().unitDivided(by: .minute())
        if let pulse = workout.statistics(for: heart) {
            out["hrAvg"] = pulse.averageQuantity()?.doubleValue(for: beats)
            out["hrMax"] = pulse.maximumQuantity()?.doubleValue(for: beats)
        }
        out["kcal"] = workout.statistics(for: energy)?.sumQuantity()?.doubleValue(for: .kilocalorie())
        let miles = distances.compactMap { workout.statistics(for: $0)?.sumQuantity()?.doubleValue(for: .mile()) }.reduce(0, +)
        if miles > 0 { out["miles"] = miles }
        return out
    }

    static func kind(of type: HKWorkoutActivityType) -> (String, String) {
        switch type {
        case .traditionalStrengthTraining, .functionalStrengthTraining: ("lift", "Lifting")
        case .walking, .hiking: ("walk", "Walk")
        case .basketball: ("hoops", "Basketball")
        case .cycling, .handCycling: ("bike", "Bike")
        case .running: ("run", "Run")
        case .swimming: ("other", "Swim")
        case .yoga: ("other", "Yoga")
        case .coreTraining: ("other", "Core")
        case .highIntensityIntervalTraining: ("other", "HIIT")
        case .elliptical: ("other", "Elliptical")
        case .rowing: ("other", "Rowing")
        case .stairClimbing, .stairs: ("other", "Stairs")
        case .soccer: ("other", "Soccer")
        case .tennis: ("other", "Tennis")
        case .pickleball: ("other", "Pickleball")
        case .golf: ("other", "Golf")
        case .climbing: ("other", "Climbing")
        case .cooldown: ("other", "Cooldown")
        default: ("other", "Workout")
        }
    }
}
