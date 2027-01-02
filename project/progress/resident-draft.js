// Keep what somebody types on their own device, so a reload does not lose it. It goes when it is sent or cleared.
const PLACE = 'kowloon.resident-draft'
const FIELDS = ['place', 'period', 'name', 'contact']

export function draft(text, details) {
  const fields = FIELDS.map(name => details.elements[name])
  const filled = () => [text, ...fields].some(field => field.value.trim())
  return {
    get filled() { return filled() },
    // 'about' says what the words belong to: { topic, typing, scene, pin }.
    save(about) {
      try {
        if (!filled()) return localStorage.removeItem(PLACE)
        localStorage.setItem(PLACE, JSON.stringify({ ...about, text: text.value, fields: fields.map(field => field.value) }))
      } catch { /* Without storage the words stay until the page closes. */ }
    },
    // Fill the page again and return what the words were about, or null.
    restore() {
      try {
        const saved = JSON.parse(localStorage.getItem(PLACE))
        if (!saved) return null
        text.value = saved.text
        fields.forEach((field, n) => { field.value = saved.fields[n] ?? '' })
        return saved
      } catch { return null }
    },
    clear() {
      for (const field of [text, ...fields]) field.value = ''
      try { localStorage.removeItem(PLACE) } catch { /* Nothing was kept. */ }
    },
  }
}
