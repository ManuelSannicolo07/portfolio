# Manuel Sannicolò, portfolio

Static site, no build step and no dependencies. Open `index.html`, or publish the folder on GitHub Pages.

```
index.html          all text and markup (English, with Italian in data-it attributes)
css/style.css       design tokens, layout, chapter styles
js/01-core.js       scroll engine: stacked chapters, progress, helpers
js/02-scenes.js     hero, HERE pipeline, AI evaluation, credentials, leadership, languages, gallery, contact
js/03-plates-3d.js  WebGL scene for the license plate project
js/04-main.js       language switch, interactions, cursor, start-up
DESIGN.md           colors, type and motion rules
```

Scripts are plain classic scripts that share globals, so keep the load order of the numbers.

## Editing
- Text: edit `index.html`. Every translatable element has `data-it="..."` with the Italian version.
- Photos: replace the placeholder `<svg>` inside each `<figure class="shot">` with an `<img>`, and the hero placeholder in `index.html`.
- Credentials and links: the cards are in the `#certs` section.
- Colors: variables at the top of `css/style.css`.
