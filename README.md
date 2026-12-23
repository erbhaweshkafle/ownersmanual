# Mount Everest Watch: owner's manuals

A static site. No build step or server is needed to host it.

## Publish on GitHub Pages
1. Create a repository and upload everything in this folder, including `.nojekyll`, to its root.
2. Open Settings, then Pages. Under "Build and deployment" choose "Deploy from a branch", then `main` and `/ (root)`.
3. The site appears at `https://<user>.github.io/<repository>/` after a minute or two.

All paths are relative, so it works from a repository path or a custom domain.

Once you know the address, change `og:image` in each `index.html` to the full URL of `assets/img/share.jpg`, so link previews show the picture.

To preview locally, run `python -m http.server` in this folder and open http://localhost:8000. Opening `index.html` directly from disk will not start the 3D watch.

## Files
- `index.html`: landing page, choose a watch
- `summit-41/`, `ice-peak/`, `night-summit/`, `himalayan-openwork/`: one manual each
- `assets/style.css`, `assets/main.js`, `assets/watch.js`: minified output
- `source/`: readable code. To rebuild: `npm i three esbuild`, then
  `npx esbuild source/main.js source/watch.js --bundle --splitting --format=esm --minify --target=es2022 --outdir=assets --external:./watch.js`
- `downloads/`: one PDF book per series

Three.js is MIT licensed. Cardo and Jost are under the SIL Open Font License.
