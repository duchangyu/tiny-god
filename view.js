import * as T from './three.module.min.js'
import {N,C,L,idx,rng,clamp} from './sim.mjs'
const color=c=>new T.Color(c),random=rng(399),noise=Array.from({length:L},random)
export function view(s,Renderer=T.WebGLRenderer){
 const renderer=new Renderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
 document.body.prepend(renderer.domElement)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.5,500)
 scene.fog=new T.FogExp2(0xffdbc3,.0023)
 const sun=new T.DirectionalLight(0xffe6bf,2.25),sky=new T.HemisphereLight(0xfffaff,0xd7accc,1.65)
 sun.position.set(-45,64,24);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-48,right:48,bottom:-48,top:48,near:1,far:170})
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.09
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 scene.add(sun,sky)
 let quality=1
 function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65)*quality);renderer.setSize(innerWidth,innerHeight)
 }
 resize();addEventListener('resize',resize)
 const triangles=[],edges=new Map()
 function tri(a,b,c){
  if(!s.land[a]||!s.land[b]||!s.land[c])return
  triangles.push(a,b,c)
  for(const [u,v] of [[a,b],[b,c],[c,a]]){
   const key=Math.min(u,v)*L+Math.max(u,v)
   if(edges.has(key))edges.delete(key);else edges.set(key,[u,v])
  }
 }
 for(const i of s.cells){tri(i,i+N,i+1);tri(i+1,i+N,i+N+1)}
 function grid(indices,count,material){
  const g=new T.BufferGeometry()
  for(const k of ['position','color'])g.setAttribute(k,new T.BufferAttribute(new Float32Array(count*3),3))
  g.setIndex(indices)
  const m=new T.Mesh(g,material);scene.add(m);m.receiveShadow=true;m.frustumCulled=false
  return m
 }
 const matte=()=>new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})
 const ground=grid(triangles,L,matte()),sides=[]
 for(const [a,b] of edges.values())for(let j=0;j<4;j++){
  const u=a+j*L,v=b+j*L;sides.push(u,v,u+L,v,v+L,u+L)
 }
 const cliff=grid(sides,L*5,matte())
 const clock={value:0},ice={value:0}
 ground.material.onBeforeCompile=shader=>{
  shader.uniforms.clock=clock
  shader.vertexShader='varying vec2 worldXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n worldXZ=position.xz;')
  shader.fragmentShader='varying vec2 worldXZ; uniform float clock;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float cloud=sin(worldXZ.x*.21+clock*.33)+sin(worldXZ.y*.26+worldXZ.x*.11+clock*.18);
    diffuseColor.rgb*=1.-.28*smoothstep(1.12,1.94,cloud);`)
 }
 const lake=grid(triangles,L,new T.ShaderMaterial({
  transparent:true,uniforms:{clock,ice,light:{value:1}},vertexShader:`
  attribute vec3 color; varying vec3 p;
  void main(){p=vec3(position.xz,color.r);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 p; uniform float clock,ice,light;
  void main(){
   if(p.z<.012) discard;
   float a=sin(p.x*3.+clock*2.+sin(p.y*8.))+sin(p.y*17.-clock*3.+sin(p.x*2.));
   vec3 c=mix(vec3(.32,.92,.84),vec3(.025,.55,.72),smoothstep(.0,1.65,p.z));
   c+=.035*a+.44*smoothstep(1.82,2.,a)+.43*(1.-smoothstep(.035,.145,p.z));
   gl_FragColor=vec4(mix(c,vec3(.77,.94,1.)+.022*a,ice)*light,.89);
  }`}))
 function vertex(m,i,x,y,z,c){
  const a=m.geometry.attributes;a.position.setXYZ(i,x,y,z);a.color.setXYZ(i,c.r,c.g,c.b)
 }
 function update(){
  for(const i of s.cells){
   const x=i%N-C,z=(i/N|0)-C,h=s.h[i],d=s.w[i],n=noise[i]
   let col=color(0xe4b573).lerp(color([0x95c94b,0x71bc48,0xd7a445,0xa9bb97][s.season]),s.grass[i])
   if(h<1.6||d>.06)col=color(0xffda91)
   if(h>7+n*2)col=color(0x937e76)
   if(h>(s.season===3?3:12)+n*2)col=color(0xfffaf0)
   col.multiplyScalar(.84+.23*n)
   vertex(ground,i,x,h,z,col);vertex(lake,i,x,h+d+.065,z,{r:d,g:0,b:0})
   for(let j=0;j<5;j++){
    const scale=[1,1.012,.97,.76,.12][j]
    vertex(cliff,i+j*L,x*scale,[h,h-1-n,-5-n*3,-11-n*5,-17-n*3][j],z*scale,
      color([0x96a443,0xb47c53,0x845455,0x584359,0x483854][j]).multiplyScalar(.64+.62*n))
   }
  }
  for(const m of [ground,lake,cliff]){
   const a=m.geometry.attributes;a.position.needsUpdate=a.color.needsUpdate=true;m.geometry.boundingSphere=null
  }
  ice.value=s.season===3?.9:0
 }
 const dummy=new T.Object3D(),batches=[]
 function batch(geometry,count,wind=false,glow=false){
  const mat=glow?new T.MeshBasicMaterial():new T.MeshStandardMaterial({flatShading:true})
  if(wind)mat.onBeforeCompile=shader=>{
   shader.uniforms.clock=clock
   shader.vertexShader='uniform float clock;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    'vec3 transformed=position; transformed.x+=.048*(position.y+.5)*sin(clock*1.6+instanceMatrix[3].x);')
  }
  const m=new T.InstancedMesh(geometry,mat,count);m.castShadow=!glow;m.receiveShadow=true;m.frustumCulled=false
  scene.add(m);batches.push(m)
  return (x,y,z,w,h,d,c,ry=0,rz=0)=>{
   if(m.count>=count)return
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,ry,rz,'YXZ');dummy.updateMatrix()
   m.setMatrixAt(m.count,dummy.matrix);m.setColorAt(m.count++,color(c))
  }
 }
 const cone=batch(new T.ConeGeometry(.5,1,7),12500,true),ball=batch(new T.DodecahedronGeometry(.5),5500,true)
 const box=batch(new T.BoxGeometry(),6000),lit=batch(new T.BoxGeometry(),1800,false,true),roof=batch(new T.ConeGeometry(.71,1,4),40)
 const cloud=batch(new T.IcosahedronGeometry(.5,1),90,false,true)
 const ring=new T.Mesh(new T.RingGeometry(.96,1,72),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.88,depthTest:false,side:T.DoubleSide}))
 ring.rotation.x=-Math.PI/2;ring.renderOrder=5;scene.add(ring)
 const cam={yaw:0,tilt:.56,zoom:1}
 function draw(t,brush,partial=0){
  const phase=(s.time%0.5+partial)*2
  const pos=(p,key)=>p[key]+((p["p"+key]??p[key])-p[key])*(1-phase)
  clock.value=t
  const light=clamp(s.day*1.4+.68)
  sun.intensity=2.24*light;sky.intensity=.69+light*1.08;sky.color.set(0x7895f7).lerp(color(0xfffaff),light)
  sun.color.set(0xff8041).lerp(color(0xffebcc),clamp(s.day))
  sun.position.x=-46+Math.sin(s.time*Math.PI/15)*24
  lake.material.uniforms.light.value=.42+.58*light
  const dist=Math.max(100,96/camera.aspect)/cam.zoom,radius=dist*Math.cos(cam.tilt)
  camera.position.set(radius*Math.sin(cam.yaw),dist*Math.sin(cam.tilt)-3/cam.zoom,radius*Math.cos(cam.yaw));camera.lookAt(0,-3/cam.zoom,0);camera.updateMatrixWorld()
  batches.forEach(m=>m.count=0)
  for(const i of s.cells){
   const x=i%N-C,z=(i/N|0)-C,y=s.h[i],n=noise[i],a=s.tree[i]*(2.2+2.7*n)
   if(a>.09&&s.w[i]<.35){
    box(x,y+a*.28,z,a*.105,a*.6,a*.105,0x724434)
    const autumn=s.season===2
    if(n<.37){
     ball(x,y+a*.64,z,a*.85,a*.88,a*.85,autumn?0xf66b29:n<.12?0xffac89:0x83bd36,n*9)
    }else{
     cone(x,y+a*.58,z,a*.74,a*.79,a*.74,autumn?0xb64c26:n>.72?0x126650:0x348139,n*9)
     if(quality>.68||n>.6)cone(x,y+a*.82,z,a*.55,a*.66,a*.55,s.season===3?0xfffafa:autumn?0xffad27:n>.72?0x208255:0x5ca635,n*9)
    }
   }else if(n>.93&&s.grass[i]>.54&&s.season===0)ball(x,y+.19,z,.32,.38,.32,n>.96?0xfffaf2:0xff7071)
   else if(n<.047&&s.w[i]<.15)ball(x,y,z,1.5,1.7,1.3,0x918479,n*70)
   if(s.falls[i]>.052||s.edge[i]&&s.w[i]>.04){
    const len=21+y+Math.sin(t*4+i),u=x*1.015,v=z*1.015
    box(u,y-len/2,v,1.15,len,1.15,0x65dcee)
    lit(u*1.012,y-((t*10+i)%len),v*1.012,.87,3,.87,0xcbffff)
   }
  }
  for(const a of s.animals){
   const {fox,angle}=a,x=pos(a,'x'),z=pos(a,'z'),y=s.h[idx(x,z)]+.33+Math.max(0,Math.sin(t*8+x))*.46
   const c=fox?0xee521a:0xfffaf0,u=Math.sin(angle),v=Math.cos(angle)
   box(x,y,z,.54,.52,fox?1.13:.69,c,angle)
   box(x+.4*u,y+.24,z+.4*v,.48,.48,.5,c,angle)
   for(let k of [-.15,.15])box(x+.4*u+k*v,y+.58,z+.4*v-k*u,.13,fox?.21:.51,.15,fox?0x432536:c,angle)
   if(fox)box(x-.8*u,y+.1,z-.8*v,.33,.32,.78,c,angle)
  }
  for(const o of s.homes){
   const {x,z}=o,y=s.h[idx(x,z)],f=clamp((s.time-o.born)/3)
   box(x,y+1.25*f,z,3.5,3.1*f,3.5,0xffdb94)
   roof(x,y+3.85*f,z,4.7,2.5*f,4.7,0xb4442b,.785)
   box(x-.75,y+.9*f,z+1.76,1,2.1*f,.1,0x674137)
   lit(x+.78,y+1.6*f,z+1.78,.95,.95*f,.08,light<.45?0xffdc62:0x5f4841)
   box(x+3.5,y,z,3.1,.45,3.4,0x97552e)
   for(let k=0;k<4;k++)box(x+2.35+.75*k,y+.32,z,.42,.26+((s.time+k)%6)*.11,3.2,s.dry?0xc19442:0xddce41)
  }
  for(const [n,p] of s.people.entries()){
   const x=pos(p,'x'),z=pos(p,'z'),y=s.h[idx(x,z)]+Math.max(0,6-s.time+s.arrival)*3+.09*Math.sin(t*8+n)
   box(x,y+.7,z,.95,1.45,.92,[0x3e68ae,0xe54432,0xffc241][n%3]);ball(x,y+1.8,z,1.18,1.2,1.18,0xffbf89)
   cone(x,y+2.5,z,1.75,.9,1.75,0xffb937)
   if(!n&&s.time<s.arrival+6){ball(x,y+5,z,4,5,4,0xff5541);box(x,y,z,2,1,2,0xac6036);for(let k of [-1,1])box(x+k,y+2,z,.06,4,.06,0x693526)}
  }
  if(s.people.length&&light<.6){
   const x=s.base%N-C,z=(s.base/N|0)-C,y=s.h[s.base]
   lit(x,y+1,z,1.3,2.2+.6*Math.sin(16*t),1.3,0xff9822)
   for(let j=0;j<6;j++){const h=(t*2+j)%6;ball(x+h*.4,y+h*1.4+1.6,z,.8+h*.18,1.1,1,0xb1a5b0)}
  }
  for(let k=0;k<8;k++){
   let a=t*.3+k*2.4,x=-10+Math.cos(a)*(10+k),z=-10+Math.sin(a)*(9+k)
   for(let u of [-1,1])box(x+.47*u,19+k*.66,z,1,.12,.33,0x493541,0,u*(.35+.46*Math.sin(t*5+k)))
  }
  for(let k=0;k<8;k++){
   const x=(k%2?1:-1)*(38+12*noise[k])+5*Math.sin(t*.06+k),z=-33+k*8
   for(let j=0;j<7;j++){
    const n=noise[k*7+j],h=2+5*n
    cloud(x+j*2-6,-4+9*noise[400+k]+n,z+n*4,7,h,6,j%3?0xffefe0:0xfff6e8)
   }
  }
  ring.visible=!!brush
  if(brush){
   const {x,z,size,tool,down}=brush,y=s.h[idx(x,z)]
   ring.scale.setScalar(size);ring.position.set(x,y+.3,z)
   if(down&&tool===2)for(let k=0;k<9;k++)ball(x+Math.sin(k*3)*size*.62,y+10+k%2,z+Math.cos(k)*size*.5,size,3,size,0xcbceda)
   if(down&&tool===3)lit(x,y+6,z,2,2,2,0xffc337)
  }
  if(s.weather||brush?.down&&brush.tool===2)for(let k=0;k<900*quality;k++){
   const x=s.weather?noise[k]*66-33:brush.x+(noise[k]-.5)*brush.size*2,z=s.weather?noise[k+999]*60-30:brush.z+(noise[k+999]-.5)*brush.size*2
   lit(x,(s.weather?22:s.h[idx(brush.x,brush.z)]+10)-(t*19+noise[k+2000]*22)%(s.weather?22:10),z,.043,.93,.043,0xc0eaff)
  }
  batches.forEach(m=>{m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true})
  renderer.render(scene,camera)
 }
 const ray=new T.Raycaster()
 return {renderer,cam,draw,update,camera,card(t,ctx){
  const zoom=cam.zoom
  cam.zoom=1;camera.aspect=1.08;camera.updateProjectionMatrix()
  renderer.setPixelRatio(1);renderer.setSize(1080,1000,false)
  draw(t,null);ctx.drawImage(renderer.domElement,0,0)
  cam.zoom=zoom;resize();draw(t,null)
 },scale(){if(quality<=.56)return;quality=Math.max(.56,quality*.8);renderer.shadowMap.enabled=quality>.68;resize()},
 pick(x,y){ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera);return ray.intersectObject(ground)[0]?.point}}
}
