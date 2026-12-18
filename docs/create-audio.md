# How to add sound effects and voices

Decide what starts the sound and what should stop it. A knock ends on its own. A running tap follows a valve. A spoken line follows the dialogue.

```mermaid
flowchart TD
  A[What should the player hear?] --> B{Speech?}
  B -->|No| C{Does it keep going?}
  C -->|No| D[Trigger one short sound]
  C -->|Yes| E[Loop and fade with the action]
  B -->|Yes| F[Write the words and direction]
  F --> G[Record or generate approved takes]
  G --> H[Listen and time the lips]
  D --> I[Check in the game]
  E --> I
  H --> I
```

## Sound effects

For a knock, follow [engine/voice.ts](../engine/voice.ts). Call `wake()` from a tap or key press so the browser can start audio. Trigger `knock(pitch, delay)` once on impact. Pitch is in hertz and delay is in seconds. Keep it separate from the playing voice so a knock cannot cut off a sentence.

For a continuous sound, see the [airliner](../components/aircraft/airliner/pass.ts). It creates noise in the browser, filters it and changes volume and stereo position as the aircraft passes. For a tap, you could fade a water loop with flow and play a short click when the handle turns. Stop the loop when the scene closes. Avoid starting a new sound every frame.

Use a recording you have permission to ship when a synthesized sound feels wrong. Keep the original outside the public build. There is no general sound-effect generator in this project.

## Spoken dialogue

1. Start with [the prologue](../game/stories/prologue/lines.json). Set the speaker in `by`, the direction in `expression` and the words in `yue`, `en` and `tl`. Keep acting directions out of subtitles. [scripts_for_voice.py](../tools/voices/scripts_for_voice.py) reads chapter lines or an observation file per object.
2. Record an approved voice or use [Fish Audio](../tools/voices/README.md). The script sends the line and, for some speakers, a reference recording to an external service. Check permission and cost first. Keep `APIKEY_FISH_AUDIO` in the environment.
3. Generate one take first. The name uses the scene's `with` value, the line number starting at zero and the language. This example makes the first English take for the keeper scene.

```sh
python tools/voices/fish.py game/stories/prologue .local/voice-prologue keeper-0-en
```

Listen before copying the approved MP3 into the story's `voices/` folder. The script uses ffmpeg for loudness and caches takes in the work folder. Prefer one work folder per story.

4. Check that all expected recordings exist. Run the timing tool for spoken lines. Its [dependencies](../tools/voices/record.py) include a CUDA GPU. Missing English or Cantonese takes can trigger fallback synthesis. Missing Tagalog takes stop the run unless you select local synthesis with `--local-tagalog`. Use `--languages en yue` to time just those languages.

```sh
python tools/voices/record.py game/stories/prologue .local/voice-prologue
```

5. Review `voices/timing.json`. The [story loader](../game/stories/prologue/index.ts) pairs each recording with its cues. The audio clock drives [mouth shapes](../components/characters/people/mouth.ts) and the direction drives [expressions](../components/characters/people/expression.ts). Inner thoughts need no lip animation.

Check all three languages. Listen for pronunciation and volume changes. Watch the lips meet on M, B and P. Skip a line midway, restart the conversation and try voices off. Subtitles should still make sense.

## Give someone a conversation

Use [neighbours](../game/stories/neighbours/lines.json) as a template. The first line plays once when Mei pauses within 1.9 metres. Click the person or press T for the exchange. Escape ends it. Register the speaker in [explore.ts](../apps/explore.ts). Keep story actions available.

The [gesture player](../components/characters/people/speech-gesture.ts) adds a short head and upper-body movement when someone speaks. Between lines, each person plays the same clips more slowly and at reduced strength. Walking, hand placement and work still use the game rigs. To rebuild the three gestures, put the [MotionBricks SOMA FP32 model](https://github.com/NVlabs/motionbricks/tree/54fc563aeaaf819a753d72cc9fdc6713989cdd43/motionbricks/assets/onnx/soma) in `.local/soma.onnx`. Install NumPy, SciPy and ONNX Runtime for Python 3.11 or newer. Run `python tools/gestures.py .local/soma.onnx`. Only the generated angles ship with the game.
