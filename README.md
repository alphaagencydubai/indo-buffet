# INDO Buffet

[PWA demo](https://alphaagencydubai.github.io/indo-buffet/) by Alpha Agency.

Persian RTL by default with IRANYekanX. English uses Manrope. Product selection, prices, pickup timer and rewards are illustrative. Staff and customer screens share one local demo record. No authentication, payment or backend. Use sample data only.

| Route | Experience |
| --- | --- |
| #home | Campaign gallery, featured items, storefront video, hours in Tehran time and directions |
| #menu | Product filters, favorites, saved custom recipes and simulated pickup or delivery |
| #buffet | 3D coffee bar. Choose hot or iced, milk, shots and syrup. Hold and release on orange to earn stars. Drag to lock and pour, tap to automate or use the keyboard. Reset, go back, or finish and add the recipe to the bag. The same controls work in 2D without WebGL. |
| #profile | Order history, reordering, stamps, ratings and staff feedback review |

Scroll down compacts the Island, up restores it. Tap the grid to open navigation. Reduced motion disables animated transitions. The service worker caches the app and 3D assets. Video, external directions and Instagram require internet. Bar audio is opt-in.

The delivery map works offline. [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) supply the street data under ODbL via [OpenFreeMap](https://openfreemap.org/) and [OpenMapTiles](https://openmaptiles.org/). The extract in streets.json uses 1e-5 degree offsets from 38 N, 46 E. The hand-drawn demo polygon in zone.js covers part of Valiasr, Tabriz. It is not an official or merchant-approved boundary. Search aliases are approximate. Pin and delivery address are kept in memory until checkout or reload. Use fictional nicknames and notes because those are saved locally.

The four checkout steps include bag quantities, handoff, details and review. Sample delivery fee is 35,000 toman. INDO10 applies 10% off items after club redemption. Local time slots and a 60-second status simulation demonstrate tracking. No actual payment or dispatch.

Use Node 24 and npm ci. Run npm run dev or npm run build. Serve dist at a directory URL with HTTPS. GitHub Pages serves the gh-pages branch. For browser checks run npx vite preview --port 4196 --base=/indo-buffet/ and npm test with Chrome installed.

Brand, media and fonts belong to their respective owners. No redistribution rights are granted.
