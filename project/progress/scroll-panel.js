import './scroll-panel.css'

// Desktop browsers already reserve space for a scrollbar. Phones often hide
// theirs. Only add a visible, draggable indicator when the browser leaves no rail.
export function scrollPanel(content) {
  if (content.parentElement.classList.contains('scroll-panel')) return
  const frame = document.createElement('div')
  frame.className = 'scroll-panel'
  const rail = document.createElement('input')
  rail.type = 'range'
  rail.className = 'scroll-position'
  rail.setAttribute('aria-label', 'Scroll ' + (content.getAttribute('aria-label') || 'content'))
  rail.setAttribute('aria-orientation', 'vertical')
  rail.hidden = true
  content.replaceWith(frame)
  frame.append(content, rail)

  function sync() {
    rail.value = String(content.scrollTop)
  }
  function measure() {
    const style = getComputedStyle(content)
    const border = parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth)
    const nativeWidth = content.offsetWidth - content.clientWidth - border
    const height = content.clientHeight
    const distance = content.scrollHeight - height
    rail.hidden = height === 0 || distance < 2 || nativeWidth > 1
    if (rail.hidden) return
    rail.max = String(distance)
    const thumb = Math.max(24, height * height / content.scrollHeight)
    rail.style.setProperty('--thumb', Math.round(thumb) + 'px')
    sync()
  }
  rail.oninput = () => { content.scrollTop = rail.valueAsNumber }
  content.addEventListener('scroll', sync, { passive: true })
  const sizes = new ResizeObserver(measure)
  sizes.observe(content)
  for (const section of content.children) sizes.observe(section)
}
