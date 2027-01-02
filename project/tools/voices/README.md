# Record dialogue

Use [Fish Audio](https://fish.audio) for new takes. Set APIKEY_FISH_AUDIO in the environment and install ffmpeg. The script sends the line and any reference audio to Fish. Use only approved voices.

1. Give every line a plain expression such as "terrified whisper". The generator adds the [expression tag](https://docs.fish.audio/developer-guide/core-features/emotions) to English, Cantonese and Tagalog. Keep tags out of subtitles.
2. Run `python tools/voices/fish.py <story-folder> <work-folder>`. Use a separate work folder per story. Append clip names without extensions to select individual takes.
3. Listen to each MP3 before copying it into the story's voices/ folder. To retake unchanged words, remove the cached work MP3. Changes to text or expression trigger a new take.
4. For spoken dialogue run `python tools/voices/record.py <story-folder> <work-folder>` to rebuild mouth timings. Install the dependencies listed in record.py. Inner thoughts need no lip timing.

Ensure the recordings exist before timing. The older VoxCPM2 fallback can synthesize missing English or Cantonese clips. Missing Tagalog clips stop the script by default. Use `--local-tagalog` for a local VoxCPM2 take. Limit a run with `--languages en yue` or `--languages tl`. The tool keeps timings for other languages. Check pronunciation with fluent speakers.

| Character | Voice ID |
| --- | --- |
| Mei | 83c19893c4974594839bd2d101b1fd66 |
| Uncle Keung | a752464128a9478b8c4cc3af02a92c7d |
| Barber | 47eec8ee3b7941b58ef57b1b7294202e |

| Customer | 21d8216af9ad4a9a96149845ecd89850 |

These are public library IDs. The identities of the original speakers are unverified.

## Record the narration of the public pages

| Page | Words | Command, from the project folder |
| --- | --- | --- |
| The film for new contributors | `progress/how-to-help.json` | `python tools/voices/film.py help` |
| How we build the city | `progress/build-voice.json` | `python tools/voices/film.py build` |

Only changed lines are recorded. How we build the city uses Fish's `drama-3`, which needs paid API credit.
Add `--model s3-pro-free` to record it without credit. Put expressions in the words, such as `[excited]`.

## Record documentary lines

From the repository root, run `python tools/voices/documentary.py --en <id>`
for one English take. Omit `--en` for English, Cantonese, Tagalog and Hindi, or name languages with
`--languages`, such as `--languages de fr es` for the part-written German, French and Spanish. Listen to the clip
in the scene and run `node tools/scene-checks/check-narration.mjs`. Then run
`python tools/voices/narration_records.py <id>` to save the lines and clips in the scene database; add
`--languages hi` to save one language only. See the
[narration guide](../../game/documentary/README.md) for lines, triggers and clip names.

<!-- tool directory -->

## Find a command

Prepare speech, pronunciation notes and recordings for the game.

- [film.py](film.py) Record narration for the public pages with Fish Audio.
- [record.py](record.py) Record story lines with invented voices and time mouth shapes to the sound.
- [documentary.py](documentary.py) Record the narration with Fish Audio's free model.
- [elevenlabs.py](elevenlabs.py) Record the Tagalog narration with ElevenLabs v4 and the clone of Mei's voice.

[Browse the group and check its usage](../../../tools/index.html#folder=project/tools/voices).
