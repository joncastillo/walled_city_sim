// Paints the wall pictures it is sent the names of, away from the page.
import { pictures, type PictureName } from './list'
import { paintWall } from './paint'

const page = self as unknown as { onmessage: (event: MessageEvent<PictureName>) => void, postMessage(message: unknown, give: Transferable[]): void }
page.onmessage = ({ data: name }) => {
  const painted = paintWall(pictures[name])
  page.postMessage({ name, painted }, [painted.color.buffer, painted.shape.buffer, painted.normals.buffer])
}
