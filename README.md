# Rethesh Narayanagiri

An interactive portfolio built with Three.js, Lenis and Vite.

## Run locally

Use Node.js 22.12+ or 24 and run `npm ci` followed by `npm run dev`. Open the local address Vite prints. Run `npm run build` to create a static site in `dist`. Serve that folder at the site root. `npm run preview` starts a local preview of the build.

## Controls

- Move over the helmet to reveal the illustrated face. The helmet reforms when you move away. Tap the helmet on touchscreens or activate the reveal control to toggle the full portrait.
- Use the wheel, vertical swipes, navigation, arrow keys or Page Up and Page Down to change scenes.
- Open a door and return with Escape or Back to vault. On phones, swipe horizontally or use the arrow controls to switch doors.
- Reduced motion follows the device setting. A Canvas 2D fallback keeps the content accessible without WebGL2.

## Customization

- `index.html` contains the identity, bio, wordmark and contact links.
- `src/content.js` contains the three doors, Development tabs, lab links, achievements and contact views.
- `src/portrait.js` aligns the supplied illustrations, traces the visor for its reflections and uses the helmet silhouette to control the interactive area.
- `src/repulsion.js` sets the cursor delay, particle movement and recovery across the helmet. Reduced motion skips the delay.
- `src/vault.js` renders the About globe with Three.js and world-atlas land data.
- `src/pages.css` styles the navigation, portal doors, detail pages and About. The Home scene styles are in `src/site.css`.
- `public/resume.html` is the printable résumé. Check its contents and the timeline in `src/content.js` before publishing.
- `src/main.js` controls scroll, input and camera transitions.
- All textures, scripts and fonts are local. Deploying the site makes the portrait in `public/rethesh.jpg` publicly accessible.

## Browser checks

`npm test` builds the site, loads its files directly into a local headless Chromium session, and exercises desktop, touch, reduced motion and WebGL fallback behavior. Set `CHROME_PATH` to the browser executable if your installation is in a custom location.

## Art

The portrait and helmet are supplied illustrations. The door frame and four scenes were recreated from the supplied design references using the built-in image generation tool. [Image sources and file paths](ARTWORK.md)

