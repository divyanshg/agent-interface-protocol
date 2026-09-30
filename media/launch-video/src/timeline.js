// Shared by scene.html (visuals) and audio.mjs (typing ticks, chimes) so sound stays in sync.
window.TL = {
  duration: 32,
  fps: 30,
  scenes: [0, 3.6, 9.4, 14.6, 20.2, 26.6, 29.1, 32], // scene starts (29.1 = final wordmark)
  typing: [
    { id: "t-prompt", start: 9.9, dur: 1.3, text: "Approve Carol's request on the control panel" },
  ],
  agent: { lines: [11.6, 15.1, 20.8, 23.4], results: [12.3, 16.4] }, // a1..a4 appear; a1r, a2r resolve
  approveAt: 23.1,
  poster: 25.4,
};
