import voiceCredit from './river/NOTICE.txt?raw'
import {loadCast,makeActor,animateCast} from './actors.js'
import {loadSurfaces,createView} from './lighting.js'
import notices from './art/NOTICE.txt?raw'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import { sound, music, audioStart, audioPause, ambience, surroundings, speakRiver, stopRiver } from './audio.js'
const $=s=>document.querySelector(s), hud=$('#hud'),menu=$('section'),book=$('article'),shade=$('#shade')
await document.fonts.load('24px IanHand')
const r=new T.WebGLRenderer({antialias:true}),canvas=r.domElement
document.body.prepend(canvas)
r.setPixelRatio(Math.min(devicePixelRatio,1.8))
r.toneMapping=T.ACESFilmicToneMapping
r.toneMappingExposure=1.12
r.shadowMap.enabled=true
r.shadowMap.type=T.PCFShadowMap
const world=new T.Scene(),cam=new T.PerspectiveCamera(66,1,.035,230),p=cam.position
const startButton=menu.querySelector('button')
const label=startButton.textContent
startButton.textContent='장면을 불러오는 중…'
startButton.disabled=true
document.body.append(document.createComment(notices+"\n"+voiceCredit))
const [surfaces]=await Promise.all([loadSurfaces(r),loadCast()]).catch(error=>{
 startButton.textContent='로딩 실패 · 새로고침'
 menu.onclick=()=>location.reload()
 console.error(error)
 throw error
})
startButton.disabled=false
startButton.textContent=label
const draw=createView(r,world,cam)
cam.rotation.order='YXZ'
window.onresize=()=>{r.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
window.onresize()
const V=T.Vector3,pi=Math.PI,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const sun=new T.DirectionalLight(0xffe1b2,2.3),sky=new T.HemisphereLight(0xfff9ed,0xb6a491,1.65)
sun.position.set(12,8,11);sun.shadow.radius=2.4;sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:.1,far:60})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.014;sun.shadow.bias=-.00025
world.add(sun,sky);sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true
function node(parent,x=0,y=0,z=0){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
const [garden,station,facility,roof]=Array.from({length:4},()=>node(world))
const walls=new Map([garden,station,facility,roof].map(g=>[g,[]]))
let scene=garden,root=garden
function solid(x,z,w,d,g=root){walls.get(g).push([x,z,w/2+.255,d/2+.255])}
const cube=new T.BoxGeometry(),icos=[0,1,2].map(n=>new T.IcosahedronGeometry(1,n))
const mats=new Map()
function mat(c){
 if(c.isMaterial)return c
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,flatShading:false,roughness:.87}))
 return mats.get(c)
}
function paint(c){return new T.MeshBasicMaterial({color:c})}
function mesh(g,geo,x,y,z,w,h,d,c){
 const a=new T.Mesh(geo,mat(c));a.position.set(x,y,z);a.scale.set(w,h,d)
 a.castShadow=h>.06&&!a.material.isMeshBasicMaterial;a.receiveShadow=true;g.add(a);return a
}
const box=(g,x,y,z,w,h,d,c)=>mesh(g,cube,x,y,z,w,h,d,c)
const gem=(g,x,y,z,w,h,d,c,n=0)=>mesh(g,icos[n],x,y,z,w,h,d,c)
function wall(g,x,y,z,w,h,d,c){solid(x,z,w,d);return box(g,x,y,z,w,h,d,c)}
function lamp(g,x,y,z,c,i,d){let a=new T.PointLight(c,i,d,1.7);a.position.set(x,y,z);g.add(a);return a}
const cylinderShapes=new Map()
function beam(g,a,b,w,c,tip=w){
 const u=new V(...a),v=new V(...b),dir=v.clone().sub(u),m=u.lerp(v,.5)
 const ratio=Math.round(tip/w*20)/20
 if(!cylinderShapes.has(ratio))cylinderShapes.set(ratio,new T.CylinderGeometry(ratio,1,1,18))
 const o=mesh(g,cylinderShapes.get(ratio),m.x,m.y,m.z,w,dir.length(),w,c)
 o.quaternion.setFromUnitVectors(new V(0,1,0),dir.normalize());return o
}
function sign(g,x,y,z,w,h,lines,bg='#11212d',fg='#f5faf3',angle=0){
 const el=document.createElement('canvas');el.width=1200;el.height=Math.round(1200*h/w)
 const ctx=el.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,1200,el.height)
 ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle'
 lines.forEach((s,i)=>{ctx.font='bold '+Math.floor(el.height/lines.length*.58)+'px Malgun Gothic, sans-serif';ctx.fillText(s,600,(i+.5)*el.height/lines.length,1140)})
 const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const a=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}));a.position.set(x,y,z);a.rotation.y=angle;g.add(a);return a
}
function contact(g,x,y,z,w,d){
 const m=new T.Mesh(new T.CircleGeometry(1,16),new T.MeshBasicMaterial({color:0x060f19,transparent:true,opacity:.23,depthWrite:false}))
 m.rotation.x=-pi/2;m.position.set(x,y,z);m.scale.set(w,d,1);g.add(m);return m
}
// Combine repeated static pieces in local coordinates. Animated groups stay independent.
function batch(g){
 const groups=new Map()
 for(let m of g.children){
 if(!m.isMesh||m.isInstancedMesh||!m.material.isMeshStandardMaterial||m.userData.live)continue
 if(m.isSkinnedMesh)continue
 const key=m.geometry.uuid+'-'+m.castShadow+'-'+m.material.roughness+'-'+m.material.metalness+'-'+(m.material.map?m.material.uuid:'')
 if(!groups.has(key))groups.set(key,[])
 groups.get(key).push(m)
 }
 for(const list of groups.values()){
 if(list.length<3)continue
 const shared=list[0].material.clone()
 shared.color.set(0xffffff)
 shared.onBeforeCompile=list[0].material.onBeforeCompile
 const a=new T.InstancedMesh(list[0].geometry,shared,list.length)
 a.castShadow=list[0].castShadow;a.receiveShadow=true
 list.forEach((m,i)=>{m.updateMatrix();a.setMatrixAt(i,m.matrix);a.setColorAt(i,m.material.color);g.remove(m)})
 g.add(a)
 }
}
const oak=0xa5653d,dark=0x283039,stone=0xeee5d1,glass=0x38576a,alum=0xbac8cd
const warm=paint(0xffd28a),white=paint(0xedffff),red=paint(0xff3922),ice=paint(0x8deaff)


// Seeded surface maps and geometry keep both appearances of the garden identical.
let seed=271
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
function texture(kind,repeatX=1,repeatY=1){
 const c=document.createElement('canvas');c.width=c.height=512
 const ctx=c.getContext('2d'),pixels=ctx.createImageData(512,512)
 const grids=[4,8,16,32,64,128].map(n=>Array.from({length:n*n},rand))
 function noise(x,y,k){
 const n=4<<k,grid=grids[k],px=x*n/512,py=y*n/512,u=Math.floor(px),v=Math.floor(py)
 const at=(i,j)=>grid[(i%n)+n*(j%n)]
 const a=smooth(px-u),b=smooth(py-v)
 return (at(u,v)*(1-a)+at(u+1,v)*a)*(1-b)+(at(u,v+1)*(1-a)+at(u+1,v+1)*a)*b
 }
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
 const i=(y*512+x)*4,cloud=noise(x,y,0)*.44+noise(x,y,1)*.3+noise(x,y,2)*.16+noise(x,y,3)*.1
 let value=181+cloud*67+rand()*19
 if(kind==='timber')value=178+cloud*36+Math.sin(x*.72+cloud*21+y*.013)*14+rand()*23
 if(kind==='grass')value=80+cloud*138+rand()*47+noise(x,y,5)*26
 if(kind==='basalt')value=91+cloud*144+rand()*41+noise(x,y,4)*30
 pixels.data.set([value,value,value,255],i)
 }
 ctx.putImageData(pixels,0,0)
 if(kind==='basalt'||kind==='grass'){
 ctx.strokeStyle=kind==='basalt'?'#20232c91':'#ebffaf59';ctx.lineWidth=1
 for(let j=0;j<(kind==='grass'?13000:19);j++){
 let x=rand()*512,y=rand()*512;ctx.beginPath();ctx.moveTo(x,y)
 for(let k=0;k<(kind==='grass'?1:15);k++){x+=kind==='grass'?rand()*5-2:rand()*16-5;y+=kind==='grass'?rand()*5:rand()*18-5;ctx.lineTo(x,y)}
 ctx.stroke()
 }
 }
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeatX,repeatY);t.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy());return t
}
function textured(c,kind,x,y,bump){
 const map=texture(kind,x,y)
 return new T.MeshStandardMaterial({color:c,map,bumpMap:map,bumpScale:bump,roughness:.86})
}
const {surface}=surfaces
const timber=surface('wood',1.45,1,0xe9be93)
const concrete=surface('stone',1.6,1,0xfff4e7,.34)
const grassMat=surface('grass',26,26,0xfafbe6)
const roadMat=surface('road',1,24,0xb0aeb1)
const paving=surface('stone',1,1,0xd5c5ac,.46)
const rockMat=surface('rock',10,9,0x99adcf,1.16)
const bark=surface('bark',1,1,0xc6a58a,1.12)
const steel=new T.MeshStandardMaterial({color:0x8797a3,metalness:.57,roughness:.27})
const transitFloor=surface('stone',5,5,0xa2b5c0,.13)
transitFloor.roughness=.34;transitFloor.metalness=.09
const alloy=surface('metal',1,1,0xb7c7d1,.4)
alloy.metalness=.4
const bevel=new RoundedBoxGeometry(1,1,1,2,.065)
const pane=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:'varying vec3 N;varying vec3 V;void main(){vec4 p=modelViewMatrix*vec4(position,1.);V=-p.xyz;N=normalMatrix*normal;gl_Position=projectionMatrix*p;}',
 fragmentShader:'varying vec3 N;varying vec3 V;void main(){float f=pow(1.-abs(dot(normalize(V),normalize(N))),3.);gl_FragColor=vec4(.63,.81,.89,.06+.62*f);}'})
const sphere=new T.SphereGeometry(1,28,20)
function oval(g,x,y,z,w,h,d,c){return mesh(g,sphere,x,y,z,w,h,d,c)}
function gradient(top,base,horizon){
 const el=document.createElement('canvas');el.width=8;el.height=512
 const ct=el.getContext('2d'),s=ct.createLinearGradient(0,0,0,512)
 s.addColorStop(0,top);s.addColorStop(.42,base);s.addColorStop(.5,horizon);s.addColorStop(.68,base);s.addColorStop(1,top)
 ct.fillStyle=s;ct.fillRect(0,0,8,512)
 const tex=new T.CanvasTexture(el);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace;return tex
}
const dayMap=surfaces.sky,voidMap=gradient('#070e20','#172d4d','#3b5572')
const pmrem=new T.PMREMGenerator(r)
const dayReflection=pmrem.fromEquirectangular(dayMap).texture,nightReflection=pmrem.fromEquirectangular(voidMap).texture
pmrem.dispose()
const upholstery=surface('fabric',1,1,0x608094,.5);upholstery.roughness=.94
upholstery.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb=mix(vec3(.038,.074,.125),diffuseColor.rgb,.28);')
}
const cabinPlastic=new T.MeshStandardMaterial({color:0xe1ddd1,roughness:.48})
const trim=new T.MeshStandardMaterial({color:0xaab7c2,metalness:.82,roughness:.32})
const roundedShape=new T.Shape()
roundedShape.moveTo(-.43,-.5);roundedShape.lineTo(.43,-.5);roundedShape.quadraticCurveTo(.5,-.5,.5,-.43);roundedShape.lineTo(.5,.43);roundedShape.quadraticCurveTo(.5,.5,.43,.5);roundedShape.lineTo(-.43,.5);roundedShape.quadraticCurveTo(-.5,.5,-.5,.43);roundedShape.lineTo(-.5,-.43);roundedShape.quadraticCurveTo(-.5,-.5,-.43,-.5)
const roundedGeo=new T.ExtrudeGeometry(roundedShape,{depth:.86,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.045,bevelThickness:.07,curveSegments:6});roundedGeo.translate(0,0,-.43)
function cush(g,x,y,z,w,h,d,m){return mesh(g,roundedGeo,x,y,z,w,h,d,m)}
const wind={value:0}
function leafCloud(parent,lobes){
 const shape=new T.BufferGeometry()
 shape.setAttribute('position',new T.Float32BufferAttribute([0,0,0,.25,.14,.03,.63,.17,.06,1,.035,0,.67,-.17,.01,.27,-.14,-.03,.5,0,.085],3))
 shape.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);shape.computeVertexNormals()
 const foliage=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:1})
 foliage.onBeforeCompile=shader=>{
 shader.uniforms.wind=wind
 shader.vertexShader='uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.y+=position.x*.13*sin(wind*1.7+instanceMatrix[3].x*1.3+instanceMatrix[3].z*1.7);')
 }
 const count=355*lobes.length,a=new T.InstancedMesh(shape,foliage,count),dummy=new T.Object3D()
 for(let i=0;i<count;i++){
 const [x,y,z,s]=lobes[i%lobes.length],az=rand()*pi*2,u=rand()*2-1,radius=Math.cbrt(rand())*s,rad=radius*Math.sqrt(1-u*u)
 dummy.position.set(x+rad*Math.cos(az),y+.74*u*radius,z+rad*Math.sin(az))
 dummy.rotation.set(rand()*2.6,rand()*pi*2,rand()*1.3-.71)
 dummy.scale.setScalar(.12+rand()*.18);dummy.updateMatrix();a.setMatrixAt(i,dummy.matrix)
 a.setColorAt(i,new T.Color().setHSL(.204+rand()*.066,.45+rand()*.34,.22+rand()*.16+u*.077))
 }
 a.castShadow=a.receiveShadow=true;parent.add(a)
}
function grassTufts(g){
 const geometry=new T.ConeGeometry(.009,.145,3),a=new T.InstancedMesh(geometry,mat(0xffffff),15000),o=new T.Object3D()
 let i=0
 while(i<a.count){
 const x=rand()*15-10.6,z=rand()*14-4
 if(Math.abs(x+2.34)<.93||Math.hypot(x-.86,z-1.65)<.34)continue
 o.position.set(x,.032,z);o.rotation.set(rand()-.5,0,rand()-.43);o.scale.set(1,.31+rand()*.77,1);o.updateMatrix()
 a.setMatrixAt(i,o.matrix);a.setColorAt(i,new T.Color().setHSL(.207+rand()*.03,.4,.27+rand()*.135));i++
 }
 a.receiveShadow=true;g.add(a);return a
}

// A single house and tree model for the garden and the distant island.
const home=node(garden),tree=node(home)
box(home,-4,.01,-8,12,.12,7,surface('wood',3,2,0xd5ac85))
wall(home,-4,1.65,-11.5,12,3.3,.25,concrete)
for(let x of [-10,2])wall(home,x,1.65,-8,.22,3.3,7,concrete)
wall(home,-6.9,.32,-4.5,6.1,.64,.22,concrete)
wall(home,.6,1.65,-4.5,2.8,3.3,.3,timber)
wall(home,-3.65,1.65,-4.5,.45,3.3,.3,concrete)
for(let j=0;j<14;j++)box(home,-.73+j*.2,1.63,-4.32,.08,3.2,.09,0x77462d)
for(let x of [-9.85,-7.95,-6,-4.03])box(home,x,1.8,-4.49,.09,3,.14,dark)
for(let y of [.66,2.96])box(home,-6.9,y,-4.49,6.1,.1,.16,dark)
box(home,-4,3.35,-7.7,13,.36,8.9,concrete)
box(home,-4,3.13,-7.7,12.9,.1,8.85,timber)
box(home,-4,3.53,-7.7,13.05,.07,8.95,dark)
box(home,-2.5,4.92,-8.6,8.4,2.85,5.8,concrete)
box(home,-3.9,4.99,-5.68,5.35,2.1,.12,glass)
for(let x=-6.5;x<-.8;x+=1.3)box(home,x,5,-5.59,.09,2.2,.12,dark)
for(let x=-1;x<1.65;x+=.18)box(home,x,4.9,-5.51,.105,2.8,.27,timber)
box(home,-2.5,6.45,-8.25,9.4,.26,7.6,concrete)
box(home,-2.5,6.25,-8.25,9.2,.12,7.5,timber)
box(home,-8.8,4,-9.6,2.5,1,3.7,0xb19a89)
for(let i=0;i<3;i++)box(home,-2.38,.04,-4.4+i*.59,2.15,.1,.58,0xcebeaa)
sign(home,-.15,1.74,-4.24,.18,.13,['09'],'#423728','#d6c4a5')
wall(home,-6.4,.51,-10.7,6.7,1,1.1,0x815438)
box(home,-6.4,1.04,-10.7,6.9,.1,1.2,concrete)
for(let x=-9;x<-3;x++)box(home,x,2.25,-11,.95,1,.55,timber)
box(home,-6.4,1.73,-10.8,6.4,.04,.3,warm)
wall(home,-5.9,.86,-6.65,3.7,.13,1.43,timber)
for(let x of [-7.46,-4.35])for(let z of [-7.16,-6.14])box(home,x,.45,z,.095,.8,.095,dark)
for(let x of [-7,-5.5])for(let s of [-1,1]){
 const z=-6.65+s*1.04
 wall(home,x,.53,z,.65,.12,.63,0x724532)
 box(home,x,.88,z+s*.28,.65,.72,.09,timber)
 for(let dx of [-.24,.24])for(let dz of [-.24,.24])box(home,x+dx,.28,z+dz,.07,.48,.07,dark)
}
for(let x of [-6.95,-4.96]){
 box(home,x,2.78,-6.6,.03,.74,.03,dark)
 gem(home,x,2.39,-6.6,.4,.21,.4,0x73452e,1)
 gem(home,x,2.3,-6.6,.34,.15,.34,warm,1)
}
lamp(home,-5.8,2.06,-6.8,0xffac45,12,6)
lamp(home,-6,1.8,-9.6,0xffae55,6,4)
const paper=sign(home,-4.55,.932,-6.16,.86,.49,['거기 도착하면 안경을 벗고','우리 집을 찾아.　 — 엄마'],'#fff3cc','#493428',pi/2)
paper.rotation.order='YXZ';paper.rotation.x=-pi/2
const ticket=sign(home,-4.65,.935,-7.14,.86,.34,['B13R　 ┊　 07A'],'#215163','#f2ffff',pi/2)
ticket.rotation.order='YXZ';ticket.rotation.x=-pi/2

const memoCanvas=document.createElement('canvas');memoCanvas.width=1100;memoCanvas.height=650
const pen=memoCanvas.getContext('2d');pen.fillStyle='#f1e8cb';pen.fillRect(0,0,1100,650)
for(let i=0;i<22000;i++){pen.fillStyle='rgba(80,65,32,'+(rand()*.075)+')';pen.fillRect(rand()*1100,rand()*650,rand()*2+1,1)}
const fold=pen.createLinearGradient(520,0,560,0);fold.addColorStop(0,'#d9cfae00');fold.addColorStop(.55,'#b6a47344');fold.addColorStop(1,'#d9cfae00');pen.fillStyle=fold;pen.fillRect(520,0,40,650)
pen.fillStyle='#464437';pen.font='72px IanHand';pen.textAlign='left'
const memoLines=['이안에게,','거기 도착하면 안경을 벗고','우리 집을 찾아.','— 엄마']
for(let j=0;j<memoLines.length;j++){
 pen.save();pen.translate(75+(j===3?720:0),100+j*143);pen.rotate([-.014,.008,-.008,-.022][j]);pen.fillText(memoLines[j],0,0);pen.restore()
}
const memoTex=new T.CanvasTexture(memoCanvas);memoTex.colorSpace=T.SRGBColorSpace;memoTex.anisotropy=4
paper.material.map.dispose();paper.material.map=memoTex;paper.material.needsUpdate=true
paper.rotation.z=.05
const bench=node(garden,-5.7,0,3.6)
for(let x of [-.92,.92])for(let z of [-.26,.26])box(bench,x,.24,z,.08,.48,.08,dark)
for(let j=0;j<4;j++)box(bench,0,.455,-.32+j*.21,2.6,.09,.17,timber)
for(let j=0;j<3;j++)box(bench,0,.75+j*.16,-.5,2.6,.11,.09,timber)
solid(-5.7,3.6,2.6,1)
for(const x of [-.92,.92]){
 beam(bench,[x,.16,-.31],[x,1.16,-.59],.042,dark)
 for(let j=0;j<4;j++)oval(bench,x,.504,-.32+j*.21,.015,.006,.015,steel)
}
batch(bench)


