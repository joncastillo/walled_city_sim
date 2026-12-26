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
    const light = node as T.Light & Any
    if (!light.isLight) return
    // The game switches a room's lamps on only while the player is near, so a lamp that is off now is still listed.
    const lit = shown(light)
    if (!lit && (light.isDirectionalLight || !light.isPointLight && !light.isSpotLight)) return
    light.getWorldPosition(at)
    const common = { at: at.toArray().map(round), color: light.color.toArray().map(round), strength: round(light.intensity) }
    if (light.isDirectionalLight) sun = { ...common, toward: light.target.getWorldPosition(to).toArray().map(round) }
    if (!light.isPointLight && !light.isSpotLight) return
    // Lights that stand in for the sky by day are marked, so a client with real sky light can leave them out.
    const fill = !!(light.userData.daylight || light.userData.sky || light.userData.pool)
    lamps.push({ ...common, reach: round(light.distance), fill, lit,
      ...(light.isSpotLight ? { toward: light.target.getWorldPosition(to).toArray().map(round), angle: round(light.angle) } : {}) })
  })
  return { lamps, sun }
}
