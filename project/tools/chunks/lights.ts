import * as T from 'three'

// The lamps and the sun of the scene, for the list of chunks. A client places its own lights from these.
// Colours are linear. A lamp's strength is in candela and its reach in metres, as Three counts them.
type Any = Record<string, any>
const shown = (node: T.Object3D | null): boolean => !node || node.visible && shown(node.parent)
const round = (n: number) => Math.round(n * 1000) / 1000

export function lightsOf(root: T.Object3D) {
  const lamps: object[] = [], at = new T.Vector3(), to = new T.Vector3()
  let sun: object | undefined
  root.traverse(node => {
    // Rooms the web game lights from baked maps. It keeps no live light there, so the building lists their lamps.
    if (node.userData.fixedLamps) lamps.push(...node.userData.fixedLamps)
    const light = node as T.Light & Any
    if (!light.isLight || light.userData.trafficHeadlight) return
    // Some lights move between fittings as the viewer walks. Export their fixed locations instead.
    if (light.userData.chunkLights) {
      lamps.push(...light.userData.chunkLights)
      return
    }
    // The game switches a room's lamps on only while the player is near, so a lamp that is off now is still listed.
    const lit = shown(light)
    if (!lit && (light.isDirectionalLight || !light.isPointLight && !light.isSpotLight)) return
    light.getWorldPosition(at)
    const common = { at: at.toArray().map(round), color: light.color.toArray().map(round), strength: round(light.intensity) }
    if (light.isDirectionalLight) sun = { ...common, toward: light.target.getWorldPosition(to).toArray().map(round) }
    if (!light.isPointLight && !light.isSpotLight) return
    // Lights that stand in for the sky or for bounced light are marked, so a client that has both can leave them out.
    // 'daylight' marks window light, but also room lamps that burn by day; those name their full power (2026-12-27).
    const room = light.userData.power !== undefined
    const fill = !room && !!(light.userData.daylight || light.userData.sky || light.userData.pool)
    if (room) common.strength = round(light.userData.power)
    const nightOnly = typeof light.userData.nightPower === 'number'
    if (nightOnly) common.strength = round(light.userData.nightPower)
    const tube = light.isPointLight && light.userData.tube
    lamps.push({ ...common, reach: round(light.distance), fill, lit, room,
      ...(nightOnly ? { nightOnly: true } : {}),
      ...(tube ? { tube: tube.span.map(round), tubeRadius: Math.round(tube.radius * 10000) / 10000 } : {}),
      ...(light.isSpotLight ? { toward: light.target.getWorldPosition(to).toArray().map(round), angle: round(light.angle) } : {}) })
  })
  return { lamps, sun }
}

export { rainOf } from '../../engine/lighting/outdoor.ts'
