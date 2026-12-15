// Mix a spoken oath over its score, the way the Willpower track is made.
//
//   node tools/mix_oath.mjs <voice.wav> <music.(mp3|wav|m4a)> <out.wav> [options]
//
// Options (seconds or dB):
//   --lead 1.6     music plays alone before the voice comes in
//   --tail 2.8     music carries on after the voice, then fades
//   --bed -12      music loudness under the voice, in dB relative to the voice
//   --open -4      music loudness in the lead-in and tail, relative to the voice
//   --offset 0     start this far into the music file
//
// Decoding and mixing run in headless Chrome (Web Audio), so mp3 and m4a
// work without ffmpeg. The music ducks under the voice by following the
// voice's own loudness, so it swells in the gaps between lines.

import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [voicePath, musicPath, outPath, ...rest] = process.argv.slice(2);
if (!outPath) {
  console.error("usage: node tools/mix_oath.mjs <voice.wav> <music> <out.wav> [--lead s] [--tail s] [--bed dB] [--open dB] [--offset s]");
  process.exit(1);
}

const opts = { lead: 1.6, tail: 2.8, bed: -12, open: -4, offset: 0 };
for (let i = 0; i < rest.length; i += 2) opts[rest[i].replace(/^--/, "")] = Number(rest[i + 1]);

const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const profile = mkdtempSync(join(tmpdir(), "mixoath-"));
const port = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${port}`, "--no-first-run",
  "--no-default-browser-check", `--user-data-dir=${profile}`, "about:blank"
]);

const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws;
for (let i = 0; i < 120 && !ws; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    const page = list.find(t => t.type === "page");
    if (page) ws = new WebSocket(page.webSocketDebuggerUrl);
  } catch {}
  if (!ws) await sleep(250);
}
await new Promise(r => ws.addEventListener("open", r));

let id = 0;
const pending = new Map();
ws.addEventListener("message", e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  }
});
const send = (method, params = {}) =>
  new Promise(r => {
    const i = ++id;
    pending.set(i, r);
    ws.send(JSON.stringify({ id: i, method, params }));
  });

const voice = readFileSync(voicePath).toString("base64");
const music = readFileSync(musicPath).toString("base64");

const script = `(async () => {
  const opts = ${JSON.stringify(opts)};
  const bytes = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer;
  const rate = 48000;
  const probe = new OfflineAudioContext(2, 1, rate);
  const voice = await probe.decodeAudioData(bytes(${JSON.stringify(voice)}));
  const music = await probe.decodeAudioData(bytes(${JSON.stringify(music)}));

  const total = opts.lead + voice.duration + opts.tail;
  const ctx = new OfflineAudioContext(2, Math.ceil(total * rate), rate);
  const db = v => Math.pow(10, v / 20);

  // Voice loudness envelope (50 ms windows) drives the duck.
  const vd = voice.getChannelData(0);
  const win = Math.round(voice.sampleRate * 0.05);
  const env = [];
  let peak = 0;
  for (let i = 0; i < vd.length; i += win) {
    let s = 0;
    for (let j = i; j < Math.min(i + win, vd.length); j++) s += vd[j] * vd[j];
    const r = Math.sqrt(s / win);
    env.push(r);
    peak = Math.max(peak, r);
  }

  const m = ctx.createBufferSource();
  m.buffer = music;
  const mg = ctx.createGain();
  m.connect(mg);
  mg.connect(ctx.destination);

  // Loudness of the voice while speaking, and of the stretch of music used.
  let vs = 0, vn = 0;
  for (const r of env) if (r > peak * 0.12) { vs += r * r; vn++; }
  const voiceRms = Math.sqrt(vs / Math.max(1, vn));
  const md = music.getChannelData(0);
  const from = Math.floor(opts.offset * music.sampleRate);
  const to = Math.min(md.length, from + Math.floor(total * music.sampleRate));
  let ms = 0;
  for (let i = from; i < to; i++) ms += md[i] * md[i];
  const musicRms = Math.sqrt(ms / Math.max(1, to - from));
  const match = voiceRms / Math.max(1e-6, musicRms);

  const g = mg.gain;
  const open = match * db(opts.open);
  const bed = match * db(opts.bed);
  g.setValueAtTime(0, 0);
  g.linearRampToValueAtTime(open, 0.6);
  g.setValueAtTime(open, Math.max(0.6, opts.lead - 0.35));
  // While the voice speaks: low under words, lifting a little in pauses.
  for (let k = 0; k < env.length; k++) {
    const t = opts.lead + k * 0.05;
    const speaking = env[k] > peak * 0.12;
    g.linearRampToValueAtTime(speaking ? bed : Math.min(open, bed * 2), t + 0.05);
  }
  const vEnd = opts.lead + voice.duration;
  g.linearRampToValueAtTime(open, vEnd + 0.4);
  g.setValueAtTime(open, Math.max(vEnd + 0.4, total - 1.8));
  g.linearRampToValueAtTime(0, total);
  m.start(0, opts.offset);

  const v = ctx.createBufferSource();
  v.buffer = voice;
  v.connect(ctx.destination);
  v.start(opts.lead);

  const out = await ctx.startRendering();

  // Normalise to -1 dBFS and encode 16-bit stereo WAV.
  const L = out.getChannelData(0), R = out.getChannelData(1);
  let max = 0;
  for (let i = 0; i < L.length; i++) max = Math.max(max, Math.abs(L[i]), Math.abs(R[i]));
  const gain = max > 0 ? db(-1) / max : 1;
  const n = L.length;
  const buf = new ArrayBuffer(44 + n * 4);
  const dv = new DataView(buf);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  str(0, "RIFF"); dv.setUint32(4, 36 + n * 4, true); str(8, "WAVE");
  str(12, "fmt "); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true);
  dv.setUint32(24, rate, true); dv.setUint32(28, rate * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true);
  str(36, "data"); dv.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) {
    dv.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i] * gain)) * 32767, true);
    dv.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i] * gain)) * 32767, true);
  }
  let bin = "";
  const u8 = new Uint8Array(buf);
  for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return { wav: btoa(bin), seconds: total, voice: voice.duration, music: music.duration, match: 20 * Math.log10(match) };
})()`;

const r = await send("Runtime.evaluate", { expression: script, awaitPromise: true, returnByValue: true });
const value = r.result?.result?.value;
ws.close();
chrome.kill();
if (!value) {
  console.error(r.result?.exceptionDetails?.exception?.description || JSON.stringify(r));
  process.exit(1);
}
writeFileSync(outPath, Buffer.from(value.wav, "base64"));
console.log(`${outPath}: ${value.seconds.toFixed(1)} s (voice ${value.voice.toFixed(1)} s, music ${value.music.toFixed(1)} s, music trimmed ${value.match.toFixed(1)} dB to match the voice)`);
process.exit(0);
