// The steps that are drawn from scratch. Each is a function of the canvas, the loaded pictures and a time from 0 to 1,
// so a step can be drawn at any moment. To add one, write it in its own file and list it here and in build-steps.js.
import { survey } from './survey.js'
import { gaps } from './gaps.js'
import { team } from './team.js'
import { faces } from './faces.js'
import { people } from './people.js'
import { play } from './play.js'

export { aerialFrame } from './aerials.js'
export { loadRoofs } from './survey.js'
export { faceFrames } from './faces.js'
export const scenes = { survey, gaps, team, faces, people, play }
