// Each word is its own piece, so the style sheet can move it. See "Moving words" in about-fit.css.
export function write(line, text) {
  line.replaceChildren(...text.split(' ').flatMap((word,i) => {
    const piece = document.createElement('span')
    piece.className = 'word'
    piece.style.setProperty('--i',i)
    piece.textContent = word
    return [piece,' ']
  }))
}
