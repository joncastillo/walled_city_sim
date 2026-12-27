# Check color across the scene

Run during REFINE and again before closing it. Cover every visible
material, including architecture, props, signs, clothing and skin.

1. Group surfaces by actual finish. Compare overlapping photos using
   common surfaces to estimate exposure, white balance and film aging.
   Keep originals. Record reference IDs, confidence and uncertain hues.
2. Compare base color under neutral light. Remove photographic shadows,
   glare and color casts from textures. Leave lighting to the renderer.
   Reuse a shared material where the finish matches. Preserve supported
   differences such as repainting, fading, corrosion and dirt.
3. Batch fixed views of each room, facade and connecting route. Reuse
   one wide view per group alongside matched crops. Check the assembled
   scene under the same lighting and exposure, then in playable light.
   Check all users of an edited material. Refresh affected bakes.
4. The independent checker grades color against the evidence and
   consistency against nearby surfaces. Record wide capture IDs in
   submit notes. Leave missing evidence pending. Route lighting faults
   to LIGHTING and character edits to CHARACTERS.
5. For a processed view contradicted by a new wide capture, register
   the capture as an asset. The checker runs this for each affected view.

       python tools/workflow/scene.py color-defect CUTOUT CAPTURE_ID "Visible mismatch and reference IDs"

   Claim the reopened work. Compare the archived render with the new
   evidence before editing. Submit a fresh matched render. Keep the
   existing retry budget. Repeat the wide check after corrections.

Finish with verify after the final edits. Record checked areas, captures,
exceptions and the checker in scene_color. Keep unresolved defects open.