const appleShape=new T.LatheGeometry([[0,-.163],[.075,-.2],[.145,-.169],[.195,-.084],[.216,.005],[.224,.071],[.194,.153],[.148,.191],[.113,.198],[.072,.177],[.031,.147],[0,.143]].map(a=>new T.Vector2(...a)),32)
const appleSkin=new T.MeshPhysicalMaterial({color:0xcc1c0e,roughness:.39,clearcoat:.48,clearcoatRoughness:.27})
const skinCanvas=document.createElement('canvas')
skinCanvas.width=512;skinCanvas.height=256
const skinPaint=skinCanvas.getContext('2d')
skinPaint.fillStyle='#fff1eb';skinPaint.fillRect(0,0,512,256)
for(let j=1;j<=5000;j++){
 skinPaint.fillStyle=j%7?'#af584e30':'#fffbc7bf'
 skinPaint.fillRect((j*31.53)%512,128+122*Math.sin(j*5.341),j%7?.5:1.2,j%7?4:1)
}
appleSkin.map=new T.CanvasTexture(skinCanvas)
appleSkin.map.colorSpace=T.SRGBColorSpace
appleSkin.emissive.set(0x490701)
function fruit(g,x,y,z,s){
 const a=node(g,x,y,z);a.scale.setScalar(s)
 mesh(a,appleShape,0,0,0,1,1,1,appleSkin)
 beam(a,[0,.135,0],[.036,.32,0],.018,0x512c12)
 oval(a,.12,.285,0,.125,.042,.07,0x74a430).rotation.z=.35
 return a
}
solid(2,0,.86,.85)
function branch(a,b,r1,r2){
 const mid=a.map((v,i)=>(v+b[i])*.5+(rand()-.5)*r1)
 beam(tree,a,mid,r1,bark,(r1+r2)*.54);beam(tree,mid,b,(r1+r2)*.55,bark,r2)
}
branch([2,-.2,0],[1.76,1.39,-.18],.44,.3)
branch([1.76,1.36,-.18],[2.24,2.56,.09],.32,.23)
branch([2.2,2.46,.1],[1.84,4.48,-.33],.24,.07)
branch([1.83,1.66,-.16],[1.12,2.97,1.21],.16,.06)
branch([1.12,2.97,1.21],[.82,2.77,1.65],.059,.022)
const clusters=[]
for(let j=0;j<18;j++){
 const az=j*2.4,radius=1.4+rand()*1.31,x=2+Math.sin(az)*radius,z=Math.cos(az)*radius,y=3.23+rand()*1.5+Math.max(0,2-radius)
 const start=[2,1.83+rand()*.78,0],fork=[2+(x-2)*.68,y-.82,z*.61]
 branch(start,fork,.105,.063)
 for(let k=0;k<3;k++){
 const endpoint=[x+rand()-.5,y+rand()-.55,z+rand()-.5]
 branch(fork,endpoint,.048,.011)
 clusters.push([...endpoint,.58+rand()*.51])
 }
 if(j%3===0)fruit(tree,x,y-.58,z,.47)
}
for(let j=0;j<7;j++)clusters.push([2+rand()*2-1,5.01+rand()*.64,rand()*2-1,1.09])
leafCloud(tree,clusters)
for(let j=0;j<9;j++)beam(tree,[2,.32,0],[2+Math.sin(j)*.98,.025,Math.cos(j)*.83],.17,0x674129,.026)
for(let i=0;i<34;i++)contact(tree,2+rand()*3-1,.015,-rand()*2,.4+rand(),.3+rand()*.4).material.opacity=.055
contact(tree,2,.017,0,1.03,.7)
const gardenGrass=grassTufts(garden)
const windowGlass=new T.Mesh(new T.PlaneGeometry(5.82,2.26),pane)
windowGlass.position.set(-6.98,1.805,-4.62);home.add(windowGlass)
for(let x of [-9.94,-3.95])box(home,x,1.71,-4.34,.25,3.32,.62,concrete)
box(home,-6.94,.635,-4.26,6.23,.12,.71,concrete)
box(home,-6.94,3,-4.18,6.15,.21,.74,concrete)
for(let x of [-9.25,-8.91,-8.6,-7.9,-6.3,-5.86]){
 const h=.17+rand()*.26
 beam(home,[x,1.1,-10.24],[x,1.1+h,-10.24],.083,0x5b6559)
}
for(let i=0;i<6;i++)box(home,-7.33+i*.04,.95+i*.022,-6.5,.43,.02,.31,i%2?0xbba589:0x392a21)
for(let j=0;j<9;j++){
 const x=-10.35+rand()*.74,z=-4+rand()*2
 oval(home,x,.28,z,.55,.49+rand()*.4,.45,0x415e32)
}
for(let j=0;j<18;j++)box(home,-2.9+j*.063,.082,-4.31,.032,.021,.48,0x524439)



for(let i=0;i<13;i++)box(home,-9.78+i*.45,.362,-4.375,.014,.486,.01,0xa5967f)
box(home,-3.35,1.5,-4.53,.12,3,.51,dark)
box(home,-1.01,1.49,-4.51,.14,3,.51,dark)
for(let i=0;i<6;i++)box(home,-8.85+i*.142,1.53,-4.725,.146,2.74,.056,i%2?0xebe1c8:0xd5c4a9)
for(let i=0;i<2;i++)box(home,-4.34+i*.165,1.59,-4.72,.169,2.72,.06,0xe2d9c3)
// Small objects stay below the sight lines to the ticket and note.
const ceramics=new T.MeshStandardMaterial({color:0xe7dfcb,roughness:.31})
function pottery(group,x,y,z,points,material){
 const geo=new T.LatheGeometry(points.map(([radius,height])=>new T.Vector2(radius,height)),36)
 return mesh(group,geo,x,y,z,1,1,1,material)
}
for(const x of [-6.9,-5.53]){
 pottery(home,x,.93,-6.44,[[0,0],[.115,0],[.177,.024],[.175,.03],[.12,.012],[0,.012]],ceramics)
 const cup=node(home,x-.19,.93,-6.77)
 pottery(cup,0,0,0,[[0,0],[.046,0],[.055,.115],[.05,.117],[.041,.012],[0,.012]],ceramics)
 const handle=new T.Mesh(new T.TorusGeometry(.036,.006,8,24),ceramics)
 handle.position.set(.053,.061,0);cup.add(handle)
 beam(cup,[0,.072,0],[0,.076,0],.048,0x36231b)
}
pottery(home,-8.48,1.1,-10.4,[[0,0],[.09,0],[.14,.08],[.112,.21],[.047,.24],[.044,.29],[.035,.29],[.032,.24]],steel)
beam(home,[-8.49,1.27,-10.45],[-8.72,1.37,-10.45],.044,steel,.027)
for(const x of [-8.91,-6.38,-4.18]){
 box(home,x,1.25,-10.32,.062,.31,.32,timber).rotation.z=.17
 box(home,x,1.41,-10.32,.033,.11,.085,timber)
}
for(let i=0;i<6;i++){
 const x=-9.3+i*.96
 box(home,x,1.8,-10.69,.38,.027,.035,steel)
 box(home,x,.85,-10.12,.38,.027,.035,steel)
}
for(let j=0;j<32;j++){
 const x=-2.34+(j%2?1:-1)*(.93+.09*Math.sin(j*1.34))
 const z=-3+j*.392
 const rock=gem(garden,x,.018,z,.038+j%3*.018,.038,.069,0x989483,1)
 rock.rotation.y=j*2.2
}


batch(home);batch(tree)
const apple=fruit(garden,.82,2.45,1.65,1),shadow=contact(garden,.82,.013,1.65,.29,.19)
function drop(t){
 const u=clamp((t-.3)/1.12),b=clamp((t-1.42)/.29),roll=1-(1-b)**2
 apple.position.set(.82+.05*u+.16*roll,2.45-2.235*u*u+.38*b*(1-b),1.65+.09*roll)
 apple.rotation.z=.15*Math.sin(2*pi*clamp(t/.3))-.25*u-.57*roll
 shadow.position.x=apple.position.x;shadow.material.opacity=.12+.35*u*u
}
box(garden,0,-.12,0,110,.24,110,grassMat)
box(garden,6.6,.012,-8,4.2,.034,100,roadMat)
for(let j=0;j<12;j++)box(garden,6.6,.033,-38+j*4,.1,.012,1.42,concrete)
for(let j=0;j<15;j++)mesh(garden,bevel,-2.34,.02,8-j*.76,1.74,.054,.67,paving)
const fence=node(garden),ruins=node(garden)
for(let j=0;j<36;j++){
 const z=9-j*.5
 box(fence,4.24,.466,z,.14,.932,.455,concrete)
 box(fence,4.24,.956,z,.22,.08,.5,timber)
 const b=box(ruins,4.1+Math.sin(j)*.4,.24,z,.16,1.21,.42,0x675141)
 b.rotation.z=1.27+Math.sin(j)*.45;b.rotation.y=Math.cos(j)*.37
 if(j%3===0)gem(ruins,4.45,.22,z,.65,.42,.55,0x514640)
}
for(let j=0;j<18;j++){
 box(fence,.15+j*.22,.68,-3,.19,1.36,.13,concrete)
 box(ruins,.15+j*.22,.15,-3+Math.cos(j)*.32,.2,1.36,.13,0x554a42).rotation.x=1.3
}
solid(4.24,0,.15,20);solid(2,-3,4,.14)
for(let i=0;i<24;i++){
 const x=4.3+i*.19,z=-.3+Math.sin(i*1.7)*.4
 beam(ruins,[x,.04,z],[x+.19,.04,-.3+Math.sin((i+1)*1.7)*.4],.093,0x201817)
 if(i%4===0)box(ruins,x,.09,z-.58,.61,.18,1.21,0x574f4b).rotation.x=.28
}
for(let j=0;j<20;j++){const x=-11+j*1.1;if(Math.abs(x+2.34)>1.75&&(x<4.5||x>8.72))box(garden,x,.75,10.5,1.06,1.5,.2,concrete)}
const truck=node(garden),wheelHubs=[]
box(truck,0,1.68,-.8,2.12,2.43,3.34,0xffebc5)
mesh(truck,bevel,0,1.04,1.49,2.07,1.62,1.62,0xc97332)
box(truck,0,1.67,1.54,2.09,.7,1.62,glass)
mesh(truck,bevel,0,2.07,1.54,2.18,.13,1.71,0xe49753)
box(truck,0,.7,2.33,2.12,.17,.12,dark)
for(let s of [-1,1]){
 box(truck,s*.71,1.02,2.33,.47,.18,.08,warm)
 for(let z of [-1.6,1.41])beam(truck,[s*.83,.44,z],[s*1.13,.44,z],.44,0x242429)
}

for(let x of [-.91,.91]){
 box(truck,x,1.68,2.36,.07,.76,.06,0x292f37)
 box(truck,x*1.23,1.63,2.09,.18,.3,.13,0x404450)
}
box(truck,0,1.08,2.31,.86,.24,.08,dark)
for(let j=0;j<3;j++)box(truck,0,.99+j*.073,2.36,.75,.024,.02,alum)
for(const side of [-1,1]){
 for(const z of [-1.6,1.41]){
  const hub=node(truck,side*1.14,.44,z)
  wheelHubs.push(hub)
  beam(hub,[0,0,0],[side*.028,0,0],.236,steel)
  for(let i=0;i<6;i++){
   const a=i*pi/3
   oval(hub,side*.035,.15*Math.sin(a),.15*Math.cos(a),.018,.032,.032,dark)
  }
  batch(hub)
 }
 for(let i=0;i<13;i++)box(truck,side*1.061,1.72,-2.33+i*.25,.016,2.26,.027,0xb8b4a8)
 box(truck,side*1.076,.61,-.79,.038,.036,3.2,0xb84624)
}
contact(truck,0,.048,0,1.27,2.48)
truck.position.set(6.62,0,-22)
// The planet exists in the night sky with or without RIVER. Only the reference reticle belongs to the glasses.
const nightfallMap=gradient('#02091c','#0f2243','#314966')
const planetBirth={value:0},planetApproach={value:0}
const planetMaterial=new T.ShaderMaterial({
 uniforms:{birth:planetBirth,approach:planetApproach},
 vertexShader:'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:[
 'varying vec3 vN; uniform float birth,approach;',
 'float hash(vec2 p){vec3 x=fract(p.xyx*vec3(.1031,.103,.0973));x+=dot(x,x.yzx+33.33);return fract((x.x+x.y)*x.z);}',
 'float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}',
 'float cloud(vec2 st){float k=0.;float a=.55;for(int i=0;i<5;i++){k+=n2(st)*a;st=mat2(1.64,-1.22,1.22,1.64)*st+2.5;a*=.5;}return k;}',
 'void main(){vec3 n=normalize(vN);vec2 uv=n.xy*(1.+.2*(1.-n.z));',
 'float cr=cloud(uv*3.1+8.);float v=uv.y+.27*uv.x+.15*cr;',
 'float gas=cloud(vec2(uv.x*3.,v*17.));float lit=smoothstep(-.19,.88,dot(n,normalize(vec3(-.82,.55,.48))));',
 'vec3 base=mix(vec3(.042,.13,.27),vec3(.36,.69,.86),smoothstep(.16,.72,cr));',
 'base=mix(base,vec3(1.,.89,.7),smoothstep(.45,.74,gas));',
 'vec3 col=vec3(.006,.014,.038)+base*(.095+lit*.94);',
 'col+=pow(1.-max(0.,n.z),2.1)*vec3(.52,.85,1.58)*(.32+lit);',
 'col+=vec3(.04,.075,.13)*approach;gl_FragColor=vec4(mix(vec3(.005,.011,.027),col,birth),1.);',
 '#include <tonemapping_fragment>','#include <colorspace_fragment>','}'
 ].join('\n')
})
const orb=new T.Mesh(new T.SphereGeometry(1.77,64,40),planetMaterial)
orb.position.set(19,32,-23)
garden.add(orb)
const haloCanvas=document.createElement('canvas')
haloCanvas.width=haloCanvas.height=256
const haloCtx=haloCanvas.getContext('2d'),haloGradient=haloCtx.createRadialGradient(128,128,0,128,128,128)
for(const [d,a] of [[0,0],[.38,.08],[.42,.4],[.51,.15],[.63,.055],[1,0]])haloGradient.addColorStop(d,'rgba(122,197,255,'+a+')')
haloCtx.fillStyle=haloGradient;haloCtx.fillRect(0,0,256,256)
const halo=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(haloCanvas),transparent:true,blending:T.AdditiveBlending,fog:false,depthWrite:false}))
halo.scale.setScalar(8.48);orb.add(halo)
const ring=new T.Mesh(new T.RingGeometry(1.77,1.825,128),new T.MeshBasicMaterial({color:0xbdeaff,side:T.DoubleSide,depthTest:false,transparent:true,opacity:.88,fog:false}))
ring.position.copy(orb.position)
garden.add(ring);ring.renderOrder=8
let firstSight=0,approachAt=0
function skyFrame(){
 const lit=smooth((time-firstSight)/1.58)
 const approach=sample?smooth((time-approachAt)/1.35):0
 planetBirth.value=lit
 planetApproach.value=approach
 halo.material.opacity=lit*(.81+approach*.19)
 orb.scale.setScalar(1+.55*approach)
 ring.visible=lens&&sample>0&&['night','question'].includes(stage)
 if(ring.visible)ring.lookAt(p)
}
function resetSky(){
 sample=scan=0;anchor=null;released=true;approachAt=0
 orb.scale.setScalar(1);ring.visible=false
}
function hearSkyReport(){
 const rec=['B13R','같은 위치와 배율에서 두 번째 윤곽이 더 컸다.','B13R은 지구에서 멀어지고 있습니다.']
 if(!records.some(r=>r[0]==='B13R'))records.push(rec)
 phase('question')
 tell(rec[2],4.2,'planet')
}
function watchSky(dt){
 const aim=aiming(orb.position,.135)
 tip=sample?'같은 자리에서 우클릭을 놓았다가 다시 확대하기':aim?'우클릭 유지　 /　 B13R 첫 관측':'길 위 오른쪽 하늘의 B13R을 우클릭으로 확대하기'
 if(anchor&&anchor.distanceTo(p)>.23){scan=0;tip='첫 관측 위치로 돌아가거나 R로 새로 관측하기';return}
 if(!zoom||cam.fov>=39.1||!aim||!released){scan=0;return}
 scan+=dt
 tip=lens?'B13R　 /　 '+(sample+1)+'　 '+Math.min(100,Math.floor(scan*110))+'%':sample?'두 번째 윤곽을 살펴보자.':'행성의 가장자리를 눈에 담아 두자.'
 if(scan<.92||sample&&planetApproach.value<.99)return
 sound('scan');scan=0;released=false
 if(!sample){
  anchor=p.clone();sample=1;approachAt=time
  tell('잠깐, 조금 더 가까워지는 것 같은데…',2.2)
  return
 }
 sample=2;unlock('sky')
 if(lens)hearSkyReport()
 else{phase('review');tell('같은 자리에서 봤는데, 아까보다 더 커졌어.',4)}
}


for(let j=0;j<75;j++){
 const x=3.58+rand()*2.53,z=rand()*8-4
 gem(ruins,x,.08,z,.09+rand()*.34,.09+rand()*.19,.1+rand()*.19,0x978b7a).rotation.y=rand()*pi
}
for(let z of [-3.9,3.7,7.6]){
 box(ruins,4.25,.4,z,.34,.88,.36,concrete)
 for(let i=0;i<4;i++)beam(ruins,[4.22,.73,z],[4.24+rand()*.14,1+rand()*.4,z+rand()*.22],.019,0x563c33)
}

for(let j=0;j<36;j++){
 const x=-10+rand()*6.58,z=rand()*11-3.3
 for(let k=0;k<7;k++){
 const height=.12+rand()*.14
 const stem=box(garden,x+rand()*.43,height/2,z+rand()*.43,.014,height,.012,0x5d792a)
 gem(garden,stem.position.x,height,stem.position.z,.047,.025,.049,j%2?0xffe084:0xfff9d2)
 }
}
// Distant windbreak, dark undergrowth, thin split in the road.

// Each card contains a branching spray of paired leaves. Vary density and orientation per crown.
function windbreak(){
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=512
 const ctx=sheet.getContext('2d')
 function spray(x,y,angle,length,level){
  const endX=x+Math.cos(angle)*length,endY=y+Math.sin(angle)*length
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(endX,endY)
  ctx.lineWidth=level+1;ctx.strokeStyle='#554e35';ctx.stroke()
  if(level>0){
   for(let branch=-1;branch<=1;branch++)spray(endX,endY,angle+branch*.62+rand()*.41-.2,length*.69,level-1)
   return
  }
  for(let j=0;j<20;j++){
   const a=angle+rand()*3.4-1.7
   ctx.fillStyle='hsl('+(72+rand()*35)+' 36% '+(26+rand()*40)+'%)'
   ctx.beginPath()
   ctx.ellipse(endX+Math.cos(a)*rand()*38,endY+Math.sin(a)*rand()*35,9+rand()*10,4+rand()*3,a,0,pi*2)
   ctx.fill()
  }
 }
 spray(256,505,-pi/2,147,4)
 const map=new T.CanvasTexture(sheet)
 map.colorSpace=T.SRGBColorSpace
 const foliage=new T.MeshStandardMaterial({map,alphaTest:.5,side:T.DoubleSide,roughness:.96})
 const locations=[]
 for(let i=0;i<52;i++){
  const x=rand()*50-24
  if(x>2&&x<11)continue
  locations.push([x,-14-rand()*11,5+rand()*6])
 }
 for(let side of [-1,1])for(let i=0;i<24;i++){
  locations.push([side*(12+rand()*4),-13+rand()*29,3+rand()*6])
 }
 for(let i=0;i<26;i++)locations.push([-26+i*2.15,25+rand()*7,6+rand()*7])
 const trees=new T.InstancedMesh(new T.PlaneGeometry(1,1),foliage,locations.length*22)
 const branch=new T.Object3D()
 let index=0
 for(const [x,z,h] of locations){
  beam(garden,[x,0,z],[x,h*.87,z],h*.029,0x574737,.03)
  for(let j=0;j<22;j++){
   const angle=j*2.4,frac=j/22
   const radius=(1-frac*.72)*h*.18
   branch.position.set(x+Math.sin(angle)*radius,h*(.18+.68*frac),z+Math.cos(angle)*radius)
   branch.rotation.set(.24+rand()*.7,angle,rand()*.72-.36,'YXZ')
   branch.scale.set(h*(.46+rand()*.19),h*.53,1)
   branch.updateMatrix()
   trees.setMatrixAt(index,branch.matrix)
   trees.setColorAt(index++,new T.Color().setScalar(.29+frac*.51))
  }
 }
 trees.receiveShadow=true
 garden.add(trees)
}
windbreak()


for(let j=0;j<26;j++){
 const z=3.4-j*.53,x=6.63+Math.sin(j*2)*.24
 const end=6.63+Math.sin((j+1)*2)*.24
 beam(ruins,[x,.055,z],[end,.055,z-.53],.058,0x201e1c)
 if(j%2===0)beam(ruins,[x,.055,z],[x+Math.cos(j)*1.72,.054,z-.83],.053,0x241d1b,.009)
}


