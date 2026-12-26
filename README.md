# StremCompat for SAPHI

Experimental, unofficial browser adaptation of [StremCompat](https://github.com/StremCompat/stremcompat/tree/e7913bac699126a6090650f38241bd98ed35ef74) for older televisions. Independent of Philips and Stremio. No installation, firmware change or home media server is required. Compatibility depends on the TV browser.

## Quick start

Open [StremCompat TV](https://umutbcomak.github.io/tv/) in the TV's browser and bookmark it. Choose **Test picture** before linking anything. Press OK when you see moving colors. After four seconds the player switches from the video element to drawing video frames on a canvas. If the entire clip stays black, try **Open MP4 directly** to test the browser's own player.

Scan the Stremio QR code with your phone and check its destination before linking. Keep the pairing code private. The browser connects directly to Stremio and your add-ons. The account session is stored in the browser. Use a trusted HTTPS origin, and sign out in Settings when you finish on a shared device.

## Remote

Remote mode is on by default. Use short arrow taps to move the selection and press OK to choose it. If the TV converts keys to mouse movements, the player uses those movements for navigation. The TV browser may reserve certain buttons.

The cursor hides during playback. Pausing or opening a menu restores it. For normal pointer clicks, select **Remote ON** to switch it off. The main bookmark remembers that choice. In pointer mode, movement briefly reveals the cursor. [The remote bookmark](https://umutbcomak.github.io/tv/r/) always turns Remote mode back on.

| Remote numbers | Action |
| --- | --- |
| 2 / 8 | Up / Down |
| 4 / 6 | Left / Right |
| 5 | OK |
| 0 | Back |
| 7 | Subtitles during playback |
| 9 | Remote mode while browsing, playback options during video |

## Playback

Press OK to pause or resume and Left or Right to seek. Press Down for **Options** or select the on-screen controls while paused. Up requests native fullscreen. Some browsers hide captions and controls in native fullscreen. Use the regular player for caption overlays.

**CC Subtitles** lists English first, then other available languages. Choose the track to display it. The player remembers your language on this TV. Choose Off to clear it. The player reads browser-exposed tracks and SRT or WebVTT files from the selected stream and your configured Stremio subtitle add-ons. Some providers block direct browser requests. Try another track if one fails.

In Options, use Left and Right on subtitle size and delay to adjust external captions. Audio selection depends on the browser exposing multiple tracks. Picture switches between video and canvas modes.

## Limitations

Only compatible direct HTTP(S) streams work. HTTPS hosting may block HTTP-only sources. Older browsers may also reject certificates, cross-origin requests or formats. Use H.264/AAC in MP4 for the first test. Add-ons that need a proxy, torrents, transcoding, DRM and external subtitle extraction are unsupported. Playback positions stay in this browser.

## Build and credits

Run `node build.cjs` from the repository root. Serve the contents of `dist/` together at one HTTPS address. A prebuilt copy is in `docs/`. The build needs no npm packages.

This adaptation modifies the StremCompat web UI for direct browser networking, QR sign-in, simplified navigation and a two-mode HTML5 player. The source and license notices for the upstream browser UI are included in `upstream/`. The server, native runtimes and FFmpeg binaries are excluded. The sample video uses FFmpeg testsrc and silent AAC. The code is GPL-3.0-only. See LICENSE and upstream/service/fonts/OFL.txt.
