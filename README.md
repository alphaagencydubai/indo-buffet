# INDO Buffet

[PWA demo](https://alphaagencydubai.github.io/indo-buffet/) by Alpha Agency.

Persian RTL by default with IRANYekanX. English uses Manrope. Product selection, prices, pickup timer and rewards are illustrative. Staff and customer screens share one local demo record. No authentication, payment or backend. Use sample data only.

| Route | Experience |
| --- | --- |
| #home | Campaign gallery, featured items, storefront video, hours in Tehran time and directions |
| #menu | Product filters, favorites, bag and simulated pickup |
| #buffet | Stylized 3D window. Walk with joystick, WASD or arrows. Drag to look, tap or use Items to pick up. Turn, put back or add to the shared bag. Reset returns to the window. Without WebGL use the menu. |
| #profile | Order history, reordering, stamps, ratings and staff feedback review |

Scroll down compacts the Island, up restores it. Tap the grid to open navigation. Reduced motion disables animated transitions. The service worker caches the app and 3D assets. Video, maps and Instagram require internet.

Use Node 24 and npm ci. Run npm run dev or npm run build. Serve dist at a directory URL with HTTPS. GitHub Pages serves the gh-pages branch. For browser checks run npx vite preview --port 4196 --base=/indo-buffet/ and npm test with Chrome installed.

Brand, media and fonts belong to their respective owners. No redistribution rights are granted.