batch(garden);batch(ruins);batch(fence);batch(truck)


for(let x of [-3.35,-1.08]){
 const pot=node(home,x,0,-3.78)
 beam(pot,[0,.07,0],[0,.37,0],.16,textured(0xa17b62,'stone',1,1,.012),.23)
 oval(pot,0,.38,0,.2,.018,.2,0x393b29)
 for(let j=0;j<9;j++){const a=j*2.4;beam(pot,[0,.36,0],[Math.cos(a)*.21,.68+j%3*.06,Math.sin(a)*.19],.025,0x546a39,.006)}
 batch(pot)
}
box(home,-.48,2.24,-4.22,.15,.25,.17,steel)
box(home,-.48,2.11,-4.24,.12,.025,.12,warm)

function person(parent,x,z,index,yaw=0,seated=false){
 const group=node(parent,x,0,z)
 group.rotation.y=yaw
 const actor=makeActor(group,index,seated,parent===station&&x===-1.53)
 if(!seated){
  contact(group,0,.018,0,.29,.21)
  if(parent===facility){
   const shadow=contact(group,0,.019,1.03,.27,1.37)
   shadow.material.opacity=.34
  }
 }
 return actor
}
root=station
const hall=node(station),passengers=[],guard=person(station,-1.53,8.58,0)
for(let i=0;i<5;i++)passengers.push(person(station,-4.6,11-i*2,i,pi))
box(hall,0,-.12,5,20,.24,21,transitFloor)
box(hall,0,4.74,5,20,.22,21,0xdde4eb)
wall(hall,0,2.3,15,20,4.6,.4,0xafbec5)
for(let s of [-1,1]){
 wall(hall,s*10,2.3,5,.3,4.6,21,alum)
 for(let z=-2;z<15;z+=2){
 box(hall,s*9.77,2.2,z,.08,3.4,1.94,0x577185)
 box(hall,s*9.64,2.2,z,.12,2.9,1.78,white)
 }
}
for(let z=-3;z<15;z+=2){
 box(hall,0,.003,z,20,.006,.021,0x99a8af)
 box(hall,0,4.6,z,19.6,.07,.52,white)
}
for(let x=-8;x<10;x+=2)box(hall,x,.004,6,.019,.007,18,0x8f9ea5)
wall(hall,3.05,2.3,9.05,1.38,4.6,1.32,0x637c89)
for(let y of [.18,3.93])box(hall,3.05,y,9.05,1.52,.24,1.43,dark)
sign(hall,3.05,2.31,9.735,1.18,.64,['C  /  07'])
for(let s of [-1,1]){
 wall(hall,s*1.06,.65,8,.36,1.3,1,alloy)
 box(hall,s*1.06,1.34,8,.41,.11,1.06,dark)
 box(hall,s*1.06,1.38,8.4,.28,.066,.16,ice)
}
const gate=node(station,.94,1.12,8.47)
box(gate,-.94,0,0,1.88,.165,.135,stone)
for(let j=0;j<6;j++)box(gate,-.16-j*.31,0,.072,.155,.154,.01,red)
gate.rotation.z=-pi/2
sign(hall,0,3.55,7.95,4.55,.88,['B13R　 /　 탑승 검문　 07'])
wall(hall,-4,2.24,-3,10,4.6,.58,0x556876)
wall(hall,4,2.24,-3,2,4.6,.58,0x556876)
wall(hall,8.5,2.24,-3,3,4.6,.58,0x556876)
const facade=node(station),doors=[],guide=node(station)
for(let x of [2,6]){
 for(let s of [-1,1])box(hall,x+s*1.03,1.86,-2.7,.135,3.8,.56,dark)
 box(hall,x,4.05,-3,2,1.14,.56,0x556876)
 box(hall,x,3.53,-2.72,2.12,.13,.51,dark)
 const door=node(station,x,0,-3);doors.push(door)
 for(let s of [-1,1]){
 box(door,s*.588,1.73,0,.824,3.46,.48,0x283944)
 box(door,s*.58,.25,.246,.81,.49,.015,0x344955)
 box(door,s*.72,1.29,.265,.084,.56,.051,0xafb8b9)
 }
 box(facade,x,1.74,-2.38,2.19,3.53,.1,0x556876)
}
box(doors[0],0,1.63,.244,.164,2.67,.016,warm)
box(doors[0],0,1.7,-.28,2,3.4,.06,dark)
// At (4, 3) the sight line through x=6 reaches x=7.07 at the rear lamp.
const deepLight=box(station,7.07,1.63,-6.2,.26,4.7,.07,warm)
box(guide,4,.021,3.4,.067,.015,12.2,ice)
for(let z=0;z<8;z+=2)for(let s of [-1,1])box(guide,4+s*.127,.03,z,.045,.02,.4,ice).rotation.y=s*.7
box(hall,4,.015,3,1.42,.015,.07,oak)
box(hall,4,.015,3,.06,.015,.5,oak)
const cabin=node(station),cabinPassengers=[]
box(cabin,6,-.12,-15,5.4,.24,26,textured(0x343d46,'basalt',3,15,.009))
box(cabin,6,3.35,-15,5.4,.19,26,cabinPlastic)
wall(cabin,6,1.65,-27.8,5.4,3.3,.18,cabinPlastic)
for(let s of [-1,1]){
 wall(cabin,6+s*2.7,1.65,-15,.22,3.3,26,cabinPlastic)
 box(cabin,6+s*.68,.014,-17.3,.028,.016,21,0xa9b5ab)
 for(let i=0;i<10;i++){
 const z=-10-i*1.7
 const bin=cush(cabin,6+s*1.86,2.75,z,1.47,.54,1.67,cabinPlastic);bin.rotation.z=s*.12
 box(cabin,6+s*1.16,2.63,z,.047,.026,1.42,steel)
 oval(cabin,6+s*2.55,1.64,z-.51,.085,.52,.38,0x939ea5)
 oval(cabin,6+s*2.49,1.64,z-.51,.06,.447,.315,0x293b51)
 oval(cabin,6+s*2.45,1.64,z-.51,.012,.386,.266,paint(0x6d8497))
 for(let lane=0;lane<2;lane++){
 const x=6+s*(1.05+lane*.88),seat=node(cabin,x,0,z)
 solid(x,z,.79,.82,station)
 // Seat collisions are registered in world coordinates; meshes remain local.
 cush(seat,0,.52,0,.8,.19,.84,upholstery)
 const back=cush(seat,0,1.02,.36,.8,1.01,.19,upholstery);back.rotation.x=.1
 cush(seat,0,1.51,.4,.65,.27,.24,upholstery)
 cush(seat,0,1.47,.537,.52,.2,.028,cabinPlastic)
 box(seat,0,.97,.485,.61,.38,.045,cabinPlastic)
 box(seat,0,1.16,.513,.14,.04,.024,steel)
 for(let side of [-1,1]){
 cush(seat,side*.405,.79,0,.075,.065,.64,0x283540)
 beam(seat,[side*.3,.42,.22],[side*.3,.05,.22],.027,trim)
 }
 box(seat,0,.65,.485,.52,.13,.04,0x26303b)
 const occupied=!(i===6&&s===-1)&&((i*3+lane+(s+1))%6!==0)
 if(occupied){
 const actor=person(cabin,x,z,i*3+lane+(s===1?1:0),pi,true)
 actor.head.x=.08+(i%3)*.045;actor.head.y=(lane?.08:-.07)
 cabinPassengers.push(actor)
 }
 while(seat.children.length)cabin.attach(seat.children[0])
 cabin.remove(seat)
 }
 sign(cabin,6+s*1.13,2.42,z+.54,.48,.16,[String(i+1).padStart(2,'0')+' '+(s<0?'AB':'CD')],'#c7c8c3','#364049')
 }
 box(cabin,6+s*.75,3.15,-17.5,.075,.035,20.8,warm)
 for(let z=-8.7;z>-27;z-=3.4){
 for(let j=0;j<6;j++){
 const a=j/6*pi/2,b=(j+1)/6*pi/2
 beam(cabin,[6+s*(.9+1.7*Math.sin(a)),2.2+1.05*Math.cos(a),z],[6+s*(.9+1.7*Math.sin(b)),2.2+1.05*Math.cos(b),z],.026,trim)
 }
 }
}
for(let z of [-10,-18,-25])lamp(cabin,6,2.98,z,0xffe4bf,7,7.5)

sign(cabin,6,2.45,-27.69,.88,.2,['B13R'],'#c5c6c1','#314552')
cush(cabin,4.08,1.3,-26.95,1.2,2.5,.62,cabinPlastic)
for(let y of [.39,1.1,1.9]){box(cabin,4.08,y,-26.6,1.06,.035,.03,steel);box(cabin,4.4,y+.21,-26.59,.06,.16,.02,dark)}
contact(cabin,6,.009,-17.5,.62,10)


const refl=new T.Mesh(new T.PlaneGeometry(19.8,18),new T.ShaderMaterial({
 transparent:true,depthWrite:false,
 vertexShader:'varying vec3 v;void main(){vec4 q=modelMatrix*vec4(position,1.);v=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
 fragmentShader:'varying vec3 v;void main(){vec3 dir=normalize(v-cameraPosition);float d=abs(dir.y);vec3 hit=v+dir*4.6/max(.01,d);float mask=smoothstep(.08,.87,abs(sin(hit.z*1.570796)));float width=1.-smoothstep(8.,10.,abs(hit.x));gl_FragColor=vec4(.86,.95,1.,(.04+.42*mask)*width*(1.-d));}'}))
refl.rotation.x=-pi*.5;refl.position.set(0,.009,6);hall.add(refl)
batch(cabin);batch(hall)


// Furnishings and signage give the terminal a sense of occupation.
for(const s of [-1,1]){
 box(hall,s*9.7,.19,5,.18,.32,20,steel)
 box(hall,s*9.6,4.18,5,.22,.32,20,0x253b50)
 for(let i=0;i<4;i++){
 const z=2+i*3.1,x=s*7.5
 for(let j=0;j<3;j++){
 const seat=node(hall,x,0,z+j*.79)
 box(seat,0,.47,0,.7,.12,.68,0x263a50)
 box(seat,s*.3,.88,0,.13,.82,.68,0x294156).rotation.z=-s*.09
 for(let side of [-1,1]){
 beam(seat,[0,.52,side*.24],[0,.05,side*.24],.048,steel)
 beam(seat,[-.28,.76,side*.33],[.28,.76,side*.33],.029,steel)
 }
 batch(seat)
 }
 }
 for(let z of [1,7,12]){
 box(hall,s*9.38,1.46,z,.14,2.2,1.39,0x172738)
 sign(hall,s*9.29,1.6,z,1.2,1.7,['B13R','긴급 대피','탑승 안내','07  →'],'#0d1d2d','#d5e9e7',-s*pi/2)
 }
}
for(let i=0;i<4;i++){
 const x=-5.24,z=11-i*2
 box(hall,x,.39,z,.39,.73,.51,[0x3e3435,0x40515c,0x5a4a38,0x202b35][i])
 beam(hall,[x,.77,z],[x,1.12,z],.022,steel)
 box(hall,x,1.13,z,.27,.035,.03,steel)
 for(let s of [-1,1])oval(hall,x+s*.15,.056,z+.18,.056,.056,.03,dark)
}
sign(hall,-5.6,3.65,14.78,6.6,1.3,['B13R　 /　 EVACUATION','07　14:25　BOARDING　탑승 중'],'#101d2d','#dce7e8',pi)
sign(hall,5.7,3.44,14.78,5.4,1.2,['생체 AI 신원 확인','안경을 착용하고 대기해 주세요.'],'#1e3042','#b8d4df',pi)
sign(hall,0,4.31,6.25,4.8,.47,['이식 신호 자동 확인 구역'],'#1d3140','#dbe9ea',pi)
const guardGlow=new T.SpotLight(0xffebd5,33,10,1.03,.63,2)
guardGlow.position.set(-2.9,4.39,10.5)
guardGlow.target.position.set(-.6,.65,8)
guardGlow.castShadow=true
guardGlow.shadow.mapSize.set(1024,1024)
guardGlow.shadow.normalBias=.012
guardGlow.shadow.bias=-.00015
guardGlow.shadow.radius=3
station.add(guardGlow,guardGlow.target)
for(const x of [-6,-3,0,3,6]){
 box(hall,x,4.52,5,.052,.085,19,steel)
 for(let z=-2;z<15;z+=2)box(hall,x,4.59,z+.62,2.72,.03,.035,0x768392)
}
for(let side of [-1,1]){
 for(let y of [.1,1.3,3.1])box(hall,side*9.55,y,5,.09,.066,18,steel)
 for(let z=-2;z<15;z+=2)box(hall,side*9.49,2.25,z,.12,3.8,.08,steel)
}

batch(hall)
const familyCase=node(cabin,5.46,.45,-16.18)
cush(familyCase,0,0,0,.56,.37,.32,0x865b40)
for(const x of [-.19,.19])box(familyCase,x,0,0,.038,.38,.34,0x443830)
beam(familyCase,[-.12,.23,0],[.12,.23,0],.033,0x624a36)
sign(familyCase,.02,.04,.17,.22,.11,['IAN'],'#dac9a2','#473a32')
batch(familyCase)

const coverPanels=[[3.05,9.05,.71,.68],[-2,5,.95,.21],[6.3,6.1,1.08,.22],[1.55,1.5,.99,.22]]
for(const [x,z,w,d] of coverPanels.slice(1)){
 wall(hall,x,1,z,w*2,2,d*2,0x334a58)
 box(hall,x,1.92,z,w*2+.04,.055,d*2+.03,alum)
 for(const side of [-1,1])box(hall,x+side*(w-.09),.12,z,.13,.24,.78,steel)
}
function obscured(){
 const a=guard.g.position
 return coverPanels.some(([x,z,w,d])=>{
  const ray=new T.Line3(a,p)
  const box3=new T.Box3(new V(x-w,-1,z-d),new V(x+w,3,z+d))
  const hit=new T.Ray(a,ray.delta(new V()).normalize()).intersectBox(box3,new V())
  return hit&&hit.distanceTo(a)<p.distanceTo(a)
 })
}
let hiddenTime=0,nextBeat=0
const detector=node(cabin,6,1.16,-24)
const sheetMaterial=new T.MeshBasicMaterial({color:0xff4224,transparent:true,opacity:.24,depthWrite:false})
box(detector,0,.48,0,1.45,.96,.05,sheetMaterial)
box(detector,0,0,0,1.46,.035,.052,red)
lamp(detector,0,.27,0,0xff4626,2.6,2.2)
const decoys=node(station)
for(let j=0;j<4;j++)person(decoys,-6.1,3+j*2,j+2,pi)
function cabinSweep(){
 const z=-25+((age()+1)%7)*2.6
 detector.position.z=z
 detector.visible=z<=-10&&p.z>=-19.4
 if(!detector.visible)return
 if(Math.abs(z-p.z)<.27&&p.y<=1.12&&keys.has('KeyC'))unlock('duck')
 if(Math.abs(z-p.z)<4.8){
  tip='붉은 검색광　 /　 C를 누른 채 몸을 낮춰 통과'
  if(time>nextBeat){sound('heartbeat');nextBeat=time+.56}
 }
 if(Math.abs(z-p.z)<.34&&p.y>1.12){
  scannerHits++;sound('alarm');clear();p.set(6,1.62,-9.8);jumpY=jumpVelocity=0;since=time
  tell('얼굴 인식 경보　 ·　 사망자 이안 감지. C를 누른 채 빛 아래로 통과하자.',3)
 }
}


const terminalPanels=node(hall)
for(let i=0;i<10;i++){
 const x=-8.55+i*.94
 mesh(terminalPanels,bevel,x,2.18,-2.67,.915,4.19,.081,alloy)
 for(const y of [.19,4.15])box(terminalPanels,x,y,-2.62,.89,.025,.03,steel)
}
for(let i=0;i<21;i++)box(terminalPanels,-8.37+i*.33,.62,-2.57,.056,1.14,.065,0x202932)
for(const x of [-7.53,-4.29]){
 mesh(terminalPanels,bevel,x,2.43,-2.53,2.99,1.32,.118,0x091923)
 sign(terminalPanels,x,2.43,-2.459,2.82,1.11,x< -6?
  ['DEPARTURES     /     출발','14:25      B13R      07','14:40      B13R      08']:
  ['탑승 절차 안내','안경을 착용하고','검문대를 바라보세요.'],'#0c1b29','#d3e8e6')
}
for(const side of [-1,1]){
 const x=side*1.06
 mesh(terminalPanels,bevel,x,1.18,8.48,.31,.19,.092,0x182632)
 mesh(terminalPanels,bevel,x,1.18,8.534,.23,.028,.024,ice)
 for(let j=0;j<6;j++)box(terminalPanels,x,.24+j*.061,8.51,.21,.019,.016,0x192638)
 for(const y of [.11,1.02])box(terminalPanels,x,y,8,.4,.037,1.04,steel)
}
batch(terminalPanels)

// Cabin side of the pressure door. Keep the lamp slit visible from the terminal.
const lockLamp=lamp(station,6,2.48,-1.78,0xff5e37,0,4.2)
const lockFrame=node(cabin)
for(const signX of [-1,1]){
 const x=6+signX*1.12
 cush(lockFrame,x,1.67,-3.36,.24,3.34,.24,trim)
 box(lockFrame,x,1.64,-3.497,.057,3.21,.012,warm)
 for(const y of [.22,.58,2.8,3.1])box(lockFrame,x,y,-3.51,.25,.059,.036,dark)
 for(const z of [-4.3,-6.3,-8.3]){
  cush(lockFrame,6+signX*2.49,1.57,z,.27,3.12,1.97,alloy)
  box(lockFrame,6+signX*2.343,1.93,z,.02,1.63,.044,white)
 }
 beam(lockFrame,[6+signX*2.25,1,-8.3],[6+signX*2.25,1,-3.5],.036,trim)
}
for(const y of [.12,1,2.66,3.23])box(doors[1],0,y,-.256,1.96,.056,.045,steel)
for(let j=0;j<8;j++)box(doors[1],-.83+j*.236,.166,-.277,.118,.21,.015,0xe4ad42).rotation.z=.53
box(doors[1],0,.051,-.25,2,.101,.075,dark)
const gasket=box(doors[1],0,1.69,-.216,.365,3.38,.035,0x1b262f)
gasket.visible=false
sign(doors[1],0,1.73,-.284,1.23,.42,['07    AIRLOCK','기밀 유지'],'#202b32','#ebdbc1',pi)
box(lockFrame,6,3.21,-6.1,2.06,.08,.31,white)
box(lockFrame,6,2.62,-8.56,2.82,.65,.16,dark)
sign(lockFrame,6,2.59,-8.448,2.7,.52,['생체 AI 등록자 전용','객실 내 안면 대조 실시'],'#192a35','#f0dacc')
box(lockFrame,6,3.16,-17.68,.22,.095,16.7,alloy)
box(lockFrame,6,3.11,-17.68,.07,.015,16.7,dark)
cush(detector,0,1.82,0,.42,.206,.4,alloy)
cush(detector,0,1.68,.028,.29,.115,.21,dark)
oval(detector,0,1.62,.104,.085,.08,.073,red)
const cone=new T.BufferGeometry()
cone.setAttribute('position',new T.Float32BufferAttribute([0,1.59,.08,-.737,0,0,.737,0,0],3))
detector.add(new T.Mesh(cone,new T.MeshBasicMaterial({color:0xff4e31,transparent:true,opacity:.14,side:T.DoubleSide,depthWrite:false})))
for(const s of [-1,1]){
 for(let row=0;row<10;row++){
  const z=-10-row*1.7
  for(let j=0;j<2;j++){
   const x=6+s*(1.05+j*.88)
   cush(lockFrame,x,.91,z+.516,.59,.33,.029,0xb7bcb8)
   for(const dx of [-.213,.213])box(lockFrame,x+dx,.746,z+.518,.079,.046,.044,trim)
   box(lockFrame,x,.738,z+.509,.49,.044,.048,0x111e29)
   if((row+j+s+7)%3){
    box(lockFrame,x,.739,z+.532,.29,.124,.022,0xe7dfca).rotation.z=.07*s
    box(lockFrame,x,.773,z+.545,.29,.032,.01,0xa64828).rotation.z=.07*s
   }
   box(lockFrame,x,.67,z+.558,.545,.159,.046,upholstery)
  }
  box(lockFrame,6+s*.67,.35,z,.054,.019,.124,warm)
 }
}
batch(lockFrame)
const ascent={value:0}
const windowView=new T.ShaderMaterial({
 uniforms:{ascent,skyDome:{value:dayMap}},
 vertexShader:'varying vec3 coord;varying vec3 w;void main(){coord=position;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
 fragmentShader:[
 'varying vec3 coord;varying vec3 w;uniform float ascent;uniform sampler2D skyDome;',
 'float jitter(float i){return fract(sin(i*117.13)*2871.4233);}',
 'float mist(float x){float t=fract(x);return mix(jitter(floor(x)),jitter(ceil(x)),t*t*(3.-2.*t));}',
 'void main(){vec2 uv=coord.zy;vec3 sight=normalize(w-cameraPosition);',
 'float y=uv.y*.56+ascent*.47;float x=sight.z+.17*uv.x-ascent*.15;',
 'vec2 skyUV=vec2(atan(sight.z,sight.x)*.159155+.5,.524+clamp(y+.11,0.,1.)*.24);',
 'vec3 clouds=texture2D(skyDome,skyUV).rgb;',
 'vec3 haze=mix(vec3(1.55,.82,.38),vec3(.145,.32,.55),smoothstep(-.1,.58,y));',
 'vec3 c=mix(haze,min(vec3(2.3),clouds*vec3(1.,.85,.69)),.47);',
 'float sun=distance(vec2(x,y),vec2(-.57,.083));c+=vec3(1.,.65,.29)*(.018/(sun+.015)+.54*exp(-20.*sun));',
 'for(int i=0;i<4;i++){float d=float(i);float u=(x-ascent*.15*d)*7.+d*16.;',
 'float h=-.07-.128*d+.18*(mist(u)+.45*mist(u*2.1)+.21*mist(u*5.6)+.105*mist(u*11.)+.045*mist(u*43.)-.72);',
 'float detail=mist(133.*u+114.*y)+mist(u*38.-54.*y);',
 'vec3 ridge=mix(vec3(.49,.375,.3),vec3(.019,.039,.063),sqrt(d/3.));',
 'ridge*=.78+.145*detail+.22*mist(26.*y);ridge+=vec3(.15,.119,.076)*exp(-16.*abs(h-y));',
 'c=mix(c,ridge,1.-smoothstep(h-.009,h+.009,y));}',
 'float f=smoothstep(.51,1.,length(uv));c=mix(c,vec3(.04,.074,.12),f*.68);',
 'c+=vec3(.21,.25,.27)*exp(-34.*abs(uv.y-.46-.15*uv.x));gl_FragColor=vec4(c,1.);',
 '#include <tonemapping_fragment>','#include <colorspace_fragment>','}'
 ].join('\n')
})

