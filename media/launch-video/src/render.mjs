// node render.mjs stills 1.5 6 ...   -> stills/t-<time>.png
// node render.mjs video              -> video-silent.mp4 (frame 0 = poster frame)
import puppeteer from "puppeteer-core";
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";

const TL = new Function("window", readFileSync("timeline.js", "utf8") + ";return window.TL")({});
const browser = await puppeteer.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  args: ["--allow-file-access-from-files", "--force-color-profile=srgb", "--hide-scrollbars"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1080, deviceScaleFactor: 1 });
await page.goto("file://" + process.cwd() + "/scene.html", { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);

const frameAt = async (t) => {
  await page.evaluate((t) => window.render(t), t);
  return page.screenshot({ type: "png" });
};

const [mode, ...times] = process.argv.slice(2);
if (mode === "stills") {
  mkdirSync("stills", { recursive: true });
  for (const t of times) await page.evaluate((t) => window.render(t), Number(t)), await page.screenshot({ path: `stills/t-${t}.png` });
} else {
  const ff = spawn("ffmpeg", ["-y", "-f", "image2pipe", "-framerate", String(TL.fps), "-i", "-",
    "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "video-silent.mp4"],
    { stdio: ["pipe", "inherit", "inherit"] });
  const total = Math.round(TL.duration * TL.fps);
  for (let f = 0; f < total; f++) {
    // frame 0 is the poster so every platform's thumbnail shows a settled frame
    const buf = await frameAt(f === 0 ? TL.poster : f / TL.fps);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
    if (f % 90 === 0) process.stderr.write(`frame ${f}/${total}\n`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on("close", r));
}
await browser.close();
