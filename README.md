# Green Lantern Loader

An interactive Three.js loader: wake the power ring, charge it on the lantern while the oath is spoken, and get sworn in. Works with a mouse, touch screens and the keyboard, on desktop and mobile.

Live at **https://lanterncorps.vercel.app**. It is served as plain static files (see `vercel.json`); the packed audio in `assets/audio/packed/` is committed, so there is no build step. Every push to `main` deploys automatically through the Vercel GitHub integration.

## The experience

It opens on a film title card (the Enter ring fills as the models load), then **Enter** (with or without sound) fades the picture up in 2.39:1 letterbox, with chapter markers and a ring-power timecode along the bottom.

1. **Pick up the ring.** It lies dead at the bottom of the screen. The mouse pointer becomes a green glove: grab the ring (click it, or press and drag). On a phone, touch and drag it; it floats just above your finger so you can see it.
2. **Knock it against the side of the screen.** Edges glow to show where. A proper knock flashes light at the edge, the ring flickers awake and reports: "Ring power at two percent. Recharge required."
3. **Take it to the lantern.** As it nears the lens the ring turns its head toward it, then seats head-first in the lens while the camera swings round to a three-quarter view.
4. **Hold to charge.** As the charge climbs, the oath is spoken line by line and each line lands as a huge trailer title card, word by word, as it is said. Let go and the charge pauses (and slowly drains); the oath never repeats or talks over itself, and the ring will not finish until the whole oath has been said.
5. **Finale.** The ring says "Ring fully charged." Flash, shockwave, then the ending: *Welcome, Green Lantern of Sector 2814. Earth's guardian.*

Then the ring builds the landing page in front of you: blueprint lines draw across the frame, each part's outline is traced in green light and the part locks in solid, one after another ("Constructing 3 / 5"). The letterbox opens and the page scrolls: below the hero is **The emotional spectrum**, seven colours plus Life and Death. Select a ring to inspect its model and play its oath when available. **Recharge** (top right or at the bottom) takes you back to the start. The site is an unofficial fan tribute.

The hero is a construct stage. The lantern settles behind the title, and the ring builds constructs in the open frame: a drawing frame appears, each part's outline is traced in order, the parts fly in and lock onto their outlines ("Assembling 3 / 7"), then the finished construct flares, is named, holds until you replace it. The first one builds on its own; after that, press **Next construct**, select a design or tap the projection. Drag to rotate and use the zoom controls to inspect it. **Draw your own** projects up to 16 strokes as glowing tubes. The small percentage beside the ID shows simulated reserve during each projection.

If you hesitate, a ghost glove demonstrates the next move. Drop the ring and it falls and bounces; you can even throw it at the edge. Knock it again later for a quick power reading.

### Controls

| | Mouse | Touch | Keyboard |
|---|---|---|---|
| Pick up | Click the ring (or press and drag) | Touch and drag | Space |
| Move | Move the mouse | Drag | Arrow keys (Shift = faster) |
| Let go | Click again, or release a drag | Lift your finger | Space |
| Charge | Press and hold | Hold your finger down | Hold Space |
| Mute | Sound button | Sound button | M |

*Skip intro* jumps straight to charging. *Recharge* on the welcome page drops the ring at 2% for another go.

## Files

- `index.html`, `style.css`
- `script.js`: scene, stages, input, ring physics, charge, finale, welcome page
- `voice.js`: speech synthesis; picks the most natural English voice and reports each word as it is spoken
- `oath.js`: the spoken oath, queued line by line
- `constructs.js`: green-light constructs that assemble from parts on the welcome page
- `site.js`, `site.css`: the landing page the ring builds after the charge (construct assembly, scroll handoff, emotional spectrum)
- `audio.js`: plays the recordings in `assets/audio/`, with synthesised stand-ins for anything missing
- `AUDIO_PROMPTS.md`: exact prompts and file names for generating the voice-over (and optional sound effects)
- `hand.js`: the glove cursor and the ghost demonstration glove
- `assets/green_lantern.glb`, `assets/green-lantern-ring.glb`: the comic battery and ring, simplified to about 130k and 48k triangles and meshopt-compressed (0.6 MB together, down from 19 MB)
- `geometry.js`: area-weighted crease normals, so the simplified models shade cleanly
- `tools/pack_audio.py`, `tools/serve.py`: audio packer and local dev server

## Run locally

The page loads ES modules and 3D models, so serve the folder rather than opening `index.html` directly:

```bash
python tools/serve.py
```

then open http://127.0.0.1:8123. It is a plain static server that tells the browser never to cache, so edits always show up on reload (Python's own `http.server` lets the browser keep stale copies of the modules).

## Sound and voice

