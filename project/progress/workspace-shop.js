// Share the standalone shop's own markup, assets and purchase controls.
// Import it only on the first visit. The workspace already has a header and session.
import shopPage from './shop.html?raw'
import shopPhoto from './keung-store.webp'
import { $ } from './contributor.js'
import './shop.css'

let shop
export async function openShop(person) {
  if (!shop) {
    const fragment = document.createElement('template')
    fragment.innerHTML = shopPage
    const source = fragment.content
    source.querySelector('#shop-views img[src="./keung-store.webp"]').src = shopPhoto
    const view = source.querySelector('.workspace-shell')
    for (const link of view.querySelectorAll('a[href^="/progress/contributions.html#"]')) link.href = link.hash
    $('shop-panel').replaceChildren(...view.children, source.querySelector('#shop-views'), source.querySelector('#shop-preview'))
    shop = import('./shop.js').catch(error => { shop = null; throw error })
  }
  const { refresh } = await shop
  refresh(person)
}
