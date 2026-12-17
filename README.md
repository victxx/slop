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

In the web app, choose [Founders](https://slop.victorxva.com/) or [Fruits](https://slop.victorxva.com/#fruits). Click a thumbnail to pick a cutout, or step through the five choices with the on-screen arrows or the left and right arrow keys. Each category remembers your last selection during the session. You can also upload, paste or drop a photo or video. Use the frame tool to adjust the crop. Videos loop silently and can be paused. Recordings include the visible frames and Slop effects. Video support depends on the formats your browser can play.

Choose **Got it** or press Escape to close the opening note about privacy and responsibility. The two tips that follow point to Upload and the browser extension. They advance automatically. Click the arrow to continue or press Escape to skip.

Built-in targets and both throw effects start at 38% quality. Uploaded photos and videos open at 100%. The quality sliders also control the splats and debris.

## Browse on the website

Click **Browse** (the magnifying glass on smaller screens) to search or paste an HTTPS link. No installation is required.

- **News** searches Hacker News through Algolia. **People** searches Wikipedia. Click a result to throw at its headline or portrait, or use **Read page** to explore the source. When available, **Photo** links to image credits and licensing.
- **Posts on X** opens a search on X. Paste a public post link in Slop to show the post.
- **Browse** lets you scroll and follow links on sites that allow embedding. **Throw** puts the tomatoes and snowballs on top. Going back to Browse clears the splats.
- For blocked pages or recording a live site, open the original in another tab, then choose **Share tab** in Slop on a supported desktop browser. Interact with the original tab and come back to Slop to throw. Use **Record** to start a clip and **Stop sharing** to disconnect.

Search requests go directly to the selected provider when submitted. Linked pages, embeds and thumbnails load from their hosts. Slop processes shared tab video locally without capturing tab audio or the microphone. Only share a tab you are comfortable showing in your clip.

## Paper cutouts

Each of the ten cutouts is a static AI-generated illustration. The Founders portraits take inspiration from newspaper clippings. The U.S. Department of Justice documents each case below.

- [Elizabeth Holmes, Theranos](https://www.justice.gov/usao-ndca/pr/elizabeth-holmes-sentenced-more-11-years-defrauding-theranos-investors-hundreds) was convicted of defrauding investors.
- [Sam Bankman-Fried, FTX](https://www.justice.gov/archives/opa/pr/samuel-bankman-fried-sentenced-25-years-his-orchestration-multiple-fraudulent-schemes) was convicted of fraud and conspiracy.
- [Do Kwon, Terraform Labs](https://www.justice.gov/usao-sdny/pr/do-kwon-pleads-guilty-fraud) pleaded guilty to wire fraud and conspiracy.
- [Charlie Javice, Frank](https://www.justice.gov/usao-sdny/pr/startup-ceo-charlie-javice-sentenced-85-months-prison-175-million-fraud) was convicted of fraud.
- [Alex Mashinsky, Celsius](https://www.justice.gov/usao-sdny/pr/founder-celsius-sentenced-12-years-fraud-and-market-manipulation) pleaded guilty to commodities and securities fraud.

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

Slop! code is available under the [MIT license](LICENSE). Mediabunny 1.66.8 is distributed under [MPL 2.0](extension/Mediabunny-LICENSE.txt) and its [source](https://registry.npmjs.org/mediabunny/-/mediabunny-1.66.8.tgz) is available separately. The joke targets are original AI-generated images.

The site serves [Open Runde](https://github.com/lauridskern/open-runde) locally under the [SIL Open Font License](site/openrunde-OFL.txt).
