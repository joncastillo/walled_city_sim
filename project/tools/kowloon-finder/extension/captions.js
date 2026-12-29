// Runs in Chrome's isolated world. No page data leaves the tab.
globalThis.kowloonCaptions = (() => {
  const city = /(?:\bwalled[\s_-]*city\b|kowloon[\s_-]*walled[\s_-]*city|#kwc\b|\u57ce[\u5be8\u7826])/iu
  const district = /\bkowloon|\u4e5d[\u9f8d\u9f99]/iu
  const book = /\bcity[\s_-]*of[\s_-]*darkness/i
  const index = /(?:^|\s)(?:\((\d{1,2})\)|(\d{1,2})[.):])(?=\s|[A-Za-z\u3400-\u9fff])/gu

  function classify(text) {
    if (city.test(text)) return 'city'
    if (district.test(text)) return 'district'
    // Girard also lists this title in the credits of unrelated photographs.
    if (book.test(text) && !/(?:links? to )?books? (?:in|via) (?:my )?bio|other books|available (?:at|from)/i.test(text)) return 'book'
    return null
  }

  function match(caption) {
    const text = caption.normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/gu, '')
      .replace(/[\u2010-\u2015]/gu, '-').replace(/\s+/gu, ' ').trim()
    const kind = classify(text)
    if (!kind) return null
    const labels = Array.from(text.matchAll(index), m => ({
      number: Number(m[1] || m[2]), start: m.index, end: m.index + m[0].length,
    }))
    // Only attach a number to a link when the caption actually numbers the set.
    const numbered = labels.length > 1 && labels.every(({ number }, i) => number === i + 1)
    const slides = []
    if (numbered) {
      for (const [i, label] of labels.entries()) {
        const words = text.slice(label.end, labels[i + 1]?.start).split(/\s+#/)[0]
        const hit = classify(words)
        if (hit === 'city' || hit === 'district') slides.push({ number: label.number, kind: hit })
      }
    }
    return { kind, numbered: numbered ? labels.length : null, slides }
  }

  return { match }
})()
