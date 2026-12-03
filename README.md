# GrooveLab Studio

Personal instrumental and MIDI studio. Milestone 1 is a local Concept C shell: four color-coded lanes, a piano roll, a computer keyboard, and an AI backing drawer. Playback, loop, mute, solo, gain, and WAV bounce run in the browser with Tone.js. No account, credits, or public feed.

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (http://localhost:5173). The studio is laid out for a 1440×960 desktop. From 1024–1279 the composer drawer becomes an overlay. Below 1024 is outside this milestone.

```bash
npm test
npm run typecheck
npm run build
```

## Keyboard

| Key | Action |
| --- | --- |
| Space | Play / pause |
| R | Record into the selected MIDI clip while the transport is running |
| L | Toggle the arrangement loop |
| M | Mute the selected lane |
| S | Play D when Computer Piano is on. Shift+S solos the selected lane. S solos when Computer Piano is off. |
| Tab | Flip Take A / B when focus is in the transport bar, the timeline, or a take card |
| A–K, plus W E T Y U | Computer piano (Z / X change octave) |
| Arrows | Nudge the selected clip or notes. Shift+arrows resize. |
| Delete / Backspace | Delete selected piano-roll notes |
| Cmd/Ctrl+Enter | Generate two backing takes |
| Cmd/Ctrl+E | Bounce the active export length |
| Escape | Close the composer overlay below 1280px |

Letter shortcuts stay out of text fields. Cmd/Ctrl+Enter and Cmd/Ctrl+E still work from the prompt.

## What is playing

Tone.Transport is the clock. The first Play, piano key, or export starts the audio context. Four lanes are audible:

- Drums · 909 — kick, snare, and hats from the clip names (intro vs drop).
- Sub Bass — root notes of the Am7 · Dm7 · Fmaj7 · Em7 loop.
- MIDI Chords · Rhodes — the notes in the piano roll, also previewed from the roll and the computer keys.
- AI Backing — Take A is a pad, Take B is an eighth-note pluck. Tab flips the audible take.

Mute and solo are applied on the lane channels. Any solo isolates those lanes; a muted lane stays silent even if it is soloed. Preview keys follow the MIDI lane.

## Export

The amber export control and the status strip share one length: 15s, 30s, 60s, or Full.

- 15s / 30s / 60s repeat the active loop until that duration, then download a 44.1 kHz 16-bit stereo WAV rendered with `Tone.Offline`.
- Full renders the 16-bar arrangement from bar 1.

The status strip labels the file 44.1 kHz · 16-bit. The master readout stays at the limiter target, −6.2 dB.

## AI backing

Vibe presets write BPM, key, and the groove prompt. They do not generate by themselves. Generate asks the selected provider for two takes. The default provider is a local mock so the studio works with no keys. Stable Audio 3.0, Mureka, and ACE-Step are adapter stubs: they fail closed until a server holds the key. The browser never reads those secrets, and the client bundle must not see a `VITE_` copy.

Copy `.env.example` when you add a server later:

```
STABILITY_API_KEY=
MUREKA_API_KEY=
FAL_KEY=
```

## Browser notes

Computer keys work everywhere Tone.js can start. Web MIDI is requested only when you click the Computer Keys pill, and only in browsers that expose `requestMIDIAccess` (Chromium and Firefox). Safari keeps the on-screen and computer-key piano. `Tone.Offline` WAV bounce is verified in Chromium; iOS Safari offline rendering is not part of this milestone.

## Layout

The shell is the locked Concept C grid: 52px transport, arrangement, resizable piano roll, 40px status, and a 325px composer. Bar width is the lane canvas width divided by 17, so the grid stays aligned as the drawer opens and the window changes. The playhead is white on every lane. Unselected MIDI clip headers use dark on-accent text on the cyan solid, not white on the darker header cyan.
