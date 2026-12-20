import * as T from 'three'

// One small tile of random values shared by the wall shaders. A texture read compiles far faster than hash noise,
// which the driver inlines at every use.
const size = 256, data = new Uint8Array(size * size * 4)
for (let i = 0, a = 12345; i < data.length; i++) { a = (Math.imul(a, 1103515245) + 12345) >>> 0; data[i] = a >>> 24 }
export const noiseTile = new T.DataTexture(data, size, size)
noiseTile.wrapS = noiseTile.wrapT = T.RepeatWrapping
noiseTile.magFilter = noiseTile.minFilter = T.LinearFilter
noiseTile.needsUpdate = true
