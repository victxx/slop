# Slop!

Made by [victorxva](https://victorxva.com).

Throw snowballs and tomatoes at a photo, video or the page you’re browsing. Record the mess, switch items mid-throw, and save a clean clip.

**[Play online](https://slop.victorxva.com/)** · **[Download the extension](https://github.com/victxx/slop/releases/latest/download/Slop-extension.zip)** · [Watch the demo](https://slop.victorxva.com/Slop-on-page.mp4)

## Install on desktop

1. Download **Slop-extension.zip** above. Extract it and keep the **Slop** folder somewhere permanent.
2. Open `chrome://extensions`, `brave://extensions` or `edge://extensions`. Enable **Developer mode**.
3. Choose **Load unpacked** and select the **Slop** folder containing `manifest.json`.
4. Pin Slop! and click its icon on a regular web page. Click to throw, or hold to keep throwing.

To install directly from a checkout, select the [extension](extension/) folder instead. No build or sign-in is required. To update an unpacked copy, replace its files, click **Reload** in the extensions manager and refresh the page.

## Play and record

| Control | Action |
| --- | --- |
| 1 / 2 | Switch between snowball and tomato |
| C / M | Clear splats or toggle sound |
| R | Start or stop recording |
| Alt / Option | Hold to interact with the underlying page in live mode |
| H / Esc | Hide the extension controls or exit the overlay |

During a live recording, use the floating selector or press 1 and 2. Press R or Esc to stop, then **Save video**. Some sites block inline previews, but you can still download the file. Browser settings and other protected pages block injection. Use **Freeze** for a still frame and image filters, including on HTTP pages.

In the [web app](https://slop.victorxva.com/), use the Tweets menu to pick a post or step through the five tweets with the on-screen arrows or left and right arrow keys. You can also upload, paste or drop a photo or video. Use the frame tool to adjust the crop. Videos loop silently and can be paused. Recordings include the visible frames and Slop effects. Video support depends on the formats your browser can play.

Choose **Got it** or press Escape to close the opening note about privacy and responsibility. The two tips that follow point to Upload and the browser extension. They advance automatically. Click the arrow to continue or press Escape to skip.

Both throw effects start at 38% quality. Tweets, uploaded photos and videos open at 100%. The quality sliders also control the splats and debris.

## Browse on the website

Use the search field at the top of the page, or press **/**. Press Enter to search or open a public HTTPS link. Escape or tapping outside dismisses the results.

- **All** combines the five built-in tweets with Wikipedia and Hacker News. **Wikipedia** and **News** limit the search to one provider. Select **Use** to place a result on the canvas as a recordable card. Links marked ↗ open in another tab. **Read page** opens the site, and **Photo** links to image credits when available.
- **Tweets** matches the local tweets and offers a link to search X. Paste a public post URL to view it in Slop.
- On phones and devices without tab sharing, use **Upload screenshot** to record a page that blocks embedding. On a live page, **Use image** opens the file picker.
- **Browse** lets you scroll and follow links on sites that allow embedding. **Throw** puts the tomatoes and snowballs on top. Going back to Browse clears the splats.
- For blocked pages or recording a live site, open the original in another tab, then choose **Share tab** in Slop on a supported desktop browser. Interact with the original tab and come back to Slop to throw. Use **Record** to start a clip and **Stop sharing** to disconnect.

Search requests go directly to the selected providers only when submitted. Linked pages, embeds and thumbnails load from their hosts. Slop processes shared tab video locally without capturing tab audio or the microphone. Only share a tab you are comfortable showing in your clip.

## Tweets

The web app draws five historical posts locally, using project logos as avatars. The cards are recreations. Selecting a tweet makes no request to X. The demo links below open Slop, and the sources link to the original posts or their archives.

- [1) What](https://slop.victorxva.com/#what) — [SBF, November 14, 2022 UTC](https://threadreaderapp.com/thread/1591989554881658880).
- [Steady lads](https://slop.victorxva.com/#steady-lads) — [Do Kwon, May 9, 2022](https://www.sec.gov/files/terraform-trial-exhibit-p-353.pdf).
- [FTX is fine](https://slop.victorxva.com/#ftx-is-fine) — [SBF, November 7, 2022, excerpt](https://content.fortune.com/wp-content/uploads/2023/11/GX-866.pdf).
- [DAI](https://slop.victorxva.com/#dai) — [Do Kwon, March 23, 2022](https://decrypt.co/96098/hash).
- [SOL at $3](https://slop.victorxva.com/#sol) — [SBF, January 9, 2021](https://x.com/SBF_FTX/status/1347964322459262977). Original wording preserved.

## What the extension can access

Read the [2.5 security review, performance results and limitations](SECURITY.md). Save your video before closing the preview. Recording ends automatically at about 192 MiB of encoded data to keep long takes manageable.

Read the [manifest](extension/manifest.json), [service worker](extension/worker.js) and [overlay](extension/overlay.js) directly. These are the files included in the download.

| Permission | How Slop! uses it |
| --- | --- |
| `activeTab` | Temporarily access the tab where you clicked the icon. Freeze takes a screenshot of its visible area. |
| `scripting` | Add the game controls and canvas to that tab. The overlay checks page layout and scroll positions so splats follow the page. |
| `tabCapture` | Capture the visible tab for live video after you start recording. |

There are no persistent host permissions, automatically injected content scripts, analytics or remote scripts. The worker fetches bundled images from the extension itself. The overlay listens for shortcuts while active. Live tab capture has audio disabled. The sounds are synthesized on your device. The extension does not request the microphone or camera, save your browsing history, or send captures to a server.

The website serves static assets. Your selected files and generated clips are processed in the browser. The hosting service receives ordinary website requests. Anything visible on the tab, including private content, may appear in a recording. Review it before sharing.

## Check the download

Download [SHA256SUMS](https://github.com/victxx/slop/releases/latest/download/SHA256SUMS) from the matching release alongside the ZIP. On macOS run `shasum -a 256 -c SHA256SUMS`. On Linux use `sha256sum -c SHA256SUMS`. On Windows compare `Get-FileHash .\\Slop-extension.zip -Algorithm SHA256` with the published digest.

For a second check, use a trusted checkout of the matching release. The following commands verify the ZIP against the [reviewed digest](Slop-extension.sha256) and compare the extracted folder with the source. Replace the two paths with your download and installed folder. Run the checker from the trusted checkout, outside the folder you are verifying.

```sh
git clone --branch v2.5.0 https://github.com/victxx/slop.git
cd slop
python3 scripts/package.py --check-download ~/Downloads/Slop-extension.zip
python3 scripts/package.py --check-folder ~/Downloads/Slop
```

An unpacked extension is editable by other software with write access to its directory. Keep an independent copy of the trusted digest. If verification fails, check the version and folder contents before loading anything.

## Build locally

Use Node.js 22 or newer, npm and Python 3.9 or newer. From the repository root run

```sh
npm ci --ignore-scripts
npm run build
npm test
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [localhost:8000](http://localhost:8000). The site source is in [site](site/). The [recorder build](scripts/recorder.cjs) bundles [src/movie.js](src/movie.js) and the pinned Mediabunny dependency into the readable [recorder](extension/recorder.js). Check `git diff --exit-code -- extension/recorder.js` after rebuilding.

To package the checked-in code without npm, run `python3 scripts/package.py`. The [packager](scripts/package.py) uses a fixed file list, order and timestamps. It verifies the permissions and compares every ZIP entry with its source. Outputs are in `dist/`. The build stops if the ZIP differs from the checked-in digest. For an intentional release change, inspect the diff and the newly generated ZIP, then update `Slop-extension.sha256` from `dist/SHA256SUMS` after review and rerun the build and tests.

## License

Slop! code is available under the [MIT license](LICENSE). Mediabunny 1.66.8 is distributed under [MPL 2.0](extension/Mediabunny-LICENSE.txt) and its [source](https://registry.npmjs.org/mediabunny/-/mediabunny-1.66.8.tgz) is available separately.

The site serves [Open Runde](https://github.com/lauridskern/open-runde) locally under the [SIL Open Font License](site/openrunde-OFL.txt).
