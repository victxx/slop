Slop! 2.5 — play on the current page
Made by victorxva

If you already loaded this folder, open the extensions manager and click Reload on Slop!
Refresh any website that still has the old overlay open.
Version 2.5 uses the same permissions as 2.4.
For a fresh install, extract the ZIP, enable Developer mode, click Load unpacked,
and choose the Slop folder containing manifest.json.

Chrome   chrome://extensions
Brave    brave://extensions
Edge     edge://extensions

Pin Slop! and click it on a regular HTTP or HTTPS website. It runs in that tab.
Browser settings, the Chrome Web Store and other protected pages block extensions.

Click to throw. Hold and move the pointer for repeated throws.
1 switches to snowballs. 2 switches to tomatoes. C clears all marks.
Press R with the overlay focused to avoid starting a recording while typing on the page.
M toggles sound. H hides or restores the controls. Esc closes the overlay.
Hold Alt (Option on Mac) while browsing to let clicks reach the page.
Scroll to move down the page. A new page may need another click on the extension icon.

Freeze takes a local snapshot of the visible tab so you can adjust page quality,
dithering, noise and color. Click Go live to return to the moving page.
Settings also controls both projectile quality sliders and the option to record without splats.

Press R or click Record to capture the visible tab and Slop sound effects.
Live recording requires a supported HTTPS page. Use Freeze if it is unavailable.
During live recording, a floating window lets you select Snowball or Tomato
and stop the recording. Keep that window open or close it to use just the keys.
If floating windows are unavailable, press 1 for snowballs or 2 for tomatoes.
In Freeze mode the controls stay on the page. Neither set of controls is saved.
Click Stop or press R or Esc, then Save video. Switching tabs stops the recording.
Some sites block inline previews. The Save video button still works.
Save your clip before closing the preview. Closing it releases the video.
Recording automatically ends at about 192 MiB of encoded data to limit memory use.
This threshold is not a limit on total memory usage or the final file size.

Permissions
activeTab and scripting run the overlay on a page when you click the toolbar icon.
tabCapture enables live video when you start recording. No microphone or site audio is recorded.
The video includes visible page content. Check for private details before sharing.
The extension does not upload your screenshots or recordings.
The overlay shares a page with the site. Avoid recording sensitive information.
Use the release checksum and an independently trusted source checkout to verify your files.
An unpacked extension can be changed by software with write access to its folder.

Sound timing
Where WebCodecs is available, Slop! times the effects to the video frames and
mixes them locally on export. Older browsers and insecure pages may use the
browser's real-time recorder instead. Leave the tab open until saving finishes.

Third-party software
This extension bundles Mediabunny 1.66.8 by Vanilagy under the Mozilla Public
License 2.0. See Mediabunny-LICENSE.txt. The unmodified library source is at
https://registry.npmjs.org/mediabunny/-/mediabunny-1.66.8.tgz

Source and privacy notes
https://github.com/victxx/slop/tree/v2.5.0
No analytics or external servers are needed to play. Recordings can include
private details on your screen. Check the preview before sharing.
