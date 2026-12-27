import { execFileSync } from 'node:child_process'

const rules = [
  [/\/repair-stall\.ts$/, ['repair']],
  [/^game\/stories\/knocks\//, ['repair','water']],
  [/^components\/characters\/(people|worker)\/.*\.(ts|glb)$/, ['keeper','salon']],
  [/^components\/retail\/.*\.(ts|glb)$/, ['provisions','keeper','stock','fresh']],
  [/^engine\/(lens|occlusion)\./, ['alley','barber','salon','night','nightWindow']],
  [/^engine\/lighting\/day-sources\.ts$/, ['nightWindow']],
  [/\/shops\/(distance|service-court)\.ts$/, ['overlook']],
  [/^apps-project\/weather\.ts$/, ['night','moon']],
  [/^components\/weather\/clouds\//, ['line']],
  [/\/upper\/casement\.ts$/, ['drying']],
  [/\/upper\/aerials\.ts$/, ['line']],
  [/\/kwong-ming\/postman\.ts$/, ['postman']],
  [/\/upper\/rear-/, ['fourth','fifth']],
  [/\/kowloon\/daylight\.ts$/, ['skyline','northSky','alley']],
  [/\/kwong-ming\/washstand\.ts$/, ['sink']],
  [/^materials\/patches\.ts$/, ['grit','passage']],
  [/\/kwong-ming\/staff\.ts$/, ['salon','keeper']],
  [/\/kwong-ming\/threshold-wear\.ts$/, ['barber','noodles']],
  [/\/kwong-ming\/end-runs\.ts$/, ['northFeed','southFeed']],
  [/\/kwong-ming\/wiring\.ts$/, ['alley','boards']],
  [/\/hairdresser\/sweep\.ts$/, ['sweep']],
  [/\/upper\/sealed-door\.ts$/, ['sealedInside','sealedHall']],
  [/\/shops\/shared\/(counter-stock|stock)\.ts$/, ['stock']],
  [/\/hairdresser\/(storage|fittings)\.ts$/, ['storage']],
  [/\/kwong-ming\/(painted|hanging-boards)\.ts$/, ['boards']],
  [/\/kwong-ming\/(metalwork|shutter-paper)\.ts$/, ['shutter']],
  [/\/shops\/traffic\.ts$/, ['traffic','road']],
  [/\/upper\/lips\.ts$/, ['lips']],
  [/\/hairdresser\/gate\.ts$/, ['transom','barber']],
  [/\/shops\/shared\/open-shop\.ts$/, ['bicycles','grocer','clinic','herbs']],
  [/\/shops\/noodle\/noodle-front\.ts$/, ['slider','partition']],
  [/\/shops\/provisions\/provisions\.ts$/, ['provisions']],
  [/\/plumbing\/wash-corner\//, ['barWC','washroom']],
  [/\/household\/exhaust-fan\//, ['vent']],
  [/\/retail\/cold-case\//, ['fresh']],
  [/\/shops\/shared\/fresh-stock\.ts$/, ['fresh']],
  [/\/kwong-ming\/electrical\.ts$/, ['meters']],
  [/\/upper\/loft\.ts$/, ['ladder','loft']],
  [/\/kwong-ming\/shared-toilet\.ts$/, ['streetWC','barWC']],
  [/\/upper\/fourth-room\.ts$/, ['renter','fourth']],
  [/\/upper\/third-floor\.ts$/, ['kitchenette','joined']],
  [/\/upper\/joined-home\.ts$/, ['flats','joined']],
  [/\/upper\/(sleeping-bay|flat-fabric)\.ts$/, ['flats','panFlat']],
  [/\/upper\/bar-seating\.ts$/, ['booths']],
  [/\/upper\/business\.ts$/, ['trades','shared','bar','metal']],
  [/\/kwong-ming\/frontages\.ts$/, ['steps','alley']],
  [/\/south\/walk\/delivery\.ts$/, ['delivery']],
  [/\/kwong-ming\/standpipe\.ts$/, ['water']],
  [/\/upper\/(family|kitchen|plan|conversion|washroom)\.ts$/, ['home','conversion','washroom']],
  [/^components\/plumbing\/pipe\/.*\.ts$/, ['alley', 'barber']],
  [/\/upper\/household(s|-row)\.ts$/, ['firstHall','flats']],
  [/\/hairdresser\/mirror\.ts$/, ['salon','barber']],
  [/\/approach\/upper-faces\.ts$/, ['passage','northSky','roadUp']],
  [/\/kwong-ming\/(grade|paving-steps)\.ts$/, ['steps']],
  [/\/kwong-ming\/(overhangs|sky-gaps)\.ts$/, ['alley', 'skyline']],
  [/\/lung-chun-back\/rubber\/.*\.ts$/, ['rubber']],
  [/^components\/weather\/rain\//, []],
  [/\/upper\/stair-core\.ts$/, ['climb','lowerSteps']],
  [/\/upper\/glazing\.ts$/, ['flat', 'laundry']],
  [/\/upper\/(roof-stairs|ascent|index|plan)\.ts$/, ['rooftop']],
  [/\/upper\/(roof-play|aerials)\.ts$/, ['rooftop']],
  [/\/tung-tau-tsuen\/shops\/frontage\.ts$/, ['roadUp', 'roadEdge']],
  [/\/tung-tau-tsuen\/shops\/.*\.ts$/, ['road']],
  [/\/tung-tau-tsuen\/approach\/.*\.ts$/, ['passage']],
  [/\/south\/walk\/exit-front\.ts$/, ['outside']],
  [/\/shops\/sundries\/(shop|counter)\.ts$/, ['shop']],
  [/\/south\/walk\/.*\.ts$/, ['outside']],
  [/\/south\/frontage\/block\.ts$/, ['rooftop']],
  [/\/south\/frontage\/.*\.ts$/, ['outside']],
  [/\/studies\/hairdresser\/(.*\.ts|surface-light\.(json|webp))$/, ['salon','barber']],
  [/^engine\/lighting\/surface-bake\.ts$/, ['salon','barber']],
  [/\/upper\/(flat-details|bedding|dining|rooms|storage)\.ts$/, ['flat']],
  [/\/upper\/conversion\.ts$/, ['conversion']],
  [/\/upper\//, ['flat', 'laundry', 'rooftop']],
  [/\/washroom\.ts$/, ['washroom']],
  [/\/home(-plan|-dining|-bed|-shade)?\.ts$/, ['bedside']],
  [/\/residential-front\.ts$/, ['neighbours']],
  [/\/salon\.ts$/, ['barber']],
  [/\/(accounts|flour-dust)\.ts$/, ['accounts','noodles']],
  [/\/(factory|factory-stock|flour)\.ts$/, ['workshop']],
  [/\/stair\.ts$/, ['stair']],
  [/\/south-passage\.ts$/, ['outside']],
  [/\/(street|frontages|directions|washstand|metalwork|wiring|electrical|leaks)\.ts$/, ['alley']],
  [/\/kwong-ming\/probes\.(ts|png)$/, ['noodles','salon','fresh']],
  [/\/kwong-ming\/(indirect\.ts|pavement\.png)$/, ['bounce']],
  [/^materials\/wet\.ts$|\/kwong-ming\/lighting\.ts$/, ['alley']],
  [/\/kowloon\/navigation\.ts$/, []],
]

export function capturePlan(last, head) {
  if (!last || !/^[a-f0-9]{40}$/.test(last)) return []
  const changed = execFileSync('git', ['diff', '--name-only', last, head], { encoding: 'utf8' }).split('\n')
    .map(file => file.replace(/^project\//, ''))
  const result = new Set()
  if (changed.some(file => /^(game\/stories\/observations\/|apps-project\/surroundings\.)|\/(standpipe|running-water)\.ts$/.test(file))) {
    result.add('water')
    result.add('tap')
  }
  if (changed.some(file => /^game\/(dialogue|stories\/(prologue|errand))\//.test(file))) {
    result.add('mother')
    result.add('handoff')
  }
  const doors = changed.includes('components/architecture/panel-door/index.ts')
  if (doors) {
    result.add('threshold')
    result.add('flat')
  }
  const flats = changed.some(file => file.endsWith('/upper/household-row.ts'))
  const glazing = changed.some(file => file.endsWith('/upper/glazing.ts'))
  const paving = changed.some(file => file.endsWith('/kwong-ming/paving-steps.ts'))
  const mirror = changed.some(file => file.endsWith('/hairdresser/mirror.ts') || file.endsWith('/hairdresser/indirect.ts'))
  const mobileOnly = changed.includes('engine/mobile-lights.ts')
  const cabinetry = changed.includes('materials/reclaimed.ts')
  if (cabinetry) for (const view of ['storage','sweep','stock','clinic','kitchen','loft','workshop','shop']) result.add(view)
  const movedMeters = changed.some(f => f.endsWith('/kwong-ming/electrical.ts')) &&
    changed.some(f => f.endsWith('/upper/households.ts'))
  const infill = changed.some(file => file.endsWith('/upper/sealed-door.ts'))
  const windows = changed.some(file=>file.endsWith('/upper/casement.ts'))
  const court = changed.some(file=>file.endsWith('/shops/service-court.ts'))
  const sinkCorner = changed.some(f => f.endsWith('/shops/provisions/provisions.ts')) &&
    changed.some(f => f.endsWith('/kwong-ming/frontages.ts'))
  for (const file of changed) {
    if (sinkCorner && /(kwong-ming\/frontages|shops\/provisions\/provisions)\.ts$/.test(file)) {
      result.add('sinkCorner')
      continue
    }
    if (changed.includes('apps-project/weather.ts') && (file.endsWith('/kowloon/daylight.ts') || file.endsWith('/weather/clouds/index.ts'))) continue
    if (file.endsWith('.md')) continue
    if (windows && /\/upper\/(glazing|rooms)\.ts$/.test(file)) continue
    if (court && file.endsWith('/shops/traffic.ts')) continue
    if ((court || changed.includes('materials/pools.ts')) && file.endsWith('/kowloon/daylight.ts')) continue
    if (cabinetry && /\/(upper|hairdresser|shops|south\/walk)\//.test(file)) continue
    if (infill && file.endsWith('/upper/conversion.ts')) continue
    if (movedMeters && /\/(upper\/(households\.ts|index\.ts|README\.md)|kwong-ming\/frontages\.ts)$/.test(file)) continue
    if (flats && /\/upper\/(index|ascent|stair-core)\.ts$/.test(file)) continue
    if (doors && (file.endsWith('/upper/index.ts') || file.endsWith('/kwong-ming/home.ts'))) continue
    if (glazing && file.endsWith('/upper/index.ts')) continue
    if ((mobileOnly || paving || mirror) && file.endsWith('/kwong-ming/street.ts')) continue
    const rule = rules.find(([pattern]) => pattern.test(file))
    if (rule) for (const view of rule[1]) result.add(view)
  }
  return [...result]
}