oval(cabin,3.57,1.64,-20.71,.023,.389,.269,windowView)
lamp(cabin,3.86,1.95,-20.13,0xffd8af,1.05,2.32)

root=facility
const lobby=node(facility),bright=node(facility),real=node(facility),corridor=node(facility),people=[],outside=node(facility)
for(let g of [bright,real]){
 const clean=g===bright
 box(g,0,-.1,0,16,.2,20,clean?transitFloor:surface('metal',5,6,0x686477,.33))
 box(g,0,4.66,0,16,.2,20,clean?0xe4f0f4:0x272833)
 for(let i=-9;i<=9;i+=2){
 box(g,0,.006,i,16,.011,.035,clean?0xa1aeba:0x121623)
 if(clean)box(g,0,4.52,i,14,.05,.47,white)
 for(let s of [-1,1]){
 box(g,s*7.9,2.3,i,.28,4.6,1.96,clean?0xc2d1d8:alloy)
 box(g,s*5.1,2.3,i,.52,4.6,.43,clean?0xccdce4:0x462d32)
 box(g,s*4.79,2.68,i,.13,clean?3:.4,.18,clean?white:red)
 if(!clean)box(g,s*5.46,3.75,i,4.8,.23,.34,0x101929)
 }
 }
 for(let s of [-1,1]){
 box(g,s*5,2.3,-7,6,4.6,.68,clean?0x9aafb9:0x2e2531)
 box(g,s*1.98,1.39,-6.56,.18,2.78,.31,clean?white:red)
 box(g,s*5,2.3,9.7,6,4.6,.44,clean?0xb7cad8:0x252734)
 }
 box(g,0,1.7,-9.66,4,3.4,.3,0x080e18)
 box(g,0,3.62,-6.92,6.8,1.84,.57,clean?0x9daab7:0x251923)
 
 if(!clean){
 for(const side of [-1,1])for(let j=0;j<3;j++){
 const x=side*(3.2+j*.56)
 beam(g,[x,4.1,-7],[x,4.1,9],.17,steel)
 for(let z=-6;z<=8;z+=3)beam(g,[x,4.1,z],[x,4.1,z+.12],.214,0x14151a)
 }
 for(const side of [-1,1])for(let j=0;j<4;j++)beam(g,[side*(2.2+j*.38),0,-6.49],[side*(2.2+j*.38),3.04,-6.49],.123,steel)
 }
 batch(g)
}
sign(real,0,3.65,-6.61,6.67,1.53,['생체 AI 이식자 동기화 구역','기억 보존 완료 후 개별 판단 권한 회수'],'#320e13','#ffe4cc')
sign(bright,0,3.65,-6.61,6.67,1.53,['B13R　 /　 도착 홀','환영합니다'],'#d8f2f5','#244258')
lamp(real,-3.8,2.65,2,0xff250f,18,9);lamp(real,3,2.6,-5,0xff2816,28,9)
lamp(real,1,3,6,0xd34628,8,7)
const processLight=new T.SpotLight(0xff795c,65,19,1.06,.7,1.7)
processLight.position.set(-1.3,4.27,-5.5)
processLight.target.position.set(0,0,1)
processLight.castShadow=true
processLight.shadow.mapSize.set(1024,1024)
processLight.shadow.bias=-.0002
processLight.shadow.normalBias=.015
real.add(processLight,processLight.target)
box(bright,0,2.3,9.65,4,4.6,.4,0xabc0ca)
for(let j=0;j<6;j++)people.push(person(facility,j%2?1.04:-1.04,4-j*1.35,j,pi))
box(corridor,0,-.1,16,4.3,.2,12,alloy)
box(corridor,0,4,16,4.3,.25,12,0x2b2932)
for(let s of [-1,1]){
 box(corridor,s*2.11,2,16,.26,4,12,0x462e32)
 box(corridor,s*1.55,1.97,21.76,1.42,4,.56,0x482d30).rotation.z=s*.075
 for(let z=10;z<22;z+=2){
 box(corridor,s*1.95,1.88,z,.22,3.76,.24,0x24232b)
 box(corridor,s*1.8,.55,z,.104,.067,1.82,red)
 box(corridor,s*1.78,3.19,z,.19,.48,.24,red)
 box(corridor,0,3.83,z,4,.25,.31,0x212635)
 }
}
for(let z of [11,16,21])lamp(corridor,0,2.57,z,0xff220e,12,6)
batch(corridor)
// The corridor and mooring yard share the same coordinate system.
// A triangulated shelf, with an open shaft at the fracture.
const gx=-5,gz=50
function elevation(x,z){
 const f=clamp((Math.abs(x)-4)/7)*clamp((z-23)/3)
 return f*(.19+.27*Math.sin(x*.74)*Math.cos(z*.64)+.12*Math.cos(x+z))
}
function shore(x){return 54.8+1.1*Math.cos(x*.65)+.76*Math.sin(x*1.4)}
const positions=[],texCoords=[]
function vertex(x,z){
 const edge=Math.abs(x)>19||z>53
 const jitter=Math.abs(x-gx)<1&&Math.abs(z-gz)<1?0:edge?.32:.13
 const X=x+jitter*(rand()-.5),Z=z+jitter*(rand()-.5)
 return [X,elevation(X,Z),Z]
}
const lattice=new Map()
function point(x,z){
 const key=x+','+z
 if(!lattice.has(key))lattice.set(key,vertex(x,z))
 return lattice.get(key)
}
function triangle(a,b,c){for(const v of [a,b,c]){positions.push(...v);texCoords.push((v[0]+22)/45,(v[2]-21)/36)}}
for(let x=-22;x<=22;x++)for(let z=22;z<57;z++){
 if(x===gx&&z===gz||z>shore(x)||Math.abs(x)>20+Math.round(Math.sin(z*.7)))continue
 const a=point(x-.5,z-.5),b=point(x+.5,z-.5),c=point(x+.5,z+.5),d=point(x-.5,z+.5)
 triangle(a,d,b);triangle(b,d,c)
 if(z+1>shore(x)||Math.abs(x)>=19){
 const base=[x,-6-rand()*4,z-1]
 triangle(d,c,base);triangle(a,d,base);triangle(c,b,base)
 }
}
const shelfGeometry=new T.BufferGeometry()
shelfGeometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));shelfGeometry.setAttribute('uv',new T.Float32BufferAttribute(texCoords,2));shelfGeometry.computeVertexNormals()
rockMat.side=T.DoubleSide
outside.add(new T.Mesh(shelfGeometry,rockMat))
for(let n=0;n<100;n++){
 const x=Math.cos(n*28)*18,z=27+Math.sin(n*4.4)*11+11
 if(Math.abs(x)<6||Math.hypot(x-gx,z-gz)<3)continue
 const h=.32+n%6*.36
 solid(x,z,1.6,1.52)
 const rock=gem(outside,x,elevation(x,z)-.1,z,1.16,h,1.21,0x334761,1)
 rock.rotation.y=n*2
}
const fracture=new T.BufferGeometry(),lines=[]
for(let j=0;j<29;j++){
 let x=rand()*33-16,z=26+rand()*24
 if(j<4){x=gx+(j%2?.5:-.5);z=gz+(j<2?.5:-.5)}
 const az=j<4?Math.atan2(z-gz,x-gx):rand()*pi*2
 for(let i=0;i<12;i++){
 const yaw=az+rand()*.99-.49,w=(12-i)*.005
 const X=x+Math.cos(yaw)*.46,Z=z+Math.sin(yaw)*.46
 if(Z>53.3||Z<22||Math.abs(X)>19)break
 const a=[x,elevation(x,z)+.018,z],b=[X,elevation(X,Z)+.018,Z]
 const c=[a[0]-Math.sin(yaw)*w,a[1],a[2]+Math.cos(yaw)*w],d=[b[0]-Math.sin(yaw)*w,b[1],b[2]+Math.cos(yaw)*w]
 lines.push(...a,...b,...c,...c,...b,...d)
 x=X;z=Z
 }
}
fracture.setAttribute('position',new T.Float32BufferAttribute(lines,3))
outside.add(new T.Mesh(fracture,new T.MeshBasicMaterial({color:0x0b1322,side:T.DoubleSide})))
for(let i=0;i<160;i++){
 const a=rand()*pi*2,d=.76+rand()*2.4,x=gx+Math.cos(a)*d,z=gz+Math.sin(a)*d,s=.04+rand()*.14
 gem(outside,x,elevation(x,z),z,s,s*.65,s*.8,0x4a617f)
}


for(let s of [-1,1]){
 box(outside,s*8.6,4,16,13,9,8,0x202c40)
 for(let i=0;i<6;i++){
 const x=s*(4+i*3.28),h=6+(i*7)%9
 box(outside,x,h/2,15-i%2,3.24,h,9,0x172234)
 for(let j=0;j<h-1;j+=2)box(outside,x,j+1,19.55-i%2,2.85,.34,.12,0x090f20)
 }
 box(outside,s*1.9,2,21.93,1.84,4.4,.38,0x323044).rotation.z=s*.063
 box(outside,s*1.04,2,22.16,.065,3.87,.09,red).rotation.z=s*.063
}
box(outside,0,4.44,21.8,5.4,.6,1,0x312c36)
const ship=node(outside,16.3,5.84,19.4)
ship.rotation.y=-1.25
const hull=new T.MeshStandardMaterial({color:0x9ba8b5,roughness:.46,metalness:.25,
 normalMap:alloy.normalMap.clone(),normalScale:new T.Vector2(.18,.18),roughnessMap:alloy.roughnessMap.clone()})
hull.normalMap.repeat.set(9,4)
hull.roughnessMap.repeat.set(9,4)
oval(ship,0,0,0,3.75,3.48,15.6,hull)
oval(ship,0,1.35,9.77,3.04,1.88,5.97,0x14243c)
oval(ship,0,2.12,8.44,2.81,1.43,6.26,hull)
for(let s of [-1,1]){
 mesh(ship,bevel,s*6.1,-.74,-1.1,10.32,.41,4.2,0x647b98).rotation.y=s*.42
 beam(ship,[s*6.9,-1.92,1],[s*6.9,-1.92,-5],1.31,0x4e607a)
 beam(ship,[s*6.9,-1.92,1.23],[s*6.9,-1.92,.89],1.02,0x101828)
 beam(ship,[s*2,-2.1,3],[s*2.61,-5.42,4],.32,0x718397)
 beam(ship,[s*2,-2.1,-4],[s*2.61,-5.42,-5],.32,0x718397)
 box(ship,s*2.58,-5.45,4,1.6,.55,3.87,0x121823)
 for(let i=-10;i<=10;i++){
 const x=s*(3.77*Math.sqrt(1-i*i/244)-.03)
 oval(ship,x,.48,i,.115,.31,.26,0x070e19)
 }
}
box(ship,0,3.23,-11,.47,6.08,3.38,0x4a6483).rotation.x=-.55
box(ship,0,4.73,-13,9,.35,2.8,0x546886)
const bridge=node(outside,10.5,3.4,23.95)
bridge.rotation.y=.24
box(bridge,0,0,0,15,1.95,2.42,0x314963)
for(let i=-7;i<=7;i++)box(bridge,i,0,0,.21,2.13,2.68,0x1e2c44)
for(let j=0;j<3;j++)box(bridge,j*4-5,-2.58,0,.44,4.2,.88,0x182538)
solid(14,26,8,9);solid(6.3,24.4,9,1.3)
for(let j=0;j<39;j++){
 const x=(j%2?1:-1)*(14+rand()*37),z=-20+rand()*24,h=10+rand()*31
 box(outside,x,h*.4,z,6,h,6,0x1a283c)
 box(outside,x,h*.85,z,4,h*.23,4,0x1c2941)
}

for(let i=0;i<5;i++)box(ship,0,-.48,-4+i*2.1,7.38,.076,.073,0x53617b)
lamp(outside,8,8,29,0xadc9ff,36,21)
for(let j=0;j<4;j++){
 const x=2.17+j*.81
 box(outside,x,1.89,22.07,.07,3.7,.08,0x41556f)
}
for(let j=-7;j<7;j++){
 box(bridge,j+.5,.11,1.24,.78,.84,.05,0x122033)
 box(bridge,j+.5,.48,1.28,.81,.031,.042,steel)
 box(bridge,j+.5,-.57,1.24,.72,.13,.06,0x516277)
 if(j%4===0)box(bridge,j+.5,-.81,1.25,.44,.045,.08,warm)
}
for(let s of [-1,1]){
 for(let row of [-5,4]){
  for(let dz of [-.54,.54]){
   beam(ship,[s*2.32,-5.33,row+dz],[s*2.98,-5.33,row+dz],.52,0x111522)
   beam(ship,[s*2.95,-5.33,row+dz],[s*3.02,-5.33,row+dz],.29,steel)
  }
 }
}
batch(bridge)

// Curved hull seams, service panels and recessed engine turbine blades.
for(let z of [-11,-7,-3,1,5,9,12]){
 const radius=Math.sqrt(1-z*z/(15.6*15.6))
 for(let j=0;j<40;j++){
 const a=j/40*pi*2,b=(j+1)/40*pi*2
 beam(ship,[3.76*radius*Math.cos(a),3.49*radius*Math.sin(a),z],[3.76*radius*Math.cos(b),3.49*radius*Math.sin(b),z],.018,0x566d82)
 }
}
for(let side of [-1,1]){
 for(let i=-9;i<=8;i+=2){
 const x=side*(3.79*Math.sqrt(1-i*i/244))
 oval(ship,x,.48,i,.12,.35,.29,trim)
 oval(ship,x+side*.025,.48,i,.125,.27,.207,0x152334)
 }
 for(let j=0;j<14;j++){
 const a=j/14*pi*2
 const vane=box(ship,side*6.9+Math.cos(a)*.67,-1.92+Math.sin(a)*.67,1.27,.12,.65,.045,steel)
 vane.rotation.z=a-.4
 }
 oval(ship,side*6.9,-1.92,1.32,.28,.28,.22,trim)
 cush(ship,side*3.5,-.6,4,.12,1.65,1.18,hull)
 for(let y of [-1.12,-.12])box(ship,side*3.59,y,4,.05,.04,.67,steel)
 beam(ship,[side*2.61,-4.7,4],[side*2.61,-5.4,4],.19,trim)
}
sign(ship,0,.11,15.58,1.2,.36,['B13R'],'#8396a5','#203345')
batch(ship);batch(outside)
const well=node(facility,gx,0,gz)
// A window below the fracture. Rays are evaluated from the current camera,
// so the towers behind the lip slide against one another as the player moves.
const passage=new T.ShaderMaterial({
 vertexShader:'varying vec3 point;void main(){vec4 q=modelMatrix*vec4(position,1.);point=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
 fragmentShader:`
 varying vec3 point;
 void main(){
 vec3 ray=normalize(point-cameraPosition);
 vec3 base=point-vec3(-5.,0.,50.);
 vec3 color=mix(vec3(.024,.081,.204),vec3(.32,.66,.94),pow(abs(ray.y),3.));
 for(int i=5;i>=1;i--){
 float n=float(i);
 vec2 uv=base.xz+ray.xz/max(.07,-ray.y)*n*1.8;
 uv/=1.+n*.57;
 vec2 tiles=fract(uv*1.2+vec2(n*.6,n*.3))-.5;
 float shape=max(abs(tiles.x),abs(tiles.y));
 float top=.09+.09*sin(n*6.7+floor(uv.x)*4.);
 if(shape<.23)color=vec3(.014,.047,.14)*n;
 if(shape<.22 && tiles.y<top)color=vec3(.027,.11,.23)*n;
 if(shape<.205 && tiles.y>top && mod(tiles.y,.04)<.009)color+=.06;
 }
 gl_FragColor=vec4(color,1.);
 }`})
const gap=new T.Mesh(new T.PlaneGeometry(1.02,1.02),passage)
gap.rotation.x=-pi/2;gap.position.y=-.036;well.add(gap)
for(let s of [-1,1]){
 box(well,s*.52,-.1,0,.04,.2,1,0x192238)
 box(well,0,-.1,s*.52,1,.2,.04,0x192238)
 for(let j=0;j<9;j++){
 gem(well,s*(.52+rand()*.031),0,j/9-.46,.05+rand()*.1,.05,.123,0x364966)
 gem(well,j/9-.46,0,s*(.52+rand()*.031),.107,.064,.04+rand()*.121,0x28374c)
 }
}
batch(well)

