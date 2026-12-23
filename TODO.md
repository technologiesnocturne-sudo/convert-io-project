# TODO

## [x] Converter workspace implements the primary user journey

- The `/` route presents the Convert.io utility experience around Upload → Select format → Convert → Download.
- Users can select multiple files, drag and drop files, see file names and sizes, remove files, choose a target format, and start conversion.
- The UI communicates conversion progress and does not claim unsupported worker-backed conversions are complete in the browser.

Evidence: `client/src/pages/Home.tsx` implements the upload state machine, drag/drop handlers, multi-file rows, target-format selection, progress state, results state, and explicit queued-worker messaging.

## [x] Each imported file has an independent output format

- When two or more files are imported, each file row exposes its own accessible output-format selector.
- A mixed batch can keep different output targets at the same time.
- The compatible-format preset changes only rows that support the selected format and does not overwrite incompatible per-file choices.

Evidence: `targetFormats` is keyed by upload ID; every `.file-row` renders an `Output` selector from that file's category catalog; `handleConvert` reads the target for each file independently.

## [x] Unsupported format paths remain downloadable

- SVG, TIFF/TIF, AVIF, GIF, audio, archive, text, and video inputs appear in the expanded format catalog.
- Same-format selections produce downloadable copies instead of failing or disappearing.
- Browser image conversion remains available for JPG/JPEG, PNG, and WEBP outputs, with a decoder fallback for additional image inputs where the browser supports them.
- Other conversions remain visibly queued for a worker-backed processor with the chosen target format shown.

Evidence: `imageInputs`, expanded `categoryMeta`, same-format Blob copy handling, image decode fallback, per-file result status, and download links in `Home.tsx`.

## [x] Expanded format catalog is discoverable

- The page shows the Liquid Archive visual direction with high-contrast type and acid-lime status accents.
- The formats section exposes image, document, audio, video, spreadsheet, archive, font, and ebook categories.
- The catalog heading and per-category cards communicate coverage beyond the prior 263-format baseline.

Evidence: `CATALOG_FORMAT_COUNT`, expanded `categoryMeta`, catalog badge, category cards, and updated `index.css` styles.

## [x] Convert.io branding and account entry are consistent

- The app uses Convert.io naming and a utility-focused visual system.
- `/login` remains available with Google, GitHub, and email entry points connected to the existing real Manus OAuth helper.
- The layout remains responsive across desktop and mobile and respects reduced-motion preferences.

Evidence: existing landing and login implementation, responsive media queries, and `Login.tsx` OAuth handoff.

## [x] Technical metadata stays synchronized

- `client/public/manus-routes.json` declares `/` and `/login`.
- Project metadata, page title, description, and reusable brand assets identify Convert.io.

Evidence: route manifest and `app.config.ts` remain in the imported polished project.
