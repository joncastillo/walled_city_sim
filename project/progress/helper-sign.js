// The helper uses a hammer with a lamp. The resting pose and animations are in site-header.css.
import { make } from './contributor.js'

const ART = '<svg viewBox="0 0 32 32" fill="none" aria-hidden="true">' +
  '<rect x="17" y="23" width="13" height="6" rx="1" fill="#b3261e"/>' +
  '<g class="hammer" stroke="currentColor" stroke-linecap="round"><path d="M6 24L19 11" stroke-width="3"/>' +
  '<rect x="14" y="7" width="12" height="6" rx="1.5" transform="rotate(45 20 10)" fill="currentColor" stroke="none"/></g>' +
  '<path class="spark" d="M29 20l2-2M30 23h2M27 18l1-3" stroke="#ffc17d" stroke-width="1.5" stroke-linecap="round"/>' +
  '<circle class="lamp" cx="27.5" cy="5" r="3" fill="#6fd08c"/>' +
  // An hourglass, shown in place of the hammer while the AI's usage limit is waited out.
  '<g class="glass" stroke="#ffc17d" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 5h12M6 27h12M8 5c0 7 8 7 8 11s-8 4-8 11M16 5c0 7-8 7-8 11s8 4 8 11"/></g>' +
  // A broken link, shown only while the helper has lost its connection.
  '<g class="cut" stroke="#ff6b5e" stroke-width="2.2" stroke-linecap="round"><path d="M3 9l4-4a3 3 0 014 4l-1 1M9 13l-1 1a3 3 0 01-4-4M3 3l12 12"/></g></svg>'

// The words for a helper stopped by its AI's usage limit.
export const limitWords = limit => (limit.kind === 'week' ? 'Weekly limit reached' : 'AI token limit reached') + '. Resets ' +
  new Date(limit.until).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })

export function usageTools(helper) {
  const selected = helper.selected_models
  return ['claude', 'codex'].filter(tool => {
    const enabled = Array.isArray(selected)
      ? selected.some(model => (model === 'codex' ? 'codex' : 'claude') === tool)
      : [tool, 'both'].includes(helper.tools)
    return enabled && (!Array.isArray(helper.ready) || helper.ready.includes(tool))
  })
}

export function helperState(helper) {
  if (helper.stopping) return 'resting'
  if (helper.online && helper.paused) return 'resting'
  if (helper.limit) return 'limit'
  if (helper.lost) return 'lost'
  if (helper.paused) return 'resting'
  return helper.doing ? 'tapping' : 'waiting'
}

// What the helper is doing right now, for the line under the picture.
export function helperNow(helper) {
  const state = helperState(helper)
  if (state === 'limit') return limitWords(helper.limit)
  if (state === 'lost') return 'Lost its connection'
  if (state === 'resting') return 'Paused'
  if (!helper.doing) return 'Waiting for a task'
  // The step comes in words such as 'Claude is at work'. An old helper does not send one.
  const { title, step } = helper.doing
  return step ? step[0].toUpperCase() + step.slice(1) : 'Working on: ' + title
}

export function helperArt(helper, size) {
  const art = make('span', 'helper-art inline-flex shrink-0 text-ivory ' + helperState(helper))
  art.innerHTML = ART.replace('<svg ', '<svg width="' + size + '" height="' + size + '" ')
  return art
}

const statuses = { tapping: 'Working', waiting: 'Waiting', resting: 'Paused', limit: 'At limit', lost: 'Offline' }

export function meterName(helper, tool) {
  if (tool === 'codex') return 'GPT Astra'
  const names = { sonnet: 'Claude Sonnet', 'claude-fable-5-2': 'Claude Fable', fable: 'Claude Fable',
    opus: 'Claude Opus', haiku: 'Claude Haiku' }
  const active = names[helper.doing?.model]
  if (active) return active
  const selected = helper.selected_models?.filter(model => model !== 'codex') ?? [helper.model]
  return selected.length === 1 && names[selected[0]] || 'Claude'
}

// The header sign also shows when a helper loses its connection or hits a usage limit.
export function headerSign(holder, helper) {
  holder.hidden = helper.stopped || (!helper.online && !helper.lost && !helper.limit && !helper.stopping)
  if (holder.hidden) return
  // The model the task in hand is for, as the task names it: Sonnet, Astra or Fable.
  const model = helper.doing?.model ? helper.doing.model[0].toUpperCase() + helper.doing.model.slice(1) + ' helper' : 'Helper'
  const state = helperState(helper)
  const words = helper.stopping ? 'Stop requested. Waiting for the helper to exit.'
    : state === 'limit' ? limitWords(helper.limit)
    : state === 'lost' ? 'Your helper lost its connection. Its task is kept for it for ' + helper.keeps + ' minutes.'
    : state === 'resting' ? 'Your helper is connected and paused'
    : state === 'tapping' ? model + ' at work on: ' + helper.doing.title
    : 'Your helper is connected and waiting for a task'
  // The picture is drawn again only when something changed, so the hammer does not start over at every reading.
  if (holder.dataset.words === words) return
  holder.dataset.words = words
  Object.assign(holder, { title: words, ariaLabel: words })
  const status = helper.stopping ? 'Stopping' : statuses[state]
  holder.replaceChildren(helperArt(helper, 30), make('span', 'site-header-short-label', status))
}
