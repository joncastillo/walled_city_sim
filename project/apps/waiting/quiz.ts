import { drawHost, hosts } from './hosts'
import { questions } from './trivia'

// A cheeky quiz about the walled city. Another host asks each question, and its face shows what it thinks of the answer.
// Three wrong answers end it.
const lives = 3, readFor = 4200
let bag: number[] = []
// No question comes twice until all have been asked.
function next() {
  if (!bag.length) bag = mixed([...questions.keys()])
  return questions[bag.pop()!]
}
export function mixed<One>(list: One[]) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const other = Math.floor(Math.random() * (i + 1));
    [out[i], out[other]] = [out[other], out[i]]
  }
  return out
}

export function quiz(box: HTMLElement, say: (words: string) => void, over: (words: string) => void) {
  let streak = 0, right = 0, wrong = 0, timer = 0, turn = Math.floor(Math.random() * hosts.length)
  const score = () => say('Right ' + right + ' / Lives ' + (lives - wrong) + ' / Streak ' + streak)
  function turnOver() {
    clearTimeout(timer)
    const host = hosts[turn++ % hosts.length], { ask, answers, fact } = next(), { picture, mood } = drawHost(host)
    const words = document.createElement('p'), list = document.createElement('div')
    let done = false
    words.className = 'bubble'
    words.setAttribute('aria-live', 'polite')
    words.textContent = ask
    list.className = 'answers'
    const buttons = mixed(answers).map(answer => {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = answer
      const pick = (event: Event) => {
        // The next question must not take the same touch for an answer.
        event.stopPropagation()
        if (done) return
        done = true
        const good = answer === answers[0], lines = good ? host.right : host.wrong
        if (good) {
          right++
          streak++
          if (streak % 3 === 0 && wrong) wrong--
        } else {
          streak = 0
          wrong++
        }
        button.classList.add(good ? 'good' : 'bad')
        for (const one of buttons) if (one.textContent === answers[0]) one.classList.add('good')
        // A wrong answer shocks the host first, and then it cannot resist.
        mood(good ? 'happy' : 'shocked')
        words.replaceChildren(Object.assign(document.createElement('b'),
        { textContent: lines[Math.floor(Math.random() * lines.length)] }), ' ' + fact)
        score()
        clearTimeout(timer)
        if (right === 8) {
          over('City expert! Eight right with ' + (lives - wrong) + ' lives left.')
          return
        }
        if (wrong === lives) {
          over('Quiz over! You got ' + right + ' right.')
          return
        }
        timer = window.setTimeout(() => {
          if (!good) mood('smug')
          timer = window.setTimeout(turnOver, readFor - 1300)
        }, 1300)
      }
      button.onpointerdown = pick
      button.onkeydown = event => { if (event.key === 'Enter' || event.key === ' ') pick(event) }
      return button
    })
    list.append(...buttons)
    box.replaceChildren(picture, words, list)
    mood('asking')
    timer = window.setTimeout(() => { if (!done) mood('waiting') }, 1500)
  }
  say('Get eight right. Three in a row restore a life.')
  turnOver()
  return () => clearTimeout(timer)
}
