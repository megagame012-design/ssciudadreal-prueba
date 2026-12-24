import * as T from './three.js';
import {MeshoptDecoder as MD} from './meshopt.js';
const $=s=>document.querySelector(s),E=.062,W=(X,Y,z=1.62)=>new T.Vector3((X-70)*E,z,(Y-282.5)*E),mob=matchMedia('(max-width:760px)').matches,cv=$('#c');
const R=new T.WebGLRenderer({canvas:cv,antialias:true,stencil:true,preserveDrawingBuffer:location.hostname=='localhost',powerPreference:'high-performance'});R.setPixelRatio(Math.min(devicePixelRatio,mob?1.75:2));R.toneMapping=T.AgXToneMapping;R.localClippingEnabled=true;
const cam=new T.PerspectiveCamera(66,1,.08,260);cam.rotation.order='YXZ';let yaw=0,pit=0;
const TL=new T.TextureLoader(),AN=Math.min(8,R.capabilities.getMaxAnisotropy()),hechas={};
const tex=(u,rep,srgb=true)=>hechas[u]??=new Promise((ok,no)=>TL.load(u,t=>{t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=AN;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;ok(t)},undefined,no));
const ESC={},curva=v=>Math.pow(v,.8)*1.05; // abre un poco las sombras, igual que en el mapa de luz
async function carga(n,lmMax,exp){
  const [bf,lm]=await Promise.all([fetch(n+'.bin').then(r=>r.arrayBuffer()),tex(n+'_luz.webp')]);lm.flipY=true;lm.channel=1;lm.anisotropy=4;
  const L=new DataView(bf).getUint32(0,true),J=JSON.parse(new TextDecoder().decode(new Uint8Array(bf,4,L))),o=4+L,S=new T.Scene();S.userData={exp,J};
  const A=(C,[i,k])=>new C(bf.slice(o+i,o+i+k*C.BYTES_PER_ELEMENT));
  await Promise.all(J.g.map(async g=>{
    const G=new T.BufferGeometry(),p=A(Int16Array,g.p),P=new Float32Array(p.length);for(let i=0;i<p.length;i++)P[i]=p[i]*.001*g.s;G.setAttribute('position',new T.BufferAttribute(P,3));
    const foto=g.m.startsWith('f_'),M=J.mat[g.m]||[null,[1,1],[1,1,1]],u=A(Float32Array,g.u);if(!foto)for(let i=0;i<u.length;i+=2){u[i]/=M[1][0];u[i+1]/=M[1][1]}G.setAttribute('uv',new T.BufferAttribute(u,2));
    G.setIndex(new T.BufferAttribute(A(g.iw==4?Uint32Array:Uint16Array,g.i),1));
    const m=new T.MeshBasicMaterial({side:T.DoubleSide});
    if(g.v){G.setAttribute('uv1',new T.BufferAttribute(A(Uint16Array,g.v),2,true));m.lightMap=lm;m.lightMapIntensity=Math.PI*lmMax}
    if(foto){const k=g.m.slice(2);m.map=await tex('t/'+k+'.webp');m.alphaTest=.5;m.alphaToCoverage=true;if(g.c){const c=A(Uint8Array,g.c),C=new Float32Array(c.length/4*3);for(let i=0,j=0;i<c.length;i+=4,j+=3)for(let q=0;q<3;q++){const v=(c[i+q]/255)**2*8;C[j+q]=n=='fuera'?curva(v):.22+.8*curva(v)}G.setAttribute('color',new T.BufferAttribute(C,3));m.vertexColors=true}}
    else{m.color.setRGB(...M[2]);if(M[0])m.map=await tex('t/t_'+M[0]+'.jpg',true)}
    const LZ=!foto&&g.c;if(LZ){const c=A(Uint8Array,g.c),C=new Float32Array(c.length/4*3);for(let i=0,j=0;i<c.length;i+=4,j+=3)for(let q=0;q<3;q++)C[j+q]=curva(Math.max((c[i+q]/255)**2*8,n=='dentro'?.45:.2));G.setAttribute('color',new T.BufferAttribute(C,3));m.vertexColors=true}
    if(!g.v&&!foto&&!LZ){const k=A(Int8Array,g.k),C=new Float32Array(k.length/4*3);for(let i=0,j=0;i<k.length;i+=4,j+=3){const s=n=='fuera'?1.5+1.0*k[i+1]/127-.7*k[i]/127:.75+.35*k[i+1]/127;C[j]=s*1.04;C[j+1]=s;C[j+2]=s*.93}
      if(g.m=='luz'){m.color.setRGB(2.6,2.8,3.1)}else if(g.m=='bombilla')m.color.setRGB(5,3.6,1.9);else if(g.m=='globo')m.color.setRGB(1.7,1.7,1.6);else{G.setAttribute('color',new T.BufferAttribute(C,3));m.vertexColors=true}}
    if(g.m=='cristal'){m.transparent=true;m.opacity=.55;m.blending=T.AdditiveBlending;m.depthWrite=false}
    S.add(new T.Mesh(G,m))}));
  ESC[n]=S;return S}
