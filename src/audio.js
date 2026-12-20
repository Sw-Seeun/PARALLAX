let ctx,master,noise,engine,crowd,track,started=false,front=false,failed=false,beat=0
function layer(frequency,type){
 const o=ctx.createOscillator(),g=ctx.createGain()
 o.type=type;o.frequency.value=frequency;g.gain.value=0
 o.connect(g).connect(master);o.start();return g
}
export function audioStart(resumeOnly=false){
 if(resumeOnly&&!ctx)return
 if(!ctx){
 ctx=new AudioContext();master=ctx.createGain();master.gain.value=.55;master.connect(ctx.destination)
 noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
 const v=noise.getChannelData(0);for(let i=0;i<v.length;i++)v[i]=Math.random()*2-1
 engine=layer(49,'triangle');crowd=layer(139,'sine')
 track=new Audio();track.loop=true;track.volume=.085
 track.onerror=()=>failed=true
 track.src=window.pavaneURL||'./ravel-pavane-griner.mp3'
 }
 ctx.resume()
 if(started&&!failed)track.play().catch(()=>failed=true)
}
export function audioPause(){ctx?.suspend();track?.pause()}
function pulse(f,d,v,n=false,delay=0){
 if(!ctx)return
 const t=ctx.currentTime+delay,a=ctx.createGain(),o=n?ctx.createBufferSource():ctx.createOscillator()
 if(n){o.buffer=noise;const filter=ctx.createBiquadFilter();filter.frequency.value=f;filter.type='lowpass';o.connect(filter).connect(a)}
 else{o.frequency.value=f;o.connect(a)}
 a.connect(master);a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(v,t+.009);a.gain.exponentialRampToValueAtTime(.0001,t+d)
 o.start(t);o.stop(t+d+.01)
}
export function sound(id){
 effects(id)
 if(id==='wood'){note(162+Math.random()*24,82,.26,.134);note(1200,450,.18,.106,.023,.007,-.14,'air')}
 if(id==='carpet'){note(530,220,.23,.122,0,.013,.08,'air');note(109,62,.14,.061)}
 if(id==='heartbeat'){pulse(61,.16,.32);pulse(48,.19,.24,false,.17)}
 if(id==='alarm'){pulse(660,.3,.17);pulse(466,.3,.15,false,.34)}
 if(id==='paper'){pulse(2400,.18,.16,true);pulse(3600,.22,.07,true,.06)}
 if(id==='grass'){pulse(1900,.19,.18,true);pulse(84,.1,.08)}
 if(id==='tile'){pulse(940,.12,.29,true);pulse(146,.16,.12);pulse(142,.18,.04,false,.11)}
 if(id==='rock'){pulse(390,.21,.31,true);pulse(68,.31,.13)}
 if(id==='drop'){pulse(120,.17,.25);pulse(1500,.23,.22,true);pulse(96,.1,.06,false,.27)}
 if(id==='glass'){pulse(660,.14,.054);pulse(990,.21,.035,false,.065)}
 if(id==='gate'){pulse(1650,.31,.32,true);pulse(73,.59,.29)}
 if(id==='collapse'){pulse(74,3,.45,true,.28);pulse(190,2.5,.25,true,.85);pulse(2600,1.25,.16,true,1.8);pulse(51,4,.24,false,.4)}
 if(id==='blast'){pulse(240,.98,.8,true);pulse(42,1.65,.53)}
 if(id==='scan'){pulse(466,.14,.12);pulse(699,.22,.07,false,.11)}
}
export function music(louder=false){
 if(!ctx)return
 front=louder
 if(!started){started=true;if(!failed)track.play().catch(()=>failed=true)}
}
export function ambience(time,motor,voices){
 if(!ctx)return
 engine.gain.setTargetAtTime(motor?.105:0,ctx.currentTime,.045)
 crowd.gain.setTargetAtTime(voices?.021:0,ctx.currentTime,.09)
 if(voices&&Math.random()<.041)pulse(360+Math.random()*450,.55,.044,true)
 if(!started)return
 if(!failed){track.volume+=( (front?.45:.088)-track.volume)*.055;return}
 // Quiet original tones when the optional recording isn't installed.
 if(time>=beat){
 const notes=[220,329.63,392,493.88,440,329.63,293.66,196,246.94,369.99,440,392,293.66,246.94,220,164.81]
 const f=notes[Math.floor(time/1.36)%notes.length],v=front?.078:.022
 pulse(f,3,v);pulse(f*2,1.1,v*.23);pulse(f/2,3.3,v*.46);beat=time+1.36
 }
}

