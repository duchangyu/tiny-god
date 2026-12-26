export const N=81,L=N*N,C=40,dirs=[1,-1,N,-N],idx=(x,z)=>Math.round(x)+C+N*(Math.round(z)+C)
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
export function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
export const goals=['Welcome villagers','Keep water through drought','Grow to 30 villagers','Send a river over the edge','Sustain a forest for a year']
export class World{
 constructor(seed=72){
  const r=this.r=rng(seed)
  for(const name of ['land','h','w','delta','wet','grass','tree','edge','falls'])this[name]=new Float32Array(L)
  Object.assign(this,{cells:[],animals:[],people:[],homes:[],won:[],time:0,forest:0,river:0,food:12,season:0,day:1,flow:0,weather:false})
  for(let i=0;i<L;i++){
   const x=i%N-C,z=(i/N|0)-C,d=Math.hypot(x,z*1.12),a=Math.atan2(z,x)
   if(d>34+2*Math.sin(5*a)+1.4*Math.cos(9*a)+r())continue
   this.cells.push(i);this.land[i]=1
   const hill=(u,v,s)=>Math.exp(-((x-u)**2+(z-v)**2)/s)
   const lake=Math.hypot((x-6)*.86,z-3)+Math.sin(z*.6)
   const channel=Math.abs(x-5-4*Math.sin(z*.33))
   let h=2+17*hill(-10,-12,78)+8*hill(-20,-6,50)+9*hill(15,-14,75)+4*hill(23,8,36)+.55*Math.cos(x*.4)*Math.sin(z*.38)+r()*.32
   h=Math.min(h,.15+Math.max(0,lake-8)*.62)
   if(z>6)h=Math.min(h,1.1-.042*(z-6)+Math.max(0,channel-1.6)*.78)
   this.h[i]=h
   this.w[i]=Math.max(0,(z>10?1.64-.039*(z-10):1.64)-h)
   this.wet[i]=.6;this.grass[i]=h<11? .65+r()*.35:0
   if(h>1.95&&h<11&&r()<.21+.19*Math.sin(x*.31+z*.23))this.tree[i]=.38+r()*.62
  }
  for(const i of this.cells)this.edge[i]=+dirs.some(k=>!this.land[i+k])
  for(let n=0;n<16;n++)this.spawn(false)
 }
 spawn(fox,parent){
  let i=parent?idx(parent.x,parent.z):this.cells[this.r()*this.cells.length|0]
  if(this.w[i]>.18||!this.grass[i])return
  this.animals.push({x:i%N-C,z:(i/N|0)-C,fox,energy:18,angle:this.r()*6.28})
 }
 brush(tool,x,z,size){
  for(const i of this.cells){
   let f=1-Math.hypot(i%N-C-x,(i/N|0)-C-z)/size
   if(f<=0)continue
   if(tool<2)this.h[i]=clamp(this.h[i]+(tool?-.54:.54)*f,-5,25)
   if(tool===2)this.w[i]=Math.min(10,this.w[i]+.05*f)
   if(tool===3){this.w[i]=Math.max(0,this.w[i]-f*.52);this.wet[i]*=1-f}
   if(tool===4&&this.r()<f*.23){this.tree[i]||=.12;this.grass[i]=1}
  }
 }
 transport(){
  const {w,h,land,delta,falls}=this
  delta.fill(0);this.flow=0;let out=0
  for(const i of this.cells){
   falls[i]*=.85
   if(!w[i])continue
   let sum=0
   for(const k of dirs)sum+=land[i+k]?Math.max(0,h[i]+w[i]-h[i+k]-w[i+k]):2
   if(!sum)continue
   const rate=Math.min(.21,w[i]/sum*.88)
   for(const k of dirs){
    const j=i+k,q=rate*(land[j]?Math.max(0,h[i]+w[i]-h[j]-w[j]):2)
    if(land[j])delta[j]+=q
    else{falls[i]+=q;out+=q}
    delta[i]-=q;this.flow+=q
   }
  }
  for(const i of this.cells)w[i]=clamp(w[i]+delta[i]-(this.dry?.004:.00009),0,12)
  this.river=out>.012?this.river+.1:0
 }
 step(){
  const t=this.time=(this.ticks=(this.ticks||0)+1)/10,r=this.r
  this.season=Math.floor(t/60)%4;this.day=Math.cos(t*Math.PI/15)
  this.dry=t%240>=88&&t%240<115
  this.weather=!this.dry&&t%49>41
  if(this.weather)for(const i of this.cells)if(r()<.25)this.w[i]+=.011
  // A spring feeds the starter lake
  if(!this.dry)this.w[idx(5,2)]+=.16
  this.transport()
  if(this.ticks%5)return
  let green=0,trees=0,water=0,site=0
  const {w,h,wet,grass,tree}=this
  for(const i of this.cells){
   const damp=w[i]>.008||dirs.some(k=>w[i+k]>.025)
   wet[i]=damp?1:clamp(wet[i]-(this.dry?.024:.004)+.12*(Math.max(...dirs.map(k=>wet[i+k]))-wet[i]))
   const lush=wet[i]>.22&&h[i]<12&&w[i]<.18
   grass[i]=clamp(grass[i]+(lush?.044:-.025))
   if(w[i]>.25)water++
   if(grass[i]>.45){
    green++
    if(!tree[i]&&!this.edge[i]&&dirs.some(k=>w[i+3*k]>.1)&&dirs.every(k=>Math.abs(h[i+k]-h[i])<.46)&&(!site||r()<.05))site=i
   }
   if(tree[i]){
    tree[i]=clamp(tree[i]+(lush?.012:-.018))
    if(tree[i]>.4){trees++;if(r()<.004){const j=i+dirs[r()*4|0];if(grass[j]>.6&&!tree[j])tree[j]=.06}}
   }
  }
  Object.assign(this,{green,trees,water})
  this.ecology(site)
  this.forest=trees>=80?this.forest+.5:0
  if(t%240===88)this.saved=true
  if(this.dry&&water<15)this.saved=false
  ;[this.people.length>0,t%240===115&&this.saved,this.people.length>=30,this.river>=10,this.forest>=240].forEach((ok,i)=>{if(ok&&!this.won.includes(i))this.won.push(i)})
 }
 ecology(site){
  const {animals,people,homes,tree,grass,w,r,time:t}=this
  let rabbits=animals.filter(a=>!a.fox).length,foxes=animals.length-rabbits
  const cap=Math.min(100,this.green/22)
  if(rabbits<5&&cap>8)this.spawn(false)
  if(rabbits>15&&foxes<Math.min(8,rabbits/10)&&r()<.14)this.spawn(true)
  for(const a of [...animals]){
   a.px=a.x;a.pz=a.z
   const i=idx(a.x,a.z)
   let near=Infinity
   a.angle+=r()*1.7-.85
   for(const b of animals)if(a.fox!==b.fox&&b.energy>0){
    let d=Math.hypot(a.x-b.x,a.z-b.z)
    if(d<near&&d<(a.fox?12:5)){
     near=d;a.angle=Math.atan2(b.x-a.x,b.z-a.z)+(a.fox?0:Math.PI)
     if(a.fox&&d<1.1){b.energy=0;a.energy=25;break}
    }
   }
   a.energy-=.5
   if(!a.fox&&a.energy>0&&grass[i]>.4){grass[i]-=.08;a.energy=Math.min(26,a.energy+1)}
   if(!a.fox&&a.energy>22&&rabbits<cap&&r()<.05){this.spawn(false,a);a.energy=13;rabbits++}
   const speed=a.fox?1.34:near<5?1.45:.7
   const x=a.x+Math.sin(a.angle)*speed,z=a.z+Math.cos(a.angle)*speed,j=idx(x,z)
   if(this.land[j]&&w[j]<.24&&Math.abs(this.h[i]-this.h[j])<2)Object.assign(a,{x,z})
   else a.angle+=Math.PI
  }
  this.animals=animals.filter(a=>a.energy>0)
  if(!people.length&&site&&this.water>20&&this.green>180&&t>=8){
   this.base=site;this.arrival=t;this.food=12;homes.length=0
   for(let j=0;j<3;j++)people.push({x:site%N-C,z:(site/N|0)-C})
  }
  if(!people.length)return
  const b=this.base,x=b%N-C,z=(b/N|0)-C
  const healthy=this.water>10&&this.green>100&&w[b]<.35&&!this.dry
  if(t-this.arrival<6)return
  if(homes.length*4<people.length&&site&&homes.every(o=>Math.hypot(o.x-site%N+C,o.z-(site/N|0)+C)>3))
   homes.push({x:site%N-C,z:(site/N|0)-C,born:t})
  this.food=clamp(this.food+homes.filter(o=>healthy&&w[idx(o.x,o.z)]<.2&&t-o.born>3).length*.82-people.length*.085,0,45)
  if(t%3===0){
   if(this.food>12&&people.length<Math.min(60,homes.length*4+1)&&healthy){people.push({x,z});this.food-=3}
   if(!this.food||w[b]>.5||this.water<5)people.pop()
  }
  people.forEach((p,n)=>{
   p.px=p.x;p.pz=p.z
   const home=homes[n%homes.length]||{x,z}
   if(this.day<-.4)p.target={x,z}
   else if(this.day>.65&&homes.length)p.target={x:home.x+2,z:home.z}
   else if(!p.target||r()<.06){
    const j=idx(home.x+r()*10-5,home.z+r()*10-5)
    p.target=this.land[j]&&w[j]<.2?{x:j%N-C,z:(j/N|0)-C}:home
   }
   const dx=p.target.x-p.x,dz=p.target.z-p.z,d=Math.hypot(dx,dz)
   if(d>.5){p.x+=dx/d*.55;p.z+=dz/d*.55}
   else if(this.day>0){const j=idx(p.x,p.z);if(tree[j]>.6){tree[j]=.08;this.food+=.1}if(this.land[j]&&w[j]<.2)grass[j]=1;p.target=null}
  })
 }
}
