# JSON Data Explorer

## Prerequisites

- Node.js 24 LTS with its bundled npm for local development, builds, and tests.
- Docker Engine with Docker Compose v2 or newer for container development.
- The development server uses port 5173. Stop the local server before starting Compose on the same host.

No environment variables are required.

## Local development

Run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open [the development server](http://localhost:5173).

## Docker Compose

Start Docker, then run this command from the repository root.

```sh
docker compose up
```

Open [the container development server](http://127.0.0.1:5173). Compose mounts the source for live edits and stores the container dependencies in a named volume.

Stop the server with Ctrl+C, then remove the container and network.

```sh
docker compose down
```

## Production build

After running `npm ci`, build the application and optionally preview it.

```sh
npm run build
npm run preview
```

The build writes to `dist/`. The preview server is available at [localhost:4173](http://localhost:4173).

## Tests

Run the full suite with Vitest after running `npm ci`.

```sh
npm test
```

Run the search integration tests by passing the file path.

```sh
npm test -- tests/photoSearch.test.tsx
```

## Project layout

- `src/main.tsx` mounts React. `src/App.tsx` connects the download controls to the photo table. `src/styles.css` holds shared styles.
- `tests/` contains Vitest tests named `*.test.ts` or `*.test.tsx`.
- Place imported assets in `src/assets/` and files that Vite should serve unchanged in `public/`.
- `src/features/download/` fetches and validates JSONPlaceholder photos, reports progress, and handles cancellation and retry.
- `src/features/table/` uses TanStack Table to build the row model and TanStack Virtual to mount the visible rows and a small buffer.
- `src/features/search/` provides the labeled native search input, waits 300 ms after typing, and matches and highlights text across ID, Album ID, and Title. The table filters its full row model before mounting visible results.
