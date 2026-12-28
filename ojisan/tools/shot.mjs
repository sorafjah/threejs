// node shot.mjs out.jpg W H "az,el,dist,ty[,tx]" ...  （複数なら横に並べる）
import {chromium} from './web/node_modules/playwright-core/index.mjs';import http from 'http';import fs from 'fs';import {execFileSync} from 'child_process';
const [out,W,H,...v]=process.argv.slice(2);
const T={js:'text/javascript',mjs:'text/javascript',html:'text/html',glb:'model/gltf-binary',jpg:'image/jpeg',css:'text/css'};
const sv=http.createServer((q,r)=>{const p='web'+decodeURI(q.url.split('?')[0]);if(!fs.existsSync(p)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':T[p.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(p));}).listen(0);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const p=await b.newPage({viewport:{width:+W,height:+H}});p.on('console',m=>{if(m.type()=='error'||m.type()=='warning')console.log(!/GL Driver|404|PCFSoft/.test(m.text())&&m.text().slice(0,400))});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://localhost:${sv.address().port}/dev.html`);await p.waitForFunction('window.__G&&__G.ready',null,{timeout:90000});
const fs_=[];let i=0;
for(const s of v){const [az,el,d,ty,tx=0,tz=0]=s.split(',').map(Number);
 const u=await p.evaluate(([W,H,az,el,d,ty,tx,tz])=>{const G=__G,a=az*Math.PI/180,e=el*Math.PI/180;G.size(W,H,1);G.ctl.enableDamping=false;G.cam([tx+Math.sin(a)*Math.cos(e)*d,ty+Math.sin(e)*d,tz+Math.cos(a)*Math.cos(e)*d],[tx,ty,tz]);G.draw();return G.R.domElement.toDataURL('image/jpeg',.92)},[+W,+H,az,el,d,ty,tx,tz]);
 const f=`/tmp/_s${i++}.jpg`;fs.writeFileSync(f,Buffer.from(u.split(',')[1],'base64'));fs_.push(f);}
await b.close();sv.close();
execFileSync('python3',['-c','import cv2,numpy as np,sys;cv2.imwrite(sys.argv[1],np.hstack([cv2.imread(f) for f in sys.argv[2:]]))',out,...fs_]);process.exit(0);
