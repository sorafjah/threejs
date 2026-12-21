// ドラゴンの動き（ローポリ版と本気版で共通）
const S=Math.sin, PI2=Math.PI*2;
function wing(P,raise,fold,tip=0,twist=0) { for (const [s,k] of [['R',1],['L',-1]]) {
  P['arm'+s]=[twist,.75*fold*k,raise*k]; P['fore'+s]=[0,-1.5*fold*k,tip*.6*k]; P['hand'+s]=[0,1.25*fold*k,tip*k];
  [1.1,.62,.24,0].forEach((a,i)=>{P[`f${i}a${s}`]=[0,a*fold*k,tip*.25*k];P[`f${i}b${s}`]=[0,.08*fold*k,tip*.5*k];}); } return P; }
// 周期（秒）
export const LOOP = { stand:4, walk:1.7, fly:1.25 };
export const POSES = {
  stand(t) { const a=t/LOOP.stand*PI2,b=S(a),P={y:-.02+.02*b};
    wing(P,.42+.05*S(a-.4),.42+.03*b,.12+.04*S(a-.8));
    P.chest=[-.02*b,0,0]; P.neck1=[-.04+.03*b,.05*S(a),0]; P.neck2=[.02*b,.08*S(a),0]; P.neck3=[.05,.1*S(a-.3),0]; P.head=[.1-.03*b,.12*S(a-.5),.04*S(a)]; P.jaw=[.06+.03*b,0,0];
    for(let i=1;i<6;i++) P['tail'+i]=[0,(.07+.03*i)*S(a-i*.55),0]; return P; },
  walk(t) { const a=t/LOOP.walk*PI2,P={y:-.05+.045*S(a*2)};
    wing(P,.3+.05*S(a*2),.78,.05); P.hips=[0,.06*S(a),.04*S(a)]; P.chest=[0,-.1*S(a),-.03*S(a)];
    P.neck1=[.18,-.02*S(a),0]; P.neck2=[.12+.04*S(a*2),.03*S(a),0]; P.neck3=[-.05,.04*S(a),0]; P.head=[-.14-.05*S(a*2),.03*S(a),0]; P.jaw=[.05,0,0];
    for(let i=1;i<6;i++) P['tail'+i]=[i<3?.05:0,.12*S(a-i*.6),0];
    for (const [n,ph] of [['hUpR',0],['fUpR',.25],['hUpL',.5],['fUpL',.75]]) { const l=n[0],s=n[3],q=a+ph*PI2,sw=Math.max(0,-Math.cos(q)),r=.36*S(q);
      const lift=l==='h'?.5*sw:-.75*sw; // 持ち上げ
      P[n]=[r-(l==='h'?.35*sw:-.1*sw),0,0]; P[l+'Lo'+s]=[lift,0,0]; P[l+'Ft'+s]=[-r-lift*.6+.5*sw,0,0]; } return P; },
  fly(t) { const a=t/LOOP.fly*PI2,b=S(a),up=Math.max(0,Math.cos(a)),P={y:-.24*S(a-.35)};
    wing(P,.18+.62*b,.1+.26*up,-.34*Math.cos(a)+.06,-.1*Math.cos(a));
    P.hips=[.06*S(a-.6),0,0]; P.neck1=[.52,0,0]; P.neck2=[.42-.04*b,0,0]; P.neck3=[.12-.04*b,0,0]; P.head=[-.92+.05*b,0,0]; P.jaw=[.05,0,0];
    for(let i=1;i<6;i++) P['tail'+i]=[(i<3?.13:-.02)+.07*S(a-i*.6),.05*S(a*1-i*.5),0];
    for (const s of ['R','L']) { P['hUp'+s]=[1.0+.05*b,0,0]; P['hLo'+s]=[.35,0,0]; P['hFt'+s]=[.75,0,0]; P['fUp'+s]=[.85,0,0]; P['fLo'+s]=[.75+.05*b,0,0]; P['fFt'+s]=[.7,0,0]; } return P; },
};
export const FIRE = { len:3.4, from:.85, to:2.75 };
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
export function addFire(P,t,flying) { // いまのポーズに「ほのお」を重ねる
  const pull=ss(0,.6,t)*(1-ss(.65,.9,t)),go=ss(.65,.95,t)*(1-ss(2.7,3.3,t)),sh=go*S(t*45)*.012,sw=go*S((t-.9)*2.6)*.16;
  const ad=(n,x,y=0)=>{const r=P[n]||[0,0,0];P[n]=[r[0]+x,r[1]+y,r[2]];};
  ad('neck1',-.22*pull+(flying?.02:.3)*go,sw*.5); ad('neck2',-.25*pull+(flying?0:.35)*go,sw); ad('neck3',-.1*pull+(flying?0:.2)*go,sw);
  ad('head',.35*pull-(flying?.02:.62)*go+sh,sw); ad('jaw',.12*pull+.62*go+sh); ad('chest',-.08*pull);
  if(!flying) for (const [s,k] of [['R',1],['L',-1]]) { const r=P['arm'+s]; P['arm'+s]=[r[0],r[1]-.2*k*go,r[2]+(.12*pull+.18*go)*k]; }
  return P; }
export const blend = (A,B,t) => { const o={y:(A.y||0)*(1-t)+(B.y||0)*t}; for (const n of new Set([...Object.keys(A),...Object.keys(B)])) if(n!=='y'){const a=A[n]||[0,0,0],b=B[n]||[0,0,0];o[n]=a.map((v,i)=>v*(1-t)+b[i]*t);} return o; };

// 骨にポーズをつける。bones は {名前: Object3D}、rest は hips のもとの位置
export function applyPose(bones,rest,P){ for(const n in bones){const r=P[n]||[0,0,0];bones[n].rotation.set(r[0],r[1],r[2],'ZYX');} bones.hips.position.set(rest.x,rest.y+(P.y||0),rest.z); }
