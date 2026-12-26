import {World,goals,clamp,idx,rng} from './sim.mjs'
import {view} from './view.js'
import {Vector3} from './three.module.min.js'
import {startSound} from './audio.js'
const $=q=>document.querySelector(q),s=new World(),v=view(s),canvas=v.renderer.domElement,cam=v.cam
const icon=body=>`<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
const sun=icon('<path stroke="#e18c20" stroke-width="3" d="M20 2v4m0 28v4M2 20h4m28 0h4M7 7l3 3m20 20 3 3M7 33l3-3m20-20 3-3"/><circle cx="20" cy="20" r="10" fill="#ffca37" stroke="#dc7c23"/>')
const icons=[
icon('<path fill="#91bd78" d="M2 34 14 13l5 8L26 6l12 28Z"/><path fill="white" d="m19 21 7-15 7 15-7-4Z"/><path d="M6 4v11m-5-6h10"/>'),
icon('<path fill="#b78255" d="M2 15h9l7 14 6-14h14v18H2Z"/><path stroke="#43adc4" stroke-width="4" d="M12 21h11l5 14H9Z"/><path d="M18 2v12m-5-5 5 5 5-5"/>'),
icon('<path fill="#c4deee" d="M9 24a7 7 0 0 1 0-14 11 11 0 0 1 21 2 6 6 0 0 1 1 12Z"/><path stroke="#399cd7" stroke-width="4" d="m12 29-3 6m12-6-3 8m12-8-3 6"/>'),sun,
icon('<path fill="#89c65d" d="M20 27Q2 28 3 11q17 0 17 16ZM20 21Q19 3 37 4q0 17-17 17Z"/><path d="M20 35V20"/><path stroke="#b37c4a" stroke-width="5" d="M10 36h20"/>')]
const tree=icon('<path fill="#519863" d="M20 2 7 19h6L4 31h32l-9-12h6Z"/><path d="M20 32v6"/>')
const rabbit=icon('<path fill="white" d="M13 18Q1 1 11 2q6 0 9 14Q23 1 29 2q10 0-2 16a13 10 0 1 1-14 0Z"/><path d="M15 25v1m10-1v1"/>')
const house=icon('<path fill="#ffd595" d="M7 18h26v18H7Z"/><path fill="#ec8052" d="M2 19 20 3l18 16Z"/><path d="M17 35V25h6v10"/>')
const flag=icon('<path d="M8 37V4"/><path fill="#ff9659" d="M8 5h25l-7 9 7 9H8Z"/>')
// QR matrix for https://collections.byteonchain.com/tiny-god/ (error level M)
const GAME_QR=[
'111111101101100011010011001111111',
'100000100000110000100101101000001',
'101110101101100111010011001011101',
'101110101100101101010011101011101',
'101110100110011001101001001011101',
'100000101011111010011000101000001',
'111111101010101010101010101111111',
'000000001110010001101100100000000',
'010101111011100100000100111101101',
'100011000100000111101010111100011',
'011111111010100110111000100110101',
'000100001010100010000110110011000',
'001101110111011010111101101001010',
'110101010000001110011110001010111',
'011110111010111111001001011111010',
'100110011000000011001101101110010',
'010111111000001100001111101010010',
'111010001111000101101001110101010',
'011110100010110110000100110000111',
'100010001110010010010111101100010',
'000111110001110111100100110000010',
'000111000101010111101010111001011',
'111010110010011001110000011101001',
'010001000101000110000111100101001',
'100011101111111101000101111110010',
'000000001011101100111011100011001',
'111111101101110111100010101011110',
'100000101000110000001110100010010',
'101110100010011010001100111111001',
'101110101001001010100001101010110',
'101110100101110111000101000010101',
'100000101111011111101101100000000',
'111111100001000110010100111011010']
const seasons=['Spring','Summer','Autumn','Winter'],dialog=$('dialog')
let tool=-1,brush=null,size=6,started=false,audio,mute=false,down=false,painting=false
function choose(n){
 tool=n===tool?-1:n;brush=null
 ;[...$('#dock').children].forEach((b,i)=>b.classList.toggle('active',i===tool))
 $('#size').hidden=tool<0;$('#hint').hidden=tool>=0
}
;['Raise 隆起','Carve 开凿','Rain 降雨','Sun 日照','Seed 播种'].forEach((name,i)=>{
 const b=document.createElement('button');b.innerHTML=icons[i]+name.split(' ')[0]+'<small>'+name.split(' ')[1]+'</small>';b.title=(i+1)+' · '+name;b.onclick=()=>choose(i);$('#dock').append(b)
})
function activate(){started=true;if(!audio&&window.AudioContext)audio=startSound()}
addEventListener('pointerdown',activate)
addEventListener('keydown',e=>{activate();if(dialog.open)return;if(/^[1-5]$/.test(e.key))choose(+e.key-1);if(e.key==='Escape')choose(-1)})
$('input').oninput=e=>{$('#size span').textContent=size=+e.target.value;if(brush)brush.size=size}
const points=new Map()
function aim(e){
 const p=v.pick(e.clientX,e.clientY)
 brush=p&&tool>=0?{x:p.x,z:p.z,size,tool,down:painting}:null
}
function paint(){if(brush?.down){s.brush(tool,brush.x,brush.z,size);v.update()}}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,e);down=true;painting=tool>=0&&e.button===0&&points.size===1&&!e.shiftKey;aim(e);paint()
}
function pinch(){const [a,b]=points.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
canvas.onpointermove=e=>{
 const last=points.get(e.pointerId)
 if(last){
  const d=points.size===2?pinch():0;points.set(e.pointerId,e)
  if(d)cam.zoom=clamp(cam.zoom*pinch()/d,.62,3.8)
  else if(!painting){cam.yaw-=(e.clientX-last.clientX)*.007;cam.tilt=clamp(cam.tilt+(e.clientY-last.clientY)*.005,.19,1.39)}
 }
 if(tool>=0)aim(e)
}
canvas.onpointerup=canvas.onpointercancel=e=>{points.delete(e.pointerId);down=points.size>0;painting=false;brush=null}
canvas.onpointerleave=()=>{if(!down)brush=null}
canvas.onwheel=e=>{e.preventDefault();activate();cam.zoom=clamp(cam.zoom*Math.exp(-e.deltaY*.001),.62,3.8)}
function soundIcon(){$('#sound').innerHTML=icon('<path d="M5 15h7l9-8v26l-9-8H5Z"/>'+(mute?'<path d="m27 15 10 10m0-10L27 25"/>':'<path d="M27 14q5 6 0 12m5-18q10 12 0 24"/>'))}
soundIcon();$('#sound').onclick=()=>{mute=!mute;soundIcon()}
function show(html){audio?.(s,false,true);$('article').innerHTML=html;dialog.showModal()}
$('#close').onclick=()=>dialog.close()
$('#help').onclick=()=>show(`<h2>Tiny God</h2>Drag to orbit. Scroll or pinch to zoom. Select a power (1–5), adjust its size and hold or drag on land. Right-drag to orbit while painting. Tap the active power again or press Esc to explore.
<p>Carve a basin and rain on the hills above it. Sun dries flooded land. Seed damp slopes to feed the forest.</p>
Leave level grass near fresh water for settlers. Protect their farms during summer drought. A year takes four minutes. Goals are optional.
<p>拖动旋转，双指缩放。选择神力后长按或拖动。保留水边平地，引来村民。</p>`)
$('#quest').onclick=()=>show('<h2>Island goals · 目标</h2>'+goals.map((g,i)=>`<p>${s.won.includes(i)?'✅':'○'} ${g}<br><small>${['Leave flat grassy shores by fresh water','Maintain 15 deep water cells through the dry spell','Keep farms dry and food plentiful','Keep water spilling for 10 seconds','Keep 80 mature trees for 240 seconds'][i]}</small></p>`).join('')+'Free play continues after every goal.')
$('#share').insertAdjacentHTML('afterbegin',icon('<path d="M20 24V3m-8 9 8-9 8 9M9 18H5v18h30V18h-4"/>'))
const sky=$('#sky'),ctx=sky.getContext('2d')
sky.width=1600;sky.height=1000
function skyPaint(t){
 const r=rng(43),night=clamp(.45-s.day)
 const g=ctx.createLinearGradient(0,0,0,1000)
 ;['#86cce3','#ffe4bd','#ffbe95','#c992ae'].forEach((c,i)=>g.addColorStop(i/3,c))
 ctx.fillStyle=g;ctx.fillRect(0,0,1600,1000)
 const glow=ctx.createRadialGradient(330,275,44,330,275,385)
 glow.addColorStop(0,'#fffada');glow.addColorStop(1,'#ffecab00')
 ctx.fillStyle=glow;ctx.fillRect(0,0,1600,1000)
 ctx.fillStyle='#fffcec';ctx.beginPath();ctx.arc(330,275,51,0,7);ctx.fill()
 for(let row=0;row<8;row++){
  let y=350+row*101
  const p=ctx.createLinearGradient(0,y-90,0,y+115)
  p.addColorStop(0,'#fff8df');p.addColorStop(.42,row%2?'#ffe5cf':'#ffedd4');p.addColorStop(1,'#d59eb3')
  ctx.fillStyle=p;ctx.beginPath()
  for(let j=-4;j<33;j++){
   const x=j*65+Math.sin(t*.05+row)*64,rad=36+r()*(62+row*9)
   ctx.moveTo(x+rad,y);ctx.arc(x,y+r()*45,rad,0,Math.PI*2)
  }
  ctx.rect(0,y+36,1600,200);ctx.fill()
 }
 ctx.fillStyle=`rgba(27,31,76,${night*.88})`;ctx.fillRect(0,0,1600,1000)
 ctx.fillStyle=`rgba(255,255,255,${night})`
 for(let j=0;j<230;j++)ctx.fillRect(r()*1600,r()*460,2,2)
 document.body.classList.toggle('night',night>.5)
}
$('#share').onclick=()=>{
 const c=document.createElement('canvas'),p=c.getContext('2d')
 c.width=1080;c.height=1350
 p.fillStyle='#fff6df';p.fillRect(0,0,1080,1350)
 p.drawImage(sky,0,0,1080,1000)
 v.card(t,p)
 p.fillStyle='#382942';p.font='bold 77px Georgia';p.fillText('Tiny God',64,1110)
 p.font='32px sans-serif';p.fillText(`${s.people.length} villagers   ·   ${s.trees} trees   ·   ${seasons[s.season]}   ·   ${s.won.length}/5 goals`,64,1190)
 p.fillText('collections.byteonchain.com/tiny-god/',64,1290);p.fillStyle='#fff';p.fillRect(848,1052,172,172);p.fillStyle='#382942';GAME_QR.forEach((row,i)=>{for(let j=0;j<row.length;j++)if(row[j]==='1')p.fillRect(848+(j+4)*4.2,1052+(i+4)*4.2,4.5,4.5)})
 show(`<h2>My island</h2><img src="${c.toDataURL()}"><a download="tiny-god.png" href="${c.toDataURL()}">Save card</a> · Long press to save in WeChat<br>微信全屏长按保存图片`)
 const image=$('article img')
 image.onclick=()=>dialog.classList.toggle('full')
 dialog.onclose=()=>dialog.classList.remove('full')
}
function hud(){
 $('#season').innerHTML=(s.day<-.4?'🌙':s.weather?'🌧':sun)+(s.dry?'Drought':seasons[s.season])+' · '+(1+Math.floor(s.time/30))
 $('#stats').innerHTML=[[tree,s.trees,'Trees'],[rabbit,s.animals.filter(a=>!a.fox).length,'Rabbits'],[house,s.people.length,'Villagers']].map(([i,n,a])=>`<span title="${a}">${i}${n}</span>`).join('')
 $('#quest').innerHTML=flag+'<div><small>GOALS　'+s.won.length+' / 5</small>'+(goals.find((_,i)=>!s.won.includes(i))||'All goals stamped ✓')+'</div> ›'
}
function celebrate(){
 $('#toast').textContent='✓ '+goals[s.won.at(-1)];setTimeout(()=>$('#toast').textContent='',3500)
 for(let i=0;i<60;i++){
  const el=document.createElement('em');document.body.append(el)
  Object.assign(el.style,{left:Math.random()*100+'%',top:'-20px',background:['#ff7b82','#ffca49','#fff'][i%3]})
  el.animate([{transform:'none'},{transform:'translate(120px,110vh) rotate(710deg)'}],2400+Math.random()*2000).onfinish=()=>el.remove()
 }
}
let lastSky=-1,previous=performance.now(),acc=0,t=0,frames=0,elapsed=0
for(let i=0;i<5;i++)s.step()
v.update();hud();skyPaint(0)
document.onvisibilitychange=()=>{previous=performance.now();audio?.(s,false,true)}
function frame(now){
 requestAnimationFrame(frame)
 const dt=Math.min(.32,(now-previous)/1000);previous=now
 if(document.hidden||dialog.open)return
 t+=dt;acc+=dt
 if(!started)cam.yaw=.28*Math.sin(t*.075)
 const won=s.won.length
 if(acc>=.1){
  while(acc>=.1){if(started){paint();s.step()}acc-=.1}
  if(started)v.update()
  if(won<s.won.length)celebrate()
  audio?.(s,s.weather||brush?.down&&tool===2,mute,won<s.won.length)
  if(t-lastSky>.22){skyPaint(t);hud();lastSky=t}
 }
 const p=s.people[0],bubble=$('#bubble')
 if(p&&s.time%10<4&&s.time-s.arrival>6){
  const pt=new Vector3(p.x,s.h[idx(p.x,p.z)]+3.9,p.z).project(v.camera)
  bubble.textContent=s.dry||s.water<15?'💧':s.food<15?'🌾':'🏠'
  bubble.style.left=(pt.x+1)*50+'%';bubble.style.top=(1-pt.y)*50+'%'
 }else bubble.textContent=''
 v.draw(t,brush,acc)
 elapsed+=dt
 if(++frames===90){if(elapsed>2.5)v.scale();frames=elapsed=0}
}
requestAnimationFrame(frame)
