# Voices

record.py gives each character in cast.json an invented voice with [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2) (Apache 2.0). It records every line in lines.json in Cantonese and English, then uses Whisper (MIT), ToJyutping and CMUdict to time mouth shapes to the sound.

fish.py now records the lines instead, on [Fish Audio](https://fish.audio)'s free API model with these library voices. It needs APIKEY_FISH_AUDIO and sends the line text to Fish. Run record.py afterwards to time the mouths.

Give every line a plain expression such as "terrified whisper" in its expression field. fish.py adds the [Fish expression tag](https://docs.fish.audio/developer-guide/core-features/emotions) to every language only at synthesis. Keep tags out of subtitles and reference transcripts. Use a separate work folder per story. Changing the expression or words invalidates the cached take. Review the MP3s before copying them into voices and running record.py.

| Character | Voice ID |
| --- | --- |
| Mei | 83c19893c4974594839bd2d101b1fd66 |
| Uncle Keung | a752464128a9478b8c4cc3af02a92c7d |
| Barber | 47eec8ee3b7941b58ef57b1b7294202e |

Others tried for Mei: 21d8216af9ad4a9a96149845ecd89850, bebd3797a58b4b3d9934bf86776b7d2b. These are public uploads, so their origin and any real speaker are unverified; the Keung and barber listings are titled with people's names.

Delete an mp3 and run it again to retake a line. The recognizer's transcript is printed as a rough check. A Cantonese speaker should still approve the delivery.
