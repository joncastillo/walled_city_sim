// Twenty years of dumpling making on the 6/F shell, drawn by world position over its finishes (dumpling-finish.ts).
import * as T from 'three'
import { weather } from '../../../../components/architecture/b1-parts/weather'

// The two fluorescent tubes: a streak along the slab over each and a cool wash on what faces them.
const tubes = `
  for (int i = 0; i < 2; i++) {
    vec3 mid = i == 0 ? vec3(-4.97, 18.9, .2) : vec3(-3.05, 18.9, 1.17);
    vec3 to = mid + vec3(clamp(wearAt.x - mid.x, -.5, .5), 0., 0.) - wearAt;
    float d2 = dot(to, to);
    if (wearUp.y < -.5) wearShine += vec3(.93, .97, 1.) * .1 / (d2 + .09);
    else wearShine += vec3(.93, .97, 1.) * max(0., dot(wearUp, to * inversesqrt(d2 + .0001)) * .75 + .25) * .22 / (d2 + .5);
  }
`

// Cement screed: trowel sweeps, a greased path walked smooth, patches and cracks, wet round the sink, the stoves and
// the washroom doors, black under the burners, and flour wherever it is handled, tracked about on shoes.
const floor = `
  vec2 p = wearAt.xz;
  float broad = wFbm(wearAt * 1.9 + 3.), fine = wFbm(wearAt * 31.), grit = wNoise(wearAt * 190.);
  vec2 bend = vec2(wFbm(wearAt * 3.3 + 7.), wFbm(wearAt * 3.3 + 17.)) - .5;
  diffuseColor.rgb *= .74 + .55 * broad;
  wearBump = .0014 * wFbm(wearAt * 11.) + .0007 * fine;
  wearRough = .82;

  vec2 way[12];
  way[0] = vec2(-2.2, -2.); way[1] = vec2(-3.2, -.2);
  way[2] = vec2(-3.2, -.2); way[3] = vec2(-6.6, .15);
  way[4] = vec2(-6.6, .15); way[5] = vec2(-7.5, 1.5);
  way[6] = vec2(-3.2, -.2); way[7] = vec2(-2.55, 2.);
  way[8] = vec2(-5.4, .05); way[9] = vec2(-5.65, 1.75);
  way[10] = vec2(-4.3, -.05); way[11] = vec2(-4.35, 1.75);
  float away = 9.;
  for (int i = 0; i < 12; i += 2) {
    vec2 a = way[i], b = way[i + 1];
    away = min(away, length(p - a - (b - a) * clamp(dot(p - a, b - a) / dot(b - a, b - a), 0., 1.)));
  }
  float path = 1. - smoothstep(.1, .6, away + bend.x * .7);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.82, .76, .66), path * .7);
  wearRough = mix(wearRough, .45, path * (.5 + broad * .5));

  // Two patches in newer, paler cement, and the cracks that run off them.
  vec4 mend[2];
  mend[0] = vec4(-4.75, .55, .42, .26); mend[1] = vec4(-6.9, -.95, .3, .36);
  for (int i = 0; i < 2; i++) {
    // Trowelled on by hand, so the edge wanders and feathers out in places.
    vec2 d = (p - mend[i].xy + bend * .3) / mend[i].zw;
    float edge = pow(pow(abs(d.x), 4.) + pow(abs(d.y), 4.), .25) + (wFbm(wearAt * 17. + 2.) - .5) * .4;
    float in1 = 1. - smoothstep(.97, 1., edge);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.105, .1, .088) * (.65 + .7 * fine), in1 * .55);
    float seam = (1. - smoothstep(.01, .05, abs(edge - 1.))) * smoothstep(.35, .65, wNoise(wearAt * 11.));
    diffuseColor.rgb *= 1. - .4 * seam;
    wearBump += .0025 * in1 - .002 * seam;
  }
  vec4 split[4];
  split[0] = vec4(-4.35, .7, -2.5, .95); split[1] = vec4(-5.15, .4, -6.1, -.5); split[2] = vec4(-6.9, -.6, -8.3, .1); split[3] = vec4(-3.6, 1.1, -3.9, -1.9);
  float crack = 0.;
  for (int i = 0; i < 4; i++) {
    vec2 a = split[i].xy, b = split[i].zw, q = p + bend * .3 + (vec2(wNoise(wearAt * 29.), wNoise(wearAt * 29. + 9.)) - .5) * .035;
    float t = clamp(dot(q - a, b - a) / dot(b - a, b - a), 0., 1.);
    crack = max(crack, 1. - smoothstep(.0012, .0045 * (1. - .6 * t), length(q - a - (b - a) * t)));
  }
  diffuseColor.rgb *= 1. - .8 * crack;
  wearBump -= .003 * crack;

  // Black grease under the burners and the gas, old spills elsewhere.
  float grease = 1. - smoothstep(.25, .85, length((p - vec2(-7.95, 1.75)) * vec2(1.1, .75)) + bend.y * .8);
  grease = max(grease, smoothstep(.68, .75, wFbm(wearAt * 5.5 + 21.)) * .7);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.028, .019, .01), grease * .82);
  wearRough = mix(wearRough, .28, grease);

  // Water: round the sink and its run to the drain, at the washroom doors, and mop slops.
  float wet = 1. - smoothstep(.2, .55, length((p - vec2(-2.2, 1.25)) * vec2(1., 1.25)) + bend.x);
  wet = max(wet, 1. - smoothstep(.03, .2, length(p - mix(vec2(-2.05, 1.22), vec2(-2.72, 1.32), clamp((-2.05 - p.x) / .67, 0., 1.))) + bend.y * .25));
  wet = max(wet, 1. - smoothstep(.1, .5, length((p - vec2(-5.65, 1.68)) * vec2(1., 1.7)) + bend.x * .9));
  wet = max(wet, 1. - smoothstep(.1, .45, length((p - vec2(-4.35, 1.68)) * vec2(1., 1.7)) + bend.y * .9));
  wet = max(wet, smoothstep(.69, .73, wFbm(wearAt * 2.7 + 51.)) * .8);
  diffuseColor.rgb *= 1. - .48 * wet;
  wearRough = mix(wearRough, .07, smoothstep(.35, .8, wet));
  wearBump *= 1. - smoothstep(.5, .9, wet);

  // Dirt banked along the walls and round the washroom block.
  float side = min(min(p.x + 8.35, -1.6 - p.x), min(p.y + 2.03, 3.05 - p.y));
  vec2 block = max(abs(p - vec2(-5., 2.45)) - vec2(1.25, .65), 0.);
  side = min(side, length(block) + 9. * step(length(block), 0.));
  float bank = 1. - smoothstep(.02, .3, side + bend.x * .25);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.045, .036, .024) * (.6 + .8 * fine), bank * .75);

  // Flour: drifts where it is weighed, kneaded and pinched, and dabs from shoes walking out of them.
  vec3 work[8];
  work[0] = vec3(-2.3, 2.35, .62); work[1] = vec3(-6.25, .85, .55); work[2] = vec3(-6.85, 2.45, .55); work[3] = vec3(-3., 1.4, .55);
  work[4] = vec3(-5.4, -.95, .5); work[5] = vec3(-4.1, -.95, .5); work[6] = vec3(-2.95, -.95, .42); work[7] = vec3(-7.6, .35, .55);
  float near = 0.;
  for (int i = 0; i < 8; i++) near = max(near, 1. - smoothstep(.1, 1., length(p - work[i].xy) / work[i].z + bend.x * 1.5));
  float dust = near * smoothstep(.2, .62, wFbm(wearAt * 8. + 31.) * .65 + wNoise(wearAt * 75.) * .35);
  float speck = step(.93, wNoise(wearAt * 120.)) * (.2 + .8 * near);
  float prints = 0., ridge = 0.;
  // Tread bars fade out before they are finer than a pixel.
  float sharp = 1. - smoothstep(.003, .009, length(fwidth(p)));
  vec2 from[4], to[4];
  from[0] = vec2(-6.1, .75); to[0] = vec2(-3.6, -.25);
  from[1] = vec2(-2.5, 2.05); to[1] = vec2(-2.45, -1.6);
  from[2] = vec2(-5.3, -.55); to[2] = vec2(-5.6, 1.5);
  from[3] = vec2(-7.3, 2.3); to[3] = vec2(-6.6, .1);
  for (int i = 0; i < 4; i++) {
    vec2 run = to[i] - from[i];
    float far = length(run);
    vec2 ahead = run / far, q = p - from[i];
    float s = dot(q, ahead), across = dot(q, vec2(-ahead.y, ahead.x)), n = floor(s / .34);
    if (s < 0. || s > far) continue;
    float foot = mod(n, 2.) < .5 ? .075 : -.075;
    // No two steps land alike.
    vec2 at = vec2(s - (n + .5) * .34, across - foot - .045 * sin(n * 2.3 + float(i)));
    float turn = .45 * sin(n * 5.1 + float(i) * 2.);
    at = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * at + (vec2(wNoise(wearAt * 38.), wNoise(wearAt * 38. + 5.)) - .5) * .022;
    // The ball of the foot, a narrow waist and the heel; d is the distance outside the sole.
    float d = (length((at - vec2(.048, 0.)) / vec2(.072, .048)) - 1.) * .048;
    d = min(d, (length((at - vec2(-.012, foot * .08)) / vec2(.06, .029)) - 1.) * .029);
    d = min(d, (length((at - vec2(-.082, 0.)) / vec2(.043, .037)) - 1.) * .037);
    float worn = (1. - .6 * s / far) * step(.12, wHash(vec3(n, float(i), 3.)));
    float bars = mix(.8, .35 + .65 * smoothstep(.1, .22, abs(fract(at.x / .024) - .5)), sharp);
    float press = (1. - smoothstep(-.003, .004, d)) * bars * (.65 + .35 * smoothstep(.3, .65, wNoise(wearAt * 85. + n)));
    prints = max(prints, press * worn);
    ridge = max(ridge, smoothstep(-.002, .004, d) * (1. - smoothstep(.006, .016, d)) * worn);
  }
  // In a drift a sole lifts the flour and shows the screed; past it, the sole leaves what it carried.
  float dry = (1. - wet) * (1. - grease * .7);
  float lying = max(dust * .9, speck * .65) * dry;
  float drift = smoothstep(.12, .45, dust) * dry;
  float carried = prints * .85 * (1. - drift) * dry;
  float flour = max(lying * (1. - .85 * prints), carried);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.56, .52, .42) * (.8 + .35 * grit), flour * .9);
  // Flour squeezed out stands as a pale lip round each print in a drift.
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.6, .56, .46), ridge * drift * .45);
  wearRough = mix(wearRough, .97, flour);
  wearBump += .0012 * dust * grit + (.0014 * ridge - .0012 * prints) * drift;

  // Light thrown back off the limewash onto the whole floor: without it the screed between the tubes is all but
  // black. A little less reaches the foot of the walls.
  if (wearUp.y > .5) wearShine += vec3(.95, .96, .9) * .065 * (.6 + .4 * smoothstep(0., .9, side));
`

