// A settings form is a snapshot. Polling the queue must not replace a draft.
import { $, make, post } from './contributor.js'
import { editPopup } from './popup.js'

const models = [
  ['sonnet', 'Claude Sonnet', 'claude'],
  ['claude-fable-5-2', 'Claude Fable', 'claude'],
  ['codex', 'Codex (GPT Astra)', 'codex'],
]
const pill = 'min-h-10 rounded-lg border border-white/20 bg-black/15 px-2 text-sm font-medium text-stone-200 ' +
  'hover:bg-white/10 aria-pressed:border-orange-200/75 aria-pressed:bg-orange-200/15 aria-pressed:text-orange-100 ' +
  'disabled:cursor-not-allowed disabled:opacity-40'
const numberStyle = 'h-10 w-full min-w-0 rounded-lg border border-white/25 bg-black/25 px-3 text-base text-white tabular-nums'

function group(label) {
  const block = make('div', 'py-3 first:pt-1')
  block.setAttribute('role', 'group')
  block.setAttribute('aria-label', label)
  block.append(make('h3', 'mb-2 text-sm font-semibold text-stone-100', label))
  return block
}

function choose(row, value, label, on, select) {
  const button = Object.assign(make('button', pill, label), { type: 'button', ariaPressed: String(on) })
  button.value = value
  button.onclick = () => {
    for (const other of row.querySelectorAll('button')) other.ariaPressed = String(other === button)
    select(value)
  }
  row.append(button)
  return button
}

function modelChoices(helper, draft) {
  const block = group('AI models')
  const row = make('div', 'grid grid-cols-3 gap-1.5 sm:gap-2')
  for (const [id, name, tool] of models) {
    const button = Object.assign(make('button', pill + ' max-sm:px-1 max-sm:text-xs', name), {
      type: 'button', ariaPressed: String(draft.selected_models.includes(id)),
      disabled: Array.isArray(helper.ready) && !helper.ready.includes(tool),
    })
    if (button.disabled) {
      button.title = 'Install and sign in to ' + (tool === 'claude' ? 'Claude Code' : 'Codex') + ' on your helper computer.'
      button.ariaLabel = name + '. ' + button.title
    }
    button.onclick = () => {
      const active = draft.selected_models.includes(id)
      draft.selected_models = active ? draft.selected_models.filter(model => model !== id) : [...draft.selected_models, id]
      button.ariaPressed = String(!active)
    }
    row.append(button)
  }
  block.append(row)
  return block
}

function budget(draft) {
  const block = group('Weekly contribution limit')
  const row = make('div', 'grid grid-cols-3 gap-1.5 sm:gap-2')
  const amount = Object.assign(make('input', numberStyle), { type: 'number', required: true })
  const unit = make('span', 'shrink-0 text-sm text-stone-300')
  const line = make('label', 'mt-2 flex items-center gap-3')
  line.append(amount, unit)
  const values = { tokens: draft.weekly_cap || 1000000, usd: draft.weekly_usd || 5 }
  const current = draft.weekly_cap ? 'tokens' : draft.weekly_usd ? 'usd' : 'none'
  function update(kind) {
    line.hidden = amount.disabled = kind === 'none'
    if (kind !== 'none') {
      const tokens = kind === 'tokens'
      unit.textContent = tokens ? 'AI tokens per week' : 'USD equivalent per week'
      Object.assign(amount, { value: values[kind], min: tokens ? 1 : 0.01, max: tokens ? Number.MAX_SAFE_INTEGER : 1000000,
        step: tokens ? 1 : 0.01, inputMode: tokens ? 'numeric' : 'decimal' })
    }
    amount.oninput = () => {
      if (kind !== 'none') values[kind] = amount.value
      draft.weekly_cap = kind === 'tokens' ? amount.valueAsNumber : 0
      draft.weekly_usd = kind === 'usd' ? amount.valueAsNumber : 0
    }
    amount.oninput()
  }
  for (const [kind, label] of [['none', 'No limit'], ['tokens', 'AI tokens'], ['usd', 'USD value']]) {
    choose(row, kind, label, current === kind, update)
  }
  update(current)
  block.append(row, line)
  return block
}

