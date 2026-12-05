# Portfolio Site

A standalone personal portfolio website. Open `index.html` in a browser to view it,
or run the local preview server:

```powershell
node server.js
```

Then visit `http://127.0.0.1:8123/`.

## Customize

- **Projects:** edit the JSON block (`#products-data`) in the `Products I've published`
  section of `index.html`. Each entry has a name, label, description, tags, link and three
  gradient colours. The coverflow carousel and its details panel are built from it by `carousel.js`.
- **Logos:** each product's logo is a file in `assets/logos/`, set with the `logo` field in the
  JSON block. Use a transparent PNG or SVG; the card colours come from the `g` field.
- **Hero photos:** the slideshow images are in `assets/photos/`, listed as `.slide` blocks in the
  hero of `index.html` (they are shown in black and white by a CSS filter in `styles.css`).
- **Colours and type:** the design tokens are at the top of `styles.css`.
- **Hero background:** `aurora.js` draws the animated aurora. Its three colours are in the
  `colors` array.
- **Fonts:** Bricolage Grotesque and Figtree are self-hosted in `assets/fonts/` (both under
  the SIL Open Font License, see the licence files in that folder).

No build step or package install is required.