// Limewash on the slab: smoke and frying fat over the stoves, brown rings where steam has soaked in, flakes fallen
// to the grey screed, mould in the corner that never dries, and rust bleeding through the beams.
const ceiling = `
  vec2 p = wearAt.xz;
  float fine = wFbm(wearAt * 37.), ragged = wFbm(wearAt * 4.1 + 61.) + (wFbm(wearAt * 23.) - .5) * .22;
  float wobble = (wFbm(wearAt * 5.) - .5) * .42 + (wFbm(wearAt * 24.) - .5) * .07;
  float beam = 1. - smoothstep(18.978, 18.99, wearAt.y);
  diffuseColor.rgb *= mix(vec3(.82, .76, .62), vec3(1.08), wFbm(wearAt * 1.3 + 4.));
  float gone = smoothstep(.652, .659, ragged), lip = smoothstep(.63, .65, ragged) * (1. - gone);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .16, .135) * (.7 + .6 * fine), gone);
  diffuseColor.rgb *= 1. + .4 * lip;
  vec3 leaks[4];
  leaks[0] = vec3(-6.6, -.4, .5); leaks[1] = vec3(-4.7, 2.3, .65); leaks[2] = vec3(-2.3, -.5, .34); leaks[3] = vec3(-7.6, 2.7, .4);
  float stain = 0., rim = 0.;
  for (int i = 0; i < 4; i++) {
    float d = length((p - leaks[i].xy) * vec2(.85, 1.1)) + wobble, far = leaks[i].z;
    for (int k = 0; k < 3; k++) {
      float edge = far * (1. - .3 * float(k));
      stain += (1. - smoothstep(edge - .025, edge, d)) * .27;
      rim += smoothstep(edge - .032, edge - .006, d) * (1. - smoothstep(edge - .004, edge + .008, d)) * (.8 - .2 * float(k));
    }
  }
  diffuseColor.rgb *= mix(vec3(1.), vec3(.7, .5, .27), clamp(stain, 0., 1.));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .062, .02), clamp(rim, 0., .8));
  // Fat smoke: heaviest over the burners, drifting east across the room.
  float smoke = 1. - smoothstep(.15, 2.3, length((p - vec2(-8.2, 1.75)) * vec2(.6, 1.)) + wobble);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.055, .032, .012), smoke * (.78 + .2 * wFbm(wearAt * 17.)));
  // Steam from the trays beads and dries in small brown drops.
  float drops = step(.8, wNoise(wearAt * 55.)) * smoothstep(.45, .7, wFbm(wearAt * 3. + 8.));
  diffuseColor.rgb *= mix(vec3(1.), vec3(.6, .42, .22), drops * .8);
  float mould = smoothstep(.55, .68, wNoise(wearAt * 52.) * .6 + wNoise(wearAt * 140.) * .4)
    * (1. - smoothstep(.2, 1.4, length((p - vec2(-8.35, 3.05)) * vec2(.7, 1.)) + wobble * 2.));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.022, .028, .016), mould * .92);
  if (beam > .5) {
    float under = step(wearUp.y, -.7);
    float spall = smoothstep(.6, .612, wFbm(wearAt * vec3(2.4, 9., 9.) + 13.)) * under;
    float middle = p.y < .5 ? -.62 : 1.72;
    float bar = spall * (1. - smoothstep(.006, .011, abs(abs(p.y - middle) - .036)));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .17, .13) * (.55 + wNoise(wearAt * 90.)), spall);
    float bleed = smoothstep(.5, .75, wFbm(wearAt * vec3(5., 14., 30.) + 2.));
    diffuseColor.rgb *= mix(vec3(1.), vec3(.74, .48, .26), bleed * .8);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13, .045, .012), bar);
    wearBump = -.006 * spall + .004 * bar;
    gone = max(gone, spall);
  }
  wearBump += -.0025 * gone + .0018 * lip + .0012 * wFbm(wearAt * 17.);
  wearRough = .95;
`

