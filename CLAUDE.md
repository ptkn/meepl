# Meepl

A Carcassonne scorekeeper: plain HTML, CSS and JS in one flat folder, with no
build step. Use UK English. Agree structure and features before building.

## Skins

- `style.css` holds all layout for both skins: sizes, spacing, positions and the
  shared components, coloured through variables.
- `skin-light.css` and `skin-dark.css` only paint: variables, colours, fonts,
  textures, borders and shadows.
- Fix layout bugs in `style.css`. Never add sizes, spacing or positions to a skin.
- `app.js` does not know which skin is on. Keep it that way; `theme.js` only
  sets `data-theme` on `<html>`.
- New files must be listed in `sw.js`, or they will be missing offline.
