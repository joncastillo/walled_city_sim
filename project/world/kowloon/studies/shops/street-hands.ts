import { HAND_SHAPES, mixShapes, type HandShape, type Person } from '../../../../components/characters/people'
import { poseHand } from '../../../../components/characters/people/finger-play'

// Static studies. The gestures are inferred from the arms, not resolved in the source notes.
// On the backswing the index trails clear of the other fingers. Keep the last joints soft.
const trailing: HandShape = {
  index: [.14, .25, .12],
  middle: [.23, .34, .17],
  ring: [.31, .42, .22],
  little: [.4, .49, .26],
  thumb: [.22, .04, .09, .12],
  spread: .045,
  aside: { index: -.035 },
}

// A bent arm carries a more cupped hand. The ring and little fingers fold in first.
// The paper is held above the elbow, so the thumb stays free of the fingertips.
const cupped: HandShape = {
  index: [.32, .48, .24],
  middle: [.46, .64, .34],
  ring: [.56, .76, .42],
  little: [.65, .82, .47],
  thumb: [.43, -.04, .21, .24],
  spread: .018,
  aside: { index: -.018 },
}

export function streetHands(who: Person, study: 'shutter' | 'nightFront' | 'spill') {
  const rest = HAND_SHAPES.rest
  // These shapes use right-hand axes. Mirror the thumb and finger spread together.
  switch (study) {
    case 'shutter':
      poseHand(who, 'L', cupped)
      poseHand(who, 'R', trailing)
      break
    case 'nightFront':
      poseHand(who, 'L', mixShapes(trailing, rest, .25))
      poseHand(who, 'R', mixShapes(rest, cupped, .35))
      break
    case 'spill':
      poseHand(who, 'L', mixShapes(rest, cupped, .6))
      poseHand(who, 'R', mixShapes(rest, trailing, .2))
      break
  }
}
