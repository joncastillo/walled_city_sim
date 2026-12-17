# Voices

record.py gives each character in cast.json an invented voice with [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2) (Apache 2.0). No real person is copied. It records every line in lines.json in Cantonese and English, then uses Whisper (MIT), ToJyutping and CMUdict to time mouth shapes to the sound.

Delete an mp3 and run it again to retake a line. The recognizer's transcript is printed as a rough check. A Cantonese speaker should still approve the delivery.