window.addEventListener('dragover',event=>event.preventDefault())
window.addEventListener('drop',event=>{
 event.preventDefault()
 const file=event.dataTransfer.files[0]
 if(!file||file.name.toLowerCase()!=='ravel-pavane-griner.mp3')return
 if(window.pavaneURL)URL.revokeObjectURL(window.pavaneURL)
 window.pavaneURL=URL.createObjectURL(file)
 if(track){failed=false;track.src=window.pavaneURL;if(started)track.play().catch(()=>failed=true)}
})
// Finite voices with a shaped attack, pitch bend and stereo position.
function note(from,to,seconds,peak,delay=0,attack=.014,pan=0,type='sine'){
 if(!ctx)return
 const at=ctx.currentTime+delay,amp=ctx.createGain(),stereo=ctx.createStereoPanner()
 const air=type==='air',source=air?ctx.createBufferSource():ctx.createOscillator()
 if(air){
  source.loop=true;source.buffer=noise
  const filter=ctx.createBiquadFilter()
  filter.type='bandpass';filter.Q.value=.82
  filter.frequency.setValueAtTime(from,at);filter.frequency.exponentialRampToValueAtTime(to,at+seconds)
  source.connect(filter).connect(amp)
 }else{
  source.type=type;source.frequency.setValueAtTime(from,at);source.frequency.exponentialRampToValueAtTime(to,at+seconds)
  source.connect(amp)
 }
 amp.gain.setValueAtTime(.00001,at)
 amp.gain.linearRampToValueAtTime(peak,at+attack)
 amp.gain.exponentialRampToValueAtTime(.00001,at+seconds)
 stereo.pan.value=pan; amp.connect(stereo).connect(master)
 source.start(at);source.stop(at+seconds+.02)
}
function effects(id){
 if(id==='unlock'){
  for(const [i,f] of [784,988,1318.51].entries()){
   note(f,f,i===2?1.18:.58,.138,i*.105,.009,(i-1)*.26)
   note(f*2.006,f*2,.37,.026,i*.105,.006)
  }
 }else if(id==='hidden'){
  // A slow brass interval with beating partials, followed by a remote bell.
  note(103,34,3.2,.39,0,.038)
  note(570,78,2.7,.24,0,.13,0,'air')
  for(const [i,f] of [55,82.41,110,164.81,220,233.08].entries()){
   note(f*.984,f,3.82-i*.08,.115-i*.011,.05*i,.4+i*.115,i%2?.6:-.6,'triangle')
   note(f,f*.993,3.44,.05,.32,.67,i%2?-.51:.51)
  }
  for(let i=0;i<3;i++){
   note(659,654,2.64,.12/(i+1),.66+i*.32,.01,i%2?-.43:.48)
   note(1564,1550,1.84,.038/(i+1),.66+i*.32,.006)
  }
 }else if(id==='bench'||id==='seat'){
  note(3100,550,.68,.102,0,.05,.18,'air')
  note(id==='bench'?355:183,114,.54,.059,.15,.067,-.19,'triangle')
  note(86,56,.4,.13,.1)
 }else if(id==='belt'){
  note(3100,1500,.13,.15);note(4600,2300,.17,.11,.05,.001,.26,'air')
  pulse(310,.11,.08,false,.052)
 }else if(id==='run'){
  const base=99+24*Math.random()
  note(base,61,.25,.24);note(829,440,.21,.26,.015,.009,0,'air');note(300,240,.37,.047,.12)
 }else if(id==='shutter'){
  note(162,82,2.47,.11,0,1.76,.1,'triangle')
  note(1450,356,2.58,.19,0,1.64,-.3,'air')
  for(let i=0;i<9;i++)note(244,168,.26,.057,i*.25,.018,.12)
 }else if(id==='slam'){
  note(106,33,1.08,.41);note(1420,338,.74,.37,.04,.002,0,'air')
  note(540,450,1.32,.065,.085)
 }else if(id==='takeoff'){
  note(36,94,3.5,.185,0,1.64,0,'triangle');note(170,670,3.9,.15,0,1.7,.15,'air')
 }else if(id==='cut'){
  note(740,224,.43,.063);note(448,78,.67,.078,.14);note(1200,170,.43,.09,0,.017,0,'air')
 }
}
let timbre=null,nextDetail=0,nextTick=0,room=''
function bed(f,kind){
 const air=kind==='air'
 const src=air?ctx.createBufferSource():ctx.createOscillator()
 const gain=ctx.createGain(),pan=ctx.createStereoPanner()
 gain.gain.value=0
 let freq
 if(air){
  src.buffer=noise;src.loop=true
  const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.Q.value=.56
  freq=filter.frequency;src.connect(filter).connect(gain)
 }else{
  src.type=kind;freq=src.frequency;src.connect(gain)
 }
 freq.value=f;gain.connect(pan).connect(master);src.start()
 return (v,pitch=f,side=0)=>{
  const t=ctx.currentTime
  gain.gain.setTargetAtTime(v,t,.124)
  freq.setTargetAtTime(pitch,t,.09)
  pan.pan.setTargetAtTime(side,t,.09)
 }
}
export function surroundings(time,zone,truckDist,truckPan,scanDist){
 if(!ctx)return
 if(!timbre)timbre={wind:bed(580,'air'),tires:bed(620,'air'),motor:bed(72,'triangle'),scan:bed(755,'sine')}
 const {wind,tires,motor,scan}=timbre
 if(room!==zone){room=zone;nextDetail=time+.79;nextTick=time+.28}
 const outside=zone==='void',garden=zone==='day'||zone==='night',home=zone==='kitchen'
 const strength=outside?.073:garden?.048:home?.016:zone==='quiet'?0:.03
 wind(strength*(1+.32*Math.sin(time*.68)+.14*Math.cos(time*1.4)),outside?205+60*Math.sin(time*.37):garden?1420+470*Math.sin(time*.45):352,.27*Math.sin(time*.49))
 const traffic=Math.min(1,6/Math.max(1,truckDist))**1.65*(home?.22:1)
 motor(.097*traffic,58+11*traffic+Math.cos(time*2.7),truckPan)
 tires(.154*traffic,560+460*traffic,truckPan)
 const danger=Math.max(0,1-scanDist/6)
 scan(.042*danger*danger,570+danger*431+15*Math.sin(time*45))
 if(time>=nextTick&&home){
  note(990,431,.068,.034,0,.003,-.52,'air')
  note(647,473,.044,.021,0,.002,-.5);nextTick=time+.999
 }
 if(time<nextDetail)return
 const dir=(Math.random()-.5)*1.45
 nextDetail=time+3+Math.random()*4.6
 if(zone==='day'){
  const f=1900+Math.random()*700
  for(let i=0;i<3;i++)note(f*(1+i*.069),f*.81,.226,.025/(1+i*.32),i*.18,.046,dir)
  note(3200,1800,2.5,.034,.12,.65,-dir,'air')
 }else if(zone==='night'){
  for(let j=0;j<5;j++)note(3680,3810,.13,.009,j*.143,.018,dir)
 }else if(home){
  note(1160,1094,.53,.019,0,.003,.62);note(1821,1812,.67,.012,.056,.004,.65)
 }else if(zone==='terminal'){
  for(let j=0;j<4;j++){
   note(520,220,.26,.063,j*.39,.022,dir-j*.16,'air')
   note(174,132,.18,.025,j*.39,.02,dir-j*.15)
  }
  note(530,472,1.34,.058,.72,.39,-dir,'air')
 }else if(zone==='cabin'){
  note(1750,647,.9,.064,0,.103,dir,'air');note(310,146,.62,.017,.16,.04,dir,'triangle')
 }else if(zone==='industrial'){
  note(156,91,.77,.097);note(1720,519,1.71,.058,.16,.22,dir,'air')
 }else if(outside){
  note(438,242,2.8,.049,0,.82,dir,'air')
 }
}


