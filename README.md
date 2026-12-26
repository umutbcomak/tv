# StremCompat for SAPHI

Experimental, unofficial browser adaptation of [StremCompat](https://github.com/StremCompat/stremcompat/tree/e7913bac699126a6090650f38241bd98ed35ef74) for older televisions. Independent of Philips and Stremio. No installation, firmware change or home media server is required. Compatibility depends on the TV browser.

## Quick start

Open [StremCompat TV](https://umutbcomak.github.io/tv/) in the TV's browser and bookmark it. Choose **Test picture** before linking anything. Press OK when you see moving colors. After four seconds the player switches from the video element to drawing video frames on a canvas. If the entire clip stays black, try **Open MP4 directly** to test the browser's own player.

Scan the Stremio QR code with your phone and check its destination before linking. Keep the pairing code private. The browser connects directly to Stremio and your add-ons. The account session is stored in the browser. Use a trusted HTTPS origin, and sign out in Settings when you finish on a shared device.

## Remote

- OK selects or pauses and resumes playback.
- Left and Right seek during playback.
- Down switches between the video element and canvas. Canvas mode uses extra CPU and reduces resolution.
- Up requests native fullscreen where supported.
- Back closes playback.

## Limitations

Only compatible direct HTTP(S) streams work. HTTPS hosting may block HTTP-only sources. Older browsers may also reject certificates, cross-origin requests or formats. Use H.264/AAC in MP4 for the first test. Add-ons that need a proxy, torrents, transcoding, DRM and external subtitle extraction are unsupported. Playback positions stay in this browser.

## Build and credits

Run `node build.cjs` from the repository root. Serve the contents of `dist/` together at one HTTPS address. A prebuilt copy is in `docs/`. The build needs no npm packages.

This adaptation modifies the StremCompat web UI for direct browser networking, QR sign-in, simplified navigation and a two-mode HTML5 player. The source and license notices for the upstream browser UI are included in `upstream/`. The server, native runtimes and FFmpeg binaries are excluded. The sample video uses FFmpeg testsrc and silent AAC. The code is GPL-3.0-only. See LICENSE and upstream/service/fonts/OFL.txt.
