# Slop! extension review · 2.5.0

This is a source review and a set of local tests for the unpacked Chromium extension. The review covers the manifest, service worker, overlay, recorder, pinned npm dependencies and ZIP build. It does not certify the browser, dependencies, publisher accounts, hosting platform or a user's installed copy. No independent penetration test was performed.

## What changed

| Finding in 2.4 | Change in 2.5 | Verification |
| --- | --- | --- |
| The worker checked the tab but did not bind every capture to an active document and a pending operation. | Validate message shapes, extension ID, origin, top frame, document lifecycle and the exact document ID. Check the visible isolated overlay and active tab before and after each capture request. Limit live capture to HTTPS. | Five worker tests cover toolbar scope, invalid input, cancellation, navigation, tab changes and valid requests. |
| Changing tabs during startup or the short wait for a final impact could leave a capture pending. | Cancel startup when hidden, bypass the wait on a tab switch, and release tracks when the overlay is removed. Require a trusted action and Slop focus for the recording shortcut. | Chrome tests exercised cancellation, switching tabs after Stop, and typing in a page input. |
| Preview URLs, decoded sprite sheets and filter buffers outlived their immediate use. | Revoke the local URL and remove both media links on preview close. Close source bitmaps after slicing. Release filter buffers on return to live mode. | Chrome tests checked the preview links after close and exported live and frozen clips. |
| A long recording could accumulate encoded video until the tab ran out of memory. | Finish at approximately 192 MiB of encoded video packets, or encoded chunks in the fallback recorder. Save the clip before closing the preview. | A temporary build with a 40 KiB threshold stopped automatically and produced a downloadable clip. |
| The ZIP and checksum could both be regenerated from a changed source tree without an independent comparison. | Check a separately committed digest, manifest allowlist, local-only extension page policy, bundle rebuild and archive contents. Reject extra files and symbolic links in the unpacked folder check. | The checker rejected an appended byte, a changed source copy and an extra file. The checks run with Python optimization enabled too. |

The extension still requires only activeTab, scripting and tabCapture. It has no persistent site access, web-accessible resources, external message listener, analytics or remote code loader. The only explicit worker fetch reads one of four packaged images from its own extension origin. The overlay still needs access to layout and scroll information while active.

The review followed [Chrome’s extension security guidance](https://developer.chrome.com/docs/extensions/develop/security-privacy/stay-secure), including isolated execution and minimal permissions. The [extension page policy](https://developer.chrome.com/docs/extensions/reference/manifest/content-security-policy) restricts the extension worker. Web pages retain their own policies.

## Limits and precautions

- A website controls the document under the overlay. It can change visible content, interfere with controls or block an inline preview. A closed shadow root is a UI boundary, not a security guarantee. Avoid sensitive tabs. Review a saved video before sharing it.
- Tab capture can include any visible information in that tab. The extension requests no microphone, camera or page audio. Local media processing does not prevent other software on the device from accessing files.
- The recording threshold is approximate. Encoded audio, the export buffer, the final file and browser allocations can use additional memory. A tab or browser crash can lose an unsaved take.
- An unpacked extension is editable. Check the ZIP and the installed directory against a trusted copy of the matching release. Recheck after changes. Keep the folder out of shared or untrusted writable locations. A checksum distributed by the same compromised account as an archive cannot independently establish authenticity.
- Protect publisher accounts with strong multi-factor authentication. Review release diffs and record the release digest somewhere independent. This review did not change account or repository settings.

## Reproduce the checks

Use a trusted checkout of the exact release. See the [download verification instructions](README.md#check-the-download). The commands below rebuild the readable encoder from pinned dependencies, run the worker tests and verify the distribution.

```sh
npm ci --ignore-scripts
npm audit
npm audit signatures
npm run build
npm test
python3 -O scripts/package.py --verify
```

At review time npm reported zero known advisories for the lockfile. Registry signatures verified for five installed packages and attestations for three. This result is time-specific and platform-dependent.

## Performance sample

Chrome for Testing on macOS, 1280 × 720, fresh temporary profiles, local static page. After 16 alternating hits settled, the test held the tomato throw for about three seconds. Chrome's Performance metrics provided cumulative script time and elapsed time. Each version ran three times. Median script time fell from 134 to 72 ms per second, about 46% in this scenario. The page reported 120 animation callbacks per second in both versions. These are local results, not estimates of total CPU, GPU or battery use.

| Version | Script time in ms per second | Click to ready badge in ms |
| --- | --- | --- |
| 2.4.0 | 134, 172, 119 | 138, 124, 78 |
| 2.5.0 development build | 72, 65, 85 | 72, 94, 76 |

The overlay now loads its bundled video encoder only when recording is requested. It caches settled marks, invalidates the cache on scroll, resizing and quality changes, and skips off-screen marks. Live capture no longer forces an idle overlay redraw on every display refresh.
