// What an agent says in its speech bubble, in the game and in the side panel of the site's pages.
// A report such as "the tea stall from the shops queue, after scoring the kettle 75 of 100" becomes two plain
// sentences: what the agent scored, then what it is on now. The name of the queue is left out.
export function said(doing: string, done: boolean) {
  const scored = doing.match(/^(.*?),? after scoring (.+?) (\d+(?:\.\d+)?) of 100\.?$/i)
  const thing = (scored ? scored[1] : doing).replace(/ from the [\w' -]+ queue$/i, '')
  if (!scored) return done ? 'I just finished ' + thing + '!' : 'I am working on ' + thing + '.'
  return 'I scored ' + scored[2] + ' ' + scored[3] + '/100. ' + (done ? 'I also finished ' + thing + '!' : 'Now working on ' + thing + '.')
}
