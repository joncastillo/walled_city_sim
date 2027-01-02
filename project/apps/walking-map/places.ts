import surroundings from './surroundings.json'

const marks:Record<string,string> = {
  'tai-shrine':'Shrine beside 8 Tai Chang Street', 'west-shrine':'Shrine south of No. 22',
  'tai-well':'Well beside 8 Tai Chang Street', 'well-2a':'Well beside 2A',
  'km-latrine':'Public latrine near Kwong Ming Street', 'back-latrine':'Public latrine beside No. 13',
}

type Place = { name:string, at:number[], source:string, span:number }

function list() {
  const inside:Place[] = [{name:'Yamen',at:[480,365],source:'Resident plan',span:270}]
  const outside:Place[] = []
  const services:Place[] = []
  for (const {id,kind,name,at,years} of surroundings) {
    if (!name || kind==='height' || name==='Factory') continue
    const source = kind==='ride' ? '1989 aerial photograph' : years + (years.includes(' and ') ? ' surveys' : ' survey')
    const [x,y] = at
    if (kind==='mark' && id) {
      inside.push({name:marks[id] || name, at, source, span:105})
      continue
    }
    if (kind==='hill') {
      outside.push({name,at,source,span:855})
      continue
    }
    if (kind==='parcel') {
      outside.push({name,at,source:'1988 market, 1989 use unconfirmed',span:690})
    } else if (name==='Basketball courts') {
      outside.push({name,at,source:'1989 survey and aerials',span:410})
    } else if (name==='Church') {
      outside.push({name:name+(y<0?' / North':' / Grampian Road'), at, source, span:340})
    } else if (name==='Latrine and refuse point') {
      outside.push({name:name+(y<900?' / Park':' / South'),at,source,span:300})
    } else if (name==='Transformer') {
      const near = y>1000?'Garden':x< -500?'Junction Road':x<0?'West park':x<900?'Lung Chun Road':x<1100?'Ball courts':'Bazaar'
      services.push({name:name+' / '+near, at, source, span:186})
    } else if (name==='Electric substation') {
      const near = x< -500?'Junction Road':x<0?'Carpenter Road':'College'
      services.push({name:name+' / '+near, at, source, span:240})
    } else if (name==='Pump house' || name==='Water tank or tower') {
      services.push({name,at,source,span:240})
    } else if (kind==='ride') {
      outside.push({name,at,source,span:550})
    } else if (kind==='field' || kind==='court') {
      const near = kind==='field' ? x<0?'West':'Southeast' : name==='Badminton court' ? y<300?'North':'South' : ''
      outside.push({name:near ? name+' / '+near : name, at, source, span:480})
    } else if (name==='Kowloon City Market') {
      outside.push({name,at,source,span:670})
    } else if (name==='Carpenter Road Park' && x>0) {
      outside.push({name,at,source,span:950})
    } else if (!['Pavilion','Public latrine','Playground','Car park','Carpenter Road Park'].includes(name)) {
      outside.push({name,at,source,span:name==='Hau Wong Temple'?190:340})
    }
  }
  return [inside,outside,services]
}

export function placeMenu(select:HTMLSelectElement, visit:(place:Place)=>void) {
  const places:Place[] = []
  const groups = ['In the city','Surrounding streets','Water and power']
  for (const [i,items] of list().entries()) {
    const group=document.createElement('optgroup')
    group.label=groups[i]
    for (const item of items.sort((a,b)=>a.name.localeCompare(b.name))) {
      group.append(new Option(item.name,String(places.length)))
      places.push(item)
    }
    select.append(group)
  }
  select.onchange=()=>{
    if (!select.value) return
    visit(places[Number(select.value)])
    select.value=''
  }
}
