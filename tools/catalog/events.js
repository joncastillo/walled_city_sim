// Keep the selected group and search in the URL, so a reader can bookmark either.
get('guide').onclick = () => show('Directory guide',
  '<p>Search filenames, commands or tasks. Pick a group to see its files. Press / to focus search and Escape to close a file.</p>'+
  '<h3>How to read usage</h3>'+Object.entries(usage).map(([label,body]) => '<p>'+flag(label)+' '+text(body)+'</p>').join('')+
  '<p>Static references show where a file is mentioned. They do not confirm a successful run. Use the folder guide for setup.</p>')
query.oninput = () => navigate({ q:query.value, mode:null, file:null },true)
for (const key of filters) get(key).onchange = () => navigate({ [key]:get(key).value, mode:'files' })
function reset() {
  state = {}
  navigate({})
}
get('reset').onclick = reset
get('more').onclick = () => {
  const index = visible
  visible += 36
  render(true)
  get('results').children[index]?.focus()
}
document.addEventListener('click',async event => {
  const button = event.target.closest('button')
  if (!button) return
  const action = button.dataset
  if (action.copy) {
    let copied = false
    try {
      await navigator.clipboard.writeText(action.copy)
      copied = true
    } catch {
      const range = document.createRange()
      range.selectNodeContents(button.previousElementSibling)
      const selection = getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      copied = document.execCommand('copy')
    }
    button.textContent = copied ? 'Copied' : 'Selected'
    setTimeout(() => { button.textContent = 'Copy' },1500)
    return
  }
  if (action.file) return navigate({file:action.file},dialog.open)
  if (action.reset!==undefined) reset()
  else if (action.browse) {
    state = {}
    navigate({folder:action.browse})
  } else if (action.folder) navigate({folder:action.folder})
  else if (action.area) navigate({area:action.area,folder:null})
  else if (action.mode) navigate({mode:action.mode,folder:null})
  else return
  scrollTo(0,0)
})
dialog.addEventListener('click',event => {
  if (event.target===dialog) {
    const box = dialog.getBoundingClientRect()
    if (event.clientX<box.left || event.clientX>box.right || event.clientY<box.top || event.clientY>box.bottom) dialog.close()
  }
})
dialog.onclose = () => {
  if (state.file) {
    const previous = state.file
    navigate({file:null},true)
    document.querySelector('[data-file="'+CSS.escape(previous)+'"]')?.focus({preventScroll:true})
  }
}
window.addEventListener('keydown',event => {
  if (event.key==='/' && document.activeElement!==query && !dialog.open && !event.ctrlKey && !event.metaKey) {
    event.preventDefault()
    query.focus()
    query.select()
  }
})
window.addEventListener('hashchange',() => render())
render()
