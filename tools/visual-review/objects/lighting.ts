import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { Vec } from './models'

export type Switches = { key: boolean, fill: boolean, edge: boolean, sky: boolean }
export type LightName = keyof Switches
export type Setup = {
  eye: Vec, at: Vec, fov: number, lights: Switches, azimuth: number,
  elevation: number, exposure: number, strength: number, grid: boolean
}

export function preset(state: Setup, name: string): Setup {
  const grazing = name === 'grazing', silhouette = name === 'edge'
  return {
    ...state, lights:{key:!silhouette,fill:!silhouette && !grazing,edge:!grazing,sky:!silhouette},
    exposure:1, strength:grazing ? 2.2 : 1, azimuth:grazing ? -80 : -38, elevation:grazing ? 9 : 43,
  }
}

export const initial = (): Setup => preset({eye:[0,0,1],at:[0,0,0],fov:36,grid:true} as Setup, 'neutral')

export function lighting(scene: T.Scene, renderer: T.WebGLRenderer) {
  const room = new RoomEnvironment()
  const generator = new T.PMREMGenerator(renderer)
  const env = generator.fromScene(room,.06)
  generator.dispose()
  room.dispose()
  const key = new T.DirectionalLight(0xfff8ee,3)
  const fill = new T.DirectionalLight(0xe6f3ff,1.1)
  const edge = new T.DirectionalLight(0xffebd0,2.7)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  key.castShadow = true
  key.shadow.mapSize.set(1536,1536)
  scene.add(key,fill,edge,key.target,fill.target,edge.target)
  const ground = new T.Mesh(new T.PlaneGeometry(1,1),new T.ShadowMaterial({opacity:.48}))
  ground.rotation.x = -Math.PI/2
  ground.receiveShadow = true
  scene.add(ground)
  const grid = new T.GridHelper(24,24,0x6d787e,0x7e898f)
  Object.assign(grid.material,{transparent:true,opacity:.155,depthWrite:false})
  scene.add(grid)
  function place(box: T.Box3, radius: number) {
    const centre=box.getCenter(new T.Vector3())
    const plane=centre.clone()
    plane.y=box.min.y-.0001*radius
    ground.position.copy(plane)
    ground.scale.setScalar(radius*50)
    grid.position.copy(plane)
    const steps=[1,2,5,10].map(x=>x*10**Math.floor(Math.log10(radius/3)))
    const pitch=steps.find(x=>x>=radius/3)!
    grid.scale.setScalar(pitch)
    for (const light of [key,fill,edge]) light.target.position.copy(centre)
    key.shadow.normalBias=.0016*radius
    key.shadow.bias=-.00005
    const s=radius*1.15
    Object.assign(key.shadow.camera,{left:-s,right:s,top:s,bottom:-s,near:.2*radius,far:12*radius})
    key.shadow.camera.updateProjectionMatrix()
    return pitch
  }
  function apply(settings: Setup, radius: number, camera: T.PerspectiveCamera) {
    const aim = (light:T.DirectionalLight, angle:number, height:number) => {
      const az = T.MathUtils.degToRad(angle) + Math.atan2(
        camera.position.x-settings.at[0],camera.position.z-settings.at[2])
      const elevation = T.MathUtils.degToRad(90-height)
      light.position.setFromSphericalCoords(radius*4,elevation,az).add(light.target.position)
    }
    aim(key,settings.azimuth,settings.elevation)
    aim(fill,56,20)
    aim(edge,148,48)
    key.intensity = 3*settings.strength
    for (const [name,light] of Object.entries({key,fill,edge})) light.visible=settings.lights[name as LightName]
    scene.environment=settings.lights.sky ? env.texture : null
    scene.environmentIntensity=.45
    ground.visible=key.visible && key.intensity>0
    grid.visible=settings.grid
    renderer.toneMappingExposure=settings.exposure
  }
  return {apply,place}
}
