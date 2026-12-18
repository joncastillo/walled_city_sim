# The bottle handoff

Open keeper-bottle.mp4 to watch both takes. For synchronized scrubbing and slow playback, run npm run dev and open /tools/bottle-study/ on the local server.

Both sides show the same 12 seconds at 30 fps on the game's keeper and Mei rigs. They share ten pose targets, a camera, a chair, a shelf and a soda bottle. Only the keeper's motion between targets varies. Mei's reach and the bottle pickup and release use the same playback code. The scene is a staging area for comparing the motion.

## Rebuild the takes

Run the commands from the project root. Use the local Kimodo checkout in .local/kimodo, its Python environment with the SOMA-RP-v1.2 weights and text encoder, and the MotionBricks SOMA FP32 ONNX model in .local/soma.onnx. The Python scripts also use PyTorch, NumPy, SciPy and ONNX Runtime.

1. Run python tools/bottle-study/poses.py to write the shared SOMA keyframes in .local/bottle-study/.
2. Set PYTHONPATH to .local/kimodo. Generate Kimodo's take with the following command in its environment.
3. Run python tools/bottle-study/generate.py. It chains nine MotionBricks generations, corrects the endpoints and aligns their durations to the shared timeline. It saves both models' joint tracks in takes.json, in millimetres.
4. Run npm run capture -- bottle to check the shelf, handoff and seated poses.

```text
python -m kimodo.scripts.generate "A seated shopkeeper stands up from a chair. He turns and walks right to a shelf. He reaches high with his right hand and takes a bottle from the top shelf. He lowers the bottle and steps towards a little girl. He bends slightly and extends his right hand to give her the bottle. He turns and walks back to his chair. He turns around and sits down on the chair" --duration "1.6 1.8 2.4 1.4 1.2 2.0 1.6" --model Kimodo-SOMA-RP-v1.2 --seed 17 --constraints .local/bottle-study/constraints.json --output .local/bottle-study/constrained --diffusion_steps 60
```
