# Portfolio Site

A standalone personal portfolio website. Open `index.html` in a browser to view it,
or run the local preview server:

```powershell
node server.js
```

Then visit `http://127.0.0.1:8123/`.

## Customize

- **Projects:** edit the `work-row` entries in the `Products I've published` section of
  `index.html`. Each project also has a matching `preview-tile` (same `data-project` /
  `data-preview` name) that shows on the right when you hover the row. Change the tile
  colours with the `--g1`, `--g2` and `--g3` values.
- **Colours and type:** the design tokens are at the top of `styles.css`.
- **3D carousel:** `carousel.js` builds the "Spin through the lineup" cards from the
  same project list and tiles, so adding a project to the Work section adds it here too.
- **Hero background:** `aurora.js` draws the animated aurora. Its three colours are in the
  `colors` array.
- **Fonts:** Bricolage Grotesque and Figtree are self-hosted in `assets/fonts/` (both under
  the SIL Open Font License, see the licence files in that folder).

No build step or package install is required.
