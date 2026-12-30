import { count, make } from './contributor.js'
import { showInfo } from './popup.js'
import { API_TOKENS_PER_CONTRIBUTOR_TOKEN, ASTRA_TOKEN_MULTIPLIER, AVATAR_WELCOME_TOKENS,
  FABLE_TOKEN_MULTIPLIER, INTERACTIVE_ANSWER_CREDITS } from '../tools/contribute/shop.js'

export function openCredits(person, shop) {
  const wallet = person.earned_tokens
  const body = make('div', 'space-y-4 px-5 pb-5 text-sm')
  const list = make('dl', 'grid grid-cols-[1fr_auto] gap-2 border-y border-white/15 py-3 tabular-nums')
  if (wallet) {
    const { earned, left, spent, welcome = 0, interactive = 0 } = wallet
    for (const [label, value] of [['Welcome bonus', welcome], ['Shared AI tokens', earned - welcome - interactive],
      ['Interactive reviews', interactive], ['Spent', spent], ['Available', left]]) {
      const highlight = label === 'Available' ? 'font-semibold text-orange-200' : ''
      list.append(make('dt', highlight, label), make('dd', 'text-right ' + highlight, count(value)))
    }
    body.append(list)
  }
  const points = [
    ['Get started', 'New contributors receive ' + count(AVATAR_WELCOME_TOKENS) + ' Kowloon Credits.'],
    ['Share AI tokens', 'Earn 1 credit for every ' + count(API_TOKENS_PER_CONTRIBUTOR_TOKEN) +
      ' AI tokens you share. Astra earns ' + ASTRA_TOKEN_MULTIPLIER + ' times the base rate and Fable earns ' +
      FABLE_TOKEN_MULTIPLIER + ' times. Fractions carry over.'],
    ['Review drafts', 'In Interactive mode, each answer you send under Tasks earns ' + INTERACTIVE_ANSWER_CREDITS + ' extra credits.'],
  ]
  for (const [title, text] of points) {
    const block = make('div')
    block.append(make('h3', 'font-semibold text-orange-200', title), make('p', 'mt-1', text))
    body.append(block)
  }
  const link = Object.assign(make('a', 'link inline-flex min-h-10 items-center underline', "Visit Uncle Keung's shop"), { href: shop })
  link.onclick = () => link.closest('dialog').close()
  body.append(link)
  showInfo({ id: 'credit-window', title: 'How to earn credits', body, width: 29 })
}
