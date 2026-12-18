# Object dialogue

Each JSON file in objects describes one kind of prop. Match its filename and "with" to the world interaction id. The three lettered tins share can.json.

List zero-based line numbers in dialogue_first_seen and dialogue_already_seen. A line can belong to both lists. Append new lines to keep existing clip names stable. Each line needs an expression, speaker and all three translations.

Approach can play a first impression once. Only direct interaction counts as a click. Each physical prop remembers the last choice and whether it was clicked until the game reloads. Story actions take priority.

Use tools/voices/fish.py with this folder and a separate work folder. Review and copy the new MP3s into voices. Inner thoughts need no lip timing. Run node tools/check-story.mjs to check the lists and recordings.
