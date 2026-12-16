export function errand() {
  const prompt=document.querySelector<HTMLButtonElement>('#action')!
  const objective=document.querySelector<HTMLElement>('#objective')!
  let pickedUp=false
  let home=false
  prompt.onclick=()=>{
    if(home) {
      objective.textContent='Home in time for supper'
      home=false
      pickedUp=false
      prompt.hidden=true
      return
    }
    pickedUp=true
    prompt.hidden=true
    objective.textContent='Bring the noodles home to the red door'
  }
  window.addEventListener('keydown',e=>{
    if(!e.repeat&&e.code==='Space'&&!prompt.hidden&&e.target===document.body)prompt.click()
  })
  return (x:number,z:number)=>{
    if(objective.textContent==='Home in time for supper')return
    home=pickedUp&&z>6.12
    const counter=x>2.2&&z< -3.2
    const show=home||(!pickedUp&&counter)
    if(prompt.hidden===show) {
      prompt.hidden=!show
      prompt.textContent=home?'Go home':'Collect noodles'
    }
  }
}
