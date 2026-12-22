<div align="center">

<img src="docs/banner-en.png" alt="Kick VOD Resumer: pick up every Kick VOD where you left off. The popup lists VODs by streamer with progress bars." width="100%">

# Kick VOD Resumer

**A browser extension that remembers your position in Kick VODs and resumes them where you left off.**

English | [Türkçe](README.tr.md)

### [Download the latest version](https://github.com/sifirbiryahya/kick-vod-resumer/releases/latest/download/kick-vod-resumer.zip)

</div>

> **Unofficial project.** This extension is not made by, affiliated with, or endorsed by Kick. "Kick" and its logo belong to their respective owners. It is a free, non-commercial, fan-made tool.

## What it does

- Saves your position while you watch a past stream on kick.com, about every 5 seconds.
- Takes you back to that point when you open the VOD again, even if the tab or the browser closed unexpectedly.
- Lists your VODs by streamer, with cover, progress bar and search.
- Shows a progress bar on VOD thumbnails on Kick.
- Removes VODs you have not watched for 30 days, so the list stays short.
- Works in English and Turkish. It follows your browser language.

<img src="docs/in-use-en.png" alt="A VOD resumed at 2:24:00 with a notice that offers to start over. Thumbnails on the right show progress bars." width="100%">

*Opening a VOD again: it jumps to 2:24:00 and offers to start over. The green bars on the thumbnails show how far you got. The streamers and VODs in the pictures are made up, and the page is a simple mock-up, not Kick's design.*

## Türkçe

Kick'te geçmiş yayınları (VOD) kaldığın yerden izlemeni sağlayan tarayıcı eklentisi. İzlerken dakikanı kaydeder, VOD'u tekrar açınca oradan devam eder. Eklenti Türkçedir. Kick'e ait değildir, resmî değildir.

**[Türkçe kurulum ve anlatım](README.tr.md)**

## Install

The extension is not in the Chrome Web Store, so you add it by hand. It takes about a minute.

1. [Download the zip](https://github.com/sifirbiryahya/kick-vod-resumer/releases/latest/download/kick-vod-resumer.zip) and extract it to a folder you will keep. The browser runs the extension from that folder, so do not delete it.
2. Open `chrome://extensions` in your browser.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the extracted `kick-vod-resumer` folder, the one that contains `manifest.json`.
5. Refresh any Kick tabs that are already open.

To keep it visible, click the puzzle icon in the toolbar and pin **Kick VOD Resumer**.

It is made for Chrome. Other Chromium browsers such as Edge, Brave and Opera should work too, but have not been tested. Firefox is not supported.

## Use

Watch a VOD on Kick as usual. There is nothing to press. To continue later, open the same VOD on Kick or pick it from the extension's popup.

## Update

1. Download the new zip and replace the files in the **same folder**.
2. Click the reload button (↻) on the extension's card in `chrome://extensions`.
3. Refresh your open Kick tabs.

Do not remove the extension to update it. Removing it deletes your saved positions.

## Privacy

- Your watch history stays in your browser. There is no account, analytics or developer server.
- The extension only contacts kick.com, to get stream dates, covers and streamer avatars.

| Permission | Why |
|---|---|
| `storage`, `unlimitedStorage` | Keep positions and covers on your computer |
| `alarms` | Clean up old records |
| Access to `kick.com` | Read and set the player position |

## Problems

If Kick changes its site, something may stop working. [Open an issue](https://github.com/sifirbiryahya/kick-vod-resumer/issues) and say what you did, what happened, and which browser you use.

## License

[PolyForm Noncommercial 1.0.0](LICENSE.md). You may use, change and share the extension for free, for noncommercial purposes. Selling it or using it commercially is not allowed.

The license covers this project's own code. It does not cover Kick's name or logo.

## Credits

The popup uses the [Inter](https://github.com/rsms/inter) typeface, under the [SIL Open Font License](yazi/LISANS.txt).