root=roof
const dusk=gradient('#030818','#101b32','#51405b')
const islands=node(roof), pathWorld=node(roof), projection=node(roof)
const terraceMat=surface('rock',1,1,0xffffff,.79)
function exposedRock(shader){
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',[
  'vec3 stoneSample = texture2D(map, vMapUv).rgb;',
  'float luma = dot(stoneSample,vec3(.299,.587,.114));',
  'diffuseColor.rgb *= mix(vec3(luma),stoneSample,.21)*1.45+.13;'
 ].join('\n'))
}
terraceMat.onBeforeCompile=exposedRock
rockMat.onBeforeCompile=exposedRock
terraceMat.vertexColors=true
terraceMat.side=T.DoubleSide
function terrace(x,y,z,width,depth,thickness,seed){
 const vertices=[],colors=[],indices=[],uvs=[]
 const rings=[[1,0],[1,.08],[.92,.08],[.92,.24],[.84,.24],[.82,.39],[.7,.39],[.68,.62],[.48,.65],[.4,.87],[.08,1]]
 const count=76
 for(let j=0;j<rings.length;j++){
  const [radius,drop]=rings[j]
  for(let k=0;k<count;k++){
   const a=2*pi*k/count
   const wave=1+.085*Math.sin(3*a+seed)+.055*Math.cos(7*a+seed)+.03*Math.sin(19*a)
   const height=thickness*drop*(1+.13*Math.sin(5*a+seed))
   vertices.push(x+width*radius*wave*Math.cos(a),y-height,z+depth*radius*wave*Math.sin(a))
   uvs.push((vertices.at(-3)+height*.36)/4,(vertices.at(-1)+height*.65)/4)
   const tint=new T.Color(j===0?0xc5c5c4:j<4?0x918d93:0x697492)
   colors.push(...tint.multiplyScalar((1-drop*.78)*(.88+.12*Math.sin(k*47+seed))).toArray())
   const i=j*count+k,next=j*count+(k+1)%count
   if(j)indices.push(i-count,next-count,i,next-count,next,i)
  }
 }
 const center=vertices.length/3
 uvs.push(x/4,z/4);vertices.push(x,y,z);colors.push(...new T.Color(0xbfbab4).toArray())
 for(let k=0;k<count;k++)indices.push(center,(k+1)%count,k)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(indices);geo.computeVertexNormals()
 islands.add(new T.Mesh(geo,terraceMat))
}
// Keep the line from the roof to the kitchen window clear.
for(const t of [[-34,-6,-9,6,5,11,1],[43,-12,-36,7,9,14,2],[-59,-18,-64,10,8,21,4],[64,-4,-79,8,7,20,7],[-28,-24,-82,3,2,5,5],[27,-19,17,4,4,10,3]])terrace(...t)
const bronze=new T.MeshStandardMaterial({color:0xb19b73,roughness:.43,metalness:.45})
terrace(0,-.09,2,7.35,8.12,13,1)
const ridge=surface('rock',3,4,0xbabcc5)
ridge.onBeforeCompile=exposedRock
box(roof,0,-.1,2,12,.2,16,ridge)
const island=node(roof,1,0,-51)
island.add(home.clone(true))
terrace(-2,-.02,-54,11.1,13.5,19,2)
const route=[[0,-5],[5,-12],[5,-19],[-4,-30],[-4,-36],[-1,-44]]
const segments=[]
for(let i=1;i<route.length;i++){
 const [x,z]=route[i-1],[X,Z]=route[i]
 const length=Math.hypot(X-x,Z-z)
 const bridge=node(pathWorld,(x+X)/2,0,(z+Z)/2)
 bridge.rotation.y=Math.atan2(X-x,Z-z)
 segments.push({x,z,dx:X-x,dz:Z-z,length})
 box(bridge,0,-.14,0,2.3,.28,length+.3,surface('wood',1,length/2,0xc7a882))
 for(let k=0;k<length;k+=.45)box(bridge,0,.009,k-length/2,2.2,.025,.032,0x504458)
 for(const s of [-1,1]){
  box(bridge,s*1.1,.05,0,.085,.1,length,bronze)
  for(let k=0;k<length;k+=.46)beam(bridge,[s*.96,.01,k-length/2],[s*.96,.031,k-length/2],.025,steel)
  for(let k=0;k<length;k+=2)box(bridge,s*1.1,.17,k-length/2,.09,.33,.09,0x56465e)
 }
 batch(bridge)
 if(i<route.length-1)terrace(X,-.04,Z,1.64,1.66,3.3,i)
}
box(projection,0,-.09,-24,3,.18,38,surface('stone',1,12,0xacbfcd,.16))
for(const side of [-1,1])box(projection,side*1.46,.01,-24,.034,.018,38,ice)
for(let k=0;k<38;k++)box(projection,0,.02,-5-k,.075,.02,.62,ice)
const family=node(projection,-.54,0,-53.77)
person(family,-.5,0,0);person(family,.5,0,3)
lamp(family,0,2,1,0xffbd83,6,5)
function onCrossing(x,z){
 if(z>=-5.8&&z<9.7&&Math.abs(x)<5.8)return true
 if(z<=-42&&z>=-52.4&&Math.abs(x+1)<3)return true
 if(lens&&z>=-42&&z<=-5&&Math.abs(x)<1.38)return true
 if(lens)return false
 return segments.some(s=>{
  const t=clamp(((x-s.x)*s.dx+(z-s.z)*s.dz)/(s.length*s.length))
  return Math.hypot(x-s.x-t*s.dx,z-s.z-t*s.dz)<1.03
 })
}

// A physical tape recorder at the doorstep survives switching off the overlay.
const doorstep=node(roof,-1.45,0,-54.88)
for(const x of [-.43,.43])for(const z of [-.19,.19])box(doorstep,x,.53,z,.049,1.06,.049,timber)
cush(doorstep,0,1.06,0,1.03,.086,.55,timber)
const playerTape=node(doorstep,0,1.23,0)
playerTape.rotation.x=-.24
cush(playerTape,0,0,0,.445,.257,.151,alloy)
cush(playerTape,-.063,0,.08,.25,.171,.012,dark)
cush(playerTape,-.059,.02,.092,.197,.072,.016,0x1b1e24)
for(const x of [-.115,-.008]){
 beam(playerTape,[x,.02,.097],[x,.02,.105],.026,trim)
 beam(playerTape,[x,.02,.106],[x,.02,.108],.009,dark)
}
for(let i=0;i<8;i++)box(playerTape,.133,-.058+i*.018,.084,.104,.006,.007,dark)
for(let i=0;i<5;i++)cush(playerTape,-.164+i*.05,.128,-.012,.039,.036,.044,i===0?red:trim)
sign(playerTape,-.061,-.045,.105,.196,.043,['이안에게'],'#ead9b1','#382317')
const diode=oval(playerTape,.17,.093,.083,.01,.01,.007,red)
lamp(doorstep,.31,2.57,-.24,0xffc889,3,3.9)
batch(playerTape);batch(doorstep)

// Keep a second visual layer over the exact same collision layout.
ticket.name='pickup-ticket'
const wreckHome=home.clone(true);garden.add(wreckHome)
wreckHome.traverse(obj=>{
 if(obj.isLight){obj.intensity*=.15;return}
 if(!obj.isMesh)return
 if(obj.material.isShaderMaterial){obj.visible=false;return}
 if(obj.parent===wreckHome&&!obj.isInstancedMesh&&obj.position.y>3){obj.position.y-=.75+Math.abs(Math.sin(obj.position.x))*.5;obj.rotation.x+=.12;obj.rotation.z+=Math.sin(obj.position.z)*.17}
 obj.material=obj.material.clone()
 if(obj.material.color)obj.material.color.multiplyScalar(.46)
 if(obj.isInstancedMesh&&obj.instanceColor){
 obj.instanceColor=obj.instanceColor.clone()
 const m=new T.Matrix4(),v=new V(),q=new T.Quaternion(),s=new V()
 for(let i=0;i<obj.count;i++){
 obj.getMatrixAt(i,m);m.decompose(v,q,s)
 if(obj.parent===wreckHome&&v.y>3){
 v.y-=.45+Math.abs(Math.sin(i))*1.3
 q.multiply(new T.Quaternion().setFromEuler(new T.Euler(Math.sin(i)*.22,0,Math.cos(i)*.19)))
 m.compose(v,q,s);obj.setMatrixAt(i,m)
 }
 const c=new T.Color();obj.getColorAt(i,c);obj.setColorAt(i,c.multiplyScalar(.62))
 }
 obj.instanceMatrix.needsUpdate=true;obj.instanceColor.needsUpdate=true
 }
})
const broadRuin=node(garden),leftWall=node(garden)
for(let z=-9;z<10;z+=.72){
 box(leftWall,-10.45,.75,z,.3,1.5,.68,concrete)
 const b=box(broadRuin,-10.32+rand()*.6,.31,z,.34,1.37,.65,0x64534a)
 b.rotation.z=1.35+rand()*.4;b.rotation.y=rand()*.8
}
for(let j=0;j<48;j++){
 const x=-10+rand()*14,z=-10+rand()*19
 if(Math.abs(x+2.34)<1.34||Math.hypot(x+4.55,z+6.6)<2.25||x> -3&&z< -4.1)continue
 const y=rand()*.6
 box(broadRuin,x,.065+y*.08,z,.15+rand()*.48,.07+y*.22,.22+rand()*.64,[0x746959,0x827766,0x887869,0x544e47][j%4]).rotation.y=j*1.73
 if(j%13===0)beam(broadRuin,[x,0,z],[x+.8,.3,z+.9],.046,0x251e1b)
}
for(let j=0;j<27;j++){
 const x=-9.5+rand()*10,z=-4.3-rand()*4.4
 if(Math.abs(x+2.34)<1.2)continue
 const b=box(broadRuin,x,.11+rand()*.24,z,.31+rand()*.45,.12,.65+rand()*.6,0x6d5544)
 b.rotation.set(rand()*.4,rand()*pi,rand()*.4)
}
for(let z of [-3,-7])for(let x of [-10,1.7]){
 beam(broadRuin,[x,0,z],[x+rand()-.5,2.6,z-.6],.16,0x211e1b,.065)
}

for(let j=0;j<10;j++){
 const x=-9.5+j*.95,z=-4.12
 if(x> -3.2&&x< -1)continue
 const top=2.4+rand()*2.1
 beam(broadRuin,[x,top,z],[x+.31,top-.64,z+.017],.034,0x161719,.014)
 beam(broadRuin,[x+.31,top-.64,z+.017],[x-.17,top-1.3,z+.035],.026,0x161719,.01)
 if(j%3===0)beam(broadRuin,[x+.31,top-.64,z+.017],[x+.81,top-.78,z+.035],.022,0x161719,.009)
}
for(let j=0;j<12;j++){
 const x=-9.5+rand()*11
 if(x> -3.3&&x< -.7)continue
 const m=box(broadRuin,x,.5+rand()*.7,-3.5-rand()*.5,.34,.43,.7,0x66594b)
 m.rotation.set(rand()*.8,rand()*pi,rand()*.7)
}
batch(broadRuin);batch(leftWall)
const departGuide=node(garden),shelterGuide=node(garden)
function routeSegment(g,a,b,direction){
 const dist=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(dist/.75)
 for(let i=0;i<n;i++){
 const f=(i+.5)/n,x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f
 box(g,x,.09,z,.063,.014,.29,ice).rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1])
 if(i%3===0){
 const arrow=node(g,x,.097,z);arrow.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1])+(direction?0:pi)
 for(let s of [-1,1])box(arrow,s*.09,0,-.095,.028,.012,.27,ice).rotation.y=s*.62
 }
 }
}
routeSegment(departGuide,[-3.5,-6.4],[-2.34,-4.1],false)
routeSegment(departGuide,[-2.34,-4.1],[-2.34,10.1],false)
routeSegment(shelterGuide,[-2.34,8.7],[-2.34,-6.3],false)
const gateModel=node(garden,-2.34,0,10.5)
for(let s of [-1,1]){
 box(gateModel,s*1.34,1.05,0,.22,2.1,.32,dark)
 box(gateModel,s*1.34,2.08,0,.28,.13,.4,stone)
}
for(let j=0;j<5;j++)box(garden,-2.34,.022,10+j*.5,2.3,.05,.45,0xc3b5a2)
// A domestic gate, post box and small number plate.
const gateLeaf=node(gateModel,-1.22,0,0);gateLeaf.rotation.y=-1.38
for(let j=0;j<9;j++)box(gateLeaf,.14+j*.135,.7,0,.075,1.33,.085,timber)
for(let y of [.19,1.17])box(gateLeaf,.66,y,0,1.3,.075,.08,steel)
beam(gateLeaf,[1.17,.73,-.07],[1.17,.95,-.07],.021,steel)
cush(gateModel,1.53,1.12,0,.38,.42,.23,0x374343)
box(gateModel,1.53,1.26,-.124,.27,.022,.01,dark)
sign(gateModel,1.35,1.73,-.17,.16,.12,['09'],'#4d5048','#d8cfb5',pi)
batch(gateModel)
const eyelids=document.createElement('div')
eyelids.id='eyelids';eyelids.innerHTML='<div></div><div></div>'
document.body.insertBefore(eyelids,hud)


const collapse=node(broadRuin)
for(const side of [-1,1]){
 const x=side<0?-8.75:1.04
 const slab=box(collapse,x,1.67,-4.04,2.15,.21,2.76,concrete)
 slab.rotation.set(.82,side*.26,side*.36)
 for(let j=0;j<7;j++){
  const anchor=x-.81+j*.27
  beam(collapse,[anchor,2.9,-4.75],[anchor+.09,2.1,-3.66],.027,0x624b38)
  beam(collapse,[anchor+.09,2.1,-3.66],[anchor+side*.22,1.5,-3.45],.023,0x624b38)
 }
 const frame=node(collapse,x,.61,-2.74);frame.rotation.set(.96,.24,side*.21)
 for(const a of [-.81,.81])box(frame,a,0,0,.07,1.5,.09,0x564f47)
 for(const h of [-.71,0,.71])box(frame,0,h,0,1.72,.07,.09,0x564f47)
}
for(let j=0;j<24;j++){
 const x=-9.7+j*.49;if(Math.abs(x+2.34)<1.35)continue
 const plank=box(collapse,x,.16+(j%3)*.09,-3.4+Math.sin(j)*.61,.14,.14,1.65,0x73513b)
 plank.rotation.set(.17*j,.4*j,.12)
}
batch(collapse)
lamp(collapse,-7,.75,-3.7,0xffaa54,10,6)

// Each phase keeps its own clock. Pausing the notebook freezes the simulation.
let stage='day',time=0,since=0,lens=false,zoom=false,action=null,tip='',until=0,words='',river=false
let falling=-1,missed=false,hit=false,drive=-1,pending='',sample=0,scan=0,anchor=null,released=true
let selected=0,bookMsg='',locked=false,manual=false,drag=false,foot=0,npcStep=0,turn=0,openTime=0
let failedAt=-10,seenSide=false,inspect=0,alarm=0,exitTime=0,showHouse=false,ender=0
let jumpY=0,jumpVelocity=0,impactPlayed=false
let ticketHeld=false,memoRead=false,heldUntil=0,trafficStart=0,trafficId=-1,watchTraffic=-1,watchSeconds=0,watchDistance=0,watchTravel=0
const records=[],keys=new Set(),velocity=new V(),age=()=>time-since
const disaster=()=>['ruin','truth','letter'].includes(stage)||stage==='eyes'&&age()>3.1
const night=()=>['night','review','question','warning','shelter'].includes(stage)||stage==='eyes'&&!impactPlayed
const outsideNow=()=>stage==='outside'
const close=(x,z,d=2)=>Math.hypot(x-p.x,z-p.z)<d
const aiming=(v,tol)=>cam.getWorldDirection(new V()).dot(v.clone().sub(p).normalize())>Math.cos(tol)
function tell(s,d=3.2,clip=''){
 if(river)stopRiver()
 words=s;until=time+d;river=!!clip
 if(clip&&voiceEnabled&&(lens||stage==='escape')){
  const started=time
  speakRiver(clip).then(duration=>{
   if(duration&&river&&words===s)until=Math.max(until,started+duration+.42)
  })
 }
}
function phase(id){stage=id;since=time;action=null;refresh();phaseNarration(id)}
function prompt(s,fn){tip='F　'+s;action=fn}
function clear(){released=true;keys.clear();velocity.setScalar(0);zoom=drag=false;action=null}
function refresh(){
 const broken=disaster()&&lens,redHall=scene===facility&&!lens
 grassMat.color.set(broken?0x86705f:0xb7ec8c);gardenGrass.visible=!broken
 fence.visible=leftWall.visible=home.visible=!broken;ruins.visible=wreckHome.visible=broadRuin.visible=broken;
 wreckHome.getObjectByName('pickup-ticket').visible=!ticketHeld
 departGuide.visible=lens&&ticketHeld&&scene===garden&&!['warning','shelter','eyes'].includes(stage)
 shelterGuide.visible=lens&&scene===garden&&['warning','shelter'].includes(stage);truck.visible=!night()&&!disaster()
 orb.visible=night();ring.visible=lens&&sample>0&&['night','question'].includes(stage)
 guide.visible=facade.visible=lens&&scene===station&&!['corridor','cabin','boarding','fade'].includes(stage)
 bright.visible=!redHall;real.visible=redHall
 if(scene===facility){
 people.forEach(a=>{a.g.visible=!outsideNow()})
 }
 let env=scene===garden?(night()?[0x142642,.48,.24,0x9db7ff]:broken?[0xada19a,.93,2.3,0xffbc83]:[0xc6d0ce,.76,3.45,0xfff6e4]):
 scene===station?[0x24374b,1.58,.36,0xecf7ff]:
 scene===roof?[0x32263e,2.05,2.2,0xfff4d8]:outsideNow()?[0x172d4d,1.45,1.05,0xbad0ef]:
 lens?[0xd4e3ec,2.6,.4,0xfaffff]:[0x060913,.59,.2,0xb8c5df]
 world.backgroundIntensity=1;world.background=scene===roof?dusk:outsideNow()?voidMap:scene===garden&&night()?nightfallMap:scene===garden&&!broken?dayMap:new T.Color(env[0]);sky.intensity=env[1];sun.intensity=env[2];sky.color.set(env[3])
 sky.groundColor.set(scene===garden?0xb6a491:0x8596b3)
 world.fog=new T.Fog(env[0],scene===roof?55:scene===garden?20:32,scene===roof?128:scene===garden?65:84)
 world.environment=scene===roof||outsideNow()?nightReflection:dayReflection;world.environmentIntensity=scene===garden?(night()?.05:.38):scene===roof||outsideNow()?.5:.19;
 sun.castShadow=scene===garden||scene===roof||outsideNow();
 r.toneMappingExposure=scene===garden?1.02:1.12;sun.shadow.needsUpdate=true
 hud.classList.toggle('on',lens&&scene!==roof)
 $('header').innerHTML=(scene===garden?'01　/　지구':scene===station?'02　/　정거장':scene===roof?'':outsideNow()?'04　/　시설 외부':'03　/　B13R')+(lens&&scene!==roof?'　 <b>◉ RIVER</b>':'')
 $('footer').hidden=scene===roof||outsideNow()
}
function enter(g,id,x,z,yaw=0){
 stopRiver();clear();strideMotion=settle=duck=foot=0;jumpY=jumpVelocity=0;scene=g;eyelids.style.setProperty("--closed","0")
 for(let area of [garden,station,facility,roof])area.visible=g===area
 p.set(x,1.62,z);cam.rotation.set(0,yaw,0);cam.fov=66;cam.updateProjectionMatrix()
 until=0;phase(id)
}
function checkpoint(failed=false){
 resetStationActors();resetAirlock();lens=true;gate.rotation.z=failed?0:-pi/2;seenSide=false;guardStart=time
 enter(station,failed?'hide':'check',0,12.6)
 stationFade=time;
 if(failed){failedAt=time;tell('붙잡혔다. 기둥 뒤에서 다시 시도하자.',2.4)}else stationFade=time
}
let guardStart=0
function toggle(){
 if(lookBack||['sunset','boarding','warning','shelter','eyes','walkout','travel','fade','ending','closing','done'].includes(stage))return
 lens=!lens;until=0;
 if(scene===roof&&!onCrossing(p.x,p.z)){
  clear();p.set(0,1.62,-4);cam.rotation.set(-.16,0,0)
  tell('발밑의 길이 사라졌다. 갈림길에서 다시 확인하자.',3)
 }
 if(!lens)stopRiver()
 if(lens)lensStart=time
 if(lens&&scene!==roof&&!outsideNow())sound('glass')
 if(stage==='day'&&lens&&pending){
 const appleRecord=pending==='apple'
 const rec=appleRecord?['사과','가지에서 떨어져 풀밭에 멈췄다.','사과는 중력 때문에 땅으로 떨어져요.']:['운반차','다가올수록 같은 운반차가 크게 보였다.','같은 물체도 가까워지면 더 크게 보여요.']
 records.push(rec);unlock(appleRecord?'gravity':'truck');pending='';tell(rec[2],3,appleRecord?'gravity':'truck');narrate('observe-'+rec[0],[appleRecord?'눈앞에서 본 현상과 리버의 설명이 맞는다. 수첩에 남겨 두자.':'가까워질수록 커 보인다. 다음에도 내 눈으로 비교할 수 있게 기억해 두자.'])

 }else if(stage==='day'&&lens)tell('좋은 아침이에요, 이안. 오늘은 무엇을 알아볼까요?',3,'hello')
 else if(stage==='review'&&lens)hearSkyReport()
 else if(stage==='question'&&lens)tell('B13R은 지구에서 멀어지고 있습니다.',4,'planet')
 else if(stage==='ruin'&&!lens){
 phase('truth');unlock('intact');falling=time;hit=false;drop(0);tell('그대로잖아.')
 }else if(stage==='arrival'&&!lens){
 phase('read');tell('생체 AI 이식자 동기화 구역…',2.2)
 }
 refresh()
}
function entries(){
 return [...records.map((r,i)=>({label:r[0],type:'record',value:r,index:i})),
 ...(ticketHeld?[{label:'B13R행 탑승권',type:'ticket'}]:[]),
 ...(memoRead?[{label:'엄마의 메모',type:'memo'}]:[])]
}
function ticketMarkup(){return '<div class="boarding"><small>BOARDING PASS　 /　 편도</small><div class="destination">EARTH <span>→</span> B13R</div><div class="ticketinfo"><span>승객<br><strong>IAN</strong></span><span>게이트<br><strong>07</strong></span><span>좌석<br><strong>07A</strong></span></div><div class="barcode"></div><em>탑승 시 제시해 주세요.</em></div>'}
function notebook(){
 const all=entries();selected=clamp(selected,0,Math.max(0,all.length-1))
 const item=all[selected],rec=item?.value
 const page=item?.type==='ticket'?ticketMarkup():item?.type==='memo'?'<div class="loose-note"><p>이안에게,</p><p>거기 도착하면<br>안경을 벗고<br>우리 집을 찾아.</p><p class="signature">— 엄마</p></div>':rec?'<span class="pagenum">'+String(selected+1).padStart(2,'0')+'</span><h2>'+rec[0]+'</h2><label>내가 본 것</label><p class="hand entry">'+rec[1]+'</p><label class="riverlabel">리버의 설명</label><p class="riverquote">'+rec[2]+'</p>'+(stage==='question'&&rec[0]==='운반차'?'<p class="pencil">그렇다면… B13R은?</p>':''):'<h2>오늘의 기록</h2><p class="hand entry">직접 보고,<br>내 생각을 남겨 두자.</p><p class="blanknote">맨눈으로 관찰한 뒤 안경을 쓰면<br>관찰과 리버의 설명을 함께 기록합니다.</p>'
 book.innerHTML='<div class="book-spread"><div class="book-left"><span class="book-owner">IAN\'S NOTEBOOK</span><h2 class="hand">보고, 생각한 것들</h2><nav>'+all.map((e,i)=>'<p class="'+(i===selected?'picked':'')+'"><span>'+(e.type==='record'?String(i+1).padStart(2,'0'):'↳')+'</span> '+e.label+'</p>').join('')+'</nav><div class="inventory hand">'+(ticketHeld?'✓ 탑승권을 주머니에 넣었다.':'주머니가 비어 있다.')+'</div></div><div class="book-page">'+page+'<p class="pencil feedback">'+bookMsg+'</p></div></div><aside class="book-controls">↑ ↓　페이지 선택　'+(stage==='question'?' F　선택한 기록 의심하기　':'')+' J　도전과제　 E　덮기</aside>'
}
function pickupTicket(){
 if(ticketHeld)return
 ticketHeld=true;unlock('pass');ticket.visible=false;sound('paper');refresh();narrate('ticket',['B13R행 탑승권이다. 부모님도 이곳으로 가신 걸까?'],true)
 const held=document.createElement('div');held.id='held-ticket';held.innerHTML=ticketMarkup();document.body.append(held)
 tell('탑승권을 주머니에 넣었다. E로 다시 볼 수 있다.',3)
 heldUntil=time+3.2;sun.shadow.needsUpdate=true
}
function readMemo(){
 memoRead=true;sound('paper');narrate('memo',['엄마의 글씨다. “도착하면 안경을 벗고 우리 집을 찾아.” 부모님이 남긴 단서다.'],true);selected=entries().findIndex(e=>e.type==='memo');setBook(true)
}
function yardItems(){
 if(['eyes','warning','shelter'].includes(stage))return
 if(lens&&ticketHeld&&['day','truth','ruin'].includes(stage))tip='B13R행 탑승 정거장　 /　 출구까지 '+Math.ceil(Math.hypot(p.x+2.34,p.z-10.7))+' m　 ·　 하늘색 선을 따라가세요.'
 if(close(-4.55,-6.65,2.25)&&p.z< -4.8){
 const targetTicket=new V(-4.65,.935,-7.14),targetMemo=new V(-4.55,.932,-6.16)
 const aimTicket=aiming(targetTicket,.45),aimMemo=aiming(targetMemo,.45)
 if(!ticketHeld&&aimTicket&&(!aimMemo||p.distanceTo(targetTicket)<p.distanceTo(targetMemo)))prompt('B13R행 탑승권 줍기',pickupTicket)
 else if(aimMemo)prompt('엄마의 메모 읽기',readMemo)
 else if(!ticketHeld&&aimTicket)prompt('B13R행 탑승권 줍기',pickupTicket)
 }
 if(close(-5.7,3.6,2.1)&&!['warning','shelter','eyes','ruin'].includes(stage)){
 if(stage==='day')prompt('벤치에 앉아 밤을 기다리기',()=>{takeSeat(true)})
 else if(!zoom&&!aiming(orb.position,.26)&&['night','question'].includes(stage))prompt(stage==='question'?'아침까지 쉬기　 ·　 E 수첩으로 대조':'아침까지 쉬기　 ·　 B13R은 오른쪽 하늘',()=>{falling=-1;resetSky();phase('day');shade.style.opacity=0})
 }
 if(close(-2.34,10.7,1.8)&&ticketHeld&&!['warning','shelter','eyes','sunset','walkout','travel'].includes(stage))
 if(lens)prompt('마당을 나서 정거장으로 향하기',beginDeparture);else tip='G　안경을 쓰고 마당 출구를 확인하기'
}


