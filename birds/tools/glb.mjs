// glb を書き出す小さな道具。同じ配列は1回だけ入れる（毛の層が、色や向きを共有できる）
import fs from 'node:fs';import zlib from 'node:zlib';
const CT=new Map([[Float32Array,5126],[Uint16Array,5123],[Uint32Array,5125],[Uint8Array,5121],[Int16Array,5122]]),TY={1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4',16:'MAT4'};
export function png(w,h,d){const T=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;T[n]=c>>>0}const crc=b=>{let c=~0;for(const x of b)c=T[(c^x)&255]^(c>>>8);return~c>>>0};
  const ch=(t,b)=>{const o=Buffer.alloc(12+b.length);o.writeUInt32BE(b.length);o.write(t,4);b.copy(o,8);o.writeUInt32BE(crc(o.subarray(4,8+b.length)),8+b.length);return o};
  const H=Buffer.alloc(13);H.writeUInt32BE(w);H.writeUInt32BE(h,4);H[8]=8;H[9]=6;const R=Buffer.alloc(h*(w*4+1));for(let y=0;y<h;y++)Buffer.from(d.buffer,y*w*4,w*4).copy(R,y*(w*4+1)+1);
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',H),ch('IDAT',zlib.deflateSync(R,{level:9})),ch('IEND',Buffer.alloc(0))])}
export class Glb{
  constructor(name){this.j={asset:{version:'2.0',generator:'sorafjah/threejs birds/tools'},scene:0,scenes:[{name,nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],animations:[]};this.b=[];this.n=0;this.c=new Map()}
  view(buf,target){const p=(4-this.n%4)%4;if(p){this.b.push(Buffer.alloc(p));this.n+=p}this.j.bufferViews.push({buffer:0,byteOffset:this.n,byteLength:buf.length,...(target?{target}:{})});this.b.push(buf);this.n+=buf.length;return this.j.bufferViews.length-1}
  acc(a,s,o={}){const key=o.key||a;if(this.c.has(key))return this.c.get(key);const v=this.view(Buffer.from(a.buffer,a.byteOffset,a.byteLength),o.target),r={bufferView:v,componentType:CT.get(a.constructor),count:a.length/s,type:TY[s],...(o.norm?{normalized:true}:{})};
    if(o.mm){r.min=Array(s).fill(1/0);r.max=Array(s).fill(-1/0);a.forEach((x,i)=>{r.min[i%s]=Math.min(r.min[i%s],x);r.max[i%s]=Math.max(r.max[i%s],x)})}this.j.accessors.push(r);this.c.set(key,this.j.accessors.length-1);return this.j.accessors.length-1}
  tex(buf){this.j.images=[{bufferView:this.view(buf),mimeType:'image/png',name:'fur'}];this.j.samplers=[{magFilter:9729,minFilter:9729,wrapS:10497,wrapT:10497}];this.j.textures=[{source:0,sampler:0}]}
  mat(m){this.j.materials.push(m);return this.j.materials.length-1}
  prim(g,material){const a={POSITION:this.acc(g.p,3,{mm:1,target:34962}),NORMAL:this.acc(g.n,3,{target:34962})};if(g.uv)a.TEXCOORD_0=this.acc(g.uv,2,{target:34962});if(g.c)a.COLOR_0=this.acc(g.c,3,{target:34962});if(g.j){a.JOINTS_0=this.acc(g.j,4,{target:34962});a.WEIGHTS_0=this.acc(g.w,4,{target:34962})}
    return{attributes:a,indices:this.acc(g.i,1,{target:34963}),material}}
  mesh(name,prims){this.j.meshes.push({name,primitives:prims});return this.j.meshes.length-1}
  node(name,parent,m,extra={}){const i=this.j.nodes.length,o={name,...extra};if(m){o.translation=m.t;o.rotation=m.r;o.scale=m.s}this.j.nodes.push(o);if(parent==null)this.j.scenes[0].nodes.push(i);else(this.j.nodes[parent].children??=[]).push(i);return i}
  // frames[f][node] = {t,r,s}。もとの姿勢と同じ動かない部分は 書かない
  clip(name,fps,frames){const N=frames.length,times=new Float32Array(N).map((_,i)=>i/fps),A={name,samplers:[],channels:[]};
    for(const k of Object.keys(frames[0])){const rest=this.j.nodes[k];for(const[p,path,s]of[['t','translation',3],['r','rotation',4],['s','scale',3]]){const v=frames.map(f=>[...f[k][p]]);
      if(p==='r')for(let i=0;i<N;i++){const q=i?v[i-1]:rest.rotation;if(v[i].reduce((a,x,j)=>a+x*q[j],0)<0)v[i]=v[i].map(x=>-x)}
      if(v.every(x=>x.every((y,j)=>Math.abs(y-rest[path][j])<4e-4)))continue;const still=v.every(x=>x.every((y,j)=>Math.abs(y-v[0][j])<2e-4)),vv=(still?[v[0],v[0]]:v).flat(),tm=still?(this.two??=[]).find(x=>x[1]===times[N-1])||(this.two.push(new Float32Array([0,times[N-1]])),this.two.at(-1)):times;
      A.samplers.push({input:this.acc(tm,1,{mm:1,key:'t'+tm.length+'_'+tm[tm.length-1]}),output:p==='r'?this.acc(new Int16Array(vv.map(x=>Math.round(x*32767))),4,{norm:1}):this.acc(new Float32Array(vv),s),interpolation:'LINEAR'});A.channels.push({sampler:A.samplers.length-1,target:{node:+k,path}})}}
    this.j.animations.push(A)}
  save(f){const p=(4-this.n%4)%4;if(p){this.b.push(Buffer.alloc(p));this.n+=p}this.j.buffers=[{byteLength:this.n}];let J=Buffer.from(JSON.stringify(this.j,(k,v)=>typeof v==='number'?+v.toFixed(6):v));J=Buffer.concat([J,Buffer.alloc((4-J.length%4)%4,32)]);
    const h=Buffer.alloc(20);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+J.length+this.n,8);h.writeUInt32LE(J.length,12);h.write('JSON',16);const k=Buffer.alloc(8);k.writeUInt32LE(this.n);k.write('BIN\0',4);
    const o=Buffer.concat([h,J,k,...this.b]);fs.writeFileSync(f,o);console.log(f.split('/').pop(),(o.length/1e6).toFixed(2)+'MB','json',(J.length/1e3|0)+'KB','nodes',this.j.nodes.length,this.j.animations.map(a=>a.name+':'+a.channels.length).join(' '))}
}
