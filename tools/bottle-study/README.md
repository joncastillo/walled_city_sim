# The bottle handoff

Open keeper-bottle.mp4 to watch both takes. For synchronized scrubbing and slow playback, run npm run dev and open /tools/bottle-study/ on the local server.

Both sides show the same 12 seconds at 30 fps on the game's keeper and Mei rigs. MotionBricks uses a sequence of work and step poses. Kimodo receives the route, adult walking directions and four full-body targets for sitting, pickup and handoff. Both takes use the same camera and props. Disable Chair and floor contacts to see the generated leg motion before seat placement and foot correction. Each take plants its own support foot and lifts the bottle clear of the shelf before lowering it. The camera moves around to reveal Mei taking the bottle. Both takes use the same contact and camera rules. The scene is a staging area for comparing the motion.

Choose Play with English voices to replay the two recorded lines with subtitles. The exported video includes the same English audio. The faces use the existing game speech cues.

## Review the movement

Use the same camera, playback speed and English line for each revision. Hide the model and revision names for a visual comparison. Record a time range and a visible observation for every failure. Mark an obscured contact as unclear.

| Check | Evidence |
| --- | --- |
| Reach | Inspect shoulder, sleeve, elbow and wrist together from 2.9 to 5.3 seconds. The elbow should fold smoothly as the fingers meet the glass. |
| Grip and release | Track the bottle from shelf to palm to Mei. Check forearm clearance at every frame. Use a second camera if the hands overlap. |
| Weight and balance | Watch the planted shoe on rising, turning and sitting. Check the arrival at the seat against the accepted take. |
| Acting | Look for a direct reach, measured steps and a clear handoff. Note the specific gesture and timestamp for any unwanted flourish. |
| Speech | Listen with the captions hidden first. Check whether closures and pauses follow the English audio in a face close-up. |

Compare the baseline and candidate at normal speed, then resample suspect intervals at the source frame rate. Keep an accepted movement when a revision only fixes a different action. Rerun the same checks after each edit. The capture command automatically checks shelf and forearm clearance and rejects shelf-reach joint jumps over 30 degrees in one frame at 30 fps.

## Rebuild the takes

Run the commands from the project root. Use the local Kimodo checkout in .local/kimodo, its Python environment with the SOMA-RP-v1.2 weights and text encoder, and the MotionBricks SOMA FP32 ONNX model in .local/soma.onnx. The Python scripts also use PyTorch, NumPy, SciPy and ONNX Runtime.

1. Run python tools/bottle-study/poses.py to write the shared SOMA keyframes in .local/bottle-study/.
2. Set PYTHONPATH to .local/kimodo. Generate Kimodo's take with the following command in its environment.
3. Run python tools/bottle-study/generate.py. It chains the MotionBricks generations, corrects the endpoints and aligns their durations to the shared timeline. It saves both models' joint tracks in takes.json, in millimetres.
4. Run npm run capture -- bottle to check the shelf, handoff and seated poses.

```text
python -m kimodo.scripts.generate "A middle-aged shopkeeper leans forward, plants both feet and stands from a chair, turns and walks to a high shelf with short unhurried steps and relaxed arms, reaches up with his right hand for a bottle. He lowers it, steps over to a girl and passes her the bottle, turns and walks back with measured steps, turns his back to the chair, leans forward and lowers himself onto the seat" --duration "6 6" --model Kimodo-SOMA-RP-v1.2 --seed 17 --constraints .local/bottle-study/constraints.json --output .local/bottle-study/constrained --diffusion_steps 60
```
