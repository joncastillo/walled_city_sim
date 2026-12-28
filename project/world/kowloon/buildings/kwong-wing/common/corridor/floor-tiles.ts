import { slope } from '../../footprint'
import { doorZ, rearWall } from '../../plan'

// U19 in the photo guide supports small mosaics. Keep the provisional
// 46 mm pitch and warm colours. Set out full tiles from the straight wall.
export const paving = `
  bool onMosaic = wall < .1 && hallWorld.x < hallLimits.y && abs(hallWorld.y - hallLimits.z) < .002;
  vec3 mosaicNormal = vec3(0., 1., 0.);
  float mosaicRoughness = .65;
  if (onMosaic) {
    vec2 grid = (hallWorld.xz - hallLimits.yw) / .046;
    vec2 span = fwidth(grid);
    float footprint = max(span.x, span.y);
    float detail = 1. - smoothstep(.32, 1.12, footprint);
    vec2 id = floor(grid);
    vec3 seed = fract(vec3(id.xyx) * vec3(.1031,.1030,.0973));
    seed += dot(seed, seed.yzx + 33.33);
    vec3 pick = fract((seed.xxy + seed.yzz) * seed.zyx);
    float wash = texture2D(wear, hallWorld.xz * .28).r;
    float fine = texture2D(wear, hallWorld.xz * 1.67).r;
    float grit = texture2D(wear, hallWorld.zx * 4.13).r;

    // Rounded corners, slight setting errors and an occasional broken corner.
    // All distances here are fractions of one tile pitch.
    vec2 p = fract(grid) - .5 + .012 * (pick.xy - .5);
    vec2 q = abs(p) - (.439 + .009 * (pick.z - .5));
    vec2 corner = max(q, vec2(0.));
    float inset = .032 - length(corner) - min(max(q.x, q.y), 0.);
    vec2 outward = sign(p) * (length(corner) > .0001 ? normalize(corner) :
      (q.x > q.y ? vec2(1.,0.) : vec2(0.,1.)));
    vec2 cutDir = sign(pick.xy - .5) * vec2(.8,.6);
    float loss = smoothstep(.91, 1., pick.z) * (.08 + .13 * wash);
    float cut = .68 - loss - dot(p, cutDir) + .045 * (grit - .5);
    if (cut < inset) outward = cutDir;
    inset = min(inset, cut) + .009 * (fine - .5);
    float aa = .5 * dot(abs(outward), span);
    float face = smoothstep(-.006 - aa, .006 + aa, inset);
    float glaze = mix(.885, face, detail);
    float lip = face * (1. - smoothstep(.002, .045 + aa, inset)) * (.022 / (.022 + aa));

    // Foot traffic turns towards each open door. Leave dirt at the jambs
    // and along the tapered back wall, with a clear path onto the landing.
    float rearX = ${rearWall(0)} + ${slope} * hallWorld.z;
    vec3 doors = abs(hallWorld.z - vec3(${doorZ(0)}, ${doorZ(1)}, ${doorZ(2)}));
    float doorway = 1. - smoothstep(.24,.42,min(doors.x, min(doors.y, doors.z)));
    float east = hallLimits.y - hallWorld.x;
    float margin = min(min(hallWorld.x - rearX, east + .32 * doorway), hallWorld.z - hallLimits.w);
    float border = 1. - smoothstep(.018,.21, margin + .105 * (wash - .5));
    float centre = mix(rearX, hallLimits.y, .54) + .19 * (wash - .5);
    float traffic = max(1. - smoothstep(.08,.47,abs(hallWorld.x - centre)),
                        doorway * smoothstep(centre - .2, centre + .12, hallWorld.x));

    float tone = mix(.5, pick.x, detail);
    float worn = smoothstep(.68,.84,.48 * wash + .32 * fine + .2 * tone);
    vec3 tile = mix(vec3(.41,.37,.31),vec3(.79,.72,.57),tone);
    tile = mix(tile, vec3(.29,.26,.21), worn);
    vec3 mortar = vec3(.15,.137,.107) * (.55 + .85 * grit + .24 * traffic);
    vec3 stone = mix(mortar, tile * (1. - .17 * lip), glaze);
    diffuseColor.rgb = diffuse * stone * (.68 + .31 * fine + .27 * wash + .1 * traffic) * (1. - .44 * border);

    vec2 tilt = outward * (.58 * lip) + .035 * (pick.yz - .5) * glaze * detail;
    mosaicNormal = vec3(tilt.x, 1., tilt.y);
    float polish = .6 - .23 * traffic + .14 * border + .15 * (fine - .5);
    mosaicRoughness = mix(.94, mix(polish, .84, worn), glaze);
  }`