function reserve(helper, draft) {
  const block = group('Keep for yourself')
  const row = make('div', 'flex flex-wrap gap-1.5 sm:gap-2')
  const presets = helper.reserves || [0, 10, 25, 50]
  const custom = Object.assign(make('input', numberStyle + ' pr-6 pl-2'), {
    id: 'custom-reserve', ariaLabel: 'Custom percentage to keep', type: 'number', inputMode: 'numeric',
    required: true, min: 0, max: 100, step: 1, placeholder: 'Custom',
    value: presets.includes(draft.reserve) ? '' : draft.reserve,
  })
  const field = make('label', 'relative min-w-26 flex-1')
  field.append(custom, make('span', 'pointer-events-none absolute top-2 right-2 text-stone-300', '%'))
  for (const n of presets) {
    const button = choose(row, n, n + '%', n === draft.reserve, value => {
      draft.reserve = value
      custom.value = ''
      custom.required = false
    })
    button.classList.add('grow', 'tabular-nums')
  }
  custom.required = custom.value !== ''
  custom.oninput = () => {
    for (const other of row.querySelectorAll('button')) other.ariaPressed = 'false'
    custom.required = true
    draft.reserve = custom.valueAsNumber
  }
  row.append(field)
  block.append(row)
  return block
}

function whenLimited(draft) {
  const block = group('When Claude or Codex reaches its weekly limit')
  const row = make('div', 'grid grid-cols-2 gap-2')
  for (const [wait, title, description] of [
    [false, 'Return the task', 'Stop the helper and shut down any rented machine.'],
    [true, 'Wait and resume', 'Keep the task until reset. Rental charges may continue.'],
  ]) {
    const button = choose(row, wait, title, wait === draft.beyond_weekly, value => { draft.beyond_weekly = value })
    button.classList.add('p-2.5', 'text-left', 'content-start')
    button.append(make('span', 'mt-1 block text-xs leading-snug font-normal text-stone-300', description))
  }
  block.append(row)
  return block
}

function retries(helper, draft) {
  const block = group('AI retry limit')
  block.id = 'refine-rule'
  const base = 3, floor = helper.refine_min || base
  const row = make('div', 'grid grid-cols-8 gap-1 sm:gap-2')
  const detail = make('p', 'mt-2 text-sm leading-snug text-stone-300')
  function select(value) {
    draft.refine_limit = value
    const limit = Math.max(value, floor)
    for (const option of row.children) option.ariaPressed = String(Number(option.value) === limit)
    detail.textContent = 'The AI keeps the best version after ' + limit + ' tries in a row without improvement. A higher score restarts the count.'
  }
  for (let n = base; n <= 10; n++) {
    const button = choose(row, n, n, false, select)
    button.disabled = n < floor
    button.classList.add('px-0', 'tabular-nums')
  }
  select(draft.refine_limit)
  block.append(row, detail, make('p', 'mt-1 text-xs text-stone-300', helper.project_rule
    ? 'This changes the project default, including rented helpers.'
    : 'Shared objects use the highest retry limit requested.'))
  return block
}

function snapshot(helper) {
  return {
    selected_models: [...(helper.selected_models || [])], reserve: helper.reserve || 0,
    weekly_cap: helper.weekly_cap || 0, weekly_usd: helper.weekly_usd || 0,
    beyond_weekly: Boolean(helper.beyond_weekly), refine_limit: helper.refine_limit || 3,
  }
}

async function saveSettings(initial, draft, refresh) {
  const changes = {}
  for (const key of Object.keys(initial)) {
    if (key === 'refine_limit') continue
    if (JSON.stringify(initial[key]) !== JSON.stringify(draft[key])) changes[key] = draft[key]
  }
  const preferencesChanged = Object.keys(changes).length > 0
  const retryChanged = draft.refine_limit !== initial.refine_limit
  if (preferencesChanged) {
    const result = await post('helper', changes)
    if ('reserve' in changes && result.reserve !== changes.reserve) {
      throw Error('This server could not save the custom percentage.')
    }
    Object.assign(initial, changes)
  }

  // Project defaults and personal settings use separate server permissions.
  if (retryChanged) {
    try {
      await post('helper', { refine_limit: draft.refine_limit })
    } catch (error) {
      if (!preferencesChanged) throw error
      await refresh()
      throw Error('Other settings saved. Could not save the retry limit. ' + error.message)
    }
  }
  if (preferencesChanged || retryChanged) await refresh()
}

export function bindSettings(current, refresh) {
  $('open-settings').onclick = () => {
    const helper = current()
    if (!helper) return
    const initial = snapshot(helper)
    let draft = snapshot(helper)
    const fields = make('div', 'divide-y divide-white/15')
    fields.id = 'helper-fields'
    function render() {
      fields.replaceChildren(
        modelChoices(helper, draft), budget(draft), reserve(helper, draft),
        whenLimited(draft), retries(helper, draft),
      )
    }
    render()
    editPopup({
      id: 'settings', title: 'Helper settings', body: fields, width: 40,
      save: () => saveSettings(initial, draft, refresh),
      reset() {
        draft = snapshot({ selected_models: ['sonnet', 'codex'], weekly_cap: 1000000 })
        render()
      },
    })
  }
}
