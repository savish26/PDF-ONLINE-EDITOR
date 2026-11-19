# Axiom PDF Editor

A fast, privacy-first, 100% client-side PDF viewer, annotator, and page organizer built with React, TypeScript, and Vite. All document parsing, rendering, signing, and PDF reconstruction happen directly in the browser—your files never leave your device.

## Key Features

- **High-Resolution PDF Rendering:** Powered by Mozilla's `pdfjs-dist` to parse and render multi-page PDFs onto HTML5 canvases with smooth zooming and page navigation.
- **Non-Destructive Visual Editing:** Add custom text annotations, overlays, and visual elements directly over rendered PDF pages.
- **Digital Signatures:** Draw smooth handwritten signatures on an interactive canvas (`react-signature-canvas`) and embed them cleanly onto any page.
- **Drag-and-Drop Page Management:** Reorder, rotate, or organize PDF pages effortlessly using `@dnd-kit` sortable thumbnails.
- **Local Session Persistence:** Uses IndexedDB (`idb`) to cache active documents and workspace state locally across browser refreshes without hitting `localStorage` limits.
- **Multi-Pane Desktop Workspace:** Resizable panels (`react-resizable-panels`), responsive controls, and dark/light theme support built with Tailwind CSS and Shadcn UI.
- **Client-Side PDF Export:** Rebuilds modified documents into valid, downloadable `.pdf` binaries in the browser using `pdf-lib`.

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Framework & Language** | React, TypeScript, Vite |
| **PDF Rendering & Mutation** | `pdfjs-dist` (PDF.js), `pdf-lib` |
| **Canvas & Interactions** | `react-signature-canvas`, `@dnd-kit/core`, `@dnd-kit/sortable` |
| **Client Storage** | IndexedDB (`idb`) |
| **UI & Styling** | Tailwind CSS, Shadcn UI, Base UI, Lucide Icons, Framer Motion |

## Project Structure

```text
project-axiompdf-editor/
├── src/
│   ├── components/     # Toolbar, PDF canvas viewport, sortable page thumbnails, signature pad, UI primitives
│   ├── hooks/          # Custom React hooks for editor state, zoom, and workspace interactions
│   ├── lib/            # PDF.js worker setup, pdf-lib export pipeline, coordinate mapping, IndexedDB helpers
│   ├── types/          # TypeScript interfaces for pages, annotations, tools, and document state
│   ├── App.tsx         # Main application workspace and layout shell
│   └── main.tsx        # Application entry point
├── package.json
└── vite.config.ts
