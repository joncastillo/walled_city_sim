// Use the original box UVs for the edges. The scan repeats across the entire wall.
export const contactWear = `
  vec2 border = min(panelUV, 1. - panelUV);
  vec2 dx = dFdx(panelUV), dy = dFdy(panelUV);
  vec3 px = dFdx(wallPosition), py = dFdy(wallPosition);
  float jacobian = max(abs(dx.x * dy.y - dx.y * dy.x), 1.e-10);
  vec2 metres = vec2(length(px * dy.y - py * dx.y), length(py * dx.x - px * dy.x)) / jacobian;
  vec2 inset = border * metres;
  float edge = coverage.w > .5 ? min(inset.x, inset.y) : 1.;
  float abrasion = wall * min(1., exposure);
  float grit = texture2D(wear, vMapUv * 2.86).r;
  float gouge = smoothstep(.43, .76, grit + .33 * (age - .5) - edge * 6.);
  float chip = (1. - smoothstep(.001, .009 + gouge * .042, edge)) * gouge * abrasion;
  vec3 core = mix(vec3(.32,.24,.17), vec3(1.19,1.07,.84), grit);
  finish = mix(finish, core, .9 * chip);
  float scratch = texture2D(wear, vMapUv * vec2(.8, 9.)).r;
  finish *= 1. - .43 * smoothstep(.67,.93,scratch) * (1. - smoothstep(.02,.18,edge)) * abrasion;

  if (contact.w > 0.) {
    float run = abs(wallPosition.z - contact.x);
    float zone = 1. - smoothstep(contact.y + .03, contact.y + .29, run + (age - .5) * .24);
    float lift = base + (grit - .5) * .014;
    float slat = abs(mod(mod(lift, .34) - .056 + contact.z * .5, contact.z) - contact.z * .5);
    float rub = 1. - smoothstep(.009,.045,slat);
    float stain = zone * (1. - smoothstep(contact.w + .03, contact.w + .12, lift));
    float scrape = smoothstep(.34,.74,scratch + .3 * (age - .5));
    finish *= mix(vec3(1.),vec3(.48,.29,.18),stain * (.16 + .84 * rub * scrape));
    finish += .24 * stain * rub * smoothstep(.73,.93,grit);
  }
`
