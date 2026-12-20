import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

const maps=import.meta.glob('./art/*.{jpg,hdr}',{eager:true,query:'?url',import:'default'})
export async function loadSurfaces(renderer){
 const loader=new T.TextureLoader()
 const textures={}
 await Promise.all(Object.entries(maps).map(async ([path,url])=>{
  const key=path.split('/').pop().split('.')[0]
  if(key==='sky'){
   const buffer=await fetch(url).then(r=>r.arrayBuffer())
   const hdr=new HDRLoader().parse(buffer)
   const sky=new T.DataTexture(hdr.data,hdr.width,hdr.height,T.RGBAFormat,hdr.type)
   sky.mapping=T.EquirectangularReflectionMapping
   sky.minFilter=sky.magFilter=T.LinearFilter
   sky.flipY=true;sky.needsUpdate=true
   textures.sky=sky
   return
  }
  const tex=await loader.loadAsync(url)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  if(key.endsWith('Diffuse'))tex.colorSpace=T.SRGBColorSpace
  textures[key]=tex
 }))
 function surface(id,x,y,color,normal=.7){
  const sample=suffix=>{
   const tex=textures[id+suffix].clone()
   tex.repeat.set(x,y)
   return tex
  }
  const arm=sample('arm')
  return new T.MeshStandardMaterial({map:sample('Diffuse'),normalMap:sample('nor_gl'),
   normalScale:new T.Vector2(normal,normal),roughnessMap:arm,aoMap:arm,aoMapIntensity:.83,color})
 }
 return {surface,sky:textures.sky}
}
// Depth-based, short-radius obscurance. Reject depth discontinuities to avoid dark sky halos.
export function createView(r,scene,camera){
 const depth=new T.DepthTexture(1,1,T.UnsignedIntType)
 const target=new T.WebGLRenderTarget(1,1,{type:r.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,depthTexture:depth,samples:Math.min(4,r.capabilities.maxSamples)})
 const size=new T.Vector2()
 const material=new T.ShaderMaterial({
  uniforms:{beauty:{value:target.texture},depthMap:{value:depth},pixel:{value:new T.Vector2()},clip:{value:new T.Vector2(camera.near,camera.far)},focal:{value:1}},
  depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 uvScreen;void main(){uvScreen=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`
   uniform sampler2D beauty,depthMap;
   uniform vec2 pixel,clip;
   uniform float focal;
   varying vec2 uvScreen;
   float eye(vec2 q){
    float z=texture2D(depthMap,q).r;
    return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
   }
   void main(){
    vec2 q=uvScreen;
    float z=eye(q),occlusion=0.;
    if(z<65.){
     float radius=clamp(.28*focal/z,2.,32.);
     for(int i=0;i<6;i++){
      float a=float(i)*2.39996;
      vec2 offset=pixel*vec2(cos(a),sin(a))*radius*(.24+.14*float(i));
      float left=z-eye(q-offset),right=z-eye(q+offset);
      float x=max(0.,left+right-.004*z);
      occlusion+=smoothstep(.0,.13,x)*(1.-smoothstep(.19,.69,max(abs(left),abs(right))));
     }
    }
    vec3 c=texture2D(beauty,q).rgb*(1.-.073*occlusion);
    c*=1.-.34*dot(q-.5,q-.5);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const quad=new FullScreenQuad(material)
 return ()=>{
  r.getDrawingBufferSize(size)
  target.setSize(size.x,size.y)
  material.uniforms.pixel.value.set(1/size.x,1/size.y)
  material.uniforms.focal.value=camera.projectionMatrix.elements[5]*size.y*.5
  r.setRenderTarget(target)
  r.render(scene,camera)
  r.setRenderTarget(null)
  quad.render(r)
 }
}