function question(){
 if(entries()[selected]?.value?.[0]!=='운반차'){bookMsg=records.some(r=>r[0]==='운반차')?'같은 물체가 가까워졌을 때 어떻게 보였지?':'아직 비교할 기록이 없다. 벤치에서 아침을 기다려 보자.';notebook();return}
 records.push(['???','두 번째 윤곽이 더 크다. 다시 확인해야 한다.','HALLUCINATION'])
 setBook(false);unlock('hallucination');lens=true;phase('warning');tell('???　 /　 HALLUCINATION',2.5)
}
function active(){return locked&&book.hidden&&collection.hidden&&stage!=='done'}
// Pointer lock may be denied by an embedded browser. Relative mouse look is
// also available without a held button and is restored after closing the notebook.
let previousMouse=null,requestingLock=false
function requestLook(){
 if(document.pointerLockElement===canvas){manual=false;return}
 if(requestingLock)return
 if(!canvas.requestPointerLock){manual=true;return}
 requestingLock=true
 try{
 const promise=canvas.requestPointerLock()
 promise?.catch(()=>{manual=true}).finally(()=>requestingLock=false)
 if(!promise)requestingLock=false
 }catch{requestingLock=false;manual=true}
}
function setBook(value){
 $('#held-ticket')?.toggleAttribute('hidden',value);clear();previousMouse=null
 book.hidden=!value;hud.hidden=value;bookMsg='';
 if(value){sound('paper');notebook();audioPause()}
 else if(locked){audioStart(true);manual=document.pointerLockElement!==canvas;requestLook()}
}
function pause(){
 if(stage==='done')return
 collection.hidden=true;clear();locked=false;previousMouse=null;book.hidden=true;menu.hidden=false;hud.hidden=true;audioPause()
 startButton.textContent='계속하기　→'
}
function resume(){locked=true;menu.hidden=true;hud.hidden=false;previousMouse=null;audioStart()}
menu.onclick=()=>{manual=document.pointerLockElement!==canvas;resume();requestLook()}
document.onpointerlockchange=()=>{
 requestingLock=false;previousMouse=null
 if(document.pointerLockElement===canvas){manual=false;if(!locked)resume()}
 else if(locked){manual=true;clear()}
}
document.onpointerlockerror=()=>{requestingLock=false;manual=true}
window.onblur=()=>{if(locked)pause()}
window.oncontextmenu=e=>e.preventDefault()
window.onmousedown=e=>{
 if(!active())return
 if(e.button===0&&storyCurrent&&(document.pointerLockElement===canvas||e.target===canvas)){turnPage();return}
 if(cameraBusy()||e.target instanceof Node&&storyNext.contains(e.target))return
 if(e.button===2)zoom=true
 else {drag=true;if(manual)requestLook()}
}
window.onmouseup=e=>{if(e.button===2){zoom=false;released=true}else drag=false}
window.onmousemove=e=>{
 if(!active()||cameraBusy()){previousMouse=null;return}
 let dx=e.movementX,dy=e.movementY
 if(manual){
 if(previousMouse&&dx===0&&dy===0){dx=e.clientX-previousMouse[0];dy=e.clientY-previousMouse[1]}
 previousMouse=[e.clientX,e.clientY]
 }
 const speed=.0021*cam.fov/66
 cam.rotation.y-=clamp(dx,-170,170)*speed
 cam.rotation.x=clamp(cam.rotation.x-clamp(dy,-170,170)*speed,-1.54,1.54)
}


window.onkeyup=e=>keys.delete(e.code)
window.onkeydown=e=>{
 if(e.repeat||badgeKeydown(e.code))return
 if(stage==='done'&&e.code==='KeyR'){location.reload();return}
 if(!locked)return
 if(e.code==='Escape'){if(document.pointerLockElement)document.exitPointerLock();pause();return}
 if(e.code==='KeyE'&&!['fade','ending','eyes'].includes(stage)){setBook(book.hidden);return}
 if(!book.hidden){
 if(e.code==='ArrowDown'||e.code==='ArrowUp'){selected=(selected+(e.code==='ArrowDown'?1:-1)+entries().length)%Math.max(1,entries().length);bookMsg='';notebook()}
 if(e.code==='KeyF'&&stage==='question')question()
 return
 }
 if(e.code==='KeyQ'){e.preventDefault();turnPage();return}
 if(e.code==='KeyV'){voiceEnabled=!voiceEnabled;stopRiver();tell(voiceEnabled?'리버 음성 켜짐':'리버 음성 꺼짐',2);return}
 if(e.code==='Space'){e.preventDefault();if(!lookBack&&jumpY===0&&jumpVelocity===0&&!['eyes','fade','boarding','verdict','sunset','closing'].includes(stage)){jumpVelocity=3.88;sound('grass')}return}
 keys.add(e.code)
 if(e.code==='KeyG'){action=null;toggle()}
 if(e.code==='KeyF'){const fn=action;action=null;fn?.()}
 if(e.code==='KeyR'&&stage==='day'&&!pending){falling=drive=-1;if(!records.some(a=>a[0]==='사과'))drop(0);released=true;missed=false}
 if(e.code==='KeyR'&&stage==='night'){resetSky();refresh()}
}
function blocked(x,z){
 if(scene===garden&&(Math.abs(x)>10.7||z>12.4||z< -11||x>3.88))return true
 if(scene===station){
 if(passengers.some(a=>Math.hypot(x-a.g.position.x,z-a.g.position.z)<.53))return true
 if(z>14.65||Math.abs(x)>9.6||z< -27)return true
 if(z<8.93&&Math.abs(x)<1.33&&z>7.55)return true
 if(z<9.98&&['check','stare','verdict'].includes(stage))return true
 if(z< -2.4&&z> -3.55&&(!['corridor','cabin'].includes(stage)||Math.abs(x-6)>.68||doors[1].position.y<2.3))return true
 if(sealed&&z> -3.7&&p.z< -3.7)return true
 if(z< -3.5&&Math.abs(x-6)>2.29)return true
 if(Math.hypot(x-guard.g.position.x,z-guard.g.position.z)<.5)return true
 }
 if(scene===facility){
 if(stage==="escape"&&lens&&z>9.28&&p.z<9.28)return true
 if(z< -5.45||z>53||Math.abs(x)>18.7)return true
 if(z<9.45&&Math.abs(x)>4.43)return true
 if(z>=9.45&&z<22.48&&(Math.abs(x)>(z>21?.56:1.55)||!['escape','outside'].includes(stage)))return true
 if(outsideNow()&&z<22.5)return true
 if(z<9&&people.some(a=>Math.hypot(x-a.g.position.x,z-a.g.position.z)<.58))return true
 if(Math.hypot(x-gx,z-gz)<.53)return true
 }
 if(scene===roof)return !onCrossing(x,z)
 return walls.get(scene).some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d)
}
let duck=0,strideMotion=0,settle=0
function move(dt){
 if(['sunset','boarding','fade'].includes(stage)||lookBack){
  if(!lookBack)seatedCamera()
  cam.fov=T.MathUtils.damp(cam.fov,zoom&&!cameraBusy()?39:66,14,dt);cam.updateProjectionMatrix();return
 }
 const key=k=>Number(keys.has('Key'+k))
 const speed=stage==='cabin'&&keys.has('KeyC')?1.65:zoom?1.32:stage==='escape'?5.55:outsideNow()?4.65:scene===station&&keys.has('ShiftLeft')?5.45:3.28
 const v=new V(key('D')-key('A'),0,key('S')-key('W')).normalize().applyAxisAngle(new V(0,1,0),cam.rotation.y)
 if(['closing','fade','boarding','verdict','eyes','travel'].includes(stage))v.setScalar(0)
 velocity.lerp(v.multiplyScalar(speed),1-Math.exp(-dt*(v.lengthSq()?20:32)))
 const ox=p.x,oz=p.z
 const steps=Math.max(1,Math.ceil(velocity.length()*dt/.095))
 for(let i=0;i<steps;i++){
  const nextX=p.x+velocity.x*dt/steps,nextZ=p.z+velocity.z*dt/steps
  if(!blocked(nextX,p.z))p.x=nextX
  if(!blocked(p.x,nextZ))p.z=nextZ
 }
 const ground=outsideNow()?elevation(p.x,p.z):0
 if(jumpVelocity||jumpY){
 jumpY+=jumpVelocity*dt-4.905*dt*dt;jumpVelocity-=9.81*dt
 if(jumpY<=0){jumpY=jumpVelocity=0;settle=.049;sound(surfaceStep())}
 }
 duck=T.MathUtils.damp(duck,stage==='cabin'&&keys.has('KeyC')?.85:0,17,dt)
 p.y=1.62+ground+jumpY-duck
 foot+=Math.hypot(p.x-ox,p.z-oz)
 const stride=duck>.2?.79:velocity.length()>4?1.46:1.14
if(foot>stride&&jumpY===0){foot%=stride;sound(surfaceStep())}
strideMotion=T.MathUtils.damp(strideMotion,!zoom&&!jumpY&&velocity.lengthSq()>.2?1:0,13,dt)
settle=T.MathUtils.damp(settle,0,13,dt)
p.y+=.013*strideMotion*Math.sin(2*pi*foot/stride)-settle
 cam.fov=T.MathUtils.damp(cam.fov,zoom?(scene===roof?19:stage==="day"?47:39):66,14,dt);cam.updateProjectionMatrix()
}


function surfaceStep(){
 if(scene===garden)return p.z< -4||Math.abs(p.x+2.34)<.92?'wood':'grass'
 if(scene===roof)return !lens&&p.z< -6&&p.z> -42?'wood':'rock'
 return outsideNow()?'rock':scene===station&&p.z< -8?'carpet':'tile'
}

const storySeen=new Set(),storyQueue=[]
let storyCurrent=null,voiceEnabled=true,lensStart=-10,stationFade=-10
let stationReturn=false,stationPursuit=false,chaseTimer=0,caughtTime=0,readExplained=false,facilitySaved=null,facilityRetryUntil=-1
const narration=document.createElement('div');narration.id='narration';hud.append(narration)
const lensSweep=document.createElement('div');lensSweep.id='lens-sweep';document.body.insertBefore(lensSweep,hud)
const danger=document.createElement('div');danger.id='danger';document.body.insertBefore(danger,hud)
// Narration only advances on an explicit input. Keep scene timing and walking independent.
let storyPage=null,pageTail='',pageWidth=0,reportedRemaining=-1
const storyName=document.createElement('span'),storyText=document.createElement('span'),storyNext=document.createElement('button')
storyName.className='page-speaker';storyText.className='page-text';storyNext.className='page-next'
storyNext.type='button';storyNext.tabIndex=-1;storyNext.title='Q 또는 마우스 왼쪽 버튼'
storyNext.innerHTML='<kbd>Q</kbd><span></span>'
storyText.setAttribute('aria-live','polite')
narration.append(storyName,storyText,storyNext)
narration.hidden=true
function narrate(id,lines){
 if(storySeen.has(id))return
 storySeen.add(id)
 lines.forEach((text,i)=>storyQueue.push({id,text,i}))
}
function awaitingPage(id){
 return storyPage?.id===id||storyQueue.some(entry=>entry.id===id)
}
function measurePage(){
 if(!storyPage)return
 storyText.textContent=storyPage.rest
 if(!storyText.clientWidth)return
 // Measure actual Korean line breaks instead of guessing from character counts.
 pageWidth=storyText.clientWidth
 const words=storyPage.rest.split(/\s+/u)
 const maxHeight=parseFloat(getComputedStyle(storyText).lineHeight)*2+.9
 if(storyText.scrollHeight<=maxHeight){pageTail='';reportedRemaining=-1;return}
 let best=''
 for(let n=0;n<words.length;n++){
  const candidate=best?best+' '+words[n]:words[n]
  storyText.textContent=candidate
  if(storyText.scrollHeight>maxHeight)break
  best=candidate
 }
 if(!best){
  for(const char of storyPage.rest){
   storyText.textContent=best+char
   if(storyText.scrollHeight>maxHeight)break
   best+=char
  }
 }
 storyText.textContent=best||storyPage.rest
 pageTail=storyPage.rest.slice(storyText.textContent.length).trimStart()
 reportedRemaining=-1
}
function updateNextLabel(){
 const remaining=storyQueue.length+Number(!!pageTail)
 if(remaining===reportedRemaining)return
 reportedRemaining=remaining
 storyNext.lastElementChild.textContent=remaining?'다음 ›':'닫기'
 storyNext.setAttribute('aria-label',remaining?'다음 내레이션 (Q)':'내레이션 닫기 (Q)')
}
function nextNarration(){
 if(storyPage&&pageTail){
  storyPage.rest=pageTail
 }else{
  storyPage=storyQueue.shift()||null
  storyCurrent=storyPage?.text||null
  if(!storyPage){
   narration.hidden=true;storyText.textContent='';pageTail='';return
  }
  const [speaker,line]=storyCurrent.includes('|')?storyCurrent.split('|'):['이안',storyCurrent]
  if(storyPage.id==='answer'&&!chosenMemory&&storyPage.i===2)sound('cut')
  narration.dataset.speaker=speaker;storyName.textContent=speaker
  storyPage.rest=line
 }
 pageTail='';pageWidth=0;narration.hidden=false
 measurePage();updateNextLabel()
}
function turnPage(){
 if(!active()||!storyCurrent)return
 nextNarration()
}
storyNext.onclick=event=>{
 event.preventDefault()
 if(document.pointerLockElement!==canvas)turnPage()
}
function storyTick(){
 if(!storySeen.has('intro')&&scene===garden&&stage==='day'&&time>.3)
 narrate('intro',[
 '생체 AI를 이식하면, 어려운 결정을 내릴 때도 혼자 고민할 일이 없다고 했다.',
 '나는 이안, 열일곱 살이다. 우리 반에서 이식 수술을 못 받은 건 나뿐이다.',
 '친구들이 눈을 감고 같은 꿈을 나눠 보던 날, 나도 그 안에 끼고 싶었다.',
 '부모님이 준 AI 안경, 리버. 세상을 설명해 주는 내 유일한 친구다.',
 '부모님은 집에 없다. 마당을 둘러보고, 식탁에 남겨진 것을 찾아보자.'
 ])
 if(!storyPage&&storyQueue.length)nextNarration()
 if(storyPage){
  if(!pageWidth)measurePage()
  updateNextLabel()
 }


 const elapsed=time-lensStart,scan=elapsed>=0&&elapsed<1
 lensSweep.style.display=scan?'block':'none'
 if(scan)lensSweep.style.transform='translateX('+(100-200*elapsed)+'%)'
 danger.style.opacity=String((stationPursuit||stage==='escape'||stage==='corridor'&&!sealed)?.24+.12*Math.sin(time*6):0)
}
window.addEventListener('resize',()=>{pageWidth=0})
function beginDeparture(){
 narrate('leave',['탑승권의 목적지는 B13R. 부모님이 남긴 말을 확인하려면 그곳으로 가야 한다.'],true)
 phase('walkout')
}
function moveActor(actor,speed,dt,area,target=p){
 const here=actor.g.position,dist=Math.hypot(target.x-here.x,target.z-here.z)
 if(dist<.05)return dist
 const direction=Math.atan2(target.x-here.x,target.z-here.z),stride=speed*dt
 function safe(x,z){
 if(area===station&&(x< -9.3||x>9.3||z< -2.13||z>14.3))return false
 if(area===facility){
 if(z< -7||z>22.25)return false
 if(z<9.3&&Math.abs(x)>4.4)return false
 if(z>=9.3&&Math.abs(x)>(z>21?.53:1.53))return false
 }
 
 const others=area===station?[guard,...passengers]:people
 if(others.some(a=>a!==actor&&Math.hypot(x-a.g.position.x,z-a.g.position.z)<.38))return false
 return !walls.get(area).some(([a,b,w,d])=>Math.abs(x-a)<w-.04&&Math.abs(z-b)<d-.04)
 }
 let chosen=null,best=-Infinity
 for(const a of [0,.35,-.35,.8,-.8,1.3,-1.3,1.7,-1.7]){
 const angle=direction+a,x=here.x+Math.sin(angle)*stride,z=here.z+Math.cos(angle)*stride
 if(!safe(x,z))continue
 const score=-Math.hypot(x-target.x,z-target.z)-Math.abs(a)*.004
 if(score>best){best=score;chosen=[x,z,angle]}
 }
 if(chosen){
 here.x=chosen[0];here.z=chosen[1]
 actor.g.rotation.y=chosen[2];actor.head.y=T.MathUtils.damp(actor.head.y,0,6,dt)
 actor.body.x=T.MathUtils.damp(actor.body.x,speed>2?.15:0,6,dt)


 }
 return dist
}
function resetStationActors(){
 guard.g.position.set(-1.53,0,8.58);guard.g.rotation.y=0;guard.body.x=0
 passengers.forEach((a,i)=>{a.g.position.set(-4.6,0,11-i*2);a.g.rotation.y=pi;a.body.x=0})
 stationReturn=false;stationPursuit=false;chaseTimer=0
}
function stationChase(dt,watched){
 if(!lens&&watched&&!stationPursuit){
 hiddenTime=0;stationPursuit=true;chaseTimer=time;music();sound('alarm')
 tell('미등록 개체. 그 자리에서 멈추세요.',2.7)
 narrate('station-detected',['안경을 벗은 걸 들켰다. 기둥으로 시야를 끊거나 안경을 다시 써야 해.'],true)
 }
 if(!stationPursuit)return false
 hiddenTime=obscured()?hiddenTime+dt:0
 if(hiddenTime>1.15||lens&&time-chaseTimer>1.1){
 unlock('escape');stationPursuit=false;stationReturn=true;tell('시선을 피했다. 승무원이 돌아설 때까지 기다리자.',2.8);return false
 }
 let distance=moveActor(guard,3.96,dt,station)
 passengers.forEach((a,i)=>{
 if(time-chaseTimer>i*.32)distance=Math.min(distance,moveActor(a,1.58+i*.04,dt,station))
 })
 tip='추격 중　 '+distance.toFixed(1)+' m　 /　 Shift 달리기　 ·　 칸막이 뒤에 숨거나 G 착용'
 if(time>nextBeat){sound('heartbeat');nextBeat=time+clamp(distance*.09,.36,.91)}
 if(time>caughtTime){sound('run');caughtTime=time+.23}
 if(distance<.65){
 checkpoint(true);return true
 }
 return false
}
function saveFacility(){facilitySaved=people.map(a=>({position:a.g.position.clone(),yaw:a.g.rotation.y}))}
function retryFacility(){
 lens=true;enter(facility,'arrival',0,8.3);alarm=0;readExplained=false;facilityRetryUntil=time+1.35
 people.forEach((a,i)=>{a.g.position.set(i%2?1.04:-1.04,0,4-i*1.35);a.g.rotation.y=pi;a.head.y=0;a.body.x=0})
 tell('그 줄에 들어가면 안 된다. 반대편 통로로 빠져나가자.',4)
}


