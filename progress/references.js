import catalogue from './archive.json'
const archive = catalogue.map(p=>({...p,src:'/references/'+(p.file || p.id+'.jpg')}))
const gallery = 'https://www.theguardian.com/artanddesign/gallery/2024/nov/19/inside-kowloon-walled-city-in-pictures'

export const photos = [
  {
    title:'City of anarchy / cutaway', credit:'Adolfo Arranz / SCMP', year:'2013',
    note:'Illustrative section with shops, homes and roof services. Room positions are approximate.',
    src:'/references/arranz.jpg', source:'https://2014.sopawards.com/wp-content/uploads/2014/06/City-of-anarchy.pdf',
  },
  {
    title:'Illustrated cross-section', credit:'Kowloon Walled City / panorama detail', year:'1997 publication',
    note:'Compare room depths, stairs and workspaces. Detail reproduced via Reddit.',
    src:'/references/panorama.jpg', source:'https://i.redd.it/2lqlnngndgad1.jpeg',
  },
  {
    title:'Street map detail', credit:'Kai Fong Association', year:'1985',
    note:'Detail of the eastern streets. See figure 2 for the complete plan.',
    src:'/references/map-1985.png', source:'https://eprints.gla.ac.uk/132415/7/132415.pdf#page=4',
  },
  ...archive.filter(p=>!p.id.startsWith("grs")),
  {
    view: 'passage', title: 'Alley View #2', credit: 'Greg Girard', year: '1990',
    note: 'Compare the clear walking width below the pipe bundles and the broken wet highlights. The street is unidentified.',
    src: '/references/study-0.jpg',
    source: 'https://www.mplus.org.hk/en/collection/objects/kowloon-walled-cityalley-view-2-20181/',
  },
  {
    view: 'stair', title: 'Alley View #3', credit: 'Greg Girard', year: '1990',
    note: 'Compare the dark stair entrance, light on the risers and the narrow, bright shop alongside it.',
    src: '/references/study-1.jpg',
    source: 'https://www.mplus.org.hk/en/collection/objects/kowloon-walled-cityalley-view-3-20183/',
  },
  {
    view: 'flight', title: 'Aerial view from the southwest', credit: 'Ian Lambot', year: '1989',
    note: 'Check the roof heights, courtyard opening and transition to surrounding streets.',
    src: '/references/study-2.jpg',
    source: 'https://www.mplus.org.hk/en/collection/objects/kowloon-walled-cityaerial-view-from-the-southwest-2013143/',
  },
  {
    view: 'passage', title: 'Resident street plan', credit: 'Reproduced by Chung Hwa', year: '1980s',
    note: 'Use for lane connections. The reproduction has no verified metric scale.',
    src: '/references/study-3.png',
    source: 'https://www.chunghwabook.com.hk/blog/detail/id/404',
  },
  {
    view: 'postman', title: 'The postman', credit: 'Greg Girard', year: '1989',
    note: 'Compare the projecting cabinet, low pipes and channel in the paving. This reconstruction borrows the arrangement. The exact location is unverified.',
    src: '/references/study-4.jpg',
    source: 'https://www.atlasobscura.com/articles/kowloon-walled-city',
  },
  {
    view: 'road', title: 'Tung Tau Tsuen Road', credit: 'Greg Girard', year: '1987',
    note: 'Projecting clinic signs, awnings and occupied balconies above the pavement.',
    src: '/references/study-5.jpg',
    source: 'https://www.mplus.org.hk/en/collection/objects/kowloon-walled-citytung-tau-tsuen-road-facade-20184/',
  },
  {
    view: 'bedside', title: 'A family interior', credit: 'Greg Girard and Ian Lambot', year: 'Undated',
    note: 'A wall fan, stored bedding, hanging bags and a table shared at mealtime.',
    src: '/references/study-6.jpg',
    source: 'https://landscapestories.net/en/archive/2017/habitare/projects/greg-girard',
  },
  {
    view: 'workshop', title: 'Flour on the office equipment', credit: 'Greg Girard', year: 'Undated',
    note: 'Flour settled on the phones, abacus and ledgers. This view does not identify the roller model.',
    src: '/references/study-7.jpg',
    source: gallery,
  },
  {
    view: 'workshop', title: 'Family noodle factory', credit: 'Greg Girard', year: 'Undated',
    note: 'The roller, sacks and workbench guide the layout of the workshop.',
    src: '/references/study-8.jpg',
    source: gallery,
  },
  {
    view: 'barber', title: 'Hairdresser', credit: 'Greg Girard', year: '1989',
    note: 'The mirror, dryer and space behind the chairs are visible. The entrance, dimensions and address are unverified.',
    src: '/references/study-9.jpg',
    source: 'https://timigi.com/Stuff/Archive/kowloon/kowloon.html',
  },
  {
    view: 'alley', topics:['alley'], title: 'Wet alley', credit: 'Keeping Lee', year: '1987',
    note: 'A low view of signs and overhead wiring. The lighting colours are inferred.',
    src: '/references/study-10.jpg',
    source: gallery,
  },
  {
    view: 'outside', title: 'Caged balconies', credit: 'Ian Lambot', year: '1990',
    note: 'Metal enclosures extend living space and carry laundry beyond the windows.',
    src: '/references/study-11.jpg',
    source: gallery,
  },
  {
    view: 'flight', title: 'South facade', credit: 'Ian Lambot', year: '1989',
    note: 'Compare the changing roof heights and the depth of individual additions.',
    src: '/references/study-12.jpg',
    source: gallery,
  },
  {
    view: 'rooftop', title: 'Children on the roof', credit: 'Greg Girard', year: '1989',
    note: 'A reference for play space, aerials and the rooftop skyline.',
    src: '/references/study-13.jpg',
    source: gallery,
  },
  {
    title: 'Water standpipe', credit: 'Ian Lambot', year: '1991',
    note: 'A documented water collection point on Tai Chang Street.',
    src: '/references/study-14.jpg',
    source: gallery,
  },
  ...archive.filter(p=>p.id.startsWith("grs")),
]
