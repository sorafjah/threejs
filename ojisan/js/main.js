import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

// 撮影スタジオ風の映り込み（大きな面ライト）を作る
function studio(renderer){
  const s=new THREE.Scene();
  const room=new THREE.Mesh(new THREE.SphereGeometry(10,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,
    vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 p;void main(){float h=p.y*.5+.5;vec3 c=mix(vec3(.13),vec3(.42),smoothstep(.15,.62,h));c=mix(c,vec3(.80),smoothstep(.55,1.,h));gl_FragColor=vec4(c*.62,1.);}'}));
  s.add(room);
  const panel=(x,y,z,w,h,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(i,i,i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m);};
  panel(-5,3.2,4.5,3.2,5,7); panel(5.5,2.4,3.5,2.4,5,4); panel(0,7,1,5,3,5);
  panel(-5.5,2.5,-4.5,1.8,6,8); panel(5.5,2.5,-4.5,1.8,6,8);
  const g=new THREE.PMREMGenerator(renderer),t=g.fromScene(s,.02).texture;g.dispose();return t;
}
export async function start(o={}){
  const el=o.el||document.body, dev=!!o.dev;
  const R=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:dev});
  R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.0;
  R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;
  el.appendChild(R.domElement);
  const S=new THREE.Scene();S.background=new THREE.Color(0xc4c5c6);
  S.environment=studio(R);S.environmentIntensity=.72;
  const C=new THREE.PerspectiveCamera(24,1,.05,40);
  const key=new THREE.DirectionalLight(0xfffaf2,2.2);key.position.set(-1.7,4.4,3.0);key.target.position.set(0,.95,0);S.add(key,key.target);
  key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-1.1,right:1.1,top:1.15,bottom:-1.15,near:1,far:9});key.shadow.bias=-.0004;key.shadow.normalBias=.004;key.shadow.radius=5;
  const rimL=new THREE.DirectionalLight(0xffffff,1.5);rimL.position.set(3,2.6,-3);S.add(rimL);
  const rimR=new THREE.DirectionalLight(0xffffff,1.1);rimR.position.set(-3,2.2,-3);S.add(rimR);
  // 床：遠くは背景にとけこむ
  const floor=new THREE.Mesh(new THREE.CircleGeometry(14,64),new THREE.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader:`varying vec3 w;void main(){vec2 g=(w.xz+.25)/.5;vec2 f=abs(fract(g-.5)-.5)/fwidth(g);float l=1.-min(min(f.x,f.y)/1.3,1.);
      float d=length(w.xz);float a=1.-smoothstep(.8,5.,d);vec3 c=mix(vec3(.83),vec3(.66),l*.8);
      float s=exp(-dot(w.xz*vec2(1.7,2.6),w.xz*vec2(1.7,2.6)))*.28;gl_FragColor=vec4(c-s,a);
      #include <colorspace_fragment>
      }`}));
  floor.rotation.x=-Math.PI/2;floor.renderOrder=-2;S.add(floor);
  const sh=new THREE.Mesh(new THREE.CircleGeometry(3,48),new THREE.ShadowMaterial({opacity:.24}));sh.rotation.x=-Math.PI/2;sh.position.y=.001;sh.receiveShadow=true;sh.renderOrder=-1;S.add(sh);
  const ctl=new OrbitControls(C,R.domElement);ctl.enableDamping=true;ctl.minDistance=.45;ctl.maxDistance=8;ctl.maxPolarAngle=Math.PI*.56;
  // 絵の読み込みは <img> 経由にそろえる（公開先の制限で止まらないように）
  try{window.createImageBitmap=undefined;}catch(e){}
  const L=new GLTFLoader();L.setMeshoptDecoder(MeshoptDecoder);const pr=e=>o.onProgress&&o.onProgress(e);
  let g;try{g=await L.loadAsync(o.glb,pr);}catch(e){if(!o.glb2)throw e;g=await L.loadAsync(o.glb2,pr);}
  const M=g.scene;S.add(M);
  // 頂点色のうち ao_ の付かない素材は「すき間の暗さ」として、映り込みにも効かせる
  const seen=new Set();
  M.traverse(m=>{if(!m.isMesh)return;m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;const t=m.material;if(t.name==='hair')m.receiveShadow=false;if(seen.has(t))return;seen.add(t);
    for(const k of['map','normalMap','roughnessMap','clearcoatNormalMap'])if(t[k])t[k].anisotropy=8;
    if(m.geometry.attributes.color)t.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>',
      `float vAo=clamp(max(vColor.r,max(vColor.g,vColor.b)),0.,1.);reflectedLight.indirectSpecular*=mix(vAo,1.,.06);
       #if defined( USE_CLEARCOAT )
       clearcoatSpecularIndirect*=vAo;
       #endif
       #if defined( USE_SHEEN )
       sheenSpecularIndirect*=vAo;
       #endif`);};
  });
  const G={THREE,R,S,C,ctl,M,key};
  G.size=(w,h,dpr)=>{R.setPixelRatio(dpr||Math.min(devicePixelRatio,2));R.setSize(w,h);C.aspect=w/h;C.updateProjectionMatrix();};
  G.cam=(p,t,f)=>{if(f){C.fov=f;C.updateProjectionMatrix();}C.position.set(...p);ctl.target.set(...t);C.lookAt(...t);ctl.update();};
  G.draw=()=>{ctl.update();R.render(S,C);};
  R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;      // 本人は動かないので影は1回だけ
  if(!dev){
    // 見る位置： [横の角度, 上下の角度, 見る高さ, 画面に入れたい高さ, 横幅, 横ずれ]
    const V={front:[0,1,.915,2.14,1.18],diag:[35,5,.915,2.14,1.12],side:[90,1,.915,2.14,.7],back:[180,3,.915,2.14,1.18],face:[14,2,1.665,.44,.36],hand:[28,4,.88,.50,.42,.475],feet:[28,20,.08,.5,.62]};
    let go=null,dirty=2,spin=false,W=1,H=1;
    const fit=(h,w)=>{const t=Math.tan(C.fov*Math.PI/360),f=Math.max(.55,1-(o.pad?o.pad():0)/H);return Math.max(h/2/t/f,w/2/t/C.aspect);};
    const pose=k=>{const[a,e,y,h,w,x=0]=V[k],f=(o.pad?o.pad():0)/H,d=fit(h,w),up=d*Math.tan(C.fov*Math.PI/360)*f*.5;return{a:a*Math.PI/180,e:e*Math.PI/180,d,t:new THREE.Vector3(x,y-up,0)};};
    const cur=()=>{const v=C.position.clone().sub(ctl.target),d=v.length();return{a:Math.atan2(v.x,v.z),e:Math.asin(v.y/d),d,t:ctl.target.clone()};};
    const put=p=>{C.position.set(Math.sin(p.a)*Math.cos(p.e)*p.d,Math.sin(p.e)*p.d,Math.cos(p.a)*Math.cos(p.e)*p.d).add(p.t);ctl.target.copy(p.t);C.lookAt(p.t);};
    const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
    G.view=(k,now)=>{const b=pose(k);if(now||calm){put(b);go=null;dirty=2;return;}const a=cur();let q=b.a-a.a;q-=Math.round(q/(2*Math.PI))*2*Math.PI;b.a=a.a+q;go={a,b,s:performance.now()};};
    G.spin=x=>{spin=x;ctl.autoRotate=x;ctl.autoRotateSpeed=2.2;dirty=2;};
    const size=()=>{W=el.clientWidth;H=el.clientHeight;G.size(W,H);dirty=2;};
    let kept='front';const v0=G.view;G.view=(k,n)=>{kept=k;v0(k,n);};
    size();G.view('front',true);addEventListener('resize',()=>{size();if(kept)G.view(kept,true);});
    ctl.addEventListener('start',()=>{go=null;kept=null;o.onTouch&&o.onTouch();});ctl.addEventListener('change',()=>{dirty=2;});
    ctl.minDistance=.4;ctl.maxDistance=12;ctl.zoomSpeed=1.1;
    let last=0;
    const loop=t=>{requestAnimationFrame(loop);const dt=Math.min((t-last)/1000,1/30);last=t;
      if(go){let u=Math.min((performance.now()-go.s)/900,1);u=u*u*(3-2*u);const m=(x,y)=>x+(y-x)*u;put({a:m(go.a.a,go.b.a),e:m(go.a.e,go.b.e),d:Math.exp(m(Math.log(go.a.d),Math.log(go.b.d))),t:go.a.t.clone().lerp(go.b.t,u)});dirty=2;if(u>=1)go=null;}
      else ctl.update(dt);
      if(dirty>0){dirty--;R.render(S,C);}};
    requestAnimationFrame(loop);
  }
  window.__G=G;G.ready=true;return G;
}
