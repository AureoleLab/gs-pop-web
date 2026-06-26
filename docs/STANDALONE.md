# Standalone HTML

`dist/gs-pop-web-standalone.html` is the double-click build of GS POP Web. It is
generated from the normal Vite output by inlining the built CSS and JavaScript
into one HTML file.

Use:

```bash
corepack pnpm build
```

Then open:

```txt
D:\3dgsOS\dist\gs-pop-web-standalone.html
```

Important notes:

- `dist/` is a generated folder. Running a plain Vite build recreates it, so the
  standalone file must be regenerated after every build.
- The project `build` script now runs `scripts/build-standalone.mjs`
  automatically after Vite finishes, so `corepack pnpm build` should always leave
  `dist/gs-pop-web-standalone.html` in place.
- Do not commit `dist/` or the generated standalone HTML. Rebuild it locally when
  needed.
- Large demo models are not embedded. If a demo PLY is needed, place it manually
  at `public/demo-splats/test-scene.ply` before building.
- Browser security can still block some future features when opened through
  `file://`, especially network requests, workers, or external assets. If such a
  feature becomes required, document it here and prefer a tiny local server for
  that feature.
