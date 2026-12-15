# Audio pack: prompts and file spec

Put the files in `assets/audio/` with exactly these names (`.wav` or `.mp3`), then push (or run `python tools/pack_audio.py` to try them locally). Anything missing falls back to a built-in stand-in, so files can be added one at a time.

The packer trims silence from WAV files automatically, so exports from Google AI Studio can go in as they are.

## The ring's voice (recorded)

The ring speaks three lines in the loader. They were generated in **Google AI Studio → Generate speech → Create new dialog** with **Gemini 3.8 Flash TTS**, voice **Kira** (cool and confident), one block per line, then trimmed and encoded to MP3:

| File | Style (free text) | Line |
|---|---|---|
| `vo_ring_low` | Cool, precise AI status report from an alien power ring. Calm with a little concern underneath, short pause between the sentences. | Ring power at two percent... Recharge required. |
| `vo_ring_full` | Cool, precise AI voice of an alien power ring. Clear and assured with a hint of quiet pride, a held beat after the first word. | Ring... fully charged. |
| `vo_welcome` | Cool AI voice of an alien power ring, now warm, ceremonial and unhurried. A small pause before Earth's guardian. | Welcome, Green Lantern of Sector twenty-eight fourteen... Earth's guardian. |

The raw exports live in `audio-src/voice/` (not in git). To replace a line, save a new `.wav` or `.mp3` with the same name in `assets/audio/` and run `python tools/pack_audio.py`; WAVs are trimmed automatically. A single dialog export saved as `assets/audio/vo_dialog.wav` is split into the three lines in the order above.

The Willpower oath itself is the full recording `oath_track.mp3`; the loader follows it word by word. The other eight oaths (`ring_*.mp3`) are described in the README.

## Sound effects (optional)

The loader already has built-in sound for all of these; a file only replaces it.

Written for ElevenLabs Sound Effects (set the duration), but any generator works. Add "no music".

| File | Length | Prompt |
|---|---|---|
| `sfx_pickup` | 0.6 s | Heavy metal ring lifted off a stone floor, brief soft scrape, then a faint low energy hum swells and fades. Close-up cinematic foley. |
| `sfx_knock_1`, `sfx_knock_2`, `sfx_knock_3` | 0.8 s | Heavy metal ring knocked hard against thick glass: sharp bright metallic clink with a short ring-out and a subtle low thud. Close, dry foley. (3 variations) |
| `sfx_drop` | 1.2 s | Metal ring dropped onto polished stone: two small bounces, then a short roll to a stop. Close foley. |
| `sfx_power_on` | 2.0 s | Alien power ring flickering to life: crackling electric sparks, a rising sci-fi energy charge and a soft bass swell, settling into a stable low hum. Cinematic. |
| `sfx_swish` | 0.5 s | Fast airy whoosh of a small object swung through the air. Cinematic. |
| `sfx_lock` | 1.2 s | Ring head sliding into a glass lens socket and locking: smooth seat, solid magnetic clunk, deep resonant energy thrum. Sci-fi, cinematic. |
| `sfx_release` | 1.0 s | Energy powering down: descending sci-fi hum fading out. Soft. |
| `sfx_oath_hit` | 3.0 s | Cinematic trailer hit: short reverse swell into a deep sub boom with a dark, smooth tail. |
| `sfx_riser` | 2.0 s exactly | Cinematic energy riser building intensity: rising synth pitch and swelling noise, ending abruptly at the peak. |
| `sfx_impact` | 5.0 s | Massive cinematic impact: deep sub boom, bright energy burst, long shimmering tail that decays. Trailer style. |
| `sfx_construct` | 0.8 s | Glowing energy construct materialising: quick bright shimmer sweep and a soft whoomp. |
| `sfx_ui` | 0.25 s | Subtle, soft glassy futuristic UI blip. |

## Loops

| File | Length | Prompt |
|---|---|---|
| `loop_ambience` | 30 s, seamless | Dark cosmic ambience: low sub drone, distant airy wind, faint shimmering high tones. No melody, no rhythm. Seamless loop. |
| `loop_charge` | 8 s, seamless | Deep pulsing green-energy hum, sci-fi power core charging, steady with subtle shimmer, no rhythm changes. Seamless loop. (Pitch rises with the charge in code.) |
| `loop_music` (optional) | 60 s, seamless | Dark heroic cinematic underscore: slow low strings and soft brass swells, hopeful but restrained, ~70 BPM. No percussion, no melody peaks. Seamless loop. Plays quietly; ducks under the voice. |
