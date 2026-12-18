export function errand() {
  const prompt = document.querySelector<HTMLButtonElement>('#action')!
  const objective = document.querySelector<HTMLElement>('#objective')!
  let sauce = false
  let noodles = false
  let served = false
  let done = false

  function guide() {
    if (done) {
      objective.textContent = '"Happy birthday, Mum."\nMum cuts the egg in two. I watch her measure the halves. I still get the bigger one.'
    } else if (served) {
      objective.textContent = 'One egg between us. Mum always gives it to me.'
    } else if (sauce && noodles) {
      objective.textContent = 'Supper for two.\nTake the stairs opposite the noodles. Pass the bar to our red door on 3/F.'
    } else if (sauce) {
      objective.textContent = 'Soy sauce in hand, thanks to Uncle Keung.\nNext door, pick up noodles for two at the workshop.'
    } else if (noodles) {
      objective.textContent = 'Birthday noodles for Mum.\nTalk to Uncle Keung next door at the provisions shop for soy sauce.'
    } else {
      objective.textContent = "Mum thinks I'm just getting soy sauce. It's her birthday.\nTalk to Uncle Keung at the provisions shop."
    }
  }
  guide()

  prompt.onclick = () => {
    if (prompt.hidden || done) return
    prompt.hidden = true
    prompt.blur()
    if (!noodles) noodles = true
    else if (!served) served = true
    else done = true
    guide()
  }
  window.addEventListener('keydown', (e) => {
    if (!e.repeat && e.code === 'Space' && !prompt.hidden && e.target === document.body) prompt.click()
  })

  return {
    collectSauce() {
      if (sauce) return
      sauce = true
      guide()
    },
    update(x: number, z: number, atHome: boolean) {
      if (done) return
      const counter = x > 2.2 && z < -1.4 && z > -2.94
      const show = noodles ? sauce && atHome : counter
      if (prompt.hidden === show) {
        prompt.hidden = !show
        prompt.textContent = !noodles ? 'Pick up noodles for two'
          : served ? 'Give Mum the whole egg' : 'Cook soy sauce noodles'
      }
    },
  }
}
