# Fix stray quote before the doctype that put the home page in quirks mode

_2026-12-13 03:29 UTC on `studio`_


`index.html` started with a newline and a stray `'` before `<!DOCTYPE html>`, so browsers rendered the page in quirks mode and a `'` text node sat at the top of the body (hidden behind the canvas, but it pushed the content ~18px down). Removed it. The home flow now checks for standards mode and no stray leading text. Layout checked on desktop and mobile: same, just properly centred.
