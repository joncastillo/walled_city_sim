// The questions of the quiz (quiz.ts). The first answer is the right one; they are mixed up on the screen.
// 'fact' must be true and checked, as it is what a player remembers. Jokes are about pipes and planes, never about the
// people who lived there. Checked on 2026-12-26 against Wikipedia's "Kowloon Walled City" and "Kowloon Walled City Park".
export type Question = { ask: string, answers: string[], fact: string }

export const questions: Question[] = [
  { ask: 'Why did the builders stop at about 14 storeys?', answers: ['Jumbo jets', 'They ran out of stairs', 'A shy architect',
    'Tall pigeons'],
    fact: 'Planes to Kai Tak Airport, 800 m away, came in right over the roofs.' },
  { ask: 'About how many people lived here in 1987?', answers: ['33,000', '330', '3,300', 'Just Kevin'],
    fact: 'A survey counted about 33,000, on a plot the size of a few football pitches.' },
  { ask: 'How wide was a typical alley?', answers: ['1 to 2 metres', '10 metres', 'Two buses', 'One polite cat'],
    fact: 'Most were only 1 to 2 metres wide. Breathe in, please.' },
  { ask: 'How many city water pipes fed the whole place?', answers: ['Eight', 'Eight hundred', 'None, just rain', 'One very long straw'],
    fact: 'Eight municipal pipes. More water came from wells.' },
  { ask: 'What was the city known for having lots of?', answers: ['Unlicensed dentists', 'Golf courses', 'Windmills', 'Parking'],
    fact: 'Dentists and doctors without a Hong Kong licence could work here. Say "aah".' },
  { ask: 'How could you cross the city without touching the ground?', answers: ['Upstairs passages', 'A zip line', 'By goat',
    'Strong opinions'],
    fact: 'Stairs and passages upstairs ran from the north side to the south.' },
  { ask: 'What stands on the site today?', answers: ['A park', 'A car park', 'A bigger city', 'A sulking crane'],
    fact: 'Kowloon Walled City Park opened in December 1995.' },
  { ask: 'What was here long before the towers?', answers: ['A Chinese fort', 'A theme park', 'A volcano', 'Your lost umbrella'],
    fact: 'It became a coastal fort in 1847, and an outpost watched the salt trade long before that.' },
  { ask: 'Which old building survived everything?', answers: ['The yamen', 'The casino', 'The lighthouse', 'The bouncy castle'],
    fact: 'The yamen, an old government office, still stands in the middle of the park.' },
  { ask: 'Who filmed in the empty city before it came down?', answers: ['Jackie Chan', 'Charlie Chaplin', 'A lost penguin', 'The dentists'],
    fact: 'Scenes of his 1993 film Crime Story were shot here, with real explosions.' },
  { ask: 'What covered the rooftops?', answers: ['TV antennas and washing', 'Swimming pools', 'Snow', 'Regret'],
    fact: 'Antennas, clothes lines and water tanks. People crossed between roofs on ladders.' },
  { ask: 'What did the government still deliver here?', answers: ['The post', 'Pizza', 'Elephants', 'Good news'],
    fact: 'Letters came, even to alleys with no daylight.' },
  { ask: 'How big was a typical flat?', answers: ['23 square metres', '230 square metres', 'A football pitch', 'Yes'],
    fact: 'About 23 square metres, so people added balconies and rooftop rooms.' },
  { ask: 'What barely reached the bottom alleys?', answers: ['Sunlight', 'Noodles', 'Gossip', 'Gravity'],
    fact: 'The buildings stood so close that some alleys had fluorescent lamps instead.' },
]
