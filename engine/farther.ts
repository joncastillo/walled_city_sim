// Two surfaces in the same place flicker in a chequered pattern, as the graphics card picks now one and now the other.
// This makes one of them count as so many metres farther away, without moving it on the screen. 'metres' is shader text.
// polygonOffset does it in steps of the depth picture, which are too small near the player.
export const farther = (metres: string) => `#include <project_vertex>
  vec4 behind = projectionMatrix * vec4(mvPosition.xyz * (1. + ${metres} / max(${metres}, length(mvPosition.xyz))), 1.);
  gl_Position.z = behind.z / behind.w * gl_Position.w;`
