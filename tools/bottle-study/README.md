# The bottle handoff

Open keeper-bottle.mp4 to watch both takes. For synchronized scrubbing and slow playback, run npm run dev and open /tools/bottle-study/ on the local server.

Both sides show the same 12 seconds at 30 fps on the game's keeper and Mei rigs. MotionBricks uses a sequence of work and step poses. Kimodo receives the route, adult walking directions and four full-body targets for sitting, pickup and handoff. Both takes use the same camera and props. Disable Chair and floor contacts to see the generated leg motion before seat placement and foot correction. Mei's reach and the bottle pickup and release use the same playback code. The scene is a staging area for comparing the motion.

Choose Play with English voices to replay the two recorded lines with subtitles. The exported video includes the same English audio. The faces use the existing game speech cues.

## Rebuild the takes

Run the commands from the project root. Use the local Kimodo checkout in .local/kimodo, its Python environment with the SOMA-RP-v1.2 weights and text encoder, and the MotionBricks SOMA FP32 ONNX model in .local/soma.onnx. The Python scripts also use PyTorch, NumPy, SciPy and ONNX Runtime.

1. Run python tools/bottle-study/poses.py to write the shared SOMA keyframes in .local/bottle-study/.
2. Set PYTHONPATH to .local/kimodo. Generate Kimodo's take with the following command in its environment.
3. Run python tools/bottle-study/generate.py. It chains the MotionBricks generations, corrects the endpoints and aligns their durations to the shared timeline. It saves both models' joint tracks in takes.json, in millimetres.
4. Run npm run capture -- bottle to check the shelf, handoff and seated poses.

```text
python -m kimodo.scripts.generate "A middle-aged shopkeeper leans forward, plants both feet and stands from a chair, turns and walks to a high shelf with short unhurried steps and relaxed arms, reaches up with his right hand for a bottle. He lowers it, steps over to a girl and passes her the bottle, turns and walks back with measured steps, turns his back to the chair, leans forward and lowers himself onto the seat" --duration "6 6" --model Kimodo-SOMA-RP-v1.2 --seed 17 --constraints .local/bottle-study/constraints.json --output .local/bottle-study/constrained --diffusion_steps 60
```
