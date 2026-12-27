// Keep the same crossfade for changes within a page and navigation between pages.
let active

export function crossfade(update, { slideNews = false } = {}) {
  if (!document.startViewTransition || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return update()
  }
  const root = document.documentElement
  root.toggleAttribute('data-slide-news', slideNews)
  const transition = document.startViewTransition(update)
  active = transition
  const clear = () => { if (active === transition) root.removeAttribute('data-slide-news') }
  transition.finished.then(clear, clear)
  return transition.updateCallbackDone
}
