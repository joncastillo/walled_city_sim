import * as T from 'three'
import { entries } from '../materials/review/objects'
import { snapshot, type Sample } from '../../../tools/visual-review/objects/models'

const aerial='library/1da03187b8c73ee706ab4af3'

const one = (title:string, build:()=>Promise<T.Object3D>):Sample => ({
  title, load: async()=>({after:await snapshot(title,await build())}),
})

function blocks(title:string, subject:string, choose:(id:string)=>boolean):Sample {
  return {
    ...one(title,async()=>{
      const { Blocks } = await import('../../world/kowloon/ground/city/surfaces')
      const { shells } = await import('../../world/kowloon/ground/city/masonry')
      const out = new Blocks()
      shells(out,choose)
      // Diagnostic clay. Keep colours that identify doors, roofs and walls.
      return out.finish(title,()=>new T.MeshStandardMaterial({vertexColors:true,roughness:.82}))
    }),subject,reference:aerial,
  }
}

export const samples:Record<string, Sample> = {
  'bird-cage':{
    title:'Bamboo birdcage',
    async load(){
      const { birdCage } = await import('../../components/household/bird-cage')
      return {before:await snapshot('Standard cane',birdCage()),
              after:await snapshot('Aged cane',birdCage(.18,{aged:true}))}
    },
  },
  'sewing-machine':one('Treadle sewing machine',async()=>
    (await import('../../components/household/sewing-machine')).sewingMachine()),
  'mahjong':one('Mahjong table',async()=>(await import('../../components/household/mahjong')).mahjongTable()),
  'wall-fan':one('Wall fan',async()=>(await import('../../components/household/wall-fan')).wallFan()),
  'tai-chang':{
    ...one('Tai Chang standpipe',async()=>(await import('../../world/kowloon/ground/city/street')).taiChangPost()),
    subject:'place/standpipe',
  },
  'lung-chun-160':blocks('160 Lung Chun Road','building/lung-chun-160',id=>id==='lung-chun-160'),
  'corner':blocks('Southwest corner','group/southwest',id=>
    ['lung-chun-160','lung-chun-158','lung-chun-156-154','sai-9-5','west-10-south','west-12-11'].includes(id)),
  'lung-chun':blocks('Lung Chun frontage','group/lung-chun',id=>id.startsWith('lung-chun-') || id==='back-13'),
  'mei-tung':blocks('Mei Tung House extension','building/mei-tung-house',id=>id==='mei-tung-house'),
  'mei-po':blocks('Mei Po House','building/mei-po-house',id=>id==='mei-po-house'),
  'city':blocks('City roof study','group/roofline',()=>true),
}

for (const [id,entry] of Object.entries(entries)) {
  const title=id[0].toUpperCase()+id.slice(1).replaceAll('-',' ')
  samples[id]=one(title,()=>entry.build(false))
}
