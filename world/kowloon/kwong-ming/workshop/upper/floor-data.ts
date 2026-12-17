// Metres in street coordinates. Front bays count from zero, west to east.
export const rearUnits = {
  small: { door:-11.54, window:[-12.33,-11.54,1.1,.9] },
  wide: { door:-9.12, window:[-9.67,-8.52,.98,1.02] },
} as const

type Floor = {
  rear: (keyof typeof rearUnits)[]
  privateToilets: number[]
  sharedToilet: boolean
}

export const floors: Floor[] = [
  { rear:['wide'], privateToilets:[], sharedToilet:false },
  { rear:[], privateToilets:[], sharedToilet:true },
  { rear:[], privateToilets:[0,2], sharedToilet:false },
  { rear:['wide'], privateToilets:[0], sharedToilet:true },
  { rear:['small','wide'], privateToilets:[1], sharedToilet:true },
]
