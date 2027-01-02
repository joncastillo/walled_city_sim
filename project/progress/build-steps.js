// The short version of agentic_workflows/WORKFLOW.md, in the same order.
// Each step: [stage, title, drawing, shown line, line added with narration].
// The spoken words with their expressions are in build-voice.json.
export const steps = [
  ['Research', 'Gather the evidence', 'sources',
    'Photographs, maps and memories show us what stood here in 1989.',
    'As of January 2, 2027, our library holds 1,500+ references, and it continues to grow.'],
  ['Layout', 'Trace the map', 'trace',
    'We draw the outline of each building over a historical survey map.',
    'One known distance sets the scale. A second one checks it.'],
  ['Layout', 'Raise the buildings', 'rise',
    'We count floors in old photographs to estimate each building\'s height.',
    'Where the evidence is uncertain, we record a range.'],
  ['Cutouts', 'Pick out the details', 'crop',
    'We study each photograph closely and list the details to build.',
    'Windows, signs, even buckets. Each one gets its own close-up.'],
  ['Refine', 'Build and compare', 'check',
    'An AI agent builds one object at a time and compares it with the photograph.',
    'A different agent reviews the work and notes what needs correcting.'],
  ['Refine', 'Keep the best version', 'score',
    'Each version is scored, and the best one is kept.',
    'After three attempts with no improvement, we move on to the next object.'],
  ['Motion and light', 'Bring it to life', 'light',
    'Then we add people, sound and light.',
    'We walk through the lanes to check that the routes and doorways work.'],
  ['Feedback', 'Help us correct it', 'feedback',
    'If you remember it differently, please tell us, and we will look again.',
    'Your memory can correct details that photographs miss.'],
]
