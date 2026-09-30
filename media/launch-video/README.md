# Launch video

`brag.mp4` (1080×1080, 32s) with `brag.jpg` as its thumbnail, `share-copy.txt` for the post, and `brag-plan.md` as the storyboard. The docs site embeds a copy at `website/videos/aip-explainer.mp4`.

To re-render (needs Google Chrome and ffmpeg):

```sh
cd src && npm install
node audio.mjs                      # soundtrack.wav
node render.mjs stills 5 12 23.2    # spot-check frames into stills/
node render.mjs video               # video-silent.mp4
ffmpeg -i video-silent.mp4 -i soundtrack.wav -c:v copy -af loudnorm=I=-14:TP=-1:LRA=7 -c:a aac -b:a 192k -shortest -movflags +faststart ../brag.mp4
```

`timeline.js` holds the timings shared by the visuals (`scene.html`) and the music (`audio.mjs`).
