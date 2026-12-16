// Local speculative plan in metres. All footprints share the same collision data.
export const fixtures=[
  [2.4,5.47,-1.64,-.72],
  [4.57,5.46,-5.3,-1.66],
  [2.55,4.5,-5.31,-4.46],
  [-1.49,-.92,1.55,2.45],
  [-1.49,-.89,-6.7,-5.3],
  [1.02,1.5,3.1,3.95]
]
export function openAt(x:number,z:number,r=.21) {
  const lane=x> -1.32+r&&x<1.32-r&&z> -11.7+r&&z<7.74-r
  const doorway=x>1&&x<2&&Math.abs(z+3)<.88-r
  const shop=x>1.5+r&&x<5.5-r&&Math.abs(z+3)<2.325-r
  return (lane||doorway||shop)&&!fixtures.some(([a,b,c,d])=>x>a-r&&x<b+r&&z>c-r&&z<d+r)
}
