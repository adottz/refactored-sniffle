# Reading a Pikkit screen recording in the chat

For when the owner drops a recording of their settled bets into the chat. (The NBA app does this by itself: More, "You vs the app".
This is the slower, more exact way.) Worked on four real recordings, Dec 22, 2026.

**This repo is public. Work in a scratch folder outside it, and never commit frames, results, or anything about the bets.**

Needs `pip install opencv-python-headless rapidocr-onnxruntime` and ffmpeg. In an empty scratch folder, with T = this folder:

1. `ffprobe` the video, look at a few frames. The numbers in `common.py` fit Pikkit's dark screen at 588 px wide (list between
   rows 228 and 1125). Another phone or theme: change them first.
2. `mkdir a && ffmpeg -i <video> -vf fps=20 -q:v 2 a/%05d.jpg` (12 fps loses the track on a fast flick; 20 held).
3. `python3 $T/stitch.py a` follows the scroll and writes `a.json` (frame -> height in the list). It prints "weak" matches and gaps
   (the owner opened a bet, or left the list). Where it lost the track, cut the recording into parts:
   `python3 $T/stitch.py a --part a1 243 1815`.
4. `python3 $T/strip.py a1` joins the frames into one long picture, `a1.png`.
5. `python3 $T/check.py a1` looks for every frame's rows in the strip. Heights it lists are misplaced or missing: read those spots by
   eye from the frames. **Do not skip this**: every wrong bet so far came from a track slip it shows.
6. `python3 $T/read.py a1 a2 ...` (OCR, about 4 minutes for 1,500 frames of list) writes `ocr.json`.
7. `python3 $T/bets.py a1 a2 ... --year 2026` writes `bets.json` and prints what to check by eye: a bet with no amount, a leg count that
   doesn't match the title, a won or lost that disagrees with the player's number, dates out of order.
8. Fix what it lists by looking at the pictures. Then check the total of each day against Pikkit's own calendar: it has to match to the
   penny, or bets are missing. A won/lost border that disagrees with the number on a single usually means it was cashed out early.
9. `python3 $T/bets.py --docs <name>` writes `load0.json`, `load1.json`... (100 bets each) in the shape of the NBA app's private `bets`
   collection. Load them with the artifact db tools (`db_write`), doc ids `<name>-0`, `<name>-1`. **Odds only: stakes and payouts never go in.**
   Skip dates already loaded (`db_list`, collection `bets`).
