import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'

const urls=import.meta.glob('./art/*.glb',{eager:true,query:'?url',import:'default'})
const loader=new GLTFLoader()
const actors=[]
const up=new T.Vector3(0,1,0)
const right=new T.Vector3(1,0,0)
const models=[]
const damp=T.MathUtils.damp
export async function loadCast(){
 const names=['kenji_formal','sophia_formal','ryan_smart','mei_casual','marcus_formal','hannah_casual']
 await Promise.all(names.map(async(name,i)=>{
  const bytes=await fetch(urls['./art/'+name+'.glb']).then(r=>r.arrayBuffer())
  const {scene,animations}=await loader.parseAsync(bytes,'')
  const walk=animations.find(a=>a.name==='Walk')
  const hips=walk.tracks.find(t=>t.name.endsWith('Hips.position'))
  const v=hips.values,end=v.length-3
  const lateral=v[0],startZ=v[2]
  const stride=Math.abs(v[end+2]-v[2])
  for(let k=0;k<=end;k+=3){
   v[k]-=(1-k/end)*lateral+k/end*v[end]
   v[k+2]-=startZ+(v[end+2]-startZ)*k/end
  }
  const idle=animations.find(a=>a.name==='Idle')
  if(!scene.getObjectByName('Body')?.isSkinnedMesh||!idle||!stride)throw Error(name)
  models[i]={scene,idle,walk,stride}
 }))
}
// Apply a rotation in model space, independent of how the artist oriented the bone.
const basis=new T.Quaternion(),delta=new T.Quaternion()
function bend(bone,axis,angle){
 bone.parent.getWorldQuaternion(basis)
 delta.setFromAxisAngle(axis,angle).multiply(basis).premultiply(basis.invert())
 bone.quaternion.premultiply(delta)
}
function aimBone(joint,child,direction){
 const current=child.getWorldPosition(new T.Vector3()).sub(joint.getWorldPosition(new T.Vector3())).normalize()
 joint.parent.getWorldQuaternion(basis)
 delta.setFromUnitVectors(current,direction.normalize()).multiply(basis).premultiply(basis.invert())
 joint.quaternion.premultiply(delta)
}
export function makeActor(g,index,seated,officer){
 const source=models[officer?0:1+index%(models.length-1)]
 const avatar=clone(source.scene)
 g.add(avatar)
 const mixer=new T.AnimationMixer(avatar)
 const idle=mixer.clipAction(source.idle).play()
 idle.time=source.idle.duration*(actors.length*.618%1)
 const walk=mixer.clipAction(source.walk).setEffectiveWeight(0).play()
 const bones={}
 avatar.traverse(part=>{
  if(part.isBone)bones[part.name.replace('mixamorig','')]=part
  if(!part.isSkinnedMesh)return
  part.castShadow=part.receiveShadow=true
  part.boundingSphere=new T.Sphere(new T.Vector3(0,.9,0),1.37)
  part.frustumCulled=true
  const m=part.material=part.material.clone()
  if(part.name==='Hair'){
   m.alphaTest=.36;m.depthWrite=true;m.transparent=false
  }
  if(part.name==='Body'||part.name.startsWith('Skin')){
   m.roughness=.94;m.metalness=0;m.envMapIntensity=.64
   m.normalScale?.setScalar(.63)
   if(m.roughnessMap)m.roughnessMap=null
  }
  if(part.name.startsWith('Outfit')){
   m.color.set(officer?0x9bbae2:[0xe8dccc,0x97aecd,0xc4dace,0xe8bba7,0xbdaac6,0xffffff][actors.length%6])
   m.roughness=.9
  }
 })
 mixer.update(0)
 const pose={g,avatar,bones,mixer,idle,walk,officer,seated,stride:source.stride,
  head:new T.Euler(),body:new T.Euler(),face:avatar.getObjectByName('Body'),
  previous:g.position.clone(),speed:0,yaw:0,blink:1+actors.length*.431%4,offset:actors.length*1.33}
 if(seated){
  // Hold the seated lower body in a fixed pose while the neck and torso idle.
  const poseMixer=new T.AnimationMixer(avatar)
  const clip=source.idle.clone()
  clip.tracks=clip.tracks.filter(track=>!/Hips|Leg|Foot|Toe|Arm|Shoulder/.test(track.name))
  poseMixer.clipAction(clip).play().time=idle.time
  pose.mixer=poseMixer
  bones.Hips.position.set(0,.65,0)
  const orient=(joint,child,x,y,z)=>aimBone(bones[joint],bones[child],new T.Vector3(x,y,z).applyQuaternion(g.quaternion))
  for(const side of ['Left','Right']){
   orient(side+'UpLeg',side+'Leg',0,-.26,1)
   orient(side+'Leg',side+'Foot',0,-1,.15)
   orient(side+'Foot',side+'ToeBase',0,-.48,1)
   orient(side+'Arm',side+'ForeArm',0,-1,.2)
   orient(side+'ForeArm',side+'Hand',0,-.52,1)
  }
 }
 pose.animated=['Neck','Head','Spine2','RightArm','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftForeArm','RightForeArm'].map(key=>[bones[key],bones[key].quaternion.clone()])
 actors.push(pose)
 return pose
}
function expression(face,key,value){
 const id=face.morphTargetDictionary?.[key]
 if(id!==undefined)face.morphTargetInfluences[id]=value
}
const forwardAxis=new T.Vector3()
const toe=new T.Vector3(),ankle=new T.Vector3()
function plantFeet(actor,run){
 const {avatar,bones,g}=actor
 avatar.position.setScalar(0)
 let minimum=Infinity
 for(const side of ['Left','Right']){
  bones[side+'ToeBase'].getWorldPosition(toe)
  bones[side+'Foot'].getWorldPosition(ankle)
  minimum=Math.min(minimum,toe.y-.012,ankle.y-.092)
 }
 avatar.position.y=T.MathUtils.clamp(g.getWorldPosition(toe).y-minimum,-.06,.065)
 if(actor.speed<.15){actor.anchor=null;return}
 const phase=actor.walk.time/actor.walk.getClip().duration
 const foot=phase>.25&&phase<.75?'Right':'Left'
 const contact=Math.abs(Math.sin(phase*2*Math.PI))
 const bone=bones[foot+'ToeBase']
 bone.getWorldPosition(toe)
 if(foot!==actor.foot||!actor.anchor||contact>.91-run*.13){
  actor.foot=foot;actor.anchor=toe.clone()
  return
 }
 const correction=ankle.copy(actor.anchor).sub(toe)
 correction.y=0
 correction.clampLength(0,.074).applyQuaternion(basis.copy(g.quaternion).invert())
 avatar.position.addScaledVector(correction,1-T.MathUtils.smoothstep(contact,.63,.97))
}