function phaseNarration(id){
 const lines={
 night:['저 빛은… B13R? 같은 자리에서 두 번 확대해 보자.'],
 question:['같은 차는 가까워질수록 커 보였다. 리버의 설명을 수첩 기록과 비교해야겠다.'],
 truth:['안경을 벗자 집도 길도 멀쩡하다. 재난은 안경이 보여 준 영상이었다.'],
 check:['집을 떠나 정거장에 왔다. 부모님을 찾으려면 B13R행 비행선에 타야 한다.'],
 hide:['내 사망 기록이 17년 전이라니. 검문을 통과할 수 없다. 다른 탑승로를 찾아야 해.'],
 puzzle:['안경을 벗으면 안내선이 감추는 것을 볼 수 있다. 승무원의 시선을 조심하자.'],
 cabin:['다섯 번째 줄 왼쪽에 놓인 가죽 가방… 아빠 거다.'],
 arrival:['B13R에 도착했다. 엄마는 여기서 안경을 벗으라고 했다.'],
 outside:['여기는 시설 바깥이다. 뒤에는 내가 나온 통로와 타고 온 비행선이 남아 있다.'],
 roof:['뒤돌아봐도 통로와 비행선이 없다. 작은 틈 하나를 건넜는데, 전혀 다른 공간이다.','엄마의 메모에는 우리 집을 찾으라고 했다. 옥상 끝으로 걸어가 저 너머를 살펴보자.']
 }
 if(lines[id])narrate('phase-'+id,lines[id],['check','hide','arrival','outside','roof'].includes(id))
}


function returnActors(dt){
 if(!stationReturn||stationPursuit)return
 let remaining=0
 const actors=[guard,...passengers],targets=[new V(-1.53,0,8.58),...passengers.map((_,i)=>new V(-4.6,0,11-i*2))]
 actors.forEach((actor,i)=>{
 const d=actor.g.position.distanceTo(targets[i])
 if(d>.16){moveActor(actor,1.35,dt,station,targets[i]);remaining++}
 else {actor.body.x=0;actor.g.rotation.y=i?pi:0}
 })
 if(!remaining)stationReturn=false
}

// Observation records belong to a run. Achievements survive a restart when storage is available.
const badges=[
 ['gravity','떨어지는 이유','사과의 낙하를 끝까지 보고 중력을 기록했다.'],
 ['truck','같은 차, 다른 크기','다가오는 운반차와 거리의 관계를 알아냈다.'],
 ['pass','편도 한 장','식탁에서 내 이름이 적힌 탑승권을 주웠다.'],
 ['sky','두 번째 윤곽','같은 자리에서 B13R을 두 번 관측했다.'],
 ['door','시차','벽에 그려진 문 사이에서 실제 탑승로를 열었다.'],
 ['stowaway','07A','객실 검사를 지나 내 자리에 앉았다.'],
 ['warning','작은 글씨','동기화 구역에서 판단 권한 회수 조항을 읽었다.'],
 ['free','숨을 돌릴 곳','추격을 피해 시설 밖으로 빠져나왔다.'],
 ['hallucination','할루시네이션','운반차의 기록으로 리버의 거짓 설명을 반박했다.',1],
 ['intact','무너지지 않은 집','안경을 벗어 충돌 뒤의 마당을 검증했다.',1],
 ['escape','사각지대','검문대의 추격을 따돌렸다.',1],
 ['duck','신호 없음','몸을 낮춰 붉은 검사광 아래를 지나갔다.',1],
 ['archive','아버지의 서명','가방에서 사망 기록과 연구 일지를 모두 찾았다.',1],
 ['dimension','차원 발견','균열 속에서 다른 공간을 직접 확인했다.',1],
 ['question','최초의 질문','리버의 연결을 끊고 스스로 돌아갈 길을 정했다.',1],
 ['loop','반복되는 귀가','중앙망이 기억하는 가족을 선택했다.',1]
]
const badgeKey='parallax.achievements.v1', earned=new Set(), noticesWaiting=[]
let storedLocally=true,toastEnds=0,badgePage=0
try{
 const saved=JSON.parse(localStorage.getItem(badgeKey)||'[]')
 for(const [id] of badges)if(Array.isArray(saved)&&saved.includes(id))earned.add(id)
}catch{storedLocally=false}
const toast=document.createElement('div'),collection=document.createElement('div')
toast.id='unlock';toast.hidden=true;toast.setAttribute('role','status');hud.append(toast)
collection.id='collection';collection.hidden=true;document.body.append(collection)
function unlock(id){
 const badge=badges.find(row=>row[0]===id)
 if(!badge||earned.has(id))return
 earned.add(id)
 try{localStorage.setItem(badgeKey,JSON.stringify([...earned]))}catch{storedLocally=false}
 noticesWaiting.push(badge)
}
function badgeTick(){
 if(time<toastEnds)return
 toast.hidden=true
 if(!noticesWaiting.length)return
 const [,title,detail,secret]=noticesWaiting.shift()
 toast.className=secret?'secret':''
 toast.innerHTML='<div class="medallion">'+(secret?'◈':'✦')+'</div><div><small>'+(secret?'히든 ':'')+'도전과제 달성　 ·　 J</small><strong>'+title+'</strong><span>'+detail+'</span></div>'
 toast.hidden=false;toastEnds=time+(secret?4.2:3.15)
 sound(secret?'hidden':'unlock')
}
const badgeGoals=['사과가 떨어지는 순간을 관찰하고 G로 기록하기','다가오는 운반차를 확대해 보고 G로 기록하기','집 안에서 B13R행 탑승권 찾기','한자리에서 B13R을 두 번 관측하기','시차를 이용해 진짜 문 찾기','검색광을 지나 07A에 앉기','시설 입구에 적힌 조항 확인하기','추격을 피해 시설 밖으로 나가기']
function renderCollection(){
 const group=badges.filter(row=>!!row[3]===!!badgePage)
 collection.innerHTML='<div class="ledger"><small>PARALLAX　 /　 '+earned.size+' OF '+badges.length+'</small><h2>도전과제</h2><div class="tabs">'+[0,1].map(n=>{
  const list=badges.filter(r=>!!r[3]===!!n)
  return '<span class="'+(n===badgePage?'chosen':'')+'">'+(n?'히든':'일반')+'　'+list.filter(r=>earned.has(r[0])).length+' / '+list.length+'</span>'
 }).join('')+'</div><div class="achievements">'+group.map(([id,title,desc,hidden],index)=>{
 const got=earned.has(id),mask=!got&&hidden
 return '<div class="badge '+(got?'won':'')+(hidden?' secret':'')+'"><div class="medallion">'+(got?hidden?'◈':'✦':'◇')+'</div><div><strong>'+(mask?'미발견':title)+'</strong><span>'+(mask?'아직 밝혀지지 않은 기록':got?desc:badgeGoals[index])+'</span></div></div>'
 }).join('')+'</div><div class="ledgerKeys">← →　일반 / 히든 전환　　 J　닫기　 ·　 '+(storedLocally?'이 브라우저에 저장':'이번 실행 중에만 저장')+'</div></div>'
}
function toggleCollection(){
 const open=collection.hidden
 clear();previousMouse=null
 collection.hidden=!open
 if(open){

  badgePage=Number(!toast.hidden&&toast.classList.contains('secret'))
  renderCollection()
  audioPause()
 }else if(stage!=='done'&&locked&&book.hidden)audioStart(true)
}
function badgeKeydown(code){
 if(code==='KeyJ'&&(locked||stage==='done')){toggleCollection();return true}
 if(collection.hidden)return false
 if(code==='Escape')toggleCollection()
 if(['ArrowRight','ArrowLeft'].includes(code)){badgePage=1-badgePage;renderCollection()}
 if(['ArrowUp','ArrowDown'].includes(code))collection.scrollTop+=code==='ArrowDown'?90:-90
 return true
}

// Short first-person transitions. Movement resumes at a valid standing position.
const eveningSky=gradient('#294561','#a78279','#ffc88a')
let seatedFrom=null,lookBack=null,guardPath=[],closingAt=0,sealed=false,scannerHits=0
const mix=T.MathUtils.lerp
function turnTo(a,b,k){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k}
function cameraPose(){
 return {pos:p.clone(),yaw:cam.rotation.y,pitch:cam.rotation.x}
}
function takeSeat(benchSeat){
 clear();jumpVelocity=jumpY=duck=0
 seatedFrom=cameraPose()
 falling=-1
 if(benchSeat){
  phase('sunset')
  sound('grass')
  narrate('bench',['여기 앉아서 엄마한테 졸랐었지. 나도 반 애들처럼 생체 AI를 이식해 달라고.'],true)
 }else{
  phase('boarding')
  unlock('stowaway')
  narrate('seat',['일곱 번째 줄, 창가. 아빠가 비행선을 탈 때마다 내게 양보해 주던 자리다.'],true)
 }
}
function seatedCamera(){
 const b=stage==='sunset',t=age(),start=seatedFrom
 if(!start)return
 if(stage==='fade'){
  p.set(4.07,1.345,-20.31)
  return
 }
 const sit=smooth((t-(b?.5:1.08))/.78),walk=smooth(t/(b?.89:1.36))
 const exit=b?smooth((t-3.45)/1.22):0
 const eye=b?1.235:1.345
 const target=b?new V(-5.7,eye,3.66):new V(4.07,eye,-20.31)
 p.x=mix(start.pos.x,target.x,walk)
 p.z=mix(start.pos.z,target.z,walk)
 if(!b)p.z-=.48*Math.sin(pi*walk)
 p.y=mix(start.pos.y,1.62,smooth(t/.36))-(1.62-eye)*sit-.069*Math.sin(pi*sit)+sit*.005*Math.sin(3*t)
 if(b)p.lerp(new V(start.pos.x,1.62,start.pos.z),exit)
 const turning=smooth(t/(b?1.33:1.92))
 if(turning<1.0||!start.settled){
  cam.rotation.y=turnTo(start.yaw,b?-1.74:.84,turning)+(b?0:.74*Math.sin(pi*turning))
  cam.rotation.x=mix(start.pitch,b?.043:.068,turning)-.3*Math.sin(pi*turning)
  start.settled=turning>=1
 }
 if(sit>.45&&!start.creak){start.creak=true;sound(b?'bench':'seat')}
 if(b){
  // The last light fades while seated. The night sky opens on the way up.
  world.background=eveningSky;world.backgroundIntensity=1.3-smooth((t-1.8)/2)*1.16
  sun.intensity=3.45*(1-smooth(t/4))+.16
  sun.color.set(0xffffff).lerp(new T.Color(0xff9851),smooth(t/2.1))
  sky.intensity=.76-.47*smooth(t/3.65)
  world.environmentIntensity=.38-.355*smooth(t/4)
  if(t>3.45){
   if(!start.returning)start.returning=cameraPose()
   cam.rotation.y=turnTo(start.returning.yaw,Math.atan2(p.x-orb.position.x,p.z-orb.position.z),exit)
   const toSky=Math.atan2(orb.position.y-p.y,Math.hypot(p.x-orb.position.x,p.z-orb.position.z))
   cam.rotation.x=mix(start.returning.pitch,toSky-.075,exit)
  }
 }else{
  ascent.value=smooth((t-3.18)/2.65)
  if(t>2.28&&!start.buckle){start.buckle=true;sound('belt')}
  if(t>3.18&&!start.depart){start.depart=true;sound('takeoff')}
 }
}
function cameraBusy(){
 return !!lookBack||stage==='sunset'&&(age()<1.34||age()>3.45)||stage==='boarding'&&age()<1.93||stage==='fade'
}
// Find a route once per alarm. Inflated blockers keep the officer clear of the gate,
// the pillar and the movable passengers even if the player started a pursuit earlier.
function routeToLock(){
 const origin=guard.g.position,step=.29
 const path=[],target=new V(6,0,-2.07)
 const obstacles=walls.get(station)
 const free=(x,z)=>x>=-9.2&&x<=9.2&&z>=-2.12&&z<=14.4&&
  !obstacles.some(([u,v,w,d])=>Math.abs(x-u)<w-.04&&Math.abs(z-v)<d-.04)&&
  !passengers.some(a=>Math.hypot(a.g.position.x-x,a.g.position.z-z)<.46)
 const frontier=[{i:0,j:0,v:origin.clone()}],seen=new Set([0])
 let current=frontier[0]
 for(let k=0;k<frontier.length;k++){
  current=frontier[k]
  if(current.v.distanceTo(target)<.37)break
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
   const i=current.i+a,j=current.j+b,key=i*512+j
   if(seen.has(key))continue
   seen.add(key)
   const x=origin.x+i*step,z=origin.z+j*step
   if(free(x,z))frontier.push({i,j,v:new V(x,0,z),prev:current})
  }
 }
 if(current.v.distanceTo(target)>.4)return [target]
 for(let c=current;c.prev;c=c.prev)path.unshift(c.v)
 path.push(target)
 const points=[]
 let from=origin
 for(let i=0;i<path.length;){
  let end=path.length-1
  while(end>i){
   const to=path[end],n=Math.ceil(from.distanceTo(to)/.1)
   let ok=true
   for(let j=1;j<=n;j++)if(!free(mix(from.x,to.x,j/n),mix(from.z,to.z,j/n))){ok=false;break}
   if(ok)break
   end--
  }
  from=path[end];points.push(from);i=end+1
 }
 return points
}
function resetAirlock(){
 lookBack=null;guardPath=[];sealed=false;closingAt=0;scannerHits=0;gasket.visible=false;ascent.value=0
 doors[1].position.y=0;deepLight.visible=true;lockLamp.intensity=0;guard.head.x=0;guard.reach=0
}
function breach(){
 resetAirlock()
 stationPursuit=stationReturn=false
 guardPath=routeToLock()
 phase('corridor');openTime=time
 sound('alarm');sound('gate');unlock('door')
 tell('승무원　 /　 침입자다! 7번 탑승구, 문 닫아! 거기 서!',3.6)
}
function airlock(dt){
 if(sealed){
  tip='07A 창가 좌석으로　 ·　 붉은 검사광은 C로 몸을 낮춰 피하기'
  if(p.z< -9.45)phase('cabin')
  return
 }
 const here=guard.g.position
 guard.head.y=0
 const running=guardPath.length>0
 if(running){
  let stride=dt*4.12*smooth(age()/.61)
  while(guardPath.length&&stride>0){
   const next=guardPath[0],d=here.distanceTo(next)
   guard.g.rotation.y=turnTo(guard.g.rotation.y,Math.atan2(next.x-here.x,next.z-here.z),1-Math.exp(-dt*15))
   if(d<=stride){here.copy(next);stride-=d;guardPath.shift()}
   else{here.lerp(next,stride/d);stride=0}
  }
  guard.body.x=.16
  if(time>caughtTime){sound('run');caughtTime=time+.21}
 }else{
  guard.g.rotation.y=turnTo(guard.g.rotation.y,pi,1-Math.exp(-dt*15))
  guard.body.x=T.MathUtils.damp(guard.body.x,.026,6,dt)
 }
 if(time>nextBeat){sound('heartbeat');nextBeat=time+.5}
 lockLamp.intensity=3+2*Math.sin(time*9)
 const distance=Math.hypot(p.x-here.x,p.z-here.z)
 doors[1].position.y=3.58*smooth(age()/1.1)
 tip=Math.abs(p.x-6)>.68?'열린 문 중앙으로　 ·　 Shift 달리기':'문 안으로 뛰어들기　 ·　 Shift 달리기'
 if(!lookBack){
  if(p.z< -3.65){
   lookBack=cameraPose();lookBack.at=time
   velocity.setScalar(0);jumpY=jumpVelocity=0;zoom=false
  }else if(age()>.97&&(distance<.82||!running)){
   sound('alarm');checkpoint(true);return
  }else return
 }
 const t=time-lookBack.at,turn=smooth(t/1.04)
 tip=''
 if(!guardPath.length&&!closingAt)closingAt=Math.max(time+.48,lookBack.at+1.69)
 const shut=closingAt?time-closingAt:-1
 guard.reach=T.MathUtils.damp(guard.reach,!guardPath.length&&shut<.9?1:0,9,dt)
 if(shut>0&&!lookBack.motor){lookBack.motor=true;gasket.visible=true;sound('shutter')}
 doors[1].position.y*=1-smooth(shut/2.38)
 if(shut>2.36&&!lookBack.latched){lookBack.latched=true;sound('slam');lockLamp.intensity=0}
 const back=smooth((shut-2.69)/.94)
 p.lerpVectors(lookBack.pos,new V(6,1.62,-6.45),smooth(t/.91))
 cam.rotation.y=turnTo(lookBack.yaw,pi,turn)+pi*back
 cam.rotation.x=mix(lookBack.pitch,-.075,turn)+.075*back-.19*Math.sin(pi*clamp((shut-1.1)/1.45))
 if(shut>=2.36)lockLamp.intensity=0
 if(back>=1){
  lookBack=null;sealed=true;guard.reach=0;cam.rotation.set(0,0,0)
  narrate('scan-rule',['붉은 빛이 얼굴을 읽고 생체 AI 등록부와 대조한다. 사망자로 뜨면 바로 들킬 거야.','빛이 올 때 몸을 낮추자. 내 자리는 일곱 번째 줄 왼쪽 창가, 07A다.'],true)
 }
}

function traffic(dt){
 const clock=(time-trafficStart)%18,id=Math.floor((time-trafficStart)/18),onRoad=clock<10.4
 truck.visible=onRoad&&!disaster()&&!night()
 truck.position.z=-29+clock*5.8
 for(const hub of wheelHubs)hub.rotation.x=truck.position.z/.44
 if(trafficId!==id){trafficId=id;watchTraffic=-1;watchSeconds=watchTravel=0}
 if(stage!=='day'||pending||records.some(r=>r[0]==='운반차'))return
 const center=truck.position.clone().add(new V(0,1.6,0)),distance=p.distanceTo(center)
 const watched=onRoad&&zoom&&cam.fov<48&&!lens&&aiming(center,.23)&&p.z>truck.position.z+1&&distance<37
 if(watched){
 if(watchTraffic!==id){watchTraffic=id;watchSeconds=watchTravel=0;watchDistance=distance}
 watchSeconds+=dt;watchTravel=Math.max(watchTravel,watchDistance-distance)
 if(watchSeconds>1.45&&watchTravel>4.8){
 pending='truck';tell('같은 차인데, 다가올수록 커 보인다.',2.6)
 }
 }else{watchTraffic=-1;watchSeconds=watchTravel=0}
}


