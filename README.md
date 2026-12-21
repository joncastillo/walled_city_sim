# Kowloon Walled City

This project recreates a small part of Kowloon Walled City as it was in 1989.
As you explore, Mei, a fictional girl growing up there, explains the places
you visit and shares stories about everyday life and culture in Hong Kong.

## How the scene takes shape

We crop details from period photos and save them in a searchable collection.
For each object, the agent looks for a model it can reuse, then checks how
closely it matches the photo from the same angle in the game.

```mermaid
flowchart TD
    A[Choose an area and gather photo cutouts] --> B[Build a layout you can walk through]
    B --> C[Reuse or build each object]
    C --> D[Compare the in-game view with the photo]
    D -->|Needs work| E[Fix the biggest difference]
    E --> D
    D -->|Scene is ready| F[Add character movement and voices, then test in game]
```

- [Run the scene workflow](docs/WORKFLOW_how_to_run.txt)
- [Port the workflow to another project](docs/PORTING_guide_for_creating_similar_projects.txt)
