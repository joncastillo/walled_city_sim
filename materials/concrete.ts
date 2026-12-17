import * as T from 'three'

// Poly Haven's Concrete Floor Worn 001 covers a 3 m square.
export function concreteFloor() {
  const loader = new T.TextureLoader().setPath('/surfaces/concrete_floor_worn_001/')
  function repeat(file: string) {
    const map = loader.load(file)
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = 4
    return map
  }
  const map = repeat('Diffuse.jpg')
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshStandardMaterial({
    map,
    color: '#bab9ad',
    normalMap: repeat('nor_gl.jpg'),
    normalScale: new T.Vector2(0.82, 0.82),
    roughnessMap: repeat('Rough.jpg'),
    roughness: 0.83,
  })
}
