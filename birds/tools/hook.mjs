// ゲームのファイルを そのまま読むための つなぎ（three は npm のものに、chick.js の部品は外から使えるようにする）
import {register} from 'node:module';import fs from 'node:fs';import {fileURLToPath} from 'node:url';
if(!process.env.HOOKED){process.env.HOOKED=1;register(import.meta.url)}
const THREE=new URL('build/three.module.js','file://'+(process.env.THREE_DIR||'/home/user/lib/node_modules/three')+'/').href;
export async function resolve(s,c,n){return s==='three'||s.startsWith('https://cdn.jsdelivr.net/npm/three@')?{url:THREE,shortCircuit:true}:n(s,c)}
export async function load(u,c,n){if(!/\/(kotori2|piyo-line)\/js\/|build\/three/.test(u))return n(u,c);let t=fs.readFileSync(fileURLToPath(u.split('?')[0]),'utf8');
  if(/chick\.js/.test(u))t+='\nexport {HR,tuftG,eyesOpen,eyesArc,eyesSpin,beak,leg,wing};';return{format:'module',source:t,shortCircuit:true}}
