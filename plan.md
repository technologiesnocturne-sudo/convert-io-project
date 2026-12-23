# Convert.io multi-file conversion workspace

## Scope

Convert.io is a multi-file conversion workspace. Users can import a batch, choose a different output format beside every file, convert what the browser can process, and download each ready result. Files that need a worker remain clearly queued instead of being presented as completed.

## Product direction

The workspace should feel precise and memorable while keeping the next action obvious. Mixed batches must stay together. Each row owns its target format so a JPG can become WEBP while a text file becomes PDF in the same upload.

## Design

Use the **Liquid Archive** direction: a high-contrast, nearly monochrome system with acid-lime status accents and oversized typography. The page keeps the existing graphite and warm-paper palette, with lime reserved for actions, completed states, focus, and format emphasis. Space Grotesk carries the large editorial headings. IBM Plex Mono carries metadata, file formats, progress, and system labels.

The layout uses a central workbench rather than a dashboard grid. The signature elements are the lime conversion rail, compact file rows with an output selector embedded in each row, and a sparse catalog section that makes extended format coverage visible without overwhelming the workspace. Interactions should be direct: upload, choose beside the file, convert, then download. Motion is short and functional, with reduced-motion support preserved.

## Implementation

- Keep drag-and-drop and file-picker import with a ten-file, 100 MB per-file limit.
- Store a target format per upload ID instead of one shared target format.
- Render an accessible output selector inside every file row, including single-file batches.
- Support mixed-category batches without forcing all files into the first file's category.
- Keep a compatible-format preset that updates only rows that support the selected format.
- Expand the visible catalog across images, documents, audio, video, spreadsheets, archives, fonts, and ebooks, including SVG, TIFF/TIF, AVIF, GIF, broad audio formats, archive formats, text formats, and video formats.
- Preserve browser-side image conversion for JPG/JPEG, PNG, and WEBP outputs, with image decoding fallbacks for SVG, TIFF, AVIF, GIF, and other image inputs where the browser supports them.
- Treat same-format selections as downloadable copies so SVG, TIFF, AVIF, GIF, audio, archive, text, and video files do not lose their download path.
- Keep worker-backed conversions visibly queued with the requested target format and an explicit reason.
- Show per-file output names, sizes, statuses, and download actions.
- Keep `/login`, route metadata, project metadata, and responsive behavior intact.

## Structure

- `client/src/pages/Home.tsx`: converter state machine, per-file targets, format catalog, browser image conversion, progress, results, and download actions.
- `client/src/index.css`: Liquid Archive workspace, per-file selector layout, catalog badges, responsive states, and reduced-motion styles.
- `client/src/pages/Login.tsx`: existing Convert.io branded login handoff.
- `client/src/App.tsx`: route table and providers.
- `client/public/manus-routes.json`: `/` and `/login` declarations.
- `app.config.ts`: project logo metadata.