**Adding audio.** Drop files into `assets/audio/` and run `python tools/pack_audio.py` and commit the result: Vercel serves the packed files exactly as they are in the repo. It trims silence from WAV files, splits a single `vo_dialog.wav` export into the three ring lines, wraps each file as JSON in `assets/audio/packed/` and lists them in `assets/audio/manifest.json`. The page loads those, so download managers such as IDM never intercept the audio. See `AUDIO_PROMPTS.md` for making the voices free in Google AI Studio.

**The spectrum oaths.** Each ring's "Play oath" track is a Gemini TTS voice mixed over a Gemini instrumental score. `node tools/mix_oath.mjs <voice.wav> <score.mp3> <out.wav>` does the mix (in headless Chrome, so no ffmpeg is needed), and `python tools/oath_timing.py` times every word for the on-screen captions and writes `oath-captions.js`. The raw voices and scores live locally in `audio-src/` (not in git).

**The oath recording.** Put a full spoken oath at `assets/audio/oath_track.mp3`. Holding the ring on the lantern plays it, letting go pauses it, and the charge and the words on screen follow the recording. Word timing is set in `TRACK_CUES` at the top of `oath.js` (measured for the current take).

Without the track, the oath lines use `vo_oath_1`…`vo_oath_4` (or the browser's speech as a last resort). The ring's own lines (`vo_ring_low`, `vo_ring_full`, `vo_welcome`) play only from recordings; there is no robotic fallback. See `AUDIO_PROMPTS.md` for all file names and prompts. Missing sound effects use built-in synthesised stand-ins.

Clicking **Enter** unlocks sound in every browser, including iOS.

`prefers-reduced-motion` is respected: no camera sway, shake, grain or hard flash.

## Performance

The page watches its own frame rate and lowers or raises the render resolution to stay smooth. Phones and low-core machines also get cheaper metal shading, a single haze layer and fewer particles. `?debug` then `__lantern.quality` in the console shows the current render scale and fps.

## Tuning

Timing constants are at the top of `script.js`: `CHARGE_SECONDS`, `START_CHARGE`, `OATH_THRESHOLDS`, `KNOCK_SPEED`, `HINT_DELAY` and `FINISH_*`. The oath text and its emphasised words are at the top of `oath.js`; voice preferences are at the top of `voice.js`.

Open the page with `?debug` to get `window.__lantern` in the console (stage, charge, ring state; you can set `__lantern.charge` to fast-forward).

## Hosting

The site is hosted on Vercel at https://lanterncorps.vercel.app as plain static files (`vercel.json`, no build step). The Vercel GitHub integration deploys every push to `main`; `.vercelignore` keeps `tools/`, `audio-src/` and local files out of the upload.

## Ring gallery

The interactive viewer loads `assets/rings.glb` as the gallery comes into view. It shares the Willpower band, bezel and enamel across nine groups of raised emblems. Blender portraits in `assets/rings/` are used for the fallback, quiz and ID cards. The original interactive loader still uses the two GLB models. Select a ring with a click, tap, Left/Right, Home or End. Stop playback with the same button, by switching tabs, muting sound or recharging.

Willpower replays the existing `oath_track.mp3`. To enable more oaths, put recordings in `assets/audio/` using these names:

- `ring_rage.mp3`, `ring_avarice.mp3`, `ring_fear.mp3`
- `ring_hope.mp3`, `ring_compassion.mp3`, `ring_love.mp3`
- `ring_life.mp3`, `ring_death.mp3`

Run `python tools/pack_audio.py` and commit `assets/audio/packed/` and `manifest.json`; Vercel serves them as committed. The gallery loads these extra recordings on demand. A tab shows “Loading…” until its recording is ready.

## Beyond the loader

- The gallery has a shared 3D viewer with independent charge levels, turn controls and a colour-matched battery for each ring. The charge simulation is independent of oath playback.
- Save ID and Save result generate 1440 by 900 PNGs locally. Compatible browsers can also share the result using the system share sheet.
- The six-question quiz gives three points to the primary ring and one to a secondary ring per choice. The most recently credited tied ring wins. It is a fan activity, not a psychological assessment.
- Beyond Earth projects a rotating set of seven worlds onto a canvas. The positions are illustrative. Drag horizontally, select a world or use Overview to reset the view.
- Open the archive entries to read short stories about the Corps. Recharge restarts the experience.

The landing interactions are in `corps.js`, the ring simulator in `viewer.js`, the star chart and archives in `worlds.js`, the Lanterns of Earth roll call in `roster.js`, and responsive styles in `corps.css`.

## Credits

An unofficial fan tribute; Green Lantern and related names are trademarks of DC. See [CREDITS.md](CREDITS.md) for who and what made the voices, music and code.
