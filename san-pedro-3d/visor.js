import * as T from './three.js';
const $=s=>document.querySelector(s),E=.062,W=(X,Y,z=1.62)=>new T.Vector3((X-70)*E,z,(Y-282.5)*E),mob=matchMedia('(max-width:760px)').matches,cv=$('#c');
const R=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});R.setPixelRatio(Math.min(devicePixelRatio,mob?1.75:2));R.toneMapping=T.AgXToneMapping;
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
const halo=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)})();
const brillo=(S,p,s,c,o)=>{const q=new T.Sprite(new T.SpriteMaterial({map:halo,color:c,opacity:o,blending:T.AdditiveBlending,depthWrite:false,transparent:true}));q.position.copy(p);q.scale.setScalar(s);S.add(q);return q};
let polvo;
function vestirDentro(S){
  for(const [x,y,z,r] of S.userData.J.lamparas)brillo(S,new T.Vector3(x,z+.1,-y),r*4.2,0xffb866,.42);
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
const PAR={fuera:[
 {t:'La torre y el pórtico',x:'Así se veía San Pedro desde la plaza. El pórtico de la Puerta del Sol se quitó en la reforma de los setenta.',f:F('exterior_1','Desde la calle Ruiz Morote, en los años 50'),p:W(170,1010),l:W(235,440,9.5)},
 {t:'Puerta del Sol',x:'Se entraba por debajo del pórtico, donde posaban los pasos antes de salir en procesión.',f:F('perdon2_3','Salida de San Pedro en los años 20'),p:W(238,690),l:W(228,480,2.7),pta:1},
 {t:'Puerta del Perdón',x:'La portada principal, a los pies, con el óculo encima. Por dentro la tapaba el coro.',f:F('iglesia_7','Foto del Patronato Nacional de Turismo, años 30'),p:W(-165,262),l:W(52,286,5.4)},
 {t:'Puerta de la Umbría',x:'La del norte, entre contrafuertes redondos que se añadieron para sujetar los muros.',f:F('iglesia_10','Lámina de un libro de Ángel Dotor'),p:W(228,-85),l:W(224,83,3.4)},
 {t:'La cabecera',x:'El ábside, las capillas y la sacristía vieja, que se derribó en 1959.',f:F('sacristia_3','La demolición, en 1959'),e:'La forma de la sacristía es aproximada.',p:W(880,640,5),l:W(600,380,5)},
 {t:'A vista de pájaro',x:'Arrastra para dar la vuelta a la iglesia. Pellizca o usa la rueda para acercarte.',f:F('iglesia_2','La iglesia y sus jardines, 1940-1950'),aire:1}],
dentro:[
 {t:'La nave desde el pórtico',x:'Tres naves llenas de altares. Hoy casi todo lo que ves aquí ha desaparecido.',f:F('interior','El interior reconstruido, con los bancos nuevos'),p:W(262,408),l:W(480,235,3.6),pta:1},
 {n:1,t:'Capilla del Nazareno',x:'O de San Juan Bautista. La reja es la de la foto de 1950, y detrás se guardaba la imagen de Illanes.',f:F('upm082','La capilla en 1950. Arxiu Mas'),p:W(452,146),l:W(534,142,2.5)},
 {n:2,t:'Jesús Caído',x:'El retablo que compró la hermandad en 1953. Se desmontó en 1970.',f:F('caido2_5','En su retablo de 1953'),p:W(458,204),l:W(534,194,2.4)},
 {n:3,t:'Altar mayor',x:'El retablo de 1863, con la copia del cuadro de San Pedro que se colocó después de la guerra.',f:F('altar_3','El altar después de la guerra'),p:W(408,287),l:W(625,287.5,4.9)},
 {n:4,t:'La Milagrosa',x:'Un retablo dorado que se salvó en 1936. No se sabe dónde acabó la imagen.',f:F('milagrosa_2','En su retablo'),p:W(462,372),l:W(533,363,3.1)},
 {n:5,t:'Capilla de los Veras',x:'Aquí estaba el Cristo del Perdón y de las Aguas, en su retablo de 1954.',f:F('perdon2_5','El Cristo en el retablo de 1954'),p:W(512,404),l:W(596,404.5,2)},
 {n:6,t:'Capilla de los Coca',x:'La portada gótica del chantre Fernando de Coca, con la reja del Santísimo.',f:F('upm083','La portada en 1950. Arxiu Mas'),p:W(452,372),l:W(452,464,2.8)},
 {n:7,t:'San José',x:'Con San Antonio de Padua y San Cayetano. Es uno de los tres retablos que siguen en la iglesia.',f:F('santos_1','El retablo de San José'),p:W(466,178),l:W(466,101,2.9)},
 {n:8,t:'Perpetuo Socorro',x:'Con San Cosme y San Damián. No tenemos ninguna foto suya, así que solo es un volumen liso.',f:null,e:'Sin fotografía: forma orientativa.',p:W(343,186),l:W(343,101,2.5)},
 {n:9,t:'La Soledad',x:'El último retablo de la nave, a los pies. La imagen es de Marco Pérez, de 1946.',f:F('soledad2_6','La Virgen en su retablo'),p:W(118,186),l:W(107,101,2.7)},
 {n:10,t:'Templete de la Guía',x:'Suelto en mitad de la nave. En 1955 lo ocupaba la Virgen del Mayor Dolor.',f:F('guia_3','El templete y el coro, antes de 1936'),e:'La Virgen se ha colocado a partir de su foto de 1944.',p:W(302,287),l:W(207,286,3.0)},
 {n:11,t:'El coro',x:'El Cristo de la Buena Muerte lo presidía, delante de la Puerta del Perdón.',f:F('silencio2_2','En su primer altar, presidiendo el coro'),e:'La sillería está simplificada.',p:W(162,300),l:W(72,286,2.0)},
 {t:'El púlpito',x:'Desde aquí se predicaba, con el tornavoz encima para que la voz llegara a toda la iglesia.',f:F('naves_2','Lado sur, con la Milagrosa a la izquierda'),p:W(338,262),l:W(412,340,2.9)}]};
let esc='fuera',ip=0,aire=false,vuelo=null,meta=null,orb={a:.9,e:.42,r:58},c0=new T.Vector3(16,5,0);
const PIL=[158,288,398].flatMap(X=>[218,354].map(Y=>[(X-70)*E,(Y-282.5)*E,1.28]));PIL.push([(207-70)*E,(286-282.5)*E,1.95],[(418-70)*E,(337-282.5)*E,.95],[(168-70)*E,(229-282.5)*E,1.45],[(168-70)*E,(343-282.5)*E,1.45]);
const caja=(p,a,b,c,d)=>p.x>a&&p.x<b&&p.z>c&&p.z<d,H=(X,Y)=>[(X-70)*E,(Y-282.5)*E];
function suelo(p){if(esc!='dentro')return 0;const x=p.x,z=p.z,x0=(500.2-70)*E,x1=(531-70)*E;if(z<(238-282.5)*E||z>(338-282.5)*E&&x<x1)return 0;return T.MathUtils.clamp((x-x0)/(x1-x0),0,1)*1.12}
function choca(p){
  if(esc=='dentro'){
    const nave=caja(p,.45,28.35,-10.85,10.85),ver=caja(p,28,31.9,5.75,9.4)&&(p.x>29.6||Math.abs(p.z-7.54)<.7),abs=caja(p,27.6,33.4,-2.9,3.5);if(!nave&&!ver&&!abs)return true;
    if(caja(p,-.5,7.6,7.4,12)&&p.z-7.4>(-p.x)*.2)return true;
    if(caja(p,0,6.2,-3.75,-1.75)||caja(p,0,6.2,2.0,4.2)&&!0)return true;
    if(p.x>28.2&&!ver&&(p.z<-2.9||p.z>3.5)&&p.x>28.35)return true;
    if(caja(p,17.7,20.9,3.0,4.1))return true;
    for(const [x,z,r] of PIL)if((p.x-x)**2+(p.z-z)**2<r*r)return true;return false}
  if(p.x*p.x+p.z*p.z>66*66)return true;
  const por=caja(p,7.3,12.2,12.2,17.2);if(por)return !(Math.abs(p.x-9.8)<1.1&&p.z>12.9);
  return caja(p,-1.8,30.6,-13.1,13.1)||caja(p,-.9,7.9,8,15.6)||caja(p,18.3,27.8,12,20)||caja(p,26.4,39.2,-13,18.4)||caja(p,-4.4,-1,-5.8,-3.4)||caja(p,-4.4,-1,4.2,6.6)}
const anda=(p,dx,dz)=>{const q=p.clone();q.x+=dx;if(choca(q))q.x=p.x;q.z+=dz;if(choca(q))q.z=p.z;q.y=1.62+suelo(q);return q};
const mira=(p,l)=>{const d=l.clone().sub(p);return [Math.atan2(-d.x,-d.z),Math.atan2(d.y,Math.hypot(d.x,d.z))]};
const cerca=(a,b)=>{let d=(b-a)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return a+d};
const posAire=()=>new T.Vector3(c0.x+orb.r*Math.cos(orb.e)*Math.sin(orb.a),c0.y+orb.r*Math.sin(orb.e),c0.z+orb.r*Math.cos(orb.e)*Math.cos(orb.a));
function ficha(){const L=PAR[esc],s=L[ip],f=$('#f');f.querySelector('h2').textContent=s.t;f.querySelector('p').textContent=s.x;f.querySelector('em').textContent=[s.f?s.f.t+'.':'',s.e||''].filter(Boolean).join(' ');const im=f.querySelector('.im');im.style.display=s.f?'':'none';if(s.f)im.firstElementChild.src='f/'+s.f.k+'.webp',im.firstElementChild.alt=s.f.t;f.querySelector('span').textContent=(ip+1)+' de '+L.length;
  document.querySelectorAll('[data-e]').forEach(b=>b.classList.toggle('on',b.dataset.e==esc));document.querySelectorAll('#m .n').forEach(c=>c.setAttribute('fill',esc=='dentro'&&+c.dataset.n===s.n?'#b0568a':'#46192f'));$('#m').style.visibility=esc=='dentro'?'':'hidden'}
function va(i,ya){const L=PAR[esc];ip=(i+L.length)%L.length;const s=L[ip];aire=!!s.aire;meta=null;ficha();const p=s.aire?posAire():s.p.clone(),l=s.aire?c0:s.l;if(!s.aire){p.y+=suelo(p)}const alto=mob&&innerHeight>innerWidth;let [y,q]=mira(p,l);if(alto)q-=.10;
  if(ya||reducido){cam.position.copy(p);yaw=y;pit=q;vuelo=null;return}
  const d=cam.position.distanceTo(p),a=cam.position.clone(),alt=esc=='dentro'?Math.min(3.2,d*.14):Math.min(16,d*.22);vuelo={t:0,T:Math.min(5.2,1.5+d*.09),a,p,y0:yaw,y1:cerca(yaw,y),q0:pit,q1:q,alt}}
const reducido=matchMedia('(prefers-reduced-motion:reduce)').matches;
async function cambia(e,i=0){if(e==esc&&ESC[e])return va(i);$('#velo').classList.add('si');await new Promise(r=>setTimeout(r,450));if(!ESC[e]){aviso('Cargando el interior…',1e5);await preparar(e);aviso('')}esc=e;va(i,true);$('#velo').classList.remove('si')}
let tav;const aviso=(t,ms=4200)=>{const a=$('#av');clearTimeout(tav);if(!t)return a.classList.remove('si');a.textContent=t;a.classList.add('si');tav=setTimeout(()=>a.classList.remove('si'),ms)};
const listo={};const preparar=e=>listo[e]??=carga(e,...LM[e]).then(S=>{e=='dentro'?vestirDentro(S):vestirFuera(S);R.compile(S,cam)});
const LM={fuera:[/*F*/6,1],dentro:[/*D*/5,1]};
// ---------- mandos
const tec={};addEventListener('keydown',e=>{tec[e.code]=1;if(e.code=='Escape')$('#z').classList.remove('si');if(e.code.startsWith('Arrow'))e.preventDefault()});addEventListener('keyup',e=>tec[e.code]=0);addEventListener('blur',()=>{for(const k in tec)tec[k]=0});
const ded=new Map();let mov=0,pin=0;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);ded.set(e.pointerId,[e.clientX,e.clientY]);mov=0;if(ded.size==2){const [a,b]=[...ded.values()];pin=Math.hypot(a[0]-b[0],a[1]-b[1])}});
cv.addEventListener('pointermove',e=>{const d=ded.get(e.pointerId);if(!d)return;const dx=e.clientX-d[0],dy=e.clientY-d[1];ded.set(e.pointerId,[e.clientX,e.clientY]);mov+=Math.abs(dx)+Math.abs(dy);
  if(ded.size==2){const [a,b]=[...ded.values()],n=Math.hypot(a[0]-b[0],a[1]-b[1]);acerca((n-pin)*.02);pin=n;return}if(ded.size>1)return;vuelo&&mov>8&&(vuelo=null);if(vuelo)return;const k=e.pointerType=='touch'?.0052:.0036;
  if(aire){orb.a-=dx*k;orb.e=T.MathUtils.clamp(orb.e+dy*k,.06,1.35)}else{yaw+=dx*k;pit=T.MathUtils.clamp(pit+dy*k,-1.2,1.35)}});
