# Portfolio: Umar Moeez Qureshi

A static site. Nothing to install or build.

**Publish on GitHub Pages:** push these files to a repository named `umar-mq.github.io`, then choose Settings > Pages > Deploy from a branch > `main` / root.

- `index.html`: page content and contact links
- `script.js`: the four problems at the top of the page
- `styles.css`: colours and layout
- `src/scene.js`: the 3D blocks. Only if you change it, run `npm i --no-save three@0.170 esbuild && npx esbuild src/scene.js --bundle --minify --outfile=scene.js`

Using another address? Replace `https://umar-mq.github.io/` in `index.html`, and the two links that start with `/` in `404.html`.
