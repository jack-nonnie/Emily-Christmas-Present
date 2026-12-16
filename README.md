# 🐻🎄 Bartholomew's Advent Calendar

A Christmas advent calendar with one Bartholomew the Bear video behind each of 25 doors.
Each door unlocks at **midnight US Eastern time** on its day in December 2026 and stays open after that.

It's a plain static website: no build step, no server, no database. Cloudflare hosts it for free as a Worker with static assets.

## What's where

| File | What it is |
| --- | --- |
| `public/config.js` | **The file you edit.** Each day's title, description and video name. |
| `public/videos/` | The videos (`<name>.mp4`). Each must be under 25 MB. |
| `public/posters/` | One still picture per video (`<name>.jpg`), shown behind the door and before the video plays. |
| `tools/prepare-video.sh` | Gets a new video ready: converts it and makes its poster. |
| `public/index.html`, `styles.css`, `app.js` | The website itself. |
| `public/assets/bartholomew.jpg` | The portrait in the header. |
| `wrangler.jsonc` | Tells Cloudflare to publish only the `public/` folder. |

## Adding the remaining videos (days 19–25)

1. Install ffmpeg once: `brew install ffmpeg`
2. Run the helper on each new video:
   ```bash
   tools/prepare-video.sh ~/Downloads/bartholomew_sledding_day.mp4
   ```
   That writes `public/videos/bartholomew_sledding_day.mp4` and `public/posters/bartholomew_sledding_day.jpg`.
   If the poster frame looks odd, pick another second: `tools/prepare-video.sh file.mp4 3`
3. In `public/config.js`, fill in that day:
   ```js
   { day: 19, title: "Sledding Day",
     description: "Whee! Bartholomew zooms down the biggest hill in town.",
     video: "bartholomew_sledding_day" },
   ```
4. Commit and push. Cloudflare redeploys by itself.

> **Why the helper?** The original exports used a "4:4:4" colour format that iPhones, Safari and most
> browsers can't play. The helper converts videos to standard web-friendly H.264. Videos copied in
> without it may show a black box.

Until a day has a video, its door says "Bartholomew is still filming this one 🎬".

## Preview locally

```bash
python3 -m http.server 8000 --directory public
```

Open http://localhost:8000. To pretend it's another day, add `?date=2026-12-24` to the URL.
Opened doors are remembered in the browser. To reset them, clear the site data or use a private window.

## Deploy to Cloudflare (free)

The site is a Cloudflare **Worker** connected to this GitHub repo:

- Production branch: `main`
- Build command: *(none)*
- Deploy command: `npx wrangler deploy`. It reads `wrangler.jsonc` and uploads the `public/` folder.

Every push to `main` should build and deploy in about a minute. Check **Workers & Pages → emily-christmas-present → Deployments**.
If a push doesn't show up there, go to the **Builds** tab and start a build by hand.

## Good to know

- The locks run in the browser. Someone who changes their device clock or digs through the page source
  could peek early. That's fine for a gift, but it isn't a vault.
- The 🔔 button plays a soft Jingle Bells loop (public domain, generated in the browser). It's off by default
  and pauses while a video plays.
- Day 25 is the big golden door. Opening it sets off a confetti burst.

---
Questions? Ask Bartholomew. 🐻