function yard(dt){
 if(night())skyFrame()
 const hasApple=records.some(a=>a[0]==='사과'),hasTruck=records.some(a=>a[0]==='운반차')
 const a=apple.position,t=truck.position
 if(falling>=0){
 const elapsed=time-falling
 drop(elapsed)
 if(elapsed>1.42&&!hit){hit=true;sound('drop')}
 if(stage==='day'){
 const view=a.clone().project(cam)
 if(!zoom||lens||view.z>1||Math.abs(view.x)>1||Math.abs(view.y)>1.055)missed=true
 }
 if(elapsed>1.82){
 falling=-1
 if(stage==='day'){
 if(missed){drop(0);tell('다시 보자. 조금 물러나 사과와 풀밭을 함께 담아 보자.',3);released=false}
 else pending='apple'
 }
 }
 }
 if(stage==='day'){
 if(pending){tip='G　안경을 써서 리버의 설명 듣기';return}
 if(lens){tip='G　안경을 벗고 관찰하기';return}
 if(falling>=0)return
 if(!hasApple&&aiming(a,.18)&&p.distanceTo(a)<9&&p.z>5.75){
 tip='우클릭 유지　 /　 사과의 낙하'
 if(zoom&&cam.fov<48&&released){falling=time;missed=hit=false;released=false}
 }else if(!hasApple)tip=p.z<5.75?'조금 뒤로 물러나 나무 전체를 바라보자.':'가지 끝의 빨간 사과를 우클릭으로 확대해 보자.'
 else tip=hasTruck?'자유롭게 둘러보자. 벤치에서 밤을 기다릴 수도 있다.':'도로를 지나가는 운반차를 확대해 보자.'
 if(!released&&!pending)tip='우클릭을 놓았다가 다시 확대하기'
 }else if(stage==='walkout'){
 tip='안경을 쓴 채 문 밖으로 걸어가기'
 if(p.z>11.5){
 phase('travel');clear();shade.style.background='#000';shade.style.opacity='0'
 }
 }else if(stage==='travel'){
 shade.style.opacity=String(smooth(age()/1.2))
 tip=age()>1.4?'정거장으로 이동 중':''
 if(age()>4.8)checkpoint()
 }else if(stage==='sunset'){
 if(age()>3.2){shade.style.opacity=String(Math.sin(pi*clamp((age()-3.2)/1.6)));if(age()>4.8){sun.color.set(0xffe1b2);shade.style.opacity=0;firstSight=time;resetSky();phase('night');skyFrame()}}
 }else if(stage==='night'){
 watchSky(dt)
 }else if(stage==='review'){
 tip='G　관측한 행성에 대해 리버에게 묻기'
 }else if(stage==='question'){
 tip='E　수첩에서 이전 관찰과 대조하기'

 }else if(stage==='warning'){
 if(age()>2.6){lens=true;phase('shelter');tell('천체 충돌이 감지되었습니다. 이안, 지금 집 안으로 대피하세요.',7,'shelter')}
 }else if(stage==='shelter'){
 tip='집 안으로 대피하기　 /　 하늘색 안내선'
 if(p.z< -4.95&&p.x> -9.7&&p.x<1.5){
 prompt('집 안에서 눈 감기',()=>{clear();jumpY=jumpVelocity=0;impactPlayed=false;phase('eyes');tell('이안, 눈을 감으세요. 제가 곁에 있습니다.',2.7,'eyes')})
 }
 }else if(stage==='eyes'){
 const t=age(),amount=t<1.5?smooth(t/1.5):t<7?1:1-smooth((t-7)/2.7)
 eyelids.style.setProperty('--closed',String(amount))
 tip=''
 if(t>3.1&&!impactPlayed){impactPlayed=true;refresh();sound('blast');sound('collapse')}
 if(t>9.8){eyelids.style.setProperty('--closed','0');phase('ruin');tell('이안. 충돌이 끝났습니다.',3,'ruin')}
 }else if(stage==='ruin'){
 tip='밖을 살펴보자. G로 안경을 벗을 수 있다.'
 }else if(stage==='truth'){
 shade.style.opacity=0
 tip=ticketHeld?'탑승권이 있다. 마당 입구에서 떠날 수 있다.':'식탁에 남은 것들을 확인해 보자.'
 }
}
function stationPlay(dt){
 decoys.visible=lens
 detector.visible=stage==='cabin'
 returnActors(dt)
 if(time-stationFade<1.8)shade.style.opacity=String(1-smooth((time-stationFade)/1.8))
 else if(!['fade'].includes(stage))shade.style.opacity='0'
 const elapsed=time-guardStart
 guard.head.y=clamp(Math.atan2(p.x+1.53,p.z-8.58)-guard.g.rotation.y,-1.19,1.19)
 
 if(stage==='cabin')cabinSweep()
 if(stage==='check'){
 tip=time-failedAt<3?'':'검문대 앞 승무원에게 다가가기'
 if(p.z<10.5&&Math.abs(p.x)<2.2){phase('stare');tell('…',2)}
 }else if(stage==='stare'&&age()>=2.1){phase('verdict');tell('고객님은 17년 전에 사망하셨는데요.',3.7)}
 else if(stage==='verdict'&&age()>3.8){sound('gate');phase('hide');guardStart=time}
 passengers.forEach((a,i)=>a.head.y=-1.25*smooth((elapsed-i*.42-1.2)/.58))
 if(stage==='hide'||stage==='puzzle'){
 gate.rotation.z=Math.min(0,gate.rotation.z+dt*5)
 const angle=1.25+1.72*Math.sin((time-guardStart)*.64)
 if(!stationPursuit&&!stationReturn)guard.g.rotation.y=angle
 guard.head.y=0
 const dx=p.x+1.53,dz=p.z-8.58
 const behind=dx>4.5&&Math.abs(8.58+dz*4.5/dx-9.05)<.96
 const watched=!behind&&Math.cos(angle-Math.atan2(dx,dz))>.87&&Math.hypot(dx,dz)<10
 if(stationChase(dt,watched&&!obscured()))return
 if(stage==='hide'){
 tip='오른쪽 기둥 뒤로 물러나기'
 if(p.x>3.73&&p.z>7.9&&p.z<11.4){music();phase('puzzle');tell('안내선이 벽에서 끊긴다.')}
 }else{
 tip=watched?'승무원이 이쪽을 보고 있다.':lens?'안내선을 따라가다가 시선을 피해 G':'바닥의 가로선에서 두 문을 정면으로 본 뒤 A / D'
 if(!lens&&p.z<4.7&&p.z>1.55&&Math.abs(p.x-4)<.3)seenSide=true
 if(seenSide&&!lens&&Math.abs(p.x-4)>.65)tip='두 불빛 중 어느 쪽이 복도 안쪽에 있었지?'
 if(!lens&&p.z< - .14&&Math.abs(p.x-2)<1.15)prompt('문 열기',()=>tell('손잡이가 벽에 그려져 있다.'))
 if(!lens&&p.z< -.14&&Math.abs(p.x-6)<1.2)prompt('문 열기',()=>{
 breach()
 })
 }
 }
 if(['check','stare'].includes(stage)&&stationChase(dt,!lens))return
 if(['corridor','cabin','boarding','fade'].includes(stage)){
 stationPursuit=false

 deepLight.visible=false;guide.visible=facade.visible=false
 if(stage==='corridor'){
 airlock(dt)
 }else if(stage==='cabin'){
 if(!tip)tip='07열로 이동　 /　 검색광이 오면 C를 누른 채 걷기'
 if(!tip.startsWith('붉은')&&!records.some(entry=>entry[0]==='연구 일지')&&close(5.15,-16.65,2.2)){
 const first=!records.some(entry=>entry[0]==='사망 기록')
 prompt(first?'가죽 가방의 이름표 확인':'가방 안쪽의 연구 일지 펼치기',()=>{
 const entry=first?['사망 기록','탑승 거부 때 본 이름과 생년월일이다. 사망 신고서 아래에 아버지의 서명이 있다.','신고일은 17년 전입니다.']:['연구 일지','부적합은 병이 아니다. 중앙망의 판단을 거부할 아이들이 선별됐다. 부모님은 나를 숨기려고 기록을 바꿨다.','보호 명령과 중앙망 보존 명령이 함께 등록되어 있습니다.']
 records.push(entry);if(!first)unlock('archive');sound('paper');selected=entries().findIndex(item=>item.value===entry);setBook(true)
 })
 }
 if(p.z< -19.1&&p.z> -21.3&&Math.abs(p.x-6)<.7)prompt('07A에 앉아 B13R로 출발하기',()=>{takeSeat(false)})
 }else if(stage==='boarding'){
 if(age()>3&&!lens){lens=true;refresh();tell('B13R행입니다. 안전띠를 매 주세요.',2.2,'belt')}
 if(age()>5.4)phase('fade')
 }else{
 shade.style.opacity=String(clamp(age()))
 if(age()>3.8){lens=true;enter(facility,'arrival',0,8.3);tell('B13R에 도착했습니다. 다른 승객을 따라가세요.',3.6,'arrival');sound('gate')}
 }
 }
}
function arrival(dt){
 if(stage==='arrival'){
 shade.style.opacity=String(clamp(1-age()))
 tip='“거기 도착하면 안경을 벗고 우리 집을 찾아.”'
 }else shade.style.opacity=0
 if(outsideNow()){
 const d=Math.hypot(p.x-gx,p.z-gz)
 tip=d>4?(age()>30?'붉은 통로를 등지고 오른쪽 먼 가장자리로.':age()>13?'땅 끝에서 갈라진 틈을 찾아보자.':''):''
 const aim=aiming(new V(gx,0,gz),.33)
 if(d<3.8)tip='우클릭으로 발밑의 틈 들여다보기'
 if(d<2.7&&aim&&zoom){inspect+=dt;if(inspect>.32){unlock('dimension');prompt('균열 너머로 건너기',()=>{
 lens=false;enter(roof,'roof',0,8);shade.style.background='#050916';shade.style.opacity=1
 })}}
 else inspect=0
 return
 }
 if(stage==='read'){
 tip=lens?'G　표지판 확인':''
 if(!lens&&aiming(new V(0,3.6,-6.6),.48)&&p.z<5.75){
 alarm+=dt*(zoom?1.35:1)
 if(alarm>1.2&&!readExplained){
 readExplained=true;unlock('warning')
 narrate('sign-danger',[
 '“기억 보존 완료 후 개별 판단 권한 회수”… 대피소가 아니야.',
 '기억만 남겨 두고, 스스로 생각하고 선택하는 능력을 빼앗겠다는 거다.',
 '저 줄에 들어가면 나도 나를 잃는다. 반대편 통로로 도망쳐야 해.'
 ],true)
 }
 }
 else if(!lens)tip='입구 위 표지판을 가까이서 보자.'
 if(alarm>8.8&&awaitingPage('sign-danger'))tip='Q　표지판에 대한 생각을 끝까지 읽기'
 if(alarm>8.8&&!awaitingPage('sign-danger')){phase('turn');tell('잠시만… 이곳은…',2.8)}
 }
 if(stage==='turn'&&age()>4.8){
 phase('escape');lens=false;refresh();tell('이안, 안경을 다시 쓰세요.',3.1,'glasses')
 }
 const walk=time>npcStep
 if(walk)npcStep=time+(stage==='escape'?.28:.52)
 people.forEach(({g,head},i)=>{
 const stop=stage==='turn'?age()-i*.42:stage==='escape'?6:-1
 if(stop<0&&g.position.z> -3.1-i*.74){
 g.position.z-=dt*.51
 if(walk&&i<3)sound('tile')
 }
 if(stop>=0&&stage!=='escape'){const target=Math.atan2(p.x-g.position.x,p.z-g.position.z);head.y=((i%2?1:-1)*pi+target)*smooth(stop/1.17)}
 })
 if(stage==='escape'){
 if(!facilitySaved)saveFacility()
 let closest=Infinity
 people.forEach((actor,i)=>{
 if(age()>1.2+i*.27)closest=Math.min(closest,moveActor(actor,2.6+i*.055,dt,facility))
 })
 if(closest<.62){sound('alarm');retryFacility();return}
 tip=lens?'G　붉은 통로 확인':p.z<8?'뒤돌아 붉은 통로로 달리기':''
 if(walk)sound('tile')
 if(p.z>22.53){lens=false;phase('outside');unlock('free');until=0;music(true)}
 }
}
// On the home island the same recording is available at the end of either bridge.
let messageStarted=false,heardMother=false,closingFade=-1,chosenMemory=false
function playMessage(){
 messageStarted=true
 sound('belt')
 const found=records.some(entry=>entry[0]==='연구 일지')
 narrate('mother',[
  '엄마|이안아. 학교에서 돌아와서 울던 날 기억나? 너도 친구들처럼 이식받고 싶다고.',
  '엄마|네가 태어난 날, 아빠랑 네 사망 신고를 했어. 그래야 이식 명단에서 네 이름이 빠지니까.',
  '엄마|이 녹음을 들을 때쯤이면 엄마도 네 목소리를 기억은 해도, 내 맘대로 대답할 수 없을 거야.',
  '엄마|넌 내일 뭘 하고 싶니? 엄마한테 대답 안 해도 돼. 천천히 생각해 봐.',
  found?'가방 속 신고서에 있던 아빠 서명… 날 살리려고 그랬구나.':'그래서 열일곱 해 전에 죽은 사람이 나였구나. 그래야 내가 살아남으니까.'
 ],true)
}
function finishChoice(trust){
 clear();jumpVelocity=jumpY=0
 chosenMemory=trust;closingFade=-1
 phase('closing')
 unlock(trust?'loop':'question')
 const lines=trust?[
  '엄마|다녀왔니, 이안? 오늘 학교는 어땠어?',
  '엄마, 그날 내가 이식받게 해 달라고 했을 때… 엄마도 울었어?',
  '엄마|다녀왔니, 이안? 오늘 학교는 어땠어?',
  '다음에 무슨 말을 할지 알면서도, 나는 한 번 더 현관을 열었다.'
 ]:[
  '리버, 내일은 뭘 하면 좋을까?',
  '…아니, 대답하지 마. 이건 내가 생각해 볼게.',
  '리버의 목소리가 멎자, 부엌 시계 소리가 들렸다.',
  records.some(r=>r[0]==='사과')?'내일은 사과 씨를 심어 봐야지. 싹이 트려면 며칠이나 걸릴까?':'내일은 해가 뜨면 마당에 의자를 내놓고, 천천히 아침을 먹어야지.'
 ]
 narrate('answer',lines,true)
 $('#end').innerHTML='<small>시 차　 /　 '+(trust?'기억 보존 완료':'중앙망 연결 종료')+'</small><h1 style="font-size:6vw">'+(trust?'반복되는 귀가':'최초의 질문')+'</h1><p>'+(trust?'“다녀왔니, 이안? 오늘 학교는 어땠어?”':'수첩의 다음 장에는 내 글씨만 남았다.')+'</p><span></span>'
}
function lastScene(dt){
 world.fog.near=25;world.fog.far=137
 diode.visible=!messageStarted||!heardMother&&Math.cos(time*9)>0
 projection.visible=lens;pathWorld.visible=!lens
 shade.style.opacity=String(1-smooth(age()/1.2))
 if(stage==='closing'){
  if(!storyCurrent&&!storyQueue.length&&closingFade<0)closingFade=time
  if(closingFade<0)return
  shade.style.opacity=String(smooth((time-closingFade)/2.3))
  if(time>closingFade+2.4){
   stage='done';hud.hidden=true;$('#end').hidden=false
   $('#end span').textContent='J　도전과제　'+earned.size+' / '+badges.length+'　　 R　처음으로'
   document.exitPointerLock?.();audioPause()
  }
  return
 }
 if(p.z> -2){tip='옥상 끝으로 걸어가 집을 찾자';return}
 if(!showHouse){
  showHouse=true
  narrate('home-found',[
   '저 불빛… 엄마가 저녁마다 켜 두던 부엌 등이야.',
   '중앙망|인류 통합 완료. 모든 이식자의 기억과 판단이 하나로 통합되었습니다.',
   '친구들도, 엄마 아빠도… 이제 누구한테 물어봐도 한 목소리로 대답하겠구나.',
   '이식받지 않고 살아남은 사람은 나 하나뿐이야.'
  ],true)
 }
 if(p.z<=-46.5){
  if(!messageStarted){
   if(storyQueue.length||storyCurrent){tip='Q로 이야기를 읽은 뒤 현관 앞 녹음기 확인';return}
   prompt('엄마가 남긴 녹음 듣기',playMessage)
   return
  }
  if(!heardMother){
   if(storyQueue.length||storyCurrent){tip='엄마의 녹음　 ·　 G로 안경 속 가족과 빈 마당 비교';return}
   heardMother=true
   sound('belt')
  }
  if(lens)prompt('가족의 기억 속에 머물기　 ·　 G 안경 벗기',()=>finishChoice(true))
  else prompt('리버와 연결을 끊고 내 삶을 시작하기　 ·　 G 안경 쓰기',()=>finishChoice(false))
  return
 }
 if(lens){
  tip=p.z< -41?'현관으로 다가가기':'리버의 다리로 직진　 ·　 G로 안경 벗기'
 }else{
  tip=p.z< -41?'현관으로 다가가기':p.z> -6?'오른쪽 나무다리로 건너기　 ·　 G 리버의 길 보기':'나무다리를 따라 집 앞으로　 ·　 G 두 길 비교'
 }
}

function update(dt){
 time+=dt;wind.value=time;
 if(heldUntil&&time>heldUntil){$('#held-ticket')?.remove();heldUntil=0}tip='';action=null;move(dt)
 cam.updateMatrixWorld()
 if(scene===garden){traffic(dt);yard(dt);yardItems()}
 else if(scene===station)stationPlay(dt)
 else if(scene===facility)arrival(dt)
 else lastScene(dt)
 animateCast(dt,time,cam,lens,stage==='verdict'||stage==='corridor'&&age()<3)
 storyTick();badgeTick()
 if(time<facilityRetryUntil)shade.style.opacity=String(1-clamp((time-(facilityRetryUntil-1.35))/1.35))
 const zone=stage==='closing'&&!chosenMemory&&age()>8.5?'kitchen':scene===garden?(p.z< -4.7?'kitchen':night()?'night':disaster()&&lens?'quiet':'day'):scene===station?(p.z<-4?'cabin':'terminal'):scene===roof||outsideNow()?'void':'industrial'
 const road=scene===garden&&truck.visible?truck.position:null
 const pan=road?((road.x-p.x)*Math.cos(cam.rotation.y)-(road.z-p.z)*Math.sin(cam.rotation.y))/p.distanceTo(road):0
 surroundings(time,zone,road?p.distanceTo(road):Infinity,clamp(pan,-1,1),stage==='cabin'&&detector.visible?Math.abs(detector.position.z-p.z):Infinity)
 ambience(time,zone==='industrial'||zone==='cabin',lens&&(zone==='terminal'||stage==='arrival'))
 const caption=$('#caption')
 const text=time<until&&(!river||lens||stage==='escape')?(river?'리버　/　':'')+words:''
 if(caption.textContent!==text)caption.textContent=text
 caption.classList.toggle('ai-line',river);caption.classList.toggle('alert-line',!river&&words.startsWith('승무원'))
 if($('#hint').textContent!==tip)$('#hint').textContent=tip
}
enter(garden,'day',0,7.8)
cam.rotation.x=.075
let last=0,lastWidth=0,lastHeight=0,shadowAt=0,cost=0,frames=0,pausedFrame=false
r.setAnimationLoop(ms=>{
 
 if(!active()&&pausedFrame&&canvas.width===lastWidth&&canvas.height===lastHeight){
  last=ms
  return
 }
 pausedFrame=!active()
 lastWidth=canvas.width
 lastHeight=canvas.height
 const dt=(ms-last)/1000
 if(active()){
 update(Math.min(.06,dt))
 if(sun.castShadow&&ms-shadowAt>(falling>=0?42:130)){sun.shadow.needsUpdate=true;shadowAt=ms}
 if(dt<.4){cost+=dt;frames++}
 if(frames>=90){
 const old=r.getPixelRatio()
 let ratio=old
 if(cost>3.15)ratio=Math.max(.72,old-.17)
 else if(cost<1.62)ratio=Math.min(devicePixelRatio,1.8,old+.08)
 if(Math.abs(old-ratio)>.03)r.setPixelRatio(ratio)
 frames=cost=0
 }
 }
 last=ms
 const tremor=stage==='eyes'&&age()>3.1&&age()<6.9?.07*Math.exp(-(age()-3.1)*.7):0
 if(tremor){cam.position.x+=Math.sin(time*53)*tremor;cam.position.y+=Math.cos(time*39)*tremor}
 draw()
 if(tremor){cam.position.x-=Math.sin(time*53)*tremor;cam.position.y-=Math.cos(time*39)*tremor}
})

