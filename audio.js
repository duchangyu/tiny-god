export function startSound(){
 const ctx=new AudioContext(),master=ctx.createGain()
 master.connect(ctx.destination);master.gain.value=.18
 const buf=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
 buf.getChannelData(0).forEach((_,i,a)=>a[i]=Math.random()*2-1)
 function noise(freq){
  const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
  n.buffer=buf;n.loop=true;f.frequency.value=freq;g.gain.value=0
  n.connect(f).connect(g).connect(master);n.start();return g.gain
 }
 const wind=noise(340),rain=noise(4200),river=noise(940)
 function note(hz,end,len,volume,delay){
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay
  o.frequency.value=hz;o.frequency.exponentialRampToValueAtTime(end,t+len)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+len)
  o.connect(g).connect(master);o.start(t);o.stop(t+len)
 }
 let next=5
 return (s,wet,mute,goal)=>{
  const t=ctx.currentTime
  master.gain.setTargetAtTime(mute?0:.18,t,.09)
  wind.setTargetAtTime(.22+.09*Math.sin(t*.64),t,.7)
  rain.setTargetAtTime(wet?.14:0,t,.25)
  river.setTargetAtTime(Math.min(.17,s.flow*.004)*Math.random(),t,.08)
  if(goal)[392,494,587,784].forEach((f,i)=>note(f,f,1.3,.16,i*.16))
  if(t>next){
   next=t+6+Math.random()*14
   const f=1250+Math.random()*700
   for(let j=0;j<3;j++)s.day>0?note(f+j*80,f*1.5,.17,.029,j*.22):note(3750,3810,.09,.015,j*.12)
  }
 }
}