const ray=new T.Raycaster(),marca=new T.Mesh(new T.RingGeometry(.2,.27,40),new T.MeshBasicMaterial({color:0xf7efe2,transparent:true,depthTest:false,opacity:0}));marca.rotation.x=-Math.PI/2;
const suelta=e=>{if(ded.delete(e.pointerId)&&mov<8&&ded.size==0&&!aire&&!vuelo&&e.type=='pointerup'){ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),cam);const o=ray.ray.origin,d=ray.ray.direction;if(d.y<-.02){const s=(suelo(cam.position)-o.y)/d.y,q=o.clone().addScaledVector(d,Math.min(s,16));q.y=0;meta={q,t:0};marca.position.set(q.x,suelo(q)+.03,q.z);ESC[esc].add(marca);marca.material.opacity=.9}}};cv.addEventListener('pointerup',suelta);cv.addEventListener('pointercancel',suelta);
const acerca=v=>{if(aire)orb.r=T.MathUtils.clamp(orb.r*(1-v*.12),24,95);else{meta=null;const p=anda(cam.position,-Math.sin(yaw)*v,-Math.cos(yaw)*v);cam.position.copy(p)}};
cv.addEventListener('wheel',e=>{e.preventDefault();if(!vuelo)acerca(T.MathUtils.clamp(-e.deltaY*.005,-.7,.7))},{passive:false});
$('#an').onclick=()=>va(ip-1);$('#si').onclick=()=>{if(esc=='fuera'&&ip==PAR.fuera.length-1)return cambia('dentro');va(ip+1)};document.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>cambia(b.dataset.e));
$('#bn').onclick=e=>{const o=cv.classList.toggle('bn');e.target.classList.toggle('on',o);e.target.textContent=o?'En color':'En blanco y negro'};$('#bp').onclick=()=>$('#m').classList.toggle('si');$('#bs').onclick=()=>{$('#ini').classList.remove('no');document.body.classList.add('oc')};
$('#f .im').onclick=()=>{const s=PAR[esc][ip];$('#z img').src='f/'+s.f.k+'.webp';$('#z p').textContent=s.f.t+'.';$('#z').classList.add('si')};$('#z').onclick=()=>$('#z').classList.remove('si');
$('#pu').onclick=()=>esc=='fuera'?cambia('dentro',0):cambia('fuera',1);
// ---------- plano
fetch('plano.svg').then(r=>r.text()).then(t=>{$('#m').innerHTML=t;document.querySelectorAll('#m .n').forEach(c=>c.onclick=()=>{const i=PAR.dentro.findIndex(s=>s.n==c.dataset.n);esc=='dentro'?va(i):cambia('dentro',i);$('#m').classList.remove('si')})});
// ---------- bucle
function tam(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?74:62;cam.updateProjectionMatrix()}addEventListener('resize',tam);tam();
const rel=new T.Clock(),sv=t=>t*t*t*(t*(t*6-15)+10);
function paso(dt,t){
  if(vuelo){const v=vuelo;v.t=Math.min(1,v.t+dt/v.T);const k=sv(v.t);cam.position.lerpVectors(v.a,v.p,k);cam.position.y+=Math.sin(Math.PI*k)*v.alt;yaw=v.y0+(v.y1-v.y0)*k;pit=v.q0+(v.q1-v.q0)*k;if(v.t>=1)vuelo=null}
  else if(aire){const p=posAire();cam.position.lerp(p,1-Math.exp(-dt*9));[yaw,pit]=mira(cam.position,c0)}
  else{const g=(tec.KeyA||0)+(tec.ArrowLeft&&tec.ShiftLeft?1:0)-(tec.KeyD||0),f=(tec.KeyW||tec.ArrowUp||0)-(tec.KeyS||tec.ArrowDown||0);if(!tec.ShiftLeft)yaw+=((tec.ArrowLeft||0)-(tec.ArrowRight||0))*dt*1.5;const V=esc=='fuera'?5.5:3;
    if(f||g){meta=null;cam.position.copy(anda(cam.position,(-Math.sin(yaw)*f-Math.cos(yaw)*g)*V*dt,(-Math.cos(yaw)*f+Math.sin(yaw)*g)*V*dt))}
    if(meta){const d=meta.q.clone().sub(cam.position);d.y=0;const l=d.length();meta.t+=dt;if(l<.12||meta.t>9)meta=null;else{const s=Math.min(l,V*1.05*dt*Math.min(1,meta.t*3)*Math.min(1,.35+l*.6)),a=cam.position.clone();cam.position.copy(anda(cam.position,d.x/l*s,d.z/l*s));if(a.distanceTo(cam.position)<s*.08)meta=null}}
    cam.position.y+=(1.62+suelo(cam.position)-cam.position.y)*Math.min(1,dt*10)}
  if(!meta&&marca.material.opacity>0)marca.material.opacity=Math.max(0,marca.material.opacity-dt*2);
  cam.rotation.set(pit,yaw,0);if(polvo&&esc=='dentro'){polvo.position.set(Math.sin(t*.06)*.8,Math.sin(t*.09)*.4,Math.cos(t*.05)*.8)}
  const P=$('#pu'),en=!vuelo&&!aire&&(esc=='fuera'?Math.hypot(cam.position.x-9.8,cam.position.z-14.5)<5.5:Math.hypot(cam.position.x-9.8,cam.position.z-8.8)<2.3);P.classList.toggle('si',en&&!document.body.classList.contains('oc'));if(en)P.textContent=esc=='fuera'?'Entrar en San Pedro':'Salir a la plaza';
  const y=$('#m .yo');if(y&&esc=='dentro')y.setAttribute('transform',`translate(${(cam.position.x/E+70).toFixed(1)} ${(cam.position.z/E+282.5).toFixed(1)}) rotate(${(-yaw*180/Math.PI).toFixed(1)})`)}
let vivo=true;document.addEventListener('visibilitychange',()=>{vivo=!document.hidden;rel.getDelta()});
R.setAnimationLoop(()=>{const dt=Math.min(.05,rel.getDelta());if(!vivo||!ESC[esc])return;paso(dt,rel.elapsedTime);R.toneMappingExposure=EXP[esc];R.render(ESC[esc],cam)});
const EXP={fuera:1.0,dentro:1.3};
document.body.classList.add('oc');window.__v={cambia,va,cam,ESC,EXP,PAR,estado:()=>({esc,ip,p:cam.position.toArray(),info:R.info.render}),pon:(p,y,q)=>{aire=false;vuelo=null;cam.position.set(...p);yaw=y;pit=q}};
preparar('fuera').then(()=>{va(0,true);const b=$('#ir');b.disabled=false;b.textContent='Entrar en San Pedro';b.onclick=()=>{$('#ini').classList.add('no');document.body.classList.remove('oc');aviso(matchMedia('(pointer:coarse)').matches?'Arrastra para mirar. Toca el suelo para caminar.':'Arrastra para mirar. Haz clic en el suelo o usa las flechas para caminar.',6500)};preparar('dentro')}).catch(e=>{console.error(e);$('#ir').textContent='No se ha podido cargar'});