export function animateCast(dt,time,camera,lens,talking){
 for(const a of actors){
  const {g,avatar,bones,mixer,walk,idle,face}=a
  let parent=g
  while(parent&&parent.visible)parent=parent.parent
  const dist=camera.position.distanceTo(g.getWorldPosition(forwardAxis))
  const moved=a.previous.distanceTo(g.position)
  a.previous.copy(g.position)
  if(parent)continue
  avatar.visible=dist<78&&(!a.seated||camera.position.z<1)
  if(!avatar.visible)continue
  a.elapsed=(a.elapsed||0)+dt
  if(a.seated&&a.elapsed<(dist>8?.12:.033))continue
  const elapsed=a.elapsed
  a.elapsed=0
  const speed=moved>.45?0:moved/Math.max(.001,dt)
  a.speed=damp(a.speed,speed,16,dt)
  const run=T.MathUtils.smoothstep(a.speed,1.72,3.5)
  if(!a.seated){
   const weight=T.MathUtils.smoothstep(a.speed,.04,.48)
   walk.setEffectiveWeight(weight);idle.setEffectiveWeight(1-weight)
   walk.timeScale=a.speed*walk.getClip().duration/(a.stride*(1+run*.69))
  }
  for(const [bone,q] of a.animated)bone.quaternion.copy(q)
  mixer.update(elapsed)
  for(const [bone,q] of a.animated)q.copy(bone.quaternion)
  a.yaw=damp(a.yaw,T.MathUtils.clamp(a.head.y,-1.24,1.24),8,dt)
  bend(bones.Neck,up,a.yaw*.35)
  bend(bones.Head,up,a.yaw*.65)
  forwardAxis.copy(right).applyQuaternion(g.quaternion)
  bend(bones.Head,forwardAxis,a.head.x+.014*Math.sin(time*1.75+a.offset))
  bend(bones.Spine2,forwardAxis,.011*Math.sin(time*2+a.offset)+a.body.x)
  if(run>.01){
   const phase=walk.time/walk.getClip().duration*Math.PI*2
   const swing=Math.sin(phase)*run
   for(const side of ['Left','Right']){
    const sign=side==='Left'?1:-1
    bend(bones[side+'UpLeg'],forwardAxis,sign*swing*.28-.16*run)
    bend(bones[side+'Leg'],forwardAxis,.64*run*Math.max(0,-sign*Math.cos(phase+.54)))
    bend(bones[side+'ForeArm'],forwardAxis,-run*.83)
   }
  }
  if(a.officer&&a.reach>.001){
   // Reach for the closing hatch, blending out of the running pose.
   function reach(joint,child,x,y,z){
    const old=bones[joint].quaternion.clone()
    const target=forwardAxis.set(x,y,z).applyQuaternion(g.quaternion)
    aimBone(bones[joint],bones[child],target)
    bones[joint].quaternion.slerp(old,1-a.reach)
   }
   reach('RightArm','RightForeArm',-.16,-.2,1)
   reach('RightForeArm','RightHand',.05,.68,1)
  }
  if(!a.seated&&dist<18)plantFeet(a,run)
  a.blink-=elapsed
  if(a.blink<-.17)a.blink=2.7+1.4*Math.abs(Math.sin(time+a.offset))
  for(const side of ['Left','Right']){
   expression(face,'eyeBlink'+side,Math.max(0,1-Math.abs(a.blink+.075)/.075))
   expression(face,'mouthSmile'+side,lens?(a.officer?.21:.32):0)
   expression(face,'browDown'+side,a.officer?Math.max(run*.6,(a.reach||0)*.81):run*.6)
  }
  expression(face,'jawOpen',a.officer&&talking?.17*Math.abs(Math.sin(time*13)):0)
 }
}
