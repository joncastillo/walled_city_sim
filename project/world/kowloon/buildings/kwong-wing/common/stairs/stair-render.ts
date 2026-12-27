import { entryGoing, floorY, lot, stair } from '../../plan'

// P38 has a pale, largely continuous render. The dark skirt follows the
// treads. Use the same coat on both halves of the entrance wall, including
// the strip above the first slab where the old material changed abruptly.
export const stairRender = `
  if (wall > .8 && hallWorld.x >= rearX - .001 &&
      hallWorld.z >= ${(stair.inner + .049).toFixed(3)} && hallWorld.z <= ${(lot.south + .001).toFixed(3)}) {
    float along = clamp((hallWorld.x - ${stair.landing.toFixed(3)}) / ${stair.tread}, 0., 8.);
    float firstPitch = clamp((${stair.foot.toFixed(3)} - hallWorld.x) / ${entryGoing}, 0., 16.);
    float atEntrance = step(${stair.divide - .001}, hallWorld.z);
    float course = mix(along,16.-along,atEntrance);
    float stepSize = ${((floorY(2) - floorY(1)) / 16).toFixed(4)};
    float flight = hallWorld.y - hallLimits.z - course * stepSize;
    float gap = mod(flight + .06, stepSize * 16.) - .06;
    float boot = gap - (ceil(course) - course) * stepSize;
    if (flight < -.06) {
      gap = hallWorld.y - firstPitch * atEntrance * ${floorY(1) / 16};
      boot = hallWorld.y - ceil(firstPitch) * atEntrance * ${floorY(1) / 16};
    }
    vec2 face = vec2(hallWorld.x + hallWorld.z, hallWorld.y);
    float cloud = texture2D(wear, face * vec2(.19,.24)).r;
    float drag = texture2D(wear, face * vec2(.54,.067)).r;
    float pore = texture2D(wear, face * 2.7).r;
    float rub = 1. - smoothstep(.01,.19,abs(gap-.91+.09*(cloud-.5)));
    float toe = 1. - smoothstep(.03,.23,boot+.085*(pore-.5));
    float dampFoot = 1. - smoothstep(.07,.62,boot+.35*(drag-.5));
    float lime = .84+.21*cloud+.14*pore+.09*age;
    vec3 baseCoat = vec3(.56,.505,.419) * lime;
    float chalk = smoothstep(.64,.78,.55*cloud+.24*pore+.21*drag+.22*toe+.08*dampFoot);
    baseCoat = mix(baseCoat,vec3(.26,.234,.193)*(.82+.42*grit),chalk);
    baseCoat *= 1.-.19*rub*drag-.27*dampFoot*cloud-.28*toe;
    baseCoat *= 1.-.25*smoothstep(.68,.83,.81*drag+.19*age)*dampFoot;
    diffuseColor.rgb = mix(baseCoat, diffuseColor.rgb, .21);
    #ifndef USE_LIGHTMAP
      if (abs(hallWorld.z - ${stair.divide}) < .051) diffuseColor.rgb *= .51;
    #endif
  }`

// The entrance flight crosses the edge between two independently exposed
// lightmaps. Feather their indirect light to a shared value at the slab edge.
// Limit this to the continuous stair walls, leaving the flats and lane alone.
export const entranceLight = `
  #ifdef USE_LIGHTMAP
    if (hallWorld.z >= ${stair.divide + .049} && hallWorld.z <= ${lot.south + .001} &&
        hallWorld.x >= ${lot.west.toFixed(3)} && hallWorld.x < ${stair.foot} && wall > .8) {
      float split = hallWorld.y - (hallLimits.z - .2);
      float nearJoin = 1.-smoothstep(.0, .77, abs(split));
      float towardsStreet = smoothstep(${stair.landing}, ${stair.foot}, hallWorld.x);
      vec3 bounce = vec3(.52,.54,.58) * (.65 + .68*towardsStreet);
      reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, diffuseColor.rgb*bounce, nearJoin);
    }
  #endif`
