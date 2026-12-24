import { homeCeiling, homeFloor, homeWall } from './acupuncturist'
import { dado, span, tall, wallTexel } from './clinic'
import type { Picture } from './paint'

export const pictures = {
  // Shallow lips and no pockmarks: deep ones read as craters and printed outlines.
  'clinic-wall': { texel: wallTexel, span, tall, dado, width: 1536, tooth: 1, marks: .55 },
  'home-wall': { texel: homeWall, span: 3.84, tall: 2.56, dado: 0, width: 1536, tooth: .12, marks: .3 },
  'home-floor': { texel: homeFloor, span: 1.6, tall: 1.6, dado: 0, width: 1024, tooth: .12, marks: .35 },
  'home-ceiling': { texel: homeCeiling, span: 2.4, tall: 2.4, dado: 0, width: 1024, tooth: .2, marks: .3 },
} satisfies Record<string, Picture>
export type PictureName = keyof typeof pictures
export const names = Object.keys(pictures) as PictureName[]
