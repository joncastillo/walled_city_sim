// The short version of agentic_workflows/WORKFLOW.md, in the same order.
// Each step: [stage, title, drawing, shown line, line added with narration].
// The spoken words with their expressions are in build-voice.json.
export const steps = [
  ['Research', 'Hunt for clues', 'sources',
    'Photos, maps and memories show us what stood here in 1989.',
    'Our library holds more than 1,500 references, and it keeps growing.'],
  ['Layout', 'Trace the map', 'trace',
    'We draw the outline of every building over an old survey map.',
    'One known distance sets the scale. A second one catches our mistakes.'],
  ['Layout', 'Raise the buildings', 'rise',
    'We count floors in photos to work out how tall each one stood.',
    'When we can\'t be sure, we write down a range.'],
  ['Cutouts', 'Pick out the details', 'crop',
    'We search each photo, corner by corner, for things to build.',
    'A window, a sign, a bucket. Each one gets its own close-up.'],
  ['Refine', 'Build and compare', 'check',
    'An AI agent builds one object and holds it up against the photo.',
    'A different agent checks the work and points out what is wrong.'],
  ['Refine', 'Try, try again', 'score',
    'Every try gets a score. Only the best one stays.',
    'After three tries with no gain, we stop and keep the winner.'],
  ['Motion and light', 'Bring it to life', 'light',
    'Then we add people, sound and light.',
    'We walk Mei through the lanes to check that every doorway works.'],
  ['Feedback', 'You correct us', 'feedback',
    'Remember it differently? Tell us, and we\'ll check it again.',
    'Even the shape of a water tank matters.'],
]
