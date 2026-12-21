# Kowloon Walled City

This project recreates a small part of Kowloon Walled City as it was in 1989.
As you explore, Mei, a fictional girl growing up there, explains the places
you visit and shares stories about everyday life and culture in Hong Kong.

[Explore Kowloon with Mei](https://kowloon.joncastillo.dev/)

![Mei in Kwong Ming Street at night, with overhead cables and light reflecting off the wet alley floor](docs-project/kwong-ming-night.webp)

## How the scene takes shape

We crop details from period photos and save them in a searchable collection.
For each object, the agent looks for a model it can reuse, then checks how
closely it matches the photo from the same angle in the game.

For repeating surfaces, the agent writes or reuses code that draws patterns
such as tiles and grout. These are called procedural textures. When the code
cannot capture a distinctive detail, such as the artwork on a carton, the
agent uses Krea to paint it.

![Scene workflow: collect photo cutouts, lay out the scene, reuse or build objects, and refine them against the photo. Then add motion and voices and test in game.](docs-project/scene-workflow.png)

## Tools for building scenes

You can explore the finished scene in a browser. Install these tools for the
parts of the workflow you want to run locally.

- **ComfyUI** runs Krea when an object needs painted detail. Install ComfyUI
  with Krea 2 support, add the three model files and point its input and
  output folders at the checkout. Follow the [ComfyUI install guide](https://docs.comfy.org/installation/system_requirements)
  and the [Kowloon painting setup](docs-project/textures/common.md#local-comfyui-setup).
- **Blender** renders reference views and bakes lighting when a room changes.
  Install Blender and make `blender` available on your PATH. The lighting
  tool also accepts `BLENDER_PATH` and reuses an existing bake when it still
  matches the room. See the [Blender download](https://www.blender.org/download/)
  and [lighting setup](engine-project/lighting/README.md).

## Workflow guides

- [Run the scene workflow](docs/WORKFLOW_how_to_run.txt)
- [Port the workflow to another project](docs/PORTING_guide_for_creating_similar_projects.txt)
