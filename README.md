#                                                                mea

**Your files. Your network. No internet required.**

mea turns an Android tablet into a self-hosted server for your movies, music, photos and documents. Phones and laptops join the tablet's hotspot, scan a QR code, and get a fast web dashboard to stream, upload and manage everything on the tablet. No cloud account. No subscription. No signal needed.

![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-TypeScript-3178C6?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Build-Vite-646CFF?logo=vite&logoColor=white)
![Platform](https://img.shields.io/badge/Platform-Android%20%2F%20Termux-3DDC84?logo=android&logoColor=white)
![pm2](https://img.shields.io/badge/Process-pm2-2B037A)

<p align="center">
  <img src="docs/mea-demo.gif" alt="mea demo: dashboard, video streaming with seeking, and file upload" width="100%">
</p>

---

## Table of contents

- [Overview](#overview)
- [Demo](#demo)
- [Screenshots](#screenshots)
- [Features](#features)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Running mea](#running-mea)
- [Development workflow](#development-workflow)
- [API reference](#api-reference)
- [Security model](#security-model)
- [Android reliability](#android-reliability)
- [Known limitations](#known-limitations)
- [Roadmap](#roadmap)

---

## Overview

mea is built around a simple idea: your content should live on a device you own and be reachable by your other devices without depending on the internet.

The tablet runs a Node.js server inside [Termux](https://termux.dev). The server exposes a REST API and serves a React single-page application. Any phone or laptop that joins the tablet's hotspot can open the dashboard in a browser, scan a QR code to connect, and stream videos with full seeking support.

Reference hardware: Motorola Moto Pad 60 Neo 5G.

## Demo

### Client view

A laptop joins the tablet's hotspot, opens the dashboard, streams and seeks through a video, uploads files with live progress, and deletes a file.

[Watch the full client demo (MP4, 78 seconds)](docs/mea-demo.mp4)

### Tablet view

The server side, on the Android tablet itself. One tap on the `mea-start` home screen widget launches the server under pm2 and prints the connection QR code. The dashboard opens in the tablet's browser. Tapping `mea-stop` shuts the server down, and the dashboard becomes unreachable.

<p align="center">
  <img src="docs/mea-tablet-demo.gif" alt="mea on the tablet: start from the widget, open the dashboard, stop from the widget" width="100%">
</p>

[Watch the full tablet demo (MP4, 35 seconds)](docs/mea-tablet-demo.mp4)

## Screenshots

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/overview.png" alt="Overview dashboard">
      <p align="center"><b>Overview</b><br>Server, hotspot, Wi-Fi and storage status at a glance</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/connection.png" alt="Connection card with QR code">
      <p align="center"><b>Connect a device</b><br>Live address and QR code for joining from a phone</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/media.png" alt="Media library">
      <p align="center"><b>Media library</b><br>Thumbnails, file sizes, dates and delete actions</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/uploads.png" alt="Upload page">
      <p align="center"><b>Uploads</b><br>Choose a destination, then drop or select files</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/documents.png" alt="Documents library">
      <p align="center"><b>Documents</b><br>Books, PDFs and general files</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/knowledge.png" alt="Knowledge library">
      <p align="center"><b>Knowledge</b><br>Offline reference library</p>
    </td>
  </tr>
</table>

### On the tablet

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/tablet-widget.jpg" alt="Termux widget on the Android home screen">
      <p align="center"><b>Home screen controls</b><br>Termux:Widget buttons to start and stop mea</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/tablet-terminal.png" alt="Terminal output with QR code and pm2 status">
      <p align="center"><b>Server startup</b><br>Detected addresses, connection QR code and pm2 status</p>
    </td>
  </tr>
  <tr>
    <td colspan="2">
      <img src="docs/screenshots/tablet-stopped.png" alt="pm2 status after stopping mea">
      <p align="center"><b>Stopped from the widget</b><br>pm2 reports the process as stopped</p>
    </td>
  </tr>
</table>

## Features

**Networking**
- Automatic detection of the hotspot (`ap0`) and Wi-Fi (`wlan0`) interfaces
- Live network monitoring every 5 seconds, with change logging
- Connection QR code on the dashboard and in the terminal, updated when the IP changes
- Works fully offline in hotspot-only mode

**Content library**
- Three categories: `media`, `documents`, `knowledge`
- Recursive folder scanning with file counts and total storage per category
- File listing with size and modification date

**File management**
- Browser uploads with per-file progress (up to 1 GB per file)
- Drag-and-drop and multi-file selection
- File deletion with confirmation and automatic cleanup of empty subfolders

**Streaming and viewing**
- HTTP Range request support (`206 Partial Content`) for instant video seeking
- Chunked streaming; large files are never loaded fully into memory
- In-app viewer for images, video and audio
- Lazy-loaded image thumbnails in the library
- Open and download fallback for unsupported formats

**Operations**
- Single-port production mode: Express serves both the API and the built frontend
- Process supervision and automatic crash recovery with pm2
- Start on boot via Termux:Boot
- One-tap start and stop from the Android home screen via Termux:Widget

## How it works

1. **Start the server.** Tap `mea-start` on the tablet's home screen, or let it start automatically on boot. pm2 launches the Node.js server on port 3000 and keeps it running.
2. **Share the connection.** mea detects the tablet's hotspot and Wi-Fi addresses and shows a QR code in the terminal and on the dashboard. It updates automatically if the IP changes.
3. **Connect a device.** A phone or laptop joins the tablet's hotspot and scans the QR code. The dashboard opens in the browser with no app install.
4. **Use the library.** Browse Media, Documents and Knowledge, upload files with live progress, stream videos with instant seeking, view images, and delete what you no longer need.
5. **Stop the server.** Tap `mea-stop`. The server shuts down and the tablet goes back to normal power use.

```
Tap mea-start ──► Server starts ──► QR code shown ──► Device scans ──► Browse, stream, upload
                                                                               │
Tap mea-stop  ◄────────────────────────────────────────────────────────────────┘
```

## Architecture

```
 ┌──────────────────────────── Android tablet (Termux) ────────────────────────────┐
 │                                                                                 │
 │   pm2 ──► Node.js / Express  (port 3000)                                        │
 │             │                                                                   │
 │             ├── /api/*            REST API (network, library, files, upload)    │
 │             ├── /health           Health check                                  │
 │             └── /*                Static React build (frontend/dist)            │
 │                                                                                 │
 │             data/                                                               │
 │             ├── media/                                                          │
 │             ├── documents/                                                      │
 │             └── knowledge/                                                      │
 │                                                                                 │
 └──────────────────────────────────┬──────────────────────────────────────────────┘
                                    │  Wi-Fi hotspot (ap0) or shared Wi-Fi (wlan0)
                    ┌───────────────┼───────────────┐
                    │               │               │
                 Phone           Laptop          Phone
                (browser)       (browser)       (browser)
```

**Production mode.** The React app is compiled with Vite into `frontend/dist`. Express serves those static files and falls back to `index.html` for any non-API `GET` request, so client-side routes resolve correctly. The frontend uses relative URLs (`/api/...`), so requests always reach the origin that served the page and no proxy or CORS configuration is needed.

**Development mode.** The Vite dev server runs on port 5173 with hot module replacement and proxies `/api` and `/health` to Express on port 3000.

**Request flow for a video.**

1. The browser requests `/api/files/media?path=movie.mp4`.
2. The path is validated against the category folder (see [Security model](#security-model)).
3. `res.sendFile` responds with the correct `Content-Type` and `Accept-Ranges: bytes`.
4. When the user seeks, the browser sends `Range: bytes=N-` and receives only that segment.

## Tech stack

| Layer | Technology |
|---|---|
| Runtime | Node.js on Termux (Android) |
| Server | Express |
| Uploads | Multer (disk storage) |
| Frontend | React, TypeScript |
| Build tool | Vite |
| Icons | lucide-react |
| QR codes | qrcode.react (dashboard), qrcode-terminal (CLI) |
| Process manager | pm2 |
| Android integration | Termux:Boot, Termux:Widget, `termux-wake-lock` |

## Project structure

```
mea/
├── src/
│   ├── server.js          Express app, routes, static hosting, network monitor
│   ├── network.js         Hotspot / Wi-Fi interface detection
│   ├── content.js         Per-category file counts and storage totals
│   ├── library.js         File listing, safe path resolution, deletion
│   └── uploads.js         Multer upload router
├── frontend/
│   ├── src/
│   │   ├── App.tsx        Dashboard, navigation, library views
│   │   ├── App.css        Styles
│   │   └── components/
│   │       ├── UploadPanel.tsx   Upload UI with progress tracking
│   │       └── MediaViewer.tsx   Image / video / audio viewer
│   ├── vite.config.ts     Dev server and API proxy
│   └── dist/              Production build (generated, git-ignored)
├── docs/
│   ├── mea-demo.gif           Client demo preview
│   ├── mea-demo.mp4           Client demo recording
│   ├── mea-tablet-demo.gif    Tablet demo preview
│   ├── mea-tablet-demo.mp4    Tablet demo recording
│   └── screenshots/           Dashboard and tablet screenshots
├── scripts/
│   ├── start.sh           Start or restart mea under pm2, acquire wake lock
│   ├── stop.sh            Stop mea, release wake lock
│   ├── boot.sh            Entry point for Termux:Boot
│   └── env.sh             PATH and pm2 setup for non-interactive shells
├── data/                  User content (git-ignored)
│   ├── media/
│   ├── documents/
│   └── knowledge/
└── package.json
```

## Getting started

### Prerequisites

- An Android device with [Termux](https://termux.dev) installed (F-Droid or GitHub build)
- Optional: Termux:Boot and Termux:Widget, installed from the **same source** as Termux

### Installation

```bash
pkg update && pkg upgrade
pkg install nodejs git

git clone https://github.com/dakshrohit/mea.git
cd mea

npm install
npm install --prefix frontend

mkdir -p data/media data/documents data/knowledge

npm run build
```

### First run

```bash
npm start
```

The terminal prints the detected addresses and a QR code. On another device, join the tablet's hotspot and scan the code, or open `http://<tablet-ip>:3000`.

## Running mea

### npm scripts

| Command | Description |
|---|---|
| `npm start` | Start the server in the foreground |
| `npm run dev` | Start the server with `node --watch` (restarts on backend changes) |
| `npm run build` | Build the frontend into `frontend/dist` |

### Background mode with pm2

```bash
npm install -g pm2
pm2 start src/server.js --name mea
```

| Command | Description |
|---|---|
| `pm2 status` | Show process state |
| `pm2 logs mea --raw` | Stream logs, including the connection QR code |
| `pm2 restart mea` | Restart after backend changes |
| `pm2 stop mea` | Stop the server |

### Helper scripts

```bash
scripts/start.sh   # acquire wake lock, start or restart mea
scripts/stop.sh    # stop mea, release wake lock
```

## Development workflow

| Task | Steps |
|---|---|
| Use mea | `npm start` (or pm2), open port **3000** |
| Develop the frontend | Run the backend, then `npm run dev` inside `frontend/`, open port **5173** |
| Ship a frontend change | `npm run build`, then reload the page |
| Ship a backend change | `pm2 restart mea` |

Port 3000 always serves the most recent build. Port 5173 reflects source changes immediately.

## API reference

All endpoints return JSON unless noted. Categories are one of `media`, `documents` or `knowledge`.

### System

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Server status, uptime and timestamp |
| `GET` | `/api` | Server name and version |
| `GET` | `/api/network` | Current hotspot and Wi-Fi addresses |

Example `/api/network` response:

```json
{
  "name": "mea",
  "port": 3000,
  "network": {
    "hotspot": { "interface": "ap0", "ip": "10.182.102.248", "url": "http://10.182.102.248:3000" },
    "wifi": null,
    "other": []
  }
}
```

### Library

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/content/summary` | File count and total size per category |
| `GET` | `/api/library/:category` | List all files in a category (recursive) |
| `DELETE` | `/api/library/:category?path=<file>` | Delete a file |

### Files

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/files/:category?path=<file>` | Stream a file. Supports `Range` requests. |
| `POST` | `/api/upload/:category` | Upload one file as multipart field `file` (max 1 GB) |

Uploaded files are renamed to `<timestamp>-<random>-<sanitized-name>` to prevent collisions and unsafe characters.

### Errors

| Status | Meaning |
|---|---|
| `400` | Invalid category, missing path, path outside the library, or not a regular file |
| `404` | File not found |
| `500` | Unexpected server error |

```json
{ "success": false, "message": "Invalid file path" }
```

## Security model

mea is designed for **trusted local networks**. Any device that can reach the server can currently browse, upload and delete files. Do not expose it to the public internet.

File access is protected by a single shared resolver, `resolveLibraryFile()`, used by both streaming and deletion:

1. The category must be one of the three allowed values.
2. The requested path is resolved and must stay inside the category folder. `../` traversal and absolute paths are rejected.
3. The real path of the parent directory is checked, so symlinked folders cannot escape `data/`.
4. Only regular files are accepted. Directories and symlinks are refused.

Additional measures:
- Upload filenames are sanitized and prefixed with a unique ID.
- The library scanner ignores symbolic links.
- `data/` is git-ignored so personal content never reaches the repository.

For remote access, use a private overlay network such as Tailscale rather than port forwarding.

## Android reliability

Android aggressively suspends background apps. mea uses four layers to stay available:

| Layer | Purpose | Setup |
|---|---|---|
| Battery exemption | Prevent Android from freezing Termux | Settings > Apps > Termux > Battery > Unrestricted |
| Wake lock | Keep the CPU running with the screen off | `termux-wake-lock` (called by `start.sh`) |
| pm2 | Restart the server if it crashes | `pm2 start src/server.js --name mea` |
| Termux:Boot | Start mea when the tablet boots | `~/.termux/boot/start-mea` calls `scripts/boot.sh` |

### Home screen controls

Termux:Widget exposes scripts in `~/.shortcuts/` as home screen buttons. mea uses two:

- `mea-start` starts mea and displays the connection QR code
- `mea-stop` stops mea and releases the wake lock

### Non-interactive shells

Scripts launched by Termux:Widget and Termux:Boot do not load `termux-exec`, so shebangs such as `#!/usr/bin/env node` fail. `scripts/env.sh` sets `PATH` and wraps pm2 so it is executed directly through Node:

```sh
pm2() {
  node "$PREFIX/lib/node_modules/pm2/bin/pm2" "$@"
}
```

On Android 12 and later, if mea stops unexpectedly, enable **Developer options > Disable child process restrictions** to turn off the phantom process killer.

## Known limitations

- **No authentication.** Access is limited only by who can join the network.
- **Video formats.** Mobile browsers play MP4 (H.264/AAC) and WebM reliably. MKV and AVI usually require conversion.
- **Upload size.** Limited to 1 GB per file.
- **Interface names.** Hotspot and Wi-Fi detection assume `ap0` and `wlan0`. Other devices may use different names.
- **Thumbnails** load the original image file. Very large photo libraries may load slowly.
- **Uploaded file names** include the timestamp prefix in the library view.
