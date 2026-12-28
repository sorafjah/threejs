// 見た目が変わらない範囲で三角形を減らし（すき間の暗さと面の向きも守る）、圧縮する
import {NodeIO} from './web/node_modules/@gltf-transform/core/dist/index.js';
import {ALL_EXTENSIONS,EXTTextureWebP} from './web/node_modules/@gltf-transform/extensions/dist/index.js';
import {weldPrimitive,compactPrimitive,meshopt,prune} from './web/node_modules/@gltf-transform/functions/dist/index.js';
import {MeshoptSimplifier as S,MeshoptEncoder,MeshoptDecoder} from './web/node_modules/meshoptimizer/index.js';
await Promise.all([S.ready,MeshoptEncoder.ready,MeshoptDecoder.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const d=await io.read('web/model/raw.glb');const skip=new Set(['Head','Hair','GlassesLens','Button','Hole']);let n=0;const log={};
for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives()){
  if(m.getName()!=='Hair')weldPrimitive(p);
  if(!skip.has(m.getName())){
    const P=p.getAttribute('POSITION'),N=p.getAttribute('NORMAL'),C=p.getAttribute('COLOR_0'),U=p.getAttribute('TEXCOORD_0'),k=P.getCount(),A=new Float32Array(k*4),q=[];
    for(let i=0;i<k;i++){N.getElement(i,q);A.set(q.slice(0,3),i*4);A[i*4+3]=C?C.getElement(i,q)[0]:1;}
    const I=new Uint32Array(p.getIndices().getArray());
    const [J]=S.simplifyWithAttributes(I,P.getArray(),3,A,4,[.0035,.0035,.0035,.02],null,Math.floor(I.length*.2/3)*3,.0007,['ErrorAbsolute']);
    p.getIndices().setArray(J);compactPrimitive(p);}
  const t=p.getIndices().getCount()/3;n+=t;log[m.getName()]=t;}
d.createExtension(EXTTextureWebP).setRequired(true);
await d.transform(prune());await io.write('web/model/ojisan-3dsoft.glb',d);   // 3Dソフト用（圧縮なし）
await d.transform(prune(),meshopt({encoder:MeshoptEncoder,level:'medium',quantizePosition:16,quantizeNormal:10,quantizeTexcoord:14}));
await io.write('web/model/ojisan.glb',d);console.log('tris',n,JSON.stringify(log));