// The four walls share one finish, so each is told apart by where it stands and marked in its own way. h is the height
// above the floor. Ahead of the marks: grime packed into the upright corners and yellow-brown steam under the slab.
const walls = `
  float h = wearAt.y - 16.48;
  float east = step(-1.68, wearAt.x), west = step(wearAt.x, -8.28);
  float north = step(wearAt.z, -1.96) * (1. - east) * (1. - west), south = step(1.74, wearAt.z) * (1. - east) * (1. - west);
  float broad = wFbm(wearAt * 1.6 + 9.), ragged = (wFbm(wearAt * 23.) - .5) * .2, fine = wFbm(wearAt * 41.);
  float corner = min(wearAt.x + 8.35, -1.6 - wearAt.x) + 9. * max(east, west);
  corner = min(corner, 9. * (1. - max(east, west)) + min(wearAt.z + 2.03, 3.05 - wearAt.z));
  float nook = 1. - smoothstep(0., .4, corner + (wFbm(wearAt * vec3(9., 4., 9.)) - .5) * .5);
  float steamed = smoothstep(1.85, 2.5, h + (broad - .5) * .9);
  diffuseColor.rgb *= mix(vec3(1.), vec3(.45, .37, .25), max(nook * .75, steamed * .7));
  // Fly specks and the splashes of a working day, thickest low down.
  float spot = step(.83, wNoise(wearAt * 63.)) * smoothstep(.5, .72, wFbm(wearAt * 4. + 15.));
  diffuseColor.rgb *= mix(vec3(1.), vec3(.55, .42, .26), spot * (1. - .6 * smoothstep(1.2, 2., h)));
  wearRough = .9;

  if (east > .5) {
    float z = wearAt.z;
    // Rain has got in round both windows: brown runs under the sills, black mould where it lies.
    float under = (1. - smoothstep(.84, .9, h)) * max(1. - smoothstep(.3, .65, abs(z + 1.28)), 1. - smoothstep(.75, 1.1, abs(z - 1.32)));
    float run = smoothstep(.48, .72, wFbm(vec3(z * 24., h * 1.3, 3.)));
    diffuseColor.rgb *= mix(vec3(1.), vec3(.52, .38, .22), under * run * smoothstep(-.2, .8, h));
    float mould = under * smoothstep(.56, .68, wFbm(wearAt * 27.) * .55 + wFbm(wearAt * 6.) * .45) * (1. - smoothstep(.25, .75, h));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.02, .028, .016), mould * .9);
    // The pier between the windows, where aprons and wet hands go.
    float hands = (1. - smoothstep(.15, .6, length(vec2(z + .2, (h - 1.15) * 1.3)) + ragged)) * smoothstep(.35, .7, wFbm(wearAt * 17.));
    diffuseColor.rgb *= mix(vec3(1.), vec3(.42, .33, .22), hands * .8);
    // Flour thrown up from the kneading board, dried to a pale crust in the corner.
    float flour = (1. - smoothstep(.25, .85, length(vec2((z - 2.45) * .9, h - .98)) + ragged * 2.)) * smoothstep(.4, .7, wFbm(wearAt * 13. + 5.) * .7 + wNoise(wearAt * 90.) * .3);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55, .52, .43), flour * .75);
    wearBump += .0012 * flour;
    // White tiles behind the sink, greyed grout, a few cracked and one gone to the mortar.
    vec2 t = vec2(z - .72, h - .27) / .152;
    if (t.x > 0. && t.x < 6. && t.y > 0. && t.y < 4.) {
      vec2 id = floor(t), at = fract(t);
      float pick = wHash(vec3(id, 29.));
      float joint = 1. - smoothstep(.018, .035, min(min(at.x, 1. - at.x), min(at.y, 1. - at.y)));
      vec3 glaze = vec3(.56, .55, .45) * (.86 + .24 * wHash(vec3(id, 2.))) * mix(vec3(1.), vec3(.72, .55, .3), smoothstep(.45, .8, broad) * .8 + .3 * spot);
      glaze *= 1. - .35 * (1. - smoothstep(0., .25, at.y)) * fine;
      float crack = step(.82, pick) * (1. - smoothstep(.008, .022, abs(at.y - .5 - (at.x - .5) * (pick * 6. - 5.4) + ragged * .5)));
      glaze = mix(glaze, vec3(.07, .05, .03), crack * .8);
      float lost = step(pick, .05);
      glaze = mix(glaze, vec3(.17, .15, .11) * (.6 + .8 * wNoise(wearAt * 110.)), lost);
      diffuseColor.rgb = mix(glaze, vec3(.1, .085, .055) * (.6 + .8 * fine), joint);
      wearBump = .0018 * (1. - joint) - .002 * lost + .0005 * (wHash(vec3(id, 4.)) - .5) * at.x;
      wearRough = mix(.16, .9, max(joint, lost));
    }
    // A long crack from the lintel of the north window.
    float crack = abs(z + .78 - (h - 2.1) * .55 + (wFbm(vec3(h * 7., z * 3., 1.)) - .5) * .12);
    crack = (1. - smoothstep(.0015, .004, crack)) * step(1.45, h) * (1. - step(2.5, h));
    diffuseColor.rgb *= 1. - .75 * crack;
    wearBump -= .003 * crack;
  }
  if (north > .5) {
    float x = wearAt.x;
    // Where the pinchers lean back between trays: a greasy, floury band along the dado.
    float bench = smoothstep(-6.1, -5.6, x) * (1. - smoothstep(-2.95, -2.75, x));
    float lean = (1. - smoothstep(.05, .34, abs(h - 1. + (broad - .5) * .3))) * bench;
    diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .4, .27), lean * smoothstep(.3, .65, wFbm(wearAt * 9. + 4.)));
    wearRough = mix(wearRough, .4, lean);
    float dab = lean * smoothstep(.66, .76, wFbm(wearAt * 15. + 21.) * .65 + wNoise(wearAt * 85.) * .35);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .47, .38), dab * .75);
    // Both doorways are caught with shoulders, sacks and wet hands.
    float post = min(min(abs(x + 2.65), abs(x + 1.75)), min(abs(x + 7.65), abs(x + 6.8)));
    float near = 1. - smoothstep(.02, .24, post + (wFbm(wearAt * vec3(13., 6., 13.)) - .5) * .22);
    float hands = near * smoothstep(.55, .9, h) * (1. - smoothstep(1.5, 1.85, h));
    diffuseColor.rgb *= mix(vec3(1.), vec3(.34, .27, .18), hands * smoothstep(.25, .7, wFbm(wearAt * 19.)));
    float knocked = step(.57, wFbm(wearAt * vec3(30., 17., 30.) + 13.)) * (1. - smoothstep(.01, .08, post + ragged * .2)) * (1. - smoothstep(1.3, 2., h));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .22, .14) * (.6 + .8 * fine), knocked);
    wearBump -= .004 * knocked;
    // Old bills taken down leave paler oblongs with paste still at the corners.
    vec4 old[2];
    old[0] = vec4(-4.55, 1.72, .17, .23); old[1] = vec4(-5.7, 1.45, .14, .1);
    for (int i = 0; i < 2; i++) {
      vec2 d = abs(vec2(x, h) - old[i].xy) / old[i].zw;
      float in1 = 1. - smoothstep(.96, 1., max(d.x, d.y));
      diffuseColor.rgb *= 1. + .22 * in1;
      diffuseColor.rgb *= 1. - .4 * in1 * smoothstep(.55, .8, min(d.x, d.y)) * step(.45, wNoise(wearAt * 45.));
    }
    // Cement made good where the drain from the roof burst, beside the clock.
    vec2 mend = vec2(x + 3.55 + (wFbm(wearAt * 7.) - .5) * .3, h - .46 + (wFbm(wearAt * 8. + 3.) - .5) * .25) / vec2(.27, .22);
    float cement = 1. - smoothstep(.9, 1., length(mend));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .16, .135) * (.65 + .7 * fine), cement);
    wearBump += .004 * cement;
    float scuff = (1. - smoothstep(.05, .32, h + (broad - .5) * .3)) * smoothstep(.45, .6, wNoise(wearAt * vec3(16., 55., 16.)));
    diffuseColor.rgb *= 1. - .55 * scuff;
  }
  if (south > .5) {
    float x = wearAt.x;
    float block = step(-6.3, x) * step(x, -3.7);
    // Water creeping out through the washroom walls: a ragged tide with salt along its edge and black mould below.
    float tide = .5 + .5 * wFbm(wearAt * 2.4 + 31.) + .15 * wNoise(wearAt * 11.) - .2;
    float damp = (1. - smoothstep(tide - .02, tide, h)) * max(block, .65);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .42, .3), damp);
    float salt = (1. - smoothstep(.008, .045, abs(h - tide + .012))) * smoothstep(.35, .65, wNoise(wearAt * 70.)) * max(block, .5);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55, .52, .42), salt * .65);
    float mould = damp * smoothstep(.55, .68, wFbm(wearAt * 24.) * .55 + wFbm(wearAt * 5. + 3.) * .45) * (1. - smoothstep(.15, .6, h));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.018, .026, .014), mould * .9);
    wearRough = mix(wearRough, .45, damp * (1. - smoothstep(0., .3, h)));
    wearBump += .002 * salt;
    // Wet hands round both washroom doors.
    float post = min(min(abs(x + 6.01), abs(x + 5.29)), min(abs(x + 4.71), abs(x + 3.99)));
    float front = block * step(wearAt.z, 1.82);
    float near = front * (1. - smoothstep(.02, .2, post + (wFbm(wearAt * vec3(13., 6., 13.)) - .5) * .2));
    float hands = near * smoothstep(.65, .95, h) * (1. - smoothstep(1.45, 1.8, h));
    diffuseColor.rgb *= mix(vec3(1.), vec3(.36, .3, .2), hands * smoothstep(.25, .7, wFbm(wearAt * 19.)));
    // Rust run down from the pipe clips.
    float clip = min(min(abs(x + 3.85), abs(x + 4.65)), min(abs(x + 5.37), abs(x + 6.13)));
    float run = front * (1. - smoothstep(.006, .03, clip + (wNoise(wearAt * vec3(60., 8., 1.)) - .5) * .03))
      * step(h, 2.31) * smoothstep(1.55, 2.3, h + wNoise(vec3(x * 9., 1., 1.)) * .5);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.6, .34, .16), run * .85);
    // Under the two windows the sills leak.
    float sill = (1. - smoothstep(.84, .9, h)) * max(1. - smoothstep(.45, .75, abs(x + 6.9)), 1. - smoothstep(.45, .75, abs(x + 3.15))) * step(2.9, wearAt.z);
    diffuseColor.rgb *= mix(vec3(1.), vec3(.55, .4, .23), sill * smoothstep(.48, .72, wFbm(vec3(x * 24., h * 1.3, 5.))));
  }
  if (west > .5) {
    float z = wearAt.z;
    // White tiles behind the burners and the gas, browned by fat, some cracked, some made good in cement.
    vec2 t = vec2(z - .83, h) / .152;
    float tiled = step(0., t.x) * step(t.y, 10.) * step(0., t.y);
    float fat = 1. - smoothstep(.2, 1.3, length(vec2((z - 1.75) * .85, h - 1.05)) + (broad - .5) * .8);
    if (tiled > .5) {
      vec2 id = floor(t), at = fract(t);
      float pick = wHash(vec3(id, 41.));
      float joint = 1. - smoothstep(.016, .034, min(min(at.x, 1. - at.x), min(at.y, 1. - at.y)));
      vec3 glaze = vec3(.55, .54, .44) * (.84 + .28 * wHash(vec3(id, 6.)));
      glaze *= mix(vec3(1.), vec3(.62, .4, .14), fat * (.45 + .55 * wFbm(wearAt * 8.)));
      float crack = step(.85, pick) * (1. - smoothstep(.008, .022, abs(at.x - .5 - (at.y - .5) * (pick * 8. - 7.4) + ragged * .5)));
      glaze = mix(glaze, vec3(.07, .045, .025), crack * .85);
      float patched = step(pick, .035);
      glaze = mix(glaze, vec3(.16, .15, .125) * (.6 + .8 * fine), patched);
      float run = smoothstep(.62, .8, wFbm(vec3(z * 34., h * 1.6, 8.))) * fat;
      glaze *= mix(vec3(1.), vec3(.5, .3, .1), run);
      diffuseColor.rgb = mix(glaze, vec3(.085, .065, .035) * (.6 + .8 * fine), joint);
      wearBump = .0018 * (1. - joint) + .0012 * patched * fine + .0005 * (pick - .5) * at.y;
      wearRough = mix(.14 + .25 * fat, .9, max(joint, patched));
    } else {
      // Over the tiles and hood the smoke has climbed to the slab, with fat run back down through it.
      float plume = 1. - smoothstep(.2, 1.05, abs(z - 1.75 + (broad - .5) * .5) - (h - 1.5) * .35);
      float soot = plume * smoothstep(1.35, 2.3, h + (wFbm(wearAt * 5.) - .5) * .5);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .03, .012), soot * (.72 + .25 * wFbm(wearAt * 19.)));
      float run = smoothstep(.66, .8, wFbm(vec3(z * 30., h * 1.2, 2.))) * plume * step(1.5, h);
      diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .32, .12), run * .7);
      // Machine oil flung off the roller's wheels, and the flour that sticks to it.
      float flung = 1. - smoothstep(.1, .6, length(vec2(z - .35, (h - .85) * 1.2)) + ragged);
      diffuseColor.rgb *= mix(vec3(1.), vec3(.22, .17, .1), flung * step(.66, wNoise(wearAt * vec3(1., 46., 46.))) * .9);
      float flour = flung * smoothstep(.55, .75, wFbm(wearAt * 16. + 9.) * .65 + wNoise(wearAt * 95.) * .35);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .47, .38), flour * .7);
      // Stacked tubs have scraped the paint through by the corner door.
      float scrape = (1. - smoothstep(.2, .42, abs(z + .95))) * (1. - smoothstep(.75, 1.05, h))
        * smoothstep(.62, .72, wNoise(vec3(wearAt.z * 9., h * 70., 1.)) * .6 + wFbm(wearAt * 9.) * .4);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .27, .19) * (.6 + .8 * fine), scrape * .8);
    }
  }
`

const skins: Record<string, string> = { 'sh6-floor': floor + tubes, 'sh6-ceil': ceiling + tubes, 'sh6-wall': walls + tubes }

export function wearDumplingShell(shell: T.Object3D) {
  for (const [material, glsl] of Object.entries(skins)) weather(shell, material, glsl, name => name === material)
}
