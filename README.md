# Pulse — EDM Music Finder

A responsive, browser-based electronic music discovery and MP3 player. Built with plain HTML, CSS and JavaScript; no build step or paid API key is required.

## Features
- Browse House, Techno, Trance, Dubstep, Drum & Bass, Future Bass, Hardstyle, Ambient, Synthwave, Electro, Progressive and Big Room.
- Search discovered tracks and filter the current results.
- Stream MP3 files in the built-in player, with progress and volume controls.
- Save favourites and a personal playlist in browser local storage.
- Download an MP3 only after the app finds an MP3 file and verifies an open license on the Internet Archive item metadata.
- Responsive desktop and mobile layouts.

## Run locally
Open `index.html` in a modern browser, or serve this folder with any static web server.

## Publish with GitHub Pages
1. Open this repository on GitHub.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select **main** and **/(root)**, then Save.
5. Wait for GitHub Pages to publish the site. The URL will appear in the Pages settings.

A workflow file is also included at `.github/workflows/pages.yml` to publish the static site through GitHub Actions.

## Music licensing and attribution
The catalogue is queried from the Internet Archive. The app checks each item's metadata for a Creative Commons or Creative Commons public-domain license and requires an MP3 file before presenting a track. The original Internet Archive item page is linked from each track's source URL (the item is available through the track's title/source metadata in the app).

Licenses have different conditions. Some require attribution, prohibit commercial use, or require derivatives to use the same license. Check the original item page and license terms before reusing or redistributing a track. A license check is a convenience, not legal advice or a guarantee that every uploader had rights to the recording.

## Notes
- The catalogue depends on the Internet Archive's public search and metadata services and requires an internet connection.
- The app does not re-encode audio. MP3 quality is whatever the archive provides.
- Favourites and playlist entries are stored in the browser where the site is used.