// RIVER is the only spoken role. Short local WAVs never call the browser's system narrator.
const riverUrls=import.meta.glob('./river/*.wav',{eager:true,query:'?url',import:'default'})
const riverCache=new Map()
let riverSerial=0,riverChannel=null
function loadRiver(id){
 if(!riverCache.has(id)){
  const url=riverUrls['./river/'+id+'.wav']
  if(!url)return Promise.reject(new Error('Missing RIVER clip '+id))
  const ready=fetch(url).then(response=>{
   if(!response.ok)throw new Error('RIVER HTTP '+response.status)
   return response.arrayBuffer()
  }).then(bytes=>ctx.decodeAudioData(bytes))
  riverCache.set(id,ready)
  ready.catch(()=>riverCache.delete(id))
 }
 return riverCache.get(id)
}
export function stopRiver(){
 riverSerial++
 if(!riverChannel)return
 const {source,gain}=riverChannel
 const now=ctx.currentTime
 gain.gain.cancelScheduledValues(now)
 gain.gain.setTargetAtTime(0,now,.012)
 source.stop(now+.055)
 riverChannel=null
}
export async function speakRiver(id){
 stopRiver()
 if(!ctx)return
 const serial=riverSerial
 try{
  const buffer=await loadRiver(id)
  if(serial!==riverSerial)return
  const source=ctx.createBufferSource(),gain=ctx.createGain()
  source.buffer=buffer;gain.gain.value=1.21
  source.connect(gain).connect(master)
  riverChannel={source,gain}
  source.onended=()=>{
   if(riverChannel?.source===source)riverChannel=null
   source.disconnect();gain.disconnect()
  }
  source.start()
  return buffer.duration
 }catch(err){console.warn('리버 음성 대신 자막을 표시합니다.',err)}
}
