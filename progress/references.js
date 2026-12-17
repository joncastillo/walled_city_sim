import archive from './archive.json'
const gallery = 'https://www.theguardian.com/artanddesign/gallery/2024/nov/19/inside-kowloon-walled-city-in-pictures'
const guardian = path => 'https://i.guim.co.uk/img/media/' + path + '.jpg?width=1020&dpr=1&s=none&crop=none'

export const photos = [
  ...archive.filter(p=>!p.id.startsWith("grs")),
  {
    view: 'passage', title: 'Alley View #2', credit: 'Greg Girard', year: '1990',
    note: 'Compare the clear walking width below the pipe bundles and the broken wet highlights. The street is unidentified.',
    src: 'https://res.cloudinary.com/mplustms/image/upload/w_663/v1627822990/v2/prod/small/008001_008500/008352_003.jpg',
    source: 'https://www.mplus.org.hk/en/collection/objects/kowloon-walled-cityalley-view-2-20181/',
  },
  {
    view: 'stair', title: 'Alley View #3', credit: 'Greg Girard', year: '1990',
    note: 'Compare the dark stair entrance, light on the risers and the narrow, bright shop alongside it.',
    src: 'https://res.cloudinary.com/mplustms/image/upload/w_1000/v1653243417/v2/prod/small/008001_008500/008350_003.jpg',
    source: 'https://www.mplus.org.hk/en/collection/objects/kowloon-walled-cityalley-view-3-20183/',
  },
  {
    view: 'flight', title: 'Aerial view from the southwest', credit: 'Ian Lambot', year: '1989',
    note: 'Check the roof heights, courtyard opening and transition to surrounding streets.',
    src: 'https://res.cloudinary.com/mplustms/image/upload/w_1000/v1666296910/v2/prod/small/000501_001000/000509_002.jpg',
    source: 'https://www.mplus.org.hk/en/collection/objects/kowloon-walled-cityaerial-view-from-the-southwest-2013143/',
  },
  {
    view: 'passage', title: 'Resident street plan', credit: 'Reproduced by Chung Hwa', year: '1980s',
    note: 'Use for lane connections. The reproduction has no verified metric scale.',
    src: 'https://www.chunghwabook.com.hk/upload/2024/08_02/80bfc7d14c878f8984b919e62b9d8bc7.png',
    source: 'https://www.chunghwabook.com.hk/blog/detail/id/404',
  },
  {
    view: 'postman', title: 'The postman', credit: 'Greg Girard', year: '1989',
    note: 'Compare the projecting cabinet, low pipes and channel in the paving. This reconstruction borrows the arrangement. The exact location is unverified.',
    src: 'https://img.atlasobscura.com/c9cBAaj061qXKBajXbCwmFkB79jXib3YMFCKp4UvFBY/rt:fill/w:1200/el:1/q:81/sm:1/scp:1/ar:1/aHR0cHM6Ly9hdGxh/cy1kZXYuczMuYW1h/em9uYXdzLmNvbS91/cGxvYWRzL2Fzc2V0/cy8yYWIyOTczY2Nk/YWUyOTJjMzlfR2ly/YXJkX0tXQ19wb3N0/bWFuQi5qcGc.jpg',
    source: 'https://www.atlasobscura.com/articles/kowloon-walled-city',
  },
  {
    view: 'road', title: 'Tung Tau Tsuen Road', credit: 'Greg Girard', year: '1987',
    note: 'Projecting clinic signs, awnings and occupied balconies above the pavement.',
    src: 'https://res.cloudinary.com/mplustms/image/upload/w_1000/v1665253831/v2/prod/small/008001_008500/008349_003.jpg',
    source: 'https://www.mplus.org.hk/en/collection/objects/kowloon-walled-citytung-tau-tsuen-road-facade-20184/',
  },
  {
    view: 'bedside', title: 'A family interior', credit: 'Greg Girard and Ian Lambot', year: 'Undated',
    note: 'A wall fan, stored bedding, hanging bags and a table shared at mealtime.',
    src: 'https://landscapestories.net/content/1-archive/2017/026-habitare/projects/02-greg-girard/11-greg-girard.jpg',
    source: 'https://landscapestories.net/en/archive/2017/habitare/projects/greg-girard',
  },
  {
    view: 'workshop', title: 'Flour on the office equipment', credit: 'Greg Girard', year: 'Undated',
    note: 'Flour settled on the phones, abacus and ledgers. This view does not identify the roller model.',
    src: guardian('c37b4b1d7d1a96c3059e740630274b63632c263b/0_0_3800_2485/master/3800'),
    source: gallery,
  },
  {
    view: 'workshop', title: 'Family noodle factory', credit: 'Greg Girard', year: 'Undated',
    note: 'The roller, sacks and workbench guide the layout of the workshop.',
    src: guardian('1573356bcb4c7fda0b6f556dd77987e14973846f/0_0_5600_3674/master/5600'),
    source: gallery,
  },
  {
    view: 'barber', title: 'Hairdresser', credit: 'Greg Girard', year: '1989',
    note: 'The mirror, dryer and space behind the chairs are visible. The entrance, dimensions and address are unverified.',
    src: 'https://timigi.com/Stuff/Archive/kowloon/IMAGES/Walled_City037b.jpg',
    source: 'https://timigi.com/Stuff/Archive/kowloon/kowloon.html',
  },
  {
    view: 'alley', title: 'Wet alley', credit: 'Keeping Lee', year: '1987',
    note: 'A low view of signs and overhead wiring. The lighting colours are inferred.',
    src: guardian('09bb432affc46ca76de313deed271c5fb63c99ab/0_0_1976_3320/master/1976'),
    source: gallery,
  },
  {
    view: 'outside', title: 'Caged balconies', credit: 'Ian Lambot', year: '1990',
    note: 'Metal enclosures extend living space and carry laundry beyond the windows.',
    src: guardian('0425a8b23fc4e02b276f3da4ee3fb550f32ba0dd/0_0_2226_2835/master/2226'),
    source: gallery,
  },
  {
    view: 'flight', title: 'South facade', credit: 'Ian Lambot', year: '1989',
    note: 'Compare the changing roof heights and the depth of individual additions.',
    src: guardian('bb8814d7961cc121b02d29d5a96cf336712825e2/0_0_2835_2240/master/2835'),
    source: gallery,
  },
  {
    view: 'rooftop', title: 'Children on the roof', credit: 'Greg Girard', year: '1989',
    note: 'A reference for play space, aerials and the rooftop skyline.',
    src: guardian('98b563767af291ffeaa926add6ad4f787694421f/0_0_5906_3940/master/5906'),
    source: gallery,
  },
  {
    title: 'Water standpipe', credit: 'Ian Lambot', year: '1991',
    note: 'A documented water collection point on Tai Chang Street.',
    src: guardian('61d57d763b5485681e7d1c63e160166a14a668e8/0_0_2480_1902/master/2480'),
    source: gallery,
  },
  ...archive.filter(p=>p.id.startsWith("grs")),
]
