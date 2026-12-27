(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  if (typeof document.body.animate !== 'function') return
  const personal = host => host === 'joncastillo.dev' || host.endsWith('.joncastillo.dev')
  const referrer = document.referrer && new URL(document.referrer)
  if (!motion.matches && referrer && personal(referrer.hostname) && referrer.origin !== location.origin) {
    document.body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' })
  }

  let leaving
  document.addEventListener('click', event => {
    if (motion.matches || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const link = event.target.closest('a[href]')
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return
    if (link.protocol !== 'https:' || !personal(link.hostname) || link.origin === location.origin) return

    event.preventDefault()
    leaving?.cancel()
    leaving = document.body.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-in', fill: 'forwards' })
    leaving.finished.then(() => location.assign(link.href), () => {})
  })

  addEventListener('pageshow', event => { if (event.persisted) leaving?.cancel() })
})()
