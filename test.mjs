import test from 'node:test'
import assert from 'node:assert/strict'
import {World,idx,N,dirs,rng} from './sim.mjs'
import {view} from './view.js'
import {ShaderLib} from './three.module.min.js'
const center=idx(0,0)
function empty(){
 const s=new World()
 s.w.fill(0);s.h.fill(6);s.tree.fill(0);s.wet.fill(0);s.grass.fill(0);s.animals=[]
 return s
}
test('same seed reproduces island and evolution',()=>{
 const a=new World(49),b=new World(49)
 for(let i=0;i<100;i++){a.step();b.step()}
 assert.deepEqual(a.h,b.h);assert.deepEqual(a.w,b.w);assert.deepEqual(a.animals,b.animals)
 assert.notDeepEqual(a.h,new World(50).h)
})
test('water runs downhill, stays in basin and loses only evaporation',()=>{
 const s=empty()
 s.h[center]=4;s.h[center+1]=1;s.w[center]=1
 s.transport()
 assert.ok(s.w[center+1]>.5);assert.equal(s.w[center-1],0)
 assert.ok(Math.abs(s.w[center]+s.w[center+1]-.99982)<1e-5)
 for(let i=0;i<80;i++)s.transport()
 assert.ok(s.w[center+1]>.97)
})
test('wet banks green, planted tree grows and drought kills it',()=>{
 const s=empty()
 s.h[center]=0;s.w[center]=2;s.tree[center+1]=.12
 for(let i=0;i<100;i++)s.step()
 assert.ok(s.grass[center+1]>.7);assert.equal(s.grass[center-18],0);assert.ok(s.tree[center+1]>.3)
 for(let i=0;i<160;i++){s.brush(3,0,0,4);s.step()}
 assert.equal(s.tree[center+1],0)
})
test('brushes have local effects and bounded elevation',()=>{
 const s=empty()
 for(let n=0;n<100;n++)s.brush(0,0,0,6)
 assert.equal(s.h[center],25);assert.equal(s.h[center+7],6)
 s.brush(1,0,0,4);assert.ok(s.h[center]<25)
 s.brush(2,0,0,4);assert.ok(s.w[center]>.04&&s.w[center]<.1)
 for(let n=0;n<100;n++)s.brush(4,0,0,4)
 assert.ok(s.tree[center]>0)
})
test('ten minutes with wildlife, arrival, growth, seasonal losses and five goals',()=>{
 const s=new World()
 let fox=false,decline=false
 for(let i=0;i<6000;i++){
  const before=s.people.length
  s.step()
  if(i===74)assert.deepEqual(s.won,[])
  fox ||= s.animals.some(a=>a.fox)
  decline ||= before>s.people.length
  assert.ok(s.people.length<=60&&s.animals.length<=110)
  if(i%100===99)stable(s)
 }
 assert.ok(fox&&decline&&s.homes.length);assert.deepEqual(s.won.sort(),[0,1,2,3,4])
})
function stable(s){
 for(const a of Object.values(s))if(a instanceof Float32Array)assert.ok(a.every(Number.isFinite))
 assert.ok(s.w.every(n=>n>=0&&n<=12))
 for(const o of [...s.animals,...s.people])assert.ok(Number.isFinite(o.x+o.z))
}
test('600 steps of heavy painting remain finite',()=>{
 const s=new World(),r=rng(14)
 for(let i=0;i<600;i++){
  s.brush(i%5,r()*40-20,r()*40-20,13)
  s.brush(2,0,0,12);s.step()
 }
 stable(s)
})
test('failed drought and missing forest withhold stamps',()=>{
 const s=empty();s.ticks=879
 for(let i=0;i<272;i++)s.step()
 assert.ok(!s.won.includes(1)&&!s.won.includes(4))
})
test('real Three scene, shaders, raycast, mobile and export framing with stub GPU',()=>{
 Object.assign(globalThis,{innerWidth:1280,innerHeight:840,devicePixelRatio:1,addEventListener(){},document:{body:{prepend(){}}}})
 class Stub{
  shadowMap={}
  setPixelRatio(){}
  setSize(){}
  render(scene){
   scene.updateMatrixWorld()
   scene.traverse(m=>{
    if(!m.geometry)return
    assert.ok(m.geometry.attributes.position.array.every(Number.isFinite))
    if(m.isInstancedMesh)assert.ok(m.instanceMatrix.array.every(Number.isFinite))
    const shader={...ShaderLib.standard,uniforms:{}}
    m.material.onBeforeCompile(shader)
   })
  }
 }
 const s=new World(),v=view(s,Stub)
 v.update();v.draw(0,null)
 assert.ok(v.pick(640,420))
 for(let i=0;i<1900;i++)s.step()
 v.update();v.draw(190,{x:2,z:5,tool:2,size:6,down:true})
 globalThis.innerWidth=390;v.scale();v.card(191,{drawImage(){}})
 assert.ok(v.pick(195,420))
})

test('dock selection, keyboard, brush drag, pinch, help, goals and share wiring',async()=>{
 const {readFileSync}=await import('node:fs')
 const elements=new Map(),events={}
 const context=new Proxy({createLinearGradient:()=>context,createRadialGradient:()=>context},{get:(o,k)=>o[k]||(()=>{})})
 function element(key){
  if(elements.has(key))return elements.get(key)
  const el={style:{},children:[],classList:{toggle(){},remove(){}},append(child){this.children.push(child)},
   getContext:()=>context,toDataURL:()=>'data:image/png;base64,abc',insertAdjacentHTML(){},
   showModal(){this.open=true},close(){this.open=false},setPointerCapture(){}}
  elements.set(key,el);return el
 }
 let next
 Object.assign(globalThis,{document:{querySelector:element,createElement:()=>element(Symbol()),body:element('body')},
  window:{},addEventListener:(k,fn)=>events[k]=fn,requestAnimationFrame:fn=>next=fn})
 const canvas=element('canvas'),cam={zoom:1}
 globalThis.mock={renderer:{domElement:canvas},cam,draw(){},update(){},card(){},pick:()=>({x:0,z:0})}
 const source=readFileSync(new URL('./main.js',import.meta.url),'utf8')
  .replaceAll("from './","from '"+new URL('.',import.meta.url)).replace('v=view(s)','v=globalThis.mock')+'\nexport {s}'
 const {s}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
 const dock=element('#dock')
 assert.equal(dock.children.length,5)
 dock.children[2].onclick()
 const point={pointerId:1,button:0,clientX:0,clientY:0}
 const before=s.w[center]
 canvas.onpointerdown(point);assert.ok(s.w[center]>before)
 canvas.onpointerup(point)
 events.keydown({key:'1'})
 const h=s.h[center]
 canvas.onpointerdown(point);canvas.onpointermove(point);next(performance.now()+120)
 assert.ok(s.h[center]>h)
 canvas.onpointerdown({...point,pointerId:2,clientX:20})
 canvas.onpointermove({...point,pointerId:2,clientX:40})
 assert.equal(cam.zoom,2)
 for(const name of ['#help','#quest','#share']){
  element(name).onclick();assert.ok(element('dialog').open);element('#close').onclick()
 }
 assert.match(element('article').innerHTML,/tiny-god.png/)
 delete globalThis.mock
})