// ---------- interior: mallas comprimidas, texturas en proyección triplanar, luz horneada y reflejos
const luzU={value:1},CH=T.ShaderChunk;
function maderaPiedra(k,M,TX,lm){           // un material por textura
  const [t,sz,c,ru,me,al]=M,m=new T.MeshStandardMaterial({color:new T.Color(...c),roughness:ru,metalness:me,side:T.DoubleSide,envMapIntensity:1}),vg=['nogal','negro_ret','madera','madera_osc'].includes(k);
  if(k=='cristal'){m.transparent=true;m.opacity=.5;m.depthWrite=false;m.metalness=.9;m.roughness=.04;m.color.setRGB(1,1,1)}
  m.onBeforeCompile=h=>{const u=h.uniforms;u.kL=luzU;if(t){u.tC={value:TX[t][0]};u.tH={value:TX[t][1]};u.tS={value:new T.Vector4(1/sz[0],1/sz[1],k=='suelo'||k=='baldosa'?X0[0]:0,k=='suelo'||k=='baldosa'?X0[1]:0)};u.tB={value:al*.011}}if(lm)u.tL={value:lm};
    h.vertexShader=(lm?'attribute vec2 luv;varying vec2 vLu;':'attribute vec3 luz;varying vec3 vLz;')+'varying vec3 vWp,vWn;\n'+h.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
      mat4 mM=modelMatrix;
      #ifdef USE_INSTANCING
      mM=mM*instanceMatrix;
      #endif
      vWp=(mM*vec4(transformed,1.)).xyz;vWn=mat3(mM)*objectNormal;`+(lm?'vLu=luv;':'vLz=luz*luz*8.;'));
    h.fragmentShader=(lm?'uniform sampler2D tL;varying vec2 vLu;':'varying vec3 vLz;')+'uniform float kL;varying vec3 vWp,vWn;'+(t?'uniform sampler2D tC,tH;uniform vec4 tS;uniform float tB;':'')+'float triH=.5;vec3 Lz;\n'+h.fragmentShader
     .replace('#include <map_fragment>',t?`{vec3 a=abs(normalize(vWn)),b=vec3(vWp.x-tS.z,-vWp.z-tS.w,vWp.y);vec2 uX=${vg?'b.zy':'b.yz'}*tS.xy,uY=${vg?'b.zx':'b.xz'}*tS.xy,uZ=b.xy*tS.xy;
      vec3 w=pow(a,vec3(8.));w/=w.x+w.y+w.z;vec3 q=vec3(0.);triH=0.;
      ${mob?`vec2 gx,gy,uu=uZ;gx=dFdx(uZ);gy=dFdy(uZ);if(a.x>a.y&&a.x>a.z){uu=uX;}else if(a.z>a.y){uu=uY;}gx=a.x>a.y&&a.x>a.z?dFdx(uX):a.z>a.y?dFdx(uY):gx;gy=a.x>a.y&&a.x>a.z?dFdy(uX):a.z>a.y?dFdy(uY):gy;q=textureGrad(tC,uu,gx,gy).rgb;triH=textureGrad(tH,uu,gx,gy).r;`
       :`q=texture2D(tC,uX).rgb*w.x+texture2D(tC,uY).rgb*w.z+texture2D(tC,uZ).rgb*w.y;triH=texture2D(tH,uX).r*w.x+texture2D(tH,uY).r*w.z+texture2D(tH,uZ).r*w.y;`}
      diffuseColor.rgb*=q;}`:'')
     .replace('#include <normal_fragment_maps>',`Lz=${lm?'pow(texture2D(tL,vLu).rgb,vec3(2.))*8.':'vLz'};{float Lm=max(max(Lz.r,Lz.g),max(Lz.b,.0001));Lz=mix(Lz,vec3(Lm),.38)*(min(pow(Lm,.50)*1.18+.03,2.1))/Lm;Lz*=kL;}`+(t?`{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),n0=normal;vec2 dh=vec2(dFdx(triH),dFdy(triH))*tB;vec3 r1=cross(sy,normal),r2=cross(normal,sx);float d=dot(sx,r1);vec3 g=sign(d)*(dh.x*r1+dh.y*r2);normal=normalize(abs(d)*normal-g);
      Lz*=clamp(1.+1.5*dot(normal-n0,normalize((viewMatrix*vec4(-.45,.8,.35,0.)).xyz)),.45,1.6)*mix(.86,1.08,triH);}`:''))
     .replace('#include <lights_fragment_maps>',CH.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );','')+`\nirradiance+=Lz*3.14159;radiance*=clamp(dot(Lz,vec3(.45))+.04,0.,${k=='cristal'?'3.':'1.5'});`)};
  if(['cal','piedra','piedra_nervio','suelo','baldosa','baldosa_osc'].includes(k)&&(lm||k[0]!='c'))m.clippingPlanes=k=='cal'?[PL]:null;m.customProgramCacheKey=()=>k+(lm?'L':'')+(mob?'m':'');return m}
let X0=[0,0];
async function baja(u,f){const r=await fetch(u),tot=+r.headers.get('content-length')||1,rd=r.body.getReader(),tr=[];let ya=0;for(;;){const {done,value}=await rd.read();if(done)break;tr.push(value);ya+=value.length;if(tot>1&&f)f(Math.min(1,ya/tot))}const bf=new Uint8Array(ya);let o=0;for(const x of tr){bf.set(x,o);o+=x.length}const L=new DataView(bf.buffer).getUint32(0,true);await MD.ready;return {bf,J:JSON.parse(new TextDecoder().decode(bf.subarray(4,4+L))),b0:4+L}}
function geo(g,bf,b0){const V=new Uint8Array(g.n*16),I=new Uint8Array(g.t*12);MD.decodeVertexBuffer(V,g.n,16,bf.subarray(b0+g.v[0],b0+g.v[0]+g.v[1]));MD.decodeIndexBuffer(I,g.t*3,4,bf.subarray(b0+g.i[0],b0+g.i[0]+g.i[1]));
  const G=new T.BufferGeometry(),b16=new T.InterleavedBuffer(new Uint16Array(V.buffer),8),b8=new T.InterleavedBuffer(new Int8Array(V.buffer),16);G.setAttribute('position',new T.InterleavedBufferAttribute(b16,3,0,true));G.setAttribute('normal',new T.InterleavedBufferAttribute(b8,3,8,true));
  if(g.tp=='fig'){G.setAttribute('uv',new T.InterleavedBufferAttribute(b16,2,6,true));G.setAttribute('lz',new T.InterleavedBufferAttribute(b16,1,3,true))}
  else if(g.tp=='flor'){G.setAttribute('color',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Uint8Array(V.buffer),16),3,12,true));G.setAttribute('lz',new T.InterleavedBufferAttribute(b16,1,3,true))}
  else if(g.l)G.setAttribute('luv',new T.InterleavedBufferAttribute(b16,2,6,true));else G.setAttribute('luz',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Uint8Array(V.buffer),16),3,12,true));
  const id=new Uint32Array(I.buffer);G.setIndex(new T.BufferAttribute(g.n<65536?new Uint16Array(id):id,1));return G}
const DEC='float vq=floor(lz*65535.+.5),tq=mod(vq,32.)/31.,Lq=floor(vq/32.)/2047.;Lq*=Lq*8.;vLz=Lq*vec3(1.,1.-.42*tq,1.-tq);';
// ---------- imágenes y flores: su foto como textura, relieve fino y luz horneada
const RUG={naz:.62,naz_esp:.66,naz_manos:.42,naz_pie:.36,naz_pie2:.36,naz_roca:.30,naz_pot:.34,soledad:.55,forro:.7,coca_ret:.62,coca_port:.85,coca_arco:.85,coca_urna:.38,coca_yacente:.36,coca_la1:.35,coca_la2:.35,perdon:.38,buena:.40,mila:.46,rita:.42,teres:.5,jose:.40,am_pereda:.42,am_rel:.8,am_st1:.7,am_st2:.7,am_nino1:.72,am_nino2:.72,am_b1:.75,am_b2:.75,am_ang1:.6,am_ang2:.6,am_cora:.48,am_virg:.46};
function matImagen(k,t){const w=t?t.image.width:1,m=new T.MeshStandardMaterial({map:t||null,vertexColors:!t,roughness:t?(RUG[k]??.5):.62,metalness:0,side:T.DoubleSide});const tela=['naz','naz_esp','caido'].includes(k);
  m.onBeforeCompile=h=>{h.uniforms.kL=luzU;h.vertexShader='attribute float lz;varying vec3 vLz;\n'+h.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n'+DEC);
    h.fragmentShader='varying vec3 vLz;uniform float kL;float aQ=0.;\n'+h.fragmentShader
    .replace('#include <map_fragment>',t?`#include <map_fragment>
      {float l0=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=max(vec3(0.),mix(vec3(l0),diffuseColor.rgb,1.16));vec3 q=diffuseColor.rgb;aQ=smoothstep(.06,.22,q.r-q.b)*smoothstep(.55,.72,q.g/max(q.r,.001))*(1.-smoothstep(.80,.95,q.g/max(q.r,.001)));}`:'')
    .replace('#include <color_fragment>',t?'#include <color_fragment>':'diffuseColor.rgb*=pow(vColor.rgb,vec3(2.2));')
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.34,aQ*.8);')
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=aQ*'+(['naz','naz_pot','caido','soledad','mayor','coca_ret','mila','naz_esp'].includes(k)?'.45':'.0')+';')
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nvec3 Lz=vLz*((min(pow(max(vLz.r,.0001),.52)*1.14+.05,2.))/max(vLz.r,.0001))*kL;'+(t?`{float hh=pow(dot(texture2D(map,vMapUv).rgb,vec3(.333)),.6);vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),n0=normal;vec2 dh=vec2(dFdx(hh),dFdy(hh))*.006;vec3 r1=cross(sy,normal),r2=cross(normal,sx);float d=dot(sx,r1);vec3 g=sign(d)*(dh.x*r1+dh.y*r2);normal=normalize(abs(d)*normal-g);Lz*=clamp(1.+.9*dot(normal-n0,normalize((viewMatrix*vec4(0.,.9,.0,0.)).xyz)),.6,1.45);}`:'Lz=Lz*1.05+.05*kL;'))
    .replace('#include <lights_fragment_maps>',CH.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );','')+`\nirradiance+=Lz*3.14159;radiance*=clamp(dot(Lz,vec3(.45))+.05,0.,1.4);${tela?'irradiance+=Lz*3.14*.55*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);':''}`)};
  m.customProgramCacheKey=()=>'im'+(t?1:0)+(tela?1:0)+k;return m}
const PTAS={},pend=[];
async function cargaImagenes(S,TX){const {bf,J,b0}=await baja(mob?'imagenes_m.bin':'imagenes.bin'),q=[];
  for(const g of J.g)q.push((async()=>{let m;if(g.tp=='fig'){const t=await tex('i/'+g.m+(mob?'_m':'')+'.webp');t.generateMipmaps=true;m=matImagen(g.m,t)}else if(g.tp=='flor')m=S.userData.mFl??=matImagen('flores',null);else m=S.userData.mat(g.m,0);
    const x=new T.Mesh(geo(g,bf,b0),m);x.position.set(...g.a);x.scale.setScalar(g.e);if(g.m=='cristal')x.renderOrder=3;if(g.piv){const P=PTAS[g.g.slice(4)]??=(()=>{const h=new T.Group;h.position.set(...g.piv);h.userData={gir:g.gir,ab:0,q:0};S.add(h);return h})();P.add(x)}else S.add(x)})());await Promise.all(q)}
async function cargaDentro(){
  const {bf,J,b0}=await baja(mob?'iglesia_m.bin':'iglesia.bin',progreso);X0=J.x0;const S=new T.Scene();S.background=new T.Color(.012,.009,.007);S.userData={J};
  const TX={},ns=[...new Set(Object.values(J.mat).map(m=>m[0]).filter(Boolean))],[lm]=await Promise.all([tex('iglesia_luz.webp',false),...ns.map(async n=>TX[n]=await Promise.all([tex('tx/'+n+'.webp',true),tex('tx/'+n+'_h.webp',true,false)]))]);lm.anisotropy=4;
  // reflejos del propio templo
  const im=await new Promise((k,n)=>{const i=new Image;i.onload=()=>k(i);i.onerror=n;i.src='reflejo.webp'}),c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const D=x.getImageData(0,0,c.width,c.height).data,F=new Float32Array(D.length);for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){const a=((c.height-1-j)*c.width+i)*4,b=(j*c.width+i)*4;for(let q=0;q<3;q++)F[a+q]=(D[b+q]/255)**2*16;F[a+3]=1}
  const eq=new T.DataTexture(F,c.width,c.height,T.RGBAFormat,T.FloatType);eq.mapping=T.EquirectangularReflectionMapping;eq.colorSpace=T.LinearSRGBColorSpace;eq.needsUpdate=true;const pm=new T.PMREMGenerator(R);S.environment=pm.fromEquirectangular(eq).texture;
  const MT={},mat=(k,l)=>MT[k+l]??=k=='llama'?new T.MeshBasicMaterial({color:new T.Color(9,5.2,1.9)}):k=='vidrio'?new T.MeshBasicMaterial({color:new T.Color(2.5,2.8,3.2),side:T.DoubleSide}):maderaPiedra(k,J.mat[k],TX,l?lm:null);
  for(const g of J.g){
    const G=geo(g,bf,b0);const m=mat(g.m,g.l);let q;
    if(g.ins){const P=J.ins[g.ins];q=new T.InstancedMesh(G,m,P.length);const M=new T.Matrix4;P.forEach((p,i)=>{M.makeScale(g.e,g.e,g.e);M.setPosition(p[0]+g.a[0],p[1]+g.a[1],p[2]+g.a[2]);q.setMatrixAt(i,M)});q.frustumCulled=false}
    else{q=new T.Mesh(G,m);q.position.set(...g.a);q.scale.setScalar(g.e);q.updateMatrix()}
    q.matrixAutoUpdate=false;if(g.m=='cristal')q.renderOrder=3;S.add(q)}
  S.userData.mat=mat;await cargaImagenes(S,TX);ESC.dentro=S;return S}
const progreso=f=>{if(esc=='dentro'||pide)aviso('Cargando el interior… '+Math.round(f*100)+' %',1e5)};let pide=false;
const halo=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
const brillo=(S,p,s,c,o)=>{const q=new T.Sprite(new T.SpriteMaterial({map:halo,color:c,opacity:o,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));q.position.copy(p);q.scale.setScalar(s);S.add(q);return q};
let polvo;
function vestirDentro(S){
  for(const [x,y,z,r] of S.userData.J.lamp)brillo(S,new T.Vector3(x,y+(r>.8?.75:.25),z),r*4.4,0xffb060,r>.8?.34:.26);
  const oc=new T.Vector3(.2,10.4,.2);brillo(S,oc,7,0xdfe9ff,.5);
  const d=new T.Vector3(.80,-.58,-.17).normalize(),L=17.5,g=new T.CylinderGeometry(.98,1.12,L,28,1,true),m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:'varying float v;varying vec3 n,e;void main(){v=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}',fragmentShader:'varying float v;varying vec3 n,e;void main(){float f=pow(abs(dot(normalize(n),normalize(e))),2.2);gl_FragColor=vec4(vec3(1.,.9,.72)*f*.13*(.25+.75*v)*smoothstep(0.,.08,v),1.);}'});
  const h=new T.Mesh(g,m);h.position.copy(oc).addScaledVector(d,L/2);h.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),d);S.add(h);
  const n=260,P=new Float32Array(n*3);for(let i=0;i<n;i++){P[i*3]=Math.random()*30;P[i*3+1]=.5+Math.random()*8;P[i*3+2]=-9+Math.random()*18}const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(P,3));polvo=new T.Points(G,new T.PointsMaterial({map:halo,size:.035,color:0xfff0d8,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending}));S.add(polvo)}
function vestirFuera(S){
  S.fog=new T.Fog(0xd6e2ec,60,130);
  const m=new T.Mesh(new T.SphereGeometry(200,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float b(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}void main(){vec3 q=normalize(d);float y=max(q.y,0.);vec3 c=mix(vec3(.80,.87,.92),vec3(.20,.42,.74),pow(y,.55));vec2 u=q.xz/(y+.16)*1.25;float k=smoothstep(.52,.80,b(u))*smoothstep(.02,.22,y);c=mix(c,vec3(.98,.97,.95)*(.86+.18*b(u*2.)),k*.9);gl_FragColor=vec4(c,1.);}'}));
  m.renderOrder=-1;S.add(m)}
// ---------- paradas
const F=(k,t)=>({k,t});
const N3=(x,y,z=1.62)=>new T.Vector3(x,z,-y);
const PAR={fuera:[
 {t:'La torre y el pórtico',x:'Así se veía San Pedro desde la plaza. El pórtico de la Puerta del Sol se quitó en la reforma de los setenta.',f:F('exterior_1','Desde la calle Ruiz Morote, en los años 50'),p:W(170,1010),l:W(235,440,9.5)},
 {t:'Puerta del Sol',x:'Se entraba por debajo del pórtico, donde posaban los pasos antes de salir en procesión.',f:F('perdon2_3','Salida de San Pedro en los años 20'),p:W(238,690),l:W(228,480,2.7),pta:1},
 {t:'Puerta del Perdón',x:'La portada principal, a los pies, con el óculo encima. Por dentro la tapaba el coro.',f:F('iglesia_7','Foto del Patronato Nacional de Turismo, años 30'),p:W(-165,262),l:W(52,286,5.4)},
 {t:'Puerta de la Umbría',x:'La del norte, entre contrafuertes redondos que se añadieron para sujetar los muros.',f:F('iglesia_10','Lámina de un libro de Ángel Dotor'),p:W(228,-85),l:W(224,83,3.4)},
 {t:'La cabecera',x:'El ábside, las capillas y la sacristía vieja, que se derribó en 1959.',f:F('sacristia_3','La demolición, en 1959'),e:'La forma de la sacristía es aproximada.',p:W(880,640,5),l:W(600,380,5)},
 {t:'A vista de pájaro',x:'Arrastra para dar la vuelta a la iglesia. Pellizca o usa la rueda para acercarte.',f:F('iglesia_2','La iglesia y sus jardines, 1940-1950'),aire:1}],
dentro:[
 {t:'La nave desde el pórtico',x:'Tres naves llenas de altares. Hoy casi todo lo que ves aquí ha desaparecido.',f:F('interior','El interior reconstruido, con los bancos nuevos'),p:W(262,408),l:W(480,235,3.6),pta:1},
 {n:1,t:'Capilla del Nazareno',x:'O de San Juan Bautista. La portada y la reja son las de la foto de 1950. Entra, que las hojas están abiertas.',f:F('upm082','La capilla en 1950. Arxiu Mas'),p:W(452,146),l:W(534,142,2.5)},
 {t:'El retablo del Nazareno',x:'Negro y dorado, con la hornacina abierta por detrás. El Nazareno es de Antonio Illanes, de 1942. A un lado, San Blas, de 1946; al otro, Santa Rita, y arriba, Santa Teresita.',f:F('retablo','El retablo hacia 1942'),p:N3(30.25,8.55),l:N3(32.9,8.71,2.72)},
 {t:'Santa Rita y Santa Teresita',x:'Siguen hoy en el retablo. Santa Rita, con la espina en la frente y el crucifijo. Santa Teresita, en lo más alto, con las rosas.',f:F('retablo','El retablo hacia 1942'),e:'Santa Rita sale de una foto actual de la Hermandad. De Santa Teresita solo se ve la mitad de abajo; el resto es de una talla muy parecida (foto de SajoR, Wikimedia Commons, CC BY-SA 2.5, modificada).',p:N3(30.35,8.45,3.0),l:N3(33,8.2,4.12)},
 {id:'escalera',t:'La escalera del camarín',x:'Junto al altar, una puerta baja daba a una escalera estrecha. Por ella se subía a besar el pie del Nazareno.',f:F('capillas_2','La capilla, con la puerta al fondo'),e:'Recreación de cómo pudo ser: no hay fotos de la escalera.',p:N3(33.22,7.32),l:N3(34.6,7.55,1.95)},
 {t:'El camarín',x:'Aquí se arrodillaban para besar el pie derecho del Nazareno. Desapareció con las obras de los años setenta. No consta el año exacto.',f:F('upm082','La capilla en 1950, con luz detrás de la imagen'),e:'Recreación. La ventana de rombos sí se ve en la foto del retablo.',p:N3(34.62,8.55),l:N3(33.36,8.75,2.35)},
 {n:2,t:'Jesús Caído',x:'Obra de Luis Marco Pérez, en el retablo que compró la hermandad en 1953. Se desmontó en 1970.',f:F('caido2_5','En su retablo de 1953'),p:N3(25.4,5.2),l:N3(28.3,5.34,1.98)},
 {n:3,t:'Altar mayor',x:'Retablo de escayola que imitaba mármoles, de Silvestre López Donaire, 1863. El cuadro es una copia del «San Pedro libertado por un ángel» de Antonio de Pereda, que está en el Prado.',f:F('altar_3','El altar después de la guerra'),e:'El cuadro lo hemos identificado comparando las fotos.',p:W(408,287),l:W(625,287.5,4.9)},
 {t:'Las figuras del altar mayor',x:'Arriba, un relieve de San Pedro, que parece la entrega de las llaves. En los nichos, el Sagrado Corazón de Jesús y el Inmaculado Corazón de María. Junto al sagrario, dos ángeles.',f:F('upm092','Ficha 92 de la Escuela de Arquitectura de Madrid'),e:'Las caras y los colores están recreados a partir de fotos antiguas en blanco y negro.',p:N3(29.6,-.3),l:N3(34.5,-.3,5.6)},
 {n:4,t:'La Milagrosa',x:'La hicieron Rausell y Lloréns en 1943, en Valencia. No se sabe dónde acabó.',f:F('milagrosa_2','En su retablo'),e:'Los colores de la imagen son una interpretación.',p:N3(25.7,-4.6),l:N3(28.8,-5.15,2.35)},
 {n:5,t:'Capilla de los Veras',x:'La presidía el Cristo del Perdón y de las Aguas, de Marco Pérez, en su retablo de 1954.',f:F('perdon2_5','El Cristo en el retablo de 1954'),p:N3(30.1,-7.5),l:N3(32.8,-7.57,2.45)},
 {n:6,t:'Capilla de los Coca',x:'La portada del chantre Fernando de Coca, de finales del siglo XV. En el tímpano, su escudo.',f:F('upm083','La portada en 1950. Arxiu Mas'),p:N3(23.9,-8.4),l:N3(23.7,-11.3,2.3)},
 {t:'El sepulcro del chantre',x:'De alabastro, con un paje a los pies y tres leones debajo. El centro del frente es de Antonio Coronado, de 1945.',f:F('capillas_3','El sepulcro antes de 1936'),p:N3(23.9,-14.2),l:N3(23.68,-19,1.65)},
 {t:'El retablo de Loreto',x:'Alabastro del siglo XV, con escenas de la vida de la Virgen. El hueco del centro está vacío a propósito: la Virgen se perdió en 1936 y no hubo otra hasta 1967. En el suelo, las lápidas de los padres del chantre.',f:F('iglesia_13','El retablo en los años 30, con la Virgen perdida'),p:N3(23.9,-14.55),l:N3(27,-15.6,3.05)},
 {n:7,t:'San José',x:'De Santiago Costa, 1942. A los lados, San Antonio de Padua y San Cayetano. El retablo sigue en la iglesia.',f:F('santos_1','El retablo de San José'),p:N3(24.55,7.4),l:N3(24.55,11.2,2.75)},
 {n:8,t:'Perpetuo Socorro',x:'Con San Cosme y San Damián. No tenemos ninguna foto suya.',f:null,e:'Sin fotografía: este retablo es inventado.',p:W(343,186),l:W(343,101,2.5)},
 {n:9,t:'La Soledad',x:'El último retablo de la nave, a los pies. La imagen es de Marco Pérez, de 1946.',f:F('soledad2_6','La Virgen en su retablo'),p:N3(2.35,8.5),l:N3(2.3,11.2,2.1)},
 {n:10,t:'Templete de la Guía',x:'Suelto en mitad de la nave. En 1955 lo ocupaba la Virgen del Mayor Dolor.',f:F('guia_3','El templete y el coro, antes de 1936'),p:N3(12.0,-.2),l:N3(8.5,-.2,3.2)},
 {n:11,t:'El coro',x:'El Cristo de la Buena Muerte lo presidía, delante de la Puerta del Perdón.',f:F('silencio2_2','En su primer altar, presidiendo el coro'),p:N3(3.3,-1.15),l:N3(.25,-.22,2.15)},
 {t:'El púlpito',x:'Desde aquí se predicaba, con el tornavoz encima para que la voz llegara a toda la iglesia.',f:F('naves_2','Lado sur, con la Milagrosa a la izquierda'),p:W(338,262),l:W(412,340,2.9)}]};
const K=(x,y,z,lx,ly,lz,o)=>({p:new T.Vector3(x,z,-y),l:new T.Vector3(lx,lz,-ly),...o}),REC=[
 K(6.2,-45.5,1.7,10.5,-9,9,{c:'La torre y el pórtico',s:2.2,v:3.2}),K(9.3,-27,1.7,9.8,-12.4,4.2,{v:3.4}),K(9.8,-19.5,1.7,9.8,-12.4,2.3,{c:'Puerta del Sol',v:2.4}),K(9.8,-14.9,1.65,9.8,-9,1.7,{s:1.9,a:'calle'}),K(9.8,-12.6,1.62,9.8,-7,1.65),K(9.8,-11.1,1.62,9.8,-6,1.7,{s:1.1,a:'cancel'}),K(9.8,-9,1.62,11,-3,2.8),
 K(10.2,-7,1.62,17,-1,6.2,{c:'La nave desde el pórtico',s:1.6}),K(10.7,-3.4,1.62,22,-.6,8.6),K(11.2,-.7,1.62,32,-.3,6.2),K(16,-.25,1.62,33,-.3,5.2),K(21,-.25,1.62,34.6,-.3,4.9,{c:'Altar mayor',s:2.4}),K(25.2,-.28,1.62,34.6,-.3,5.1),K(28.0,-.3,2.74,34.5,-.3,5.2,{v:.9}),K(29.9,-.3,2.74,34.5,-.3,5.35,{s:3,v:.9}),K(31.0,1.52,2.74,34.45,1.6,4.12,{c:'Las figuras del altar mayor',s:2.8,v:.8}),K(30.2,-.3,2.74,34.45,-.3,4.3,{v:.9}),K(31.0,-2.12,2.74,34.45,-2.2,4.12,{s:2.8,v:.8}),K(29.2,-.3,2.74,34.4,-.3,8.5,{s:2.6,v:.8}),K(27.6,-.5,2.66,31,-4.2,3.2,{v:.9}),
 K(24.6,-1.3,1.62,28.8,-5,2.9),K(25.7,-4.6,1.62,28.8,-5.15,2.35,{c:'La Milagrosa',s:3}),K(26.4,-6.7,1.62,30.5,-7.6,1.9),K(28.7,-7.52,1.62,32.8,-7.57,2.2),K(30.1,-7.52,1.62,32.8,-7.57,2.45,{c:'Capilla de los Veras',s:3}),K(28.5,-7.5,1.62,24,-8.2,1.9),K(26,-7.3,1.62,23.68,-11.3,2.1),
 K(23.9,-8.4,1.62,23.7,-11.3,2.35,{c:'Capilla de los Coca',s:2.6}),K(23.68,-11.6,1.62,23.7,-18,1.7),K(23.9,-14.1,1.62,23.68,-19,1.62,{c:'El sepulcro del chantre',s:3.2}),K(23.85,-14.55,1.62,27,-15.6,3.0,{c:'El retablo de Loreto',s:3.6}),K(23.6,-13.7,1.62,24.6,-16.2,6),K(23.68,-12.3,1.62,23.75,-6,1.9),K(23.9,-9.4,1.62,25,0,2.4),
 K(25.3,-4,1.62,26.8,5,2),K(25.6,1.2,1.62,28.1,5.34,2),K(25.35,5.2,1.62,28.3,5.34,1.96,{c:'Jesús Caído',s:3.2}),K(26.6,7.9,1.62,31,8.7,2.3),K(28.5,8.7,1.62,32.9,8.71,2.6),K(30.25,8.55,1.62,32.9,8.71,2.72,{c:'El retablo del Nazareno',s:3.6}),K(30.35,8.45,3.0,33,8.25,4.05,{c:'Santa Rita y Santa Teresita',s:3.4,v:.7}),
 K(31.45,7.55,1.5,32.95,7.2,.8,{c:'La escalera del camarín',s:1.7,a:'camarin',v:.9}),K(32.4,7.22,1.02,33.7,7.28,1.15,{v:.7}),K(33.2,7.26,1.03,34.6,7.45,1.9,{v:.65}),K(33.85,7.34,2.1,34.95,7.6,2.7,{v:.7}),K(34.55,7.46,3.15,34.9,9.6,3,{v:.7}),K(34.7,8.3,3.25,33.1,8.74,2.85,{c:'El camarín',s:1.8,v:.7}),K(34.25,8.62,2.72,33.36,8.80,2.10,{s:3.6,v:.5}),
 K(34.68,8.15,3.2,34.3,7,2.5,{v:.8}),K(34.42,7.42,3.05,33.3,7.28,1.7,{v:.8}),K(33.7,7.33,1.95,32.5,7.2,1,{v:.8}),K(33.15,7.24,1.04,31.6,7.4,1.1,{v:.8}),K(32.2,7.3,1.1,29.6,8.2,1.6,{v:.9}),K(30.9,8.25,1.6,26.5,8.75,1.9),K(28.3,8.7,1.62,24.6,9.4,2.3),
 K(26,7.5,1.62,24.55,11,2.6),K(24.55,7.4,1.62,24.55,11.2,2.72,{c:'San José',s:3.2}),K(20.4,5.95,1.62,13,6.8,2.4),K(16.9,6.05,1.62,14,9.5,2.5),K(10.6,6.4,1.62,4,10,2.3),K(4,7.9,1.62,2.35,11,2.1),K(2.35,8.5,1.62,2.3,11.2,2.1,{c:'La Soledad',s:3.6}),
 K(6.4,6.6,1.62,10.4,1.5,2.9),K(10.1,4.4,1.62,8.9,-.2,3.2),K(11,1.1,1.62,8.5,-.2,3.2),K(12,-.2,1.62,8.5,-.2,3.22,{c:'Templete de la Guía',s:3}),K(10.8,-2.6,1.62,4,-1.8,2.5),K(8,-2.75,1.62,1,-.6,2.2),K(5.6,-1.5,1.62,.3,-.3,2.15),K(3.3,-1.15,1.62,.25,-.22,2.12,{c:'El coro',s:3.2}),
 K(5.6,-1.5,1.8,14,-1.2,4),K(8.6,-2.9,2.6,24,-.6,5),K(13,-.8,4.6,30,-.3,5.2),K(17.5,-.2,6.4,34,-.3,5.2,{s:4})];
{let y=null,t=0;REC.forEach((k,i)=>{const d=k.l.clone().sub(k.p);let q=Math.atan2(-d.x,-d.z);if(y!=null){q-=2*Math.PI*Math.round((q-y)/(2*Math.PI))}y=q;k.y=q;k.q=Math.atan2(d.y,Math.hypot(d.x,d.z));if(i){const a=REC[i-1],v=k.v||1.25;t+=Math.max(k.p.distanceTo(a.p)/v*((k.s||a.s)?1.25:1),Math.abs(k.y-a.y)/.78,Math.abs(k.q-a.q)/.55,.5)}k.t=t;t+=k.s||0;k.t2=t});
 REC.forEach((k,i)=>{const a=REC[i-1],b=REC[i+1];k.m=new T.Vector3;k.my=k.mq=0;if(a&&b&&!k.s){const h=b.t-a.t2;k.m.copy(b.p).sub(a.p).divideScalar(h);k.my=(b.y-a.y)/h;k.mq=(b.q-a.q)/h}})}
const rec={on:false,t:0,i:-1,fin:REC.at(-1).t2};
function recorre(dt){
  let i=REC.findIndex((k,j)=>rec.t>=k.t&&(j==REC.length-1||rec.t<REC[j+1].t));const k=REC[i],b=REC[i+1];
  if(k.a&&PTAS){const u=k.a;if(u=='calle'&&!ESC.dentro){aviso('Abriendo la iglesia…',1e5);if(rec.t>k.t+.4)dt=0}else{if(u=='calle'&&rec.i!=i)aviso('');abre(u,1)}}
  if(rec.i!=i){rec.i=i;if(k.c){const e=REC.indexOf(k)<4?'fuera':'dentro',q=PAR[e].findIndex(s=>s.t==k.c);if(q>=0){ip=q;ficha()}}}
  rec.t=Math.min(rec.fin,rec.t+dt);if(rec.t<=k.t2||!b){cam.position.copy(k.p);yaw=k.y;pit=k.q}else{const h=b.t-k.t2,u=(rec.t-k.t2)/h,u2=u*u,u3=u2*u,a=2*u3-3*u2+1,c=u3-2*u2+u,d=-2*u3+3*u2,e=u3-u2,H=(p,m,n,q)=>a*p+c*h*m+d*n+e*h*q;cam.position.set(H(k.p.x,k.m.x,b.p.x,b.m.x),H(k.p.y,k.m.y,b.p.y,b.m.y),H(k.p.z,k.m.z,b.p.z,b.m.z));yaw=H(k.y,k.my,b.y,b.my);pit=H(k.q,k.mq,b.q,b.mq)}
  if(mob&&innerHeight>innerWidth)pit-=.05;
  if(rec.i<4&&esc!='fuera')pasaA('fuera');if(cam.position.z<12.45&&rec.i>=3&&esc=='fuera'&&ESC.dentro)pasaA('dentro');
  if(rec.t>=rec.fin)para(true)}
const abre=(n,v)=>{for(const k in PTAS)if(k==n||k.startsWith(n+'_'))PTAS[k].userData.ab=v};
function pasaA(e){esc=e;if(e=='dentro')ip=0;aire=false;vuelo=null;ficha()}
function sigue(){if(rec.t>=rec.fin)rec.t=0;if(rec.t==0){abre('calle',0);abre('cancel',0);abre('camarin',0)}rec.on=true;rec.i=-1;meta=vuelo=null;aire=false;document.body.classList.add('rec');$('#br').textContent='Pausar';preparar('dentro')}
function para(fin){if(!rec.on)return;rec.on=false;document.body.classList.remove('rec');$('#br').textContent=fin?'Repetir recorrido':'Seguir recorrido';aviso(fin?'Fin del recorrido. Ahora puedes moverte por tu cuenta.':'Arrastra para mirar. Pulsa «Seguir recorrido» cuando quieras.',5000)}
let esc='fuera',ip=0,aire=false,vuelo=null,meta=null,orb={a:.9,e:.42,r:58},c0=new T.Vector3(16,5,0);
const PIL=[158,288,398].flatMap(X=>[218,354].map(Y=>[(X-70)*E,(Y-282.5)*E,1.28]));PIL.push([(207-70)*E,(286-282.5)*E,1.95],[(418-70)*E,(337-282.5)*E,.95],[(168-70)*E,(229-282.5)*E,1.45],[(168-70)*E,(343-282.5)*E,1.45]);
const caja=(p,a,b,c,d)=>p.x>a&&p.x<b&&p.z>c&&p.z<d,H=(X,Y)=>[(X-70)*E,(Y-282.5)*E];
const camar=(x,z)=>{const u=x-33.05,v=-z-8.711;if(u<-.45||Math.abs(v)>2)return null;if(u<.1)return v<-1?-.30*(1-Math.abs(u+.15)/.35):null;if(v<-.74)return T.MathUtils.clamp((u-.3)/1.06,0,1)*1.72;return 1.72};
function suelo(p){if(esc!='dentro')return 0;const x=p.x,z=p.z,ca=camar(x,z);if(ca!=null)return Math.max(-.3,ca);const x0=(500.2-70)*E,x1=(531-70)*E;if(z<(238-282.5)*E||z>(338-282.5)*E&&x<x1)return 0;return T.MathUtils.clamp((x-x0)/(x1-x0),0,1)*1.12}
function choca(p){
  if(esc=='dentro'){
    const v_=-p.z-8.711,naz=p.x>28.2&&(p.x<32.75?Math.abs(v_)<1.72&&(p.x>29.6||Math.abs(v_)<.5)&&!(p.x>31.5&&v_>-1.34):p.x<33.15?v_>-1.75&&v_<-1.27:p.x<34.92&&(v_<-.84?v_>-1.72:v_<-.6?p.x>34.42:v_<1.02&&p.x>33.2&&!(p.x<33.98&&Math.abs(v_)<.45))),nave=caja(p,.45,28.35,-10.85,10.85),ver=caja(p,28,31.9,5.75,9.4)&&(p.x>29.6||Math.abs(p.z-7.54)<.7),abs=caja(p,27.6,33.4,-2.9,3.5),coc=caja(p,22.95,24.4,10.6,12.7)||caja(p,20.7,26.0,12.45,18.3)&&!caja(p,20.7,23.4,14.2,17.2),sol=caja(p,8.95,10.65,9.2,12.4);if(naz||coc||sol)return false;if(!nave&&!ver&&!abs)return true;if(caja(p,22.4,26.6,-12,-9.75)||caja(p,.7,3.9,-12,-9.7)||caja(p,27.6,29,-6.7,-4.1)||caja(p,27.2,29,4.2,6.5)||caja(p,18.2,22.4,2.5,3.75)||caja(p,11.3,24.3,-3.15,-.42)||caja(p,11.3,24.3,.92,3.65))return true;
    if(caja(p,-.5,7.6,7.4,12)&&p.z-7.4>(-p.x)*.2)return true;
    if(caja(p,0,6.2,-3.75,-1.75)||caja(p,0,6.2,2.0,4.2)&&!0)return true;
    if(p.x>28.2&&!ver&&(p.z<-2.9||p.z>3.5)&&p.x>28.35)return true;
    
    for(const [x,z,r] of PIL)if((p.x-x)**2+(p.z-z)**2<r*r)return true;return false}
  if(p.x*p.x+p.z*p.z>66*66)return true;
  const por=caja(p,7.3,12.2,12.2,17.2);if(por)return !(Math.abs(p.x-9.8)<1.1&&p.z>12.9);
  return caja(p,-1.8,30.6,-13.1,13.1)||caja(p,-.9,7.9,8,15.6)||caja(p,18.3,27.8,12,20)||caja(p,26.4,39.2,-13,18.4)||caja(p,-4.4,-1,-5.8,-3.4)||caja(p,-4.4,-1,4.2,6.6)}
const anda=(p,dx,dz)=>{const q=p.clone();if(choca(p)){q.x+=dx;q.z+=dz;q.y=1.62+suelo(q);return q}q.x+=dx;if(choca(q))q.x=p.x;q.z+=dz;if(choca(q))q.z=p.z;q.y=1.62+suelo(q);return q};
const mira=(p,l)=>{const d=l.clone().sub(p);return [Math.atan2(-d.x,-d.z),Math.atan2(d.y,Math.hypot(d.x,d.z))]};
const cerca=(a,b)=>{let d=(b-a)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return a+d};
const posAire=()=>new T.Vector3(c0.x+orb.r*Math.cos(orb.e)*Math.sin(orb.a),c0.y+orb.r*Math.sin(orb.e),c0.z+orb.r*Math.cos(orb.e)*Math.cos(orb.a));
function ficha(){const L=PAR[esc],s=L[ip],f=$('#f');f.querySelector('h2').textContent=s.t;f.querySelector('p').textContent=s.x;f.querySelector('em').textContent=[s.f?s.f.t+'.':'',s.e||''].filter(Boolean).join(' ');const im=f.querySelector('.im');im.style.display=s.f?'':'none';if(s.f)im.firstElementChild.src='f/'+s.f.k+'.webp',im.firstElementChild.alt=s.f.t;f.querySelector('span').textContent=(ip+1)+' de '+L.length;
  document.querySelectorAll('[data-e]').forEach(b=>b.classList.toggle('on',b.dataset.e==esc));document.querySelectorAll('#m .n').forEach(c=>c.setAttribute('fill',esc=='dentro'&&+c.dataset.n===s.n?'#b0568a':'#46192f'));$('#m').style.visibility=esc=='dentro'?'':'hidden'}
function va(i,ya){const L=PAR[esc];ip=(i+L.length)%L.length;const s=L[ip];aire=!!s.aire;meta=null;ficha();const p=s.aire?posAire():s.p.clone(),l=s.aire?c0:s.l;if(!s.aire){p.y+=suelo(p)}const alto=mob&&innerHeight>innerWidth;let [y,q]=mira(p,l);if(alto)q-=.10;
  if(ya||reducido){cam.position.copy(p);yaw=y;pit=q;vuelo=null;return}
  const d=cam.position.distanceTo(p),a=cam.position.clone(),alt=esc=='dentro'?Math.min(3.2,d*.14):Math.min(16,d*.22);vuelo={t:0,T:Math.min(5.2,1.5+d*.09),a,p,y0:yaw,y1:cerca(yaw,y),q0:pit,q1:q,alt}}
const reducido=matchMedia('(prefers-reduced-motion:reduce)').matches;
async function cambia(e,i=0){if(e==esc&&ESC[e])return va(i);$('#velo').classList.add('si');await new Promise(r=>setTimeout(r,450));if(!ESC[e]){pide=true;aviso('Cargando el interior…',1e5);await preparar(e);pide=false;aviso('')}esc=e;va(i,true);$('#velo').classList.remove('si')}
let tav;const aviso=(t,ms=4200)=>{const a=$('#av');clearTimeout(tav);if(!t)return a.classList.remove('si');a.textContent=t;a.classList.add('si');tav=setTimeout(()=>a.classList.remove('si'),ms)};
const listo={};const preparar=e=>listo[e]??=(e=='dentro'?cargaDentro():carga(e,...LM[e])).then(S=>{e=='dentro'?vestirDentro(S):vestirFuera(S);R.compile(S,cam)});
const LM={fuera:[/*F*/6,1],dentro:[/*D*/5,1]};
// ---------- mandos
const tec={};addEventListener('keydown',e=>{tec[e.code]=1;if(e.code=='Space'&&!document.body.classList.contains('oc')){e.preventDefault();rec.on?para():sigue()}else if(rec.on&&/Arrow|Key[WASD]/.test(e.code))para();if(e.code=='Escape')$('#z').classList.remove('si');if(e.code.startsWith('Arrow'))e.preventDefault()});addEventListener('keyup',e=>tec[e.code]=0);addEventListener('blur',()=>{for(const k in tec)tec[k]=0});
const ded=new Map();let mov=0,pin=0;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ded.set(e.pointerId,[e.clientX,e.clientY]);mov=0;if(ded.size==2){const [a,b]=[...ded.values()];pin=Math.hypot(a[0]-b[0],a[1]-b[1])}});
cv.addEventListener('pointermove',e=>{const d=ded.get(e.pointerId);if(!d)return;if(rec.on&&mov>10)para();const dx=e.clientX-d[0],dy=e.clientY-d[1];ded.set(e.pointerId,[e.clientX,e.clientY]);mov+=Math.abs(dx)+Math.abs(dy);
  if(ded.size==2){const [a,b]=[...ded.values()],n=Math.hypot(a[0]-b[0],a[1]-b[1]);acerca((n-pin)*.02);pin=n;return}if(ded.size>1)return;vuelo&&mov>8&&(vuelo=null);if(vuelo)return;const k=e.pointerType=='touch'?.0052:.0036;
  if(aire){orb.a-=dx*k;orb.e=T.MathUtils.clamp(orb.e+dy*k,.06,1.35)}else{yaw+=dx*k;pit=T.MathUtils.clamp(pit+dy*k,-1.2,1.35)}});
const ray=new T.Raycaster(),marca=new T.Mesh(new T.RingGeometry(.2,.27,40),new T.MeshBasicMaterial({color:0xf7efe2,transparent:true,depthTest:false,opacity:0}));marca.rotation.x=-Math.PI/2;
const suelta=e=>{if(rec.on){ded.delete(e.pointerId);if(mov<8&&e.type=='pointerup')para();return}if(ded.delete(e.pointerId)&&mov<8&&ded.size==0&&!aire&&!vuelo&&e.type=='pointerup'){ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),cam);const o=ray.ray.origin,d=ray.ray.direction;if(d.y<-.02){const s=(suelo(cam.position)-o.y)/d.y,q=o.clone().addScaledVector(d,Math.min(s,16));q.y=0;meta={q,t:0};marca.position.set(q.x,suelo(q)+.03,q.z);ESC[esc].add(marca);marca.material.opacity=.9}}};cv.addEventListener('pointerup',suelta);cv.addEventListener('pointercancel',suelta);
const acerca=v=>{if(aire)orb.r=T.MathUtils.clamp(orb.r*(1-v*.12),24,95);else{meta=null;const p=anda(cam.position,-Math.sin(yaw)*v,-Math.cos(yaw)*v);cam.position.copy(p)}};
cv.addEventListener('wheel',e=>{e.preventDefault();if(!vuelo)acerca(T.MathUtils.clamp(-e.deltaY*.005,-.7,.7))},{passive:false});
$('#br').onclick=()=>rec.on?para():sigue();$('#an').onclick=()=>{para();va(ip-1)};$('#si').onclick=()=>{para();if(esc=='fuera'&&ip==PAR.fuera.length-1)return cambia('dentro');va(ip+1)};document.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{para();cambia(b.dataset.e)});
$('#bn').onclick=e=>{const o=cv.classList.toggle('bn');e.target.classList.toggle('on',o);e.target.textContent=o?'En color':'En blanco y negro'};$('#bp').onclick=()=>$('#m').classList.toggle('si');$('#bs').onclick=()=>{para();$('#ini').classList.remove('no');document.body.classList.add('oc')};
$('#f .im').onclick=()=>{const s=PAR[esc][ip];$('#z img').src='f/'+s.f.k+'.webp';$('#z p').textContent=s.f.t+'.';$('#z').classList.add('si')};$('#z').onclick=()=>$('#z').classList.remove('si');
$('#pu').onclick=()=>{para();esc=='fuera'?cambia('dentro',0):cambia('fuera',1)};
// ---------- plano
fetch('plano.svg').then(r=>r.text()).then(t=>{$('#m').innerHTML=t;document.querySelectorAll('#m .n').forEach(c=>c.onclick=()=>{para();const i=PAR.dentro.findIndex(s=>s.n==c.dataset.n);esc=='dentro'?va(i):cambia('dentro',i);$('#m').classList.remove('si')})});
// ---------- bucle
function tam(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?74:62;cam.updateProjectionMatrix()}addEventListener('resize',tam);tam();
const rel=new T.Clock(),sv=t=>t*t*t*(t*(t*6-15)+10);
const PL=new T.Plane(new T.Vector3(0,0,-1),1e3);
function puertas(dt){for(const k in PTAS){const h=PTAS[k].userData,c=PTAS[k].position;if(!rec.on&&esc=='dentro'&&Math.hypot(cam.position.x-c.x,cam.position.z-c.z)<3.2&&!k.startsWith('calle'))h.ab=1;const v=h.ab-h.q;if(Math.abs(v)>.0005){h.q+=T.MathUtils.clamp(v*2.4,-.62,.62)*dt*(Math.min(1,.18+h.q*5));PTAS[k].rotation.y=h.gir*h.q*(k=='camarin'?1.43:1.72)}}}
// la puerta de la calle deja ver el interior mientras se abre
const hueco=new T.Mesh(new T.PlaneGeometry(2.04,2.63),new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,stencilWrite:true,stencilRef:1,stencilFunc:T.AlwaysStencilFunc,stencilZPass:T.ReplaceStencilOp}));hueco.position.set(9.796,1.315,12.44);hueco.renderOrder=90;let matD=null;
function dibuja(){const D=ESC.dentro,ver=esc=='fuera'&&D&&PTAS.calle_a&&PTAS.calle_a.userData.q>.004;PL.constant=(esc=='fuera'||cam.position.z>10.9)?11.18:1e3;if(D&&!matD){matD=new Set;D.traverse(o=>{if(o.material)matD.add(o.material)});}
  if(ESC.fuera&&hueco.parent!=ESC.fuera)ESC.fuera.add(hueco);hueco.visible=!!ver;R.toneMappingExposure=EXP[esc];
  if(matD&&dibuja.v!==!!ver){dibuja.v=!!ver;for(const m of matD){m.stencilWrite=!!ver;m.stencilRef=1;m.stencilFunc=ver?T.EqualStencilFunc:T.AlwaysStencilFunc}}
  R.autoClear=true;R.render(ESC[esc],cam);if(ver){R.autoClear=false;R.clearDepth();const b=D.background;D.background=null;R.toneMappingExposure=EXP.dentro;R.render(D,cam);D.background=b;R.autoClear=true}}
function paso(dt,t){puertas(dt);
  if(rec.on)recorre(dt);else if(vuelo){const v=vuelo;v.t=Math.min(1,v.t+dt/v.T);const k=sv(v.t);cam.position.lerpVectors(v.a,v.p,k);cam.position.y+=Math.sin(Math.PI*k)*v.alt;yaw=v.y0+(v.y1-v.y0)*k;pit=v.q0+(v.q1-v.q0)*k;if(v.t>=1)vuelo=null}
  else if(aire){const p=posAire();cam.position.lerp(p,1-Math.exp(-dt*9));[yaw,pit]=mira(cam.position,c0)}
  else{const g=(tec.KeyA||0)+(tec.ArrowLeft&&tec.ShiftLeft?1:0)-(tec.KeyD||0),f=(tec.KeyW||tec.ArrowUp||0)-(tec.KeyS||tec.ArrowDown||0);if(!tec.ShiftLeft)yaw+=((tec.ArrowLeft||0)-(tec.ArrowRight||0))*dt*1.5;const V=esc=='fuera'?5.5:3;
    if(f||g){meta=null;cam.position.copy(anda(cam.position,(-Math.sin(yaw)*f-Math.cos(yaw)*g)*V*dt,(-Math.cos(yaw)*f+Math.sin(yaw)*g)*V*dt))}
    if(meta){const d=meta.q.clone().sub(cam.position);d.y=0;const l=d.length();meta.t+=dt;if(l<.12||meta.t>9)meta=null;else{const s=Math.min(l,V*1.05*dt*Math.min(1,meta.t*3)*Math.min(1,.35+l*.6)),a=cam.position.clone();cam.position.copy(anda(cam.position,d.x/l*s,d.z/l*s));if(a.distanceTo(cam.position)<s*.08)meta=null}}
    cam.position.y+=(1.62+suelo(cam.position)-cam.position.y)*Math.min(1,dt*10)}
  if(!meta&&marca.material.opacity>0)marca.material.opacity=Math.max(0,marca.material.opacity-dt*2);
  cam.rotation.set(pit,yaw,0);if(polvo&&esc=='dentro'){polvo.position.set(Math.sin(t*.06)*.8,Math.sin(t*.09)*.4,Math.cos(t*.05)*.8)}
  const P=$('#pu'),en=!rec.on&&!vuelo&&!aire&&(esc=='fuera'?Math.hypot(cam.position.x-9.8,cam.position.z-14.5)<5.5:Math.hypot(cam.position.x-9.8,cam.position.z-8.8)<2.3);P.classList.toggle('si',en&&!document.body.classList.contains('oc'));if(en)P.textContent=esc=='fuera'?'Entrar en San Pedro':'Salir a la plaza';
  const y=$('#m .yo');if(y&&esc=='dentro')y.setAttribute('transform',`translate(${(cam.position.x/E+70).toFixed(1)} ${(cam.position.z/E+282.5).toFixed(1)}) rotate(${(-yaw*180/Math.PI).toFixed(1)})`)}
let vivo=true;document.addEventListener('visibilitychange',()=>{vivo=!document.hidden;rel.getDelta()});
R.setAnimationLoop(()=>{const dt=Math.min(.05,rel.getDelta());if(!vivo||!ESC[esc]||window.__v.quieto)return;paso(dt,rel.elapsedTime);dibuja()});
const EXP={fuera:1.0,dentro:1.22};
document.body.classList.add('oc');window.__v={pinta:(n=1,dt=.001)=>{for(let i=0;i<n;i++)paso(dt,0);dibuja()},rec,REC,PTAS,sigue,para,paso1:d=>paso(d,0),dib:dibuja,cambia,va,cam,ESC,EXP,PAR,estado:()=>({esc,ip,p:cam.position.toArray(),info:R.info.render}),pon:(p,y,q)=>{aire=false;vuelo=null;cam.position.set(...p);yaw=y;pit=q}};
preparar('fuera').then(()=>{va(0,true);const b=$('#ir');b.disabled=false;b.textContent='Empezar el recorrido';const li=$('#li');li.disabled=false;b.onclick=()=>{$('#ini').classList.add('no');document.body.classList.remove('oc');rec.t=0;sigue()};li.onclick=()=>{$('#ini').classList.add('no');document.body.classList.remove('oc');aviso(matchMedia('(pointer:coarse)').matches?'Arrastra para mirar. Toca el suelo para caminar.':'Arrastra para mirar. Haz clic en el suelo o usa las flechas para caminar.',6500)};preparar('dentro')}).catch(e=>{console.error(e);$('#ir').textContent='No se ha podido cargar'});
