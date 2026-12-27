// @ts-nocheck: the editor core, to be split and typed in later steps.
import './styles.css';
import { C, X } from './canvas';
import { FS } from './shader';
import { zipAll } from './zip';
import { boxBlur } from './blur';
import { readCube } from './cube';
const $=id=>document.getElementById(id),V=$('v');
let full,base,S,hist=[],future=[],sel=-1,tool='pan',open={Light:true},cache,erase=false,zoom=1,size=6,band=0,cloneSrc,cloneOff,compare=false,busy=false,drag,dl,msg='';
const BANDS=['Red','Orange','Yellow','Green','Aqua','Blue','Purple','Magenta'],HUES=[0,30,60,120,180,240,280,320,360];
const TABS={Light:[['exp','Exposure'],['con','Contrast'],['hi','Highlights'],['sh','Shadows'],['c0','Curve black'],['c1','Curve dark'],['c2','Curve mid'],['c3','Curve light'],['c4','Curve white']],
Colour:[['temp','Warmth'],['tint','Tint'],['sat','Saturation'],['vib','Vibrance']],
Grade:[['sH','Shadow hue'],['sA','Shadow amount'],['mH','Mid hue'],['mA','Mid amount'],['hH','Light hue'],['hA','Light amount'],['bal','Balance']],
Mixer:[['h','Hue'],['s','Saturation'],['l','Brightness']],
Detail:[['shp','Sharpen'],['cla','Clarity'],['blur','Blur'],['smooth','Smooth skin'],['vig','Vignette'],['grain','Grain']]};
const POS=/^(shp|blur|smooth|grain|[smh]A)$/;
const LOOKS={Clean:{},'Teal & orange':{sH:190,sA:35,hH:30,hA:30,con:15},'Golden':{temp:30,hi:-20,sh:15,vib:25},Film:{c0:25,c4:-12,sA:15,sH:150,grain:20,sat:-12},Mono:{sat:-100,con:25,cla:20},Moody:{exp:-12,con:20,sat:-25,sH:220,sA:25,vig:35}};
const copy=()=>JSON.stringify(S),snap=()=>{hist.push(copy());if(hist.length>60)hist.shift();future=[]};
function time(a,b){if(!a.length)return;b.push(copy());S=JSON.parse(a.pop());sel=Math.min(sel,S.masks.length-1);rebuild();ui()}
function fit(){if(!base)return;const st=$('stage'),f=Math.min((st.clientWidth-12)/V.width,(st.clientHeight-12)/V.height);V.style.width=V.width*f*zoom+'px';V.style.height=V.height*f*zoom+'px'}
function small(img,max){const s=Math.min(1,max/Math.max(img.width,img.height)),c=C(img.width*s,img.height*s);X(c).drawImage(img,0,0,c.width,c.height);return c}
function warp(x,c,o){const M=Math.max(c.width,c.height),r=Math.max(4,o.r*M),mx=o.mx*c.width,my=o.my*c.height,pad=Math.ceil(r*1.3+Math.hypot(mx,my))+2,x0=Math.floor(o.x*c.width)-pad,y0=Math.floor(o.y*c.height)-pad,n=pad*2+1,A=x.getImageData(x0,y0,n,n),B=x.getImageData(x0,y0,n,n),a=A.data,b=B.data,cx=o.x*c.width-x0,cy=o.y*c.height-y0;
for(let j=Math.max(0,cy-r|0);j<Math.min(n,cy+r+1);j++)for(let i=Math.max(0,cx-r|0);i<Math.min(n,cx+r+1);i++){const ex=i-cx,ey=j-cy,q=(ex*ex+ey*ey)/(r*r);if(q>=1)continue;const t=(1-q)*(1-q)*o.st;let u,v;
if(o.w=='push'){u=i-mx*t;v=j-my*t}else{const k=1+(o.w=='bloat'?-.18:.18)*t;u=cx+ex*k;v=cy+ey*k}
u=Math.max(0,Math.min(n-2,u));v=Math.max(0,Math.min(n-2,v));const U=u|0,V0=v|0,fu=u-U,fv=v-V0,p=(V0*n+U)*4,d=(j*n+i)*4;if(!a[p+3]||!a[p+n*4+7])continue;
for(let z=0;z<3;z++)b[d+z]=(a[p+z]*(1-fu)+a[p+4+z]*fu)*(1-fv)+(a[p+n*4+z]*(1-fu)+a[p+n*4+4+z]*fu)*fv}
x.putImageData(B,x0,y0)}
let pick=-1,liq='push',power=60,presets=[];try{presets=JSON.parse(localStorage.getItem('darkroom-presets'))||[]}catch{}
function keep(){try{localStorage.setItem('darkroom-presets',JSON.stringify(presets))}catch{msg='This browser could not store the preset.'}}
function liquify(a,p){const op={w:liq,x:p[0],y:p[1],mx:liq=='push'?p[0]-a[0]:0,my:liq=='push'?p[1]-a[1]:0,r:size/200,st:power/100};S.fix.push(op);base=healed(base,[op]);draw()}
function freq(x,c,o){const M=Math.max(c.width,c.height),R=Math.max(3,o.r*M|0),br=Math.max(1,o.br*M|0),pad=br*3,n=(R+pad)*2+1,x0=(o.x*c.width|0)-R-pad,y0=(o.y*c.height|0)-R-pad,D=x.getImageData(x0,y0,n,n),d=D.data,low=boxBlur(d,n,br);
const other=o.fs=='tone'?boxBlur(low,n,br*3):null,P=o.fs=='tex'?x.getImageData(x0+(o.dx*c.width|0),y0+(o.dy*c.height|0),n,n).data:null,pl=P&&boxBlur(P,n,br),mid=R+pad;
for(let j=pad;j<n-pad;j++)for(let i=pad;i<n-pad;i++){const q=Math.hypot(i-mid,j-mid)/R;if(q>1)continue;const p=(j*n+i)*4;if(!d[p+3]||P&&!P[p+3])continue;const k=Math.min(1,(1-q)*2)*o.st;for(let z=0;z<3;z++){const v=other?other[p+z]+d[p+z]-low[p+z]:low[p+z]+P[p+z]-pl[p+z];d[p+z]+=(v-d[p+z])*k}}
x.putImageData(D,x0,y0)}
function freqStamp(p){if(tool=='dodge'||tool=='burn'){const q={db:tool=='dodge'?1:-1,x:p[0],y:p[1],r:size/200,st:dbPower/100,range:dbRange};S.fix.push(q);base=healed(base,[q]);return draw()}if(tool=='restore'){const q={rs:1,x:p[0],y:p[1],r:size/200};S.fix.push(q);base=healed(base,[q]);return draw()}const M=Math.max(V.width,V.height),r=size/200,op={fs:tool=='ftone'?'tone':'tex',x:p[0],y:p[1],r,br:fsR()/1100,st:power/100,dx:0,dy:0};
if(op.fs=='tex'){const R=Math.max(3,r*Math.max(base.width,base.height)|0),g=X(base),grab=(a,b)=>g.getImageData(a-R,b-R,R*2,R*2).data,cx=p[0]*base.width,cy=p[1]*base.height;let best=1e18;for(let k=0;k<8;k++){const ox=Math.cos(k*.785)*R*2.2,oy=Math.sin(k*.785)*R*2.2,q=grab(cx+ox,cy+oy);let m=0,m2=0,cnt=0,bad=0;for(let i=0;i<q.length;i+=4){if(!q[i+3])bad++;m+=q[i+1];m2+=q[i+1]**2;cnt++}const e=m2/cnt-(m/cnt)**2+bad*1e6;if(e<best){best=e;op.dx=ox/base.width;op.dy=oy/base.height}}}
S.fix.push(op);base=healed(base,[op]);draw()}
function restoreSpot(x,c,o){const M=Math.max(c.width,c.height),r=Math.max(2,o.r*M),cx=o.x*c.width,cy=o.y*c.height,orig=c.width==full.width?full:cached(full,'orig',()=>small(full,1100)),p=C(r*2,r*2),y=X(p);y.drawImage(orig,r-cx,r-cy,c.width,c.height);y.globalCompositeOperation='destination-in';const g=y.createRadialGradient(r,r,r*.5,r,r,r);g.addColorStop(0,'#000');g.addColorStop(1,'#0000');y.fillStyle=g;y.fillRect(0,0,r*2,r*2);x.drawImage(p,cx-r,cy-r)}
let dbPower=20,dbRange='All';
function dodge(x,c,o){const M=Math.max(c.width,c.height),r=Math.max(2,o.r*M|0),n=r*2+1,x0=(o.x*c.width|0)-r,y0=(o.y*c.height|0)-r,D=x.getImageData(x0,y0,n,n),d=D.data;
for(let i=0;i<n*n;i++){const q=((i%n-r)**2+((i/n|0)-r)**2)/(r*r),p=i*4;if(q>=1||!d[p+3])continue;const l=(.3*d[p]+.59*d[p+1]+.11*d[p+2])/255,w=o.range=='Shadows'?(1-l)**2:o.range=='Highlights'?l*l:o.range=='Midtones'?4*l*(1-l):1,k=(1-q)**2*o.st*w*.25;for(let z=0;z<3;z++)d[p+z]+=o.db>0?(255-d[p+z])*k:-d[p+z]*k}
x.putImageData(D,x0,y0)}
function healed(img,ops=S.fix){const c=C(img.width,img.height),x=X(c);x.drawImage(img,0,0);const M=Math.max(c.width,c.height);
for(const o of ops){if(o.db){dodge(x,c,o);continue}if(o.rs){restoreSpot(x,c,o);continue}if(o.w){warp(x,c,o);continue}if(o.fs){freq(x,c,o);continue}const r=Math.max(2,o.r*M|0),n=r*2+1,dx=o.x*c.width-r|0,dy=o.y*c.height-r|0;const D=x.getImageData(dx,dy,n,n),P=x.getImageData(dx+(o.dx*c.width|0),dy+(o.dy*c.height|0),n,n),d=D.data,p=P.data,diff=[0,0,0];let k=0;
if(o.heal){for(let i=0;i<n*n;i++){const q=Math.hypot(i%n-r,(i/n|0)-r)/r;if(q>.7&&q<=1){for(let j=0;j<3;j++)diff[j]+=d[i*4+j]-p[i*4+j];k++}}}
for(let i=0;i<n*n;i++){const q=Math.hypot(i%n-r,(i/n|0)-r)/r;if(q>1||!p[i*4+3])continue;const a=Math.min(1,(1-q)*3);for(let j=0;j<3;j++)d[i*4+j]+=(p[i*4+j]+(k?diff[j]/k:0)-d[i*4+j])*a}
x.putImageData(D,dx,dy)}return c}
function rebuild(){if(!full)return;base=healed(small(full,1100));draw()}
function soft(c,d){const s=C(c.width/d,c.height/d);X(s).drawImage(c,0,0,s.width,s.height);const o=C(c.width,c.height);X(o).drawImage(s,0,0,o.width,o.height);return o}
const memo=new WeakMap(),cached=(img,key,make)=>{let m=memo.get(img);if(!m)memo.set(img,m=new Map());if(!m.has(key)){if(m.size>12)m.delete(m.keys().next().value);m.set(key,make())}return m.get(key)};
let quick=false;const subject=img=>cached(img,'subject',()=>findSubject(img));
function findSky(img,tol){const c=small(img,360),w=c.width,h=c.height,D=X(c).getImageData(0,0,w,h),d=D.data,on=new Uint8Array(w*h),q=[],avg=[0,0,0];
for(let i=0;i<w;i++){const r=d[i*4],g=d[i*4+1],b=d[i*4+2];if(.3*r+.59*g+.11*b>100||b>r+15){on[i]=1;q.push(i);avg[0]+=r;avg[1]+=g;avg[2]+=b}}
const n0=q.length||1;for(let z=0;z<3;z++)avg[z]/=n0;const far=(a,b)=>Math.hypot(d[a*4]-d[b*4],d[a*4+1]-d[b*4+1],d[a*4+2]-d[b*4+2]);
while(q.length){const i=q.pop();for(const j of[i%w?i-1:-1,i%w<w-1?i+1:-1,i-w,i+w]){if(j<0||j>=w*h||on[j]||far(i,j)>tol||Math.hypot(d[j*4]-avg[0],d[j*4+1]-avg[1],d[j*4+2]-avg[2])>tol*7)continue;on[j]=1;q.push(j)}}
for(let i=0;i<w*h;i++)d[i*4+3]=on[i]*255;X(c).putImageData(D,0,0);return c}
const SKIES={'Blue sky':['#2f6fc4','#79b0e8','#d6ebfa'],Sunset:['#3b3a72','#d9668a','#ffbe6b'],Overcast:['#7d8791','#a9b1b8','#d4d8da'],Dusk:['#0b1436','#2c3f73','#9a7fa6']};
let skyPhoto,skyId=0;
function skyLayer(w,h,name){const c=C(w,h),x=X(c);if(name=='Photo'&&skyPhoto){const k=Math.max(w/skyPhoto.width,h*.75/skyPhoto.height);x.drawImage(skyPhoto,(w-skyPhoto.width*k)/2,0,skyPhoto.width*k,skyPhoto.height*k);return c}
const col=SKIES[name]||SKIES['Blue sky'],g=x.createLinearGradient(0,0,0,h*.7);col.forEach((v,i)=>g.addColorStop(i/2,v));x.fillStyle=g;x.fillRect(0,0,w,h);
let seed=7;const R=()=>(seed=seed*16807%2147483647)/2147483647;
for(let i=0;i<14;i++){const cx=R()*w,cy=R()*h*.45,size=w*(.03+R()*.07);for(let j=0;j<12;j++){x.save();x.translate(cx+(R()-.5)*size*4,cy+(R()-.5)*size*.8);x.scale(1.8,1);const p=x.createRadialGradient(0,0,0,0,0,size*.7);p.addColorStop(0,name=='Dusk'?'#ffffff12':'#ffffff2b');p.addColorStop(1,'#fff0');x.fillStyle=p;x.fillRect(-size,-size,size*2,size*2);x.restore()}}
return c}
function withSky(img){const list=S.masks.filter(m=>m.sky&&!m.off);if(!list.length)return img;return cached(img,'w'+skyId+JSON.stringify(list.map(m=>[m.shapes,m.feather,m.inv,m.sky,m.amt,m.lo,m.hi])),()=>{const c=C(img.width,img.height),x=X(c);x.drawImage(img,0,0);
for(const m of list){const l=skyLayer(c.width,c.height,m.sky),y=X(l);y.globalCompositeOperation='destination-in';y.drawImage(raster(m,c.width,c.height,img),0,0);x.globalAlpha=(m.amt??100)/100;x.drawImage(l,0,0)}c.orig=img;return c})}
function findSubject(img){const c=small(img,220),w=c.width,h=c.height,d=X(c).getImageData(0,0,w,h),a=d.data,n=w*h,bin=[],p=[],pr=[];
for(let i=0;i<n;i++){bin[i]=(a[i*4]>>5)*64+(a[i*4+1]>>5)*8+(a[i*4+2]>>5);const x=(i%w)/w-.5,y=(i/w|0)/h-.55;pr[i]=Math.exp(-(x*x/.09+y*y/.14));p[i]=i%w<w*.08||i%w>w*.92||i<n*.08?0:pr[i]}
for(let k=0;k<4;k++){const f=new Float32Array(512),b=new Float32Array(512);let F=1,B=1;for(let i=0;i<n;i++){f[bin[i]]+=p[i];b[bin[i]]+=1-p[i];F+=p[i];B+=1-p[i]}
for(let i=0;i<n;i++){const u=f[bin[i]]/F,v=b[bin[i]]/B;p[i]=u/(u+v+1e-6)*(.35+pr[i])>.45?1:0}}
for(let i=0;i<n;i++)a[i*4+3]=p[i]*255;X(c).putImageData(d,0,0);return c}
function raster(m,w,h,img){return cached(img,'m'+w+JSON.stringify([m.shapes,m.feather,m.inv,m.lo,m.hi]),()=>paintMask(m,w,h,img))}
function paintMask(m,w,h,img){const c=C(w,h),x=X(c),M=Math.max(w,h),P=p=>[p[0]*w,p[1]*h],f=m.feather/100;
for(const s of m.shapes){const t=C(w,h),y=X(t);y.fillStyle=y.strokeStyle='#000';if(s.o&&(s.p||s.t=='subject'))y.translate(s.o[0]*w,s.o[1]*h);
if(s.t=='brush'){y.lineCap=y.lineJoin='round';y.lineWidth=s.r*M*2;y.beginPath();y.moveTo(...P(s.p[0]));for(const p of s.p){const q=P(p);y.lineTo(q[0]+.1,q[1])}y.stroke()}
if(s.t=='lasso'){y.beginPath();for(const p of s.p)y.lineTo(...P(p));y.fill()}
if(s.t=='radial'){y.translate(...P(s.a));y.rotate(s.ang||0);y.scale(Math.max(1,Math.abs(s.b[0]-s.a[0])*w),Math.max(1,Math.abs(s.b[1]-s.a[1])*h));const g=y.createRadialGradient(0,0,0,0,0,1);g.addColorStop(Math.max(0,.98-f),'#000');g.addColorStop(1,'#0000');y.fillStyle=g;y.fillRect(-1,-1,2,2)}
if(s.t=='linear'){const g=y.createLinearGradient(...P(s.a),...P(s.b));g.addColorStop(0,'#000');g.addColorStop(1,'#0000');y.fillStyle=g;y.fillRect(0,0,w,h)}
if(s.t=='color'){const I=X(img).getImageData(0,0,img.width,img.height),q=I.data;for(let i=0;i<q.length;i+=4)q[i+3]=Math.max(0,Math.min(1,(s.tol-Math.hypot(q[i]-s.c[0],q[i+1]-s.c[1],q[i+2]-s.c[2]))/25+.5))*255;const z=C(img.width,img.height);X(z).putImageData(I,0,0);y.drawImage(z,0,0,w,h)}
if(s.t=='sky')y.drawImage(cached(img.orig||img,'sky'+s.tol,()=>findSky(img.orig||img,s.tol)),0,0,w,h);
if(s.t=='all')y.fillRect(0,0,w,h);
if(s.t=='subject')y.drawImage(subject(img),0,0,w,h);
x.globalCompositeOperation=s.e?'destination-out':'source-over';x.drawImage((s.t=='brush'||s.t=='lasso')&&f?soft(t,1+f*M/70):t,0,0)}
if(m.inv){x.globalCompositeOperation='source-out';x.fillStyle='#000';x.fillRect(0,0,w,h)}
const lo=m.lo??0,hi=m.hi??100;if(lo>0||hi<100){const src=img.orig||img,t=C(w,h);X(t).drawImage(src,0,0,w,h);const a=X(t).getImageData(0,0,w,h).data,M2=x.getImageData(0,0,w,h),d=M2.data,edge=4+f*20;for(let i=0;i<d.length;i+=4){const v=(.3*a[i]+.59*a[i+1]+.11*a[i+2])/2.55,q=Math.min(lo>0?(v-lo)/edge+.5:1,hi<100?(hi-v)/edge+.5:1);d[i+3]*=Math.max(0,Math.min(1,q))}x.globalCompositeOperation='source-over';x.putImageData(M2,0,0)}return c}
function lut(a){const k=[0,1,2,3,4].map(i=>i*63.75+(a['c'+i]||0)*.64),t=new Float32Array(256);for(let v=0;v<256;v++){const i=Math.min(3,v/63.75|0),q=v/63.75-i;t[v]=k[i]+(k[i+1]-k[i])*q}return t}
const hue=h=>{const f=n=>{const k=(n+h/60)%6;return 1-Math.max(0,Math.min(k,4-k,1))},r=f(5),g=f(3),b=f(1),l=.3*r+.59*g+.11*b;return[r-l,g-l,b-l]};
const fsR=()=>S.fsR||6;
function lowPass(img,n){return cached(img,'low'+n,()=>{let a=img,k=1;while(k*2<=n){a=small(a,Math.max(2,Math.max(a.width,a.height)/2));k*=2}const b=small(a,Math.max(2,Math.max(img.width,img.height)/Math.max(1,n))),o=C(img.width,img.height),x=X(o);x.imageSmoothingQuality='high';x.drawImage(b,0,0,o.width,o.height);return o})}
const luts={};
function applyLut(d){const T=S.lut&&luts[S.lut.id];if(!T)return;const n=T.n,t=X(T.c).getImageData(0,0,n*n,n).data,A=S.lut.amt/100;
for(let i=0;i<d.length;i+=4){const x=d[i]/255*(n-1),y=d[i+1]/255*(n-1),v=d[i+2]/255*(n-1),r=x|0,g=y|0,k=v|0,fx=x-r,fy=y-g,fz=v-k,dr=r<n-1?4:0,dg=g<n-1?n*n*4:0,db=k<n-1?n*4:0,p=(g*n*n+k*n+r)*4;
for(let z=0;z<3;z++){const at=q=>(t[q+z]*(1-fx)+t[q+dr+z]*fx)*(1-fy)+(t[q+dg+z]*(1-fx)+t[q+dg+dr+z]*fx)*fy;d[i+z]+=(at(p)*(1-fz)+at(p+db)*fz-d[i+z])*A}}}
function renderCPU(img){const w=img.width,h=img.height,out=X(img).getImageData(0,0,w,h),d=out.data,u=Math.max(w,h)/1100;
const used=k=>S.g[k]||S.masks.some(m=>m.adj[k]),blurred=n=>cached(img,'b'+n,()=>X(soft(img,n)).getImageData(0,0,w,h).data),wide=(used('cla')||used('dz'))&&blurred(14*u),mid=(used('tex')||used('smooth')||used('blur'))&&blurred(7*u),fine=(used('shp')||used('tex'))&&blurred(Math.max(1.5,2*u));
const L=[{a:PROFILES[S.profile]||{}},{a:S.g},...S.masks.filter(m=>!m.off).map(m=>({a:m.adj,m}))].filter(l=>Object.values(l.a).some(v=>v)).map(({a,m})=>({a,amt:m?(m.amt??100)/100:1,w:m&&cached(img,'d'+JSON.stringify([m.shapes,m.feather,m.inv,m.lo,m.hi]),()=>X(raster(m,w,h,img)).getImageData(0,0,w,h).data),t:lut(a),cur:[0,1,2,3,4].some(i=>a['c'+i]),gr:['s','m','h'].map(z=>(a[z+'A']||0)?hue(a[z+'H']||0).map(v=>v*a[z+'A']*.7):0),mix:BANDS.some((_,i)=>a['h'+i]||a['s'+i]||a['l'+i])}));
for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){let r=d[i],g=d[i+1],b=d[i+2];
for(const l of L){const a=l.a,k=l.w?l.w[i+3]/255*l.amt:1;if(!k)continue;let R=r,G=g,B=b;
if(a.smooth){const df=Math.abs(d[i+1]-mid[i+1]),t=a.smooth/100*Math.max(0,1-df/40);R+=(mid[i]-R)*t;G+=(mid[i+1]-G)*t;B+=(mid[i+2]-B)*t}
if(a.blur){const t=a.blur/100;R+=(mid[i]-R)*t;G+=(mid[i+1]-G)*t;B+=(mid[i+2]-B)*t}
if(a.shp){const t=a.shp/50;R+=(d[i]-fine[i])*t;G+=(d[i+1]-fine[i+1])*t;B+=(d[i+2]-fine[i+2])*t}
if(a.cla){const t=a.cla/120;R+=(d[i]-wide[i])*t;G+=(d[i+1]-wide[i+1])*t;B+=(d[i+2]-wide[i+2])*t}
if(a.tex){const t=a.tex/60;R+=(fine[i]-mid[i])*t;G+=(fine[i+1]-mid[i+1])*t;B+=(fine[i+2]-mid[i+2])*t}
if(a.dz>0){const z=Math.min(wide[i],wide[i+1],wide[i+2])*a.dz*.006,q=1-z/255;R=(R-z)/q;G=(G-z)/q;B=(B-z)/q}else if(a.dz<0){const t=-a.dz/200;R+=(215-R)*t;G+=(215-G)*t;B+=(215-B)*t}
if(a.fsl||a.fsh){const n=fsR()*u,p=cached(img,'ld'+n,()=>X(lowPass(img,n)).getImageData(0,0,w,h).data),q=cached(img,'ls'+n,()=>X(lowPass(img,n*3)).getImageData(0,0,w,h).data),A=(a.fsl||0)/100,B2=(a.fsh||0)/100;R+=(q[i]-p[i])*A+(d[i]-p[i])*B2;G+=(q[i+1]-p[i+1])*A+(d[i+1]-p[i+1])*B2;B+=(q[i+2]-p[i+2])*A+(d[i+2]-p[i+2])*B2}
const e=2**((a.exp||0)/60),c=1+(a.con||0)/130;R=(R*e-128)*c+128;G=(G*e-128)*c+128;B=(B*e-128)*c+128;
let Y=.3*R+.59*G+.11*B,n=Y<0?0:Y>255?255:Y;const lift=(a.sh||0)*.8*(1-n/255)**2+(a.hi||0)*.8*(n/255)**2+(a.wh||0)*.7*(n/255)**4+(a.bk||0)*.7*(1-n/255)**4+(l.cur?l.t[n|0]-n:0);
R+=pwl(a,'r',R);G+=pwl(a,'g',G);B+=pwl(a,'b',B);R+=lift+(a.temp||0)*.4;G+=lift-(a.tint||0)*.3;B+=lift-(a.temp||0)*.4;
Y=.3*R+.59*G+.11*B;const mx=Math.max(R,G,B),ch=mx-Math.min(R,G,B);let s=1+(a.sat||0)/100+(a.vib||0)/100*(1-Math.min(1,ch/255));
if(l.mix&&ch>4){let H=mx==R?(G-B)/ch:mx==G?(B-R)/ch+2:(R-G)/ch+4;H=(H*60+360)%360;let j=0;while(H>=HUES[j+1])j++;const q=(H-HUES[j])/(HUES[j+1]-HUES[j]),J=(j+1)%8,mixv=p=>((a[p+j]||0)*(1-q)+(a[p+J]||0)*q);
const rot=mixv('h')*.6;if(rot){const A=hue((H+rot+360)%360),B0=hue(H);R+=(A[0]-B0[0])*ch;G+=(A[1]-B0[1])*ch;B+=(A[2]-B0[2])*ch;Y=.3*R+.59*G+.11*B}
s*=1+mixv('s')/100;Y+=0;const li=mixv('l')*.6*Math.min(1,ch/80);R+=li;G+=li;B+=li;Y+=li}
R=Y+(R-Y)*s;G=Y+(G-Y)*s;B=Y+(B-Y)*s;
const t=Math.min(1,Math.max(0,Y/255+(a.bal||0)/250)),wt=[(1-t)**2,2*t*(1-t),t*t];
for(let z=0;z<3;z++){const v=l.gr[z];if(v){R+=v[0]*wt[z];G+=v[1]*wt[z];B+=v[2]*wt[z]}}
if(a.vig){const q=1-a.vig/55*((x/w-.5)**2+(y/h-.5)**2);R*=q;G*=q;B*=q}
if(a.grain){const z=(Math.random()-.5)*a.grain*.6;R+=z;G+=z;B+=z}
r+=(R-r)*k;g+=(G-g)*k;b+=(B-b)*k}
d[i]=r;d[i+1]=g;d[i+2]=b}applyLut(d);const c=C(w,h);X(c).putImageData(out,0,0);return c}
const rad=s=>{const c=[s.a[0]*base.width,s.a[1]*base.height],rx=Math.abs(s.b[0]-s.a[0])*base.width,ry=Math.abs(s.b[1]-s.a[1])*base.height,g=s.ang||0,co=Math.cos(g),si=Math.sin(g),at=(x,y)=>[c[0]+x*co-y*si,c[1]+x*si+y*co];return{c,rx,ry,g,at}};
const unit=()=>V.width/(V.clientWidth||V.width);
function handles(){const m=S&&S.masks[sel],H=[];if(!m||!/edit|radial|linear/.test(tool))return H;for(const s of m.shapes){if(s.t=='radial'){const q=rad(s);H.push({s,k:'c',p:q.c},{s,k:'x',p:q.at(q.rx,0)},{s,k:'y',p:q.at(0,q.ry)},{s,k:'r',p:q.at(0,-q.ry-30*unit())})}
if(s.t=='linear'){const a=[s.a[0]*base.width,s.a[1]*base.height],b=[s.b[0]*base.width,s.b[1]*base.height];H.push({s,k:'a',p:a},{s,k:'b',p:b},{s,k:'c',p:[(a[0]+b[0])/2,(a[1]+b[1])/2]})}}return H}
const zoomK=()=>{const a=Math.abs((S.angle||0)*Math.PI/180),q=base.width/base.height;return Math.cos(a)+Math.sin(a)*Math.max(q,1/q)};
const view=()=>tool=='crop'?{x:0,y:0,w:1,h:1}:S.crop;
let split=null;
const tilt=(k,t)=>1-Math.abs(k)/2+k*(t-.5),keys=()=>[(S.pv||0)/100,(S.ph||0)/100];
function frame(img,cr){const[kv,kh]=keys();if(!kv&&!kh)return turnCrop(img,cr);let a=turnCrop(img,{x:0,y:0,w:1,h:1});const W=a.width,H=a.height;
if(kv){const b=C(W,H),x=X(b);for(let y=0;y<H;y++){const w=W*tilt(kv,(y+.5)/H);x.drawImage(a,(W-w)/2,y,w,1,0,y,W,1)}a=b}
if(kh){const b=C(W,H),x=X(b);for(let i=0;i<W;i++){const h=H*tilt(kh,(i+.5)/W);x.drawImage(a,i,(H-h)/2,1,h,i,0,1,H)}a=b}
const o=C(Math.round(cr.w*W),Math.round(cr.h*H));X(o).drawImage(a,-Math.round(cr.x*W),-Math.round(cr.y*H));return o}
function turnCrop(img,cr){const W=img.width,H=img.height,c=C(Math.round(cr.w*W),Math.round(cr.h*H)),x=X(c);x.translate(W/2-cr.x*W,H/2-cr.y*H);x.rotate((S.angle||0)*Math.PI/180);x.scale(zoomK(),zoomK());x.drawImage(img,-W/2,-H/2,W,H);return c}
const FONTS=['Manrope','Georgia','Times New Roman','Courier New','Arial','Impact','Verdana','cursive'],BLENDS=['source-over','multiply','screen','overlay','soft-light','lighten','darken','color-dodge','color'];
let item=-1,docs=[],cur=-1,query='',last=null,favs=[];try{favs=JSON.parse(localStorage.getItem('darkroom-favs'))||[]}catch{}
function orient(c){const t=S.turn||0;if(!t&&!S.mirror)return c;const o=C(t%2?c.height:c.width,t%2?c.width:c.height),x=X(o);x.translate(o.width/2,o.height/2);x.scale(S.mirror?-1:1,1);x.rotate(t*Math.PI/2);x.drawImage(c,-c.width/2,-c.height/2);return o}
function unorient(u,v){if(tool=='crop')return[u,v];if(S.mirror)u=1-u;for(let i=0;i<(S.turn||0);i++)[u,v]=[v,1-u];return[u,v]}
const assets={};const GEN={'Light leak':1,'Sun flare':1,Bokeh:1,Dust:1,Rain:1,Fog:1,'Colour wash':1};
function asset(id){if(assets[id])return assets[id];const n=id.slice(4),c=C(1200,800),x=X(c);let seed=11;const R=()=>(seed=seed*16807%2147483647)/2147483647,glow=(a,b,r,col)=>{const g=x.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');x.fillStyle=g;x.fillRect(a-r,b-r,r*2,r*2)};
if(n=='Light leak'){glow(0,200,800,'#ff6a00ee');glow(150,700,600,'#ff1f5acc');glow(1150,50,500,'#ffd36aaa')}
if(n=='Sun flare'){glow(850,200,520,'#ffd08acc');glow(850,200,150,'#ffffffff');for(const[a,b,r]of[[660,330,70],[500,440,40],[330,560,95]])glow(a,b,r,'#8fd0ff77')}
if(n=='Bokeh')for(let i=0;i<60;i++){x.fillStyle=['#ffd9a0','#ffb0c8','#a8d8ff','#ffffff'][i%4]+'55';x.beginPath();x.arc(R()*1200,R()*800,12+R()*55,0,7);x.fill()}
if(n=='Dust'){x.fillStyle=x.strokeStyle='#fff';for(let i=0;i<700;i++){x.globalAlpha=R()*.8;x.fillRect(R()*1200,R()*800,1+R()*3,1+R()*3)}for(let i=0;i<12;i++){x.beginPath();const a=R()*1200,b=R()*800;x.moveTo(a,b);x.quadraticCurveTo(a+R()*60,b+R()*60,a+R()*40,b+R()*120);x.stroke()}}
if(n=='Rain'){x.strokeStyle='#dfefff';x.lineWidth=1.5;for(let i=0;i<900;i++){x.globalAlpha=.15+R()*.45;const a=R()*1300,b=R()*800;x.beginPath();x.moveTo(a,b);x.lineTo(a-9,b+34);x.stroke()}}
if(n=='Fog')for(let i=0;i<45;i++)glow(R()*1200,350+R()*450,120+R()*200,'#ffffff33');
if(n=='Colour wash'){const g=x.createLinearGradient(0,0,1200,800);g.addColorStop(0,'#1b8f9c');g.addColorStop(1,'#f08a3c');x.fillStyle=g;x.fillRect(0,0,1200,800)}
return assets[id]=c}
let ovt='move';const shaped=new WeakMap();
function masked(t){const src=softened(t);if(!t.cut?.length&&!t.inv)return src;const key=t.img+t.fade+t.inv+JSON.stringify(t.cut);let h=shaped.get(t);if(h?.key==key)return h.c;
const W=src.width,H=src.height,m=C(W,H),x=X(m);x.fillRect(0,0,W,H);for(const q of t.cut||[]){const l=C(W,H),y=X(l);y.lineCap=y.lineJoin='round';y.beginPath();for(const p of q.p)y.lineTo(p[0]*W,p[1]*H);if(q.t=='lasso')y.fill();else{y.lineTo(q.p[q.p.length-1][0]*W+.1,q.p[q.p.length-1][1]*H);y.lineWidth=q.r*2*W;y.stroke()}x.globalCompositeOperation=q.e?'destination-out':'source-over';x.drawImage(soft(l,1+W*.006),0,0)}
const c=h?.c&&h.c.width==W&&h.c.height==H?h.c:C(W,H),z=X(c);z.globalCompositeOperation='source-over';z.clearRect(0,0,W,H);z.drawImage(src,0,0);z.globalCompositeOperation=t.inv?'destination-out':'destination-in';z.drawImage(m,0,0);shaped.set(t,{key,c});return c}
function local(t,p){const a=asset(t.img),W=V.width,H=V.height,w=t.size/100*W,h=w*a.height/a.width,r=-(t.rot||0)*Math.PI/180,dx=(p[0]-t.x)*W,dy=(p[1]-t.y)*H,x=dx*Math.cos(r)-dy*Math.sin(r),y=dx*Math.sin(r)+dy*Math.cos(r);return[(t.mirror?-x:x)/w+.5,y/h+.5]}
function softened(t){const src=asset(t.img);if(!t.fade)return src;return cached(src,'fade'+t.fade,()=>{const c=C(src.width,src.height),x=X(c);x.drawImage(src,0,0);x.globalCompositeOperation='destination-in';x.translate(c.width/2,c.height/2);x.scale(c.width/2,c.height/2);const g=x.createRadialGradient(0,0,Math.max(0,1-t.fade/100),0,0,1.15);g.addColorStop(0,'#000');g.addColorStop(1,'#0000');x.fillStyle=g;x.fillRect(-1,-1,2,2);return c})}
function decorate(c){const x=X(c),W=c.width,H=c.height;x.setTransform(1,0,0,1,0,0);for(const t of S.items||[]){const px=t.size/100*W;x.save();x.translate(t.x*W,t.y*H);x.rotate((t.rot||0)*Math.PI/180);x.globalAlpha=t.op/100;x.globalCompositeOperation=t.blend;x.fillStyle=t.color;x.textAlign='center';x.textBaseline='middle';x.font=(t.italic?'italic ':'')+(t.bold?'700 ':'400 ')+px+'px "'+t.font+'", sans-serif';if(t.font=='cursive')x.font=px+'px cursive';
if(t.img){if(assets[t.img]||t.img.startsWith('gen:')){const a=masked(t),w=px,h=w*a.height/a.width;x.scale(t.mirror?-1:1,1);x.drawImage(a,-w/2,-h/2,w,h);t.w=w/W;t.h=h/H}x.restore();continue}
const L=t.text.split('\n');L.forEach((l,i)=>x.fillText(l,0,(i-(L.length-1)/2)*px*1.15));t.w=Math.max(px,...L.map(l=>x.measureText(l).width))/W;t.h=L.length*px*1.15/H;x.restore()}
const F=S.frame;if(F&&F.style){const b=F.width/100*Math.min(W,H);x.fillStyle=x.strokeStyle=F.color;
if(F.style=='Solid'){x.lineWidth=b*2;x.strokeRect(0,0,W,H)}if(F.style=='Line'){x.lineWidth=Math.max(2,b/5);x.strokeRect(b,b,W-b*2,H-b*2)}
if(F.style=='Instant'){x.fillRect(0,0,W,b);x.fillRect(0,0,b,H);x.fillRect(W-b,0,b,H);x.fillRect(0,H-b*4,W,b*4)}
if(F.style=='Rounded'){x.beginPath();x.rect(0,0,W,H);x.roundRect(b,b,W-b*2,H-b*2,b*2);x.fill('evenodd')}
if(F.style=='Cinema'){x.fillRect(0,0,W,b*2);x.fillRect(0,H-b*2,W,b*2)}}return c}
let showHist=true,showClip=false,fsView='';
function separated(x){if(!fsView||mode!='Edit'&&mode!='Masks'||cat!='Frequency')return;const c=C(V.width,V.height);X(c).drawImage(V,0,0);const low=lowPass(c,fsR()*Math.max(V.width,V.height)/1100),L=X(low).getImageData(0,0,V.width,V.height),l=L.data;if(fsView=='high'){const d=X(c).getImageData(0,0,V.width,V.height).data;for(let i=0;i<l.length;i+=4)for(let z=0;z<3;z++)l[i+z]=128+(d[i+z]-l[i+z])*2}x.putImageData(L,0,0)}
function meter(o){const h=$('hist');h.style.display=showHist?'block':'none';if(!showHist)return;const c=small(o,240),d=X(c).getImageData(0,0,c.width,c.height).data,n=[0,1,2].map(()=>new Float32Array(256));for(let i=0;i<d.length;i+=4)if(d[i+3])for(let z=0;z<3;z++)n[z][d[i+z]]++;
const x=h.getContext('2d'),top=Math.max(1,...n.map(a=>Math.max(...a.subarray(2,254))));x.clearRect(0,0,256,128);x.globalCompositeOperation='lighter';['#c33','#3a3','#36c'].forEach((col,z)=>{x.fillStyle=col;n[z].forEach((v,i)=>{const y=Math.min(1,v/top)*124;x.fillRect(i,128-y,1,y)})});x.globalCompositeOperation='source-over'}
function clipping(x){const D=x.getImageData(0,0,V.width,V.height),d=D.data;for(let i=0;i<d.length;i+=4){if(d[i]>=254||d[i+1]>=254||d[i+2]>=254){d[i]=255;d[i+1]=0;d[i+2]=60}else if(d[i]<=1&&d[i+1]<=1&&d[i+2]<=1){d[i]=0;d[i+1]=90;d[i+2]=255}}x.putImageData(D,0,0)}
function paint(){const P=C(base.width,base.height);paintImage(X(P));const o=tool=='crop'||compare?frame(P,view()):decorate(orient(frame(P,view())));if(V.width!=o.width||V.height!=o.height){V.width=o.width;V.height=o.height}const x=X(V);x.clearRect(0,0,V.width,V.height);x.drawImage(o,0,0);if(mode=='Export'&&!compare)watermark(V);fit();separated(x);meter(o);if(split!=null&&tool=='pan'&&!compare){const b=orient(frame(cached(full,'orig',()=>small(full,1100)),view())),w=Math.max(1,Math.round(split*V.width)),u=unit();x.drawImage(b,0,0,w*b.width/V.width,b.height,0,0,w,V.height);x.fillStyle='#fff';x.fillRect(w-u,0,2*u,V.height);x.beginPath();x.arc(w,V.height/2,11*u,0,7);x.fill()}if(showClip&&!compare&&tool!='crop')clipping(x);
const t=tool=='place'&&S.items[item];if(t){x.setLineDash([6*unit(),4*unit()]);x.strokeStyle='#5b9dff';x.lineWidth=2*unit();x.strokeRect((t.x-t.w/2)*V.width,(t.y-t.h/2)*V.height,t.w*V.width,t.h*V.height);x.setLineDash([])}
if(tool=='crop'){const c=S.crop,u=unit(),r=[c.x*V.width,c.y*V.height,c.w*V.width,c.h*V.height];x.fillStyle='#000a';x.beginPath();x.rect(0,0,V.width,V.height);x.rect(...r);x.fill('evenodd');x.strokeStyle='#fff';x.lineWidth=1.5*u;x.strokeRect(...r);
for(let k=1;k<3;k++){x.strokeRect(r[0]+r[2]*k/3,r[1],0,r[3]);x.strokeRect(r[0],r[1]+r[3]*k/3,r[2],0)}
x.fillStyle='#5b9dff';for(const a of[0,1])for(const b of[0,1]){x.beginPath();x.arc(r[0]+a*r[2],r[1]+b*r[3],8*u,0,7);x.fill()}}}
function paintImage(x){const m=S.masks[sel];if(compare){x.drawImage(small(full,1100),0,0);return}x.drawImage(cache,0,0,base.width,base.height);if(!m||/pan|wb|crop|heal|clone|liquify|place|ftone|ftex|restore|dodge|burn/.test(tool))return;
if(drag||m.show||!m.sky&&!Object.values(m.adj).some(v=>v)){const q=drag?.5:1,r=raster(m,base.width*q|0,base.height*q|0,base),t=C(base.width,base.height),y=X(t);y.drawImage(r,0,0,t.width,t.height);y.globalCompositeOperation='source-in';y.fillStyle='#ff306070';y.fillRect(0,0,base.width,base.height);x.drawImage(t,0,0)}
const u=unit();x.lineWidth=1.5*u;x.strokeStyle='#fff';x.fillStyle='#5b9dff';
for(const s of m.shapes){if(s.t=='radial'){const q=rad(s);x.beginPath();x.ellipse(...q.c,q.rx,q.ry,q.g,0,7);x.stroke()}}
for(const h of handles()){x.beginPath();x.arc(...h.p,(h.k=='c'?8:6)*u,0,7);x.fill();x.stroke()}}
function initGPU(){try{const cv=document.createElement('canvas'),g=cv.getContext('webgl',{premultipliedAlpha:false,preserveDrawingBuffer:true});if(!g)return null;
const pr=g.createProgram();for(const[type,code]of[[g.VERTEX_SHADER,'attribute vec2 a;uniform float flip;varying vec2 uv;void main(){uv=a*.5+.5;if(flip>.5)uv.y=1.-uv.y;gl_Position=vec4(a,0.,1.);}'],[g.FRAGMENT_SHADER,FS]]){const o=g.createShader(type);g.shaderSource(o,code);g.compileShader(o);g.attachShader(pr,o)}
g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS))return null;g.useProgram(pr);
g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
const U=n=>g.getUniformLocation(pr,n);['cur','src','wide','mid','fine','mask','lo','los'].forEach((n,i)=>g.uniform1i(U(n),i));g.uniform1fv(U('H9'),HUES);
return{cv,g,U,tex:new Map(),fb:[],size:'',max:g.getParameter(g.MAX_TEXTURE_SIZE)}}catch{return null}}
const G=initGPU();
function texture(g){const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);for(const k of[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);return t}
function bind(unit,c){const{g,tex}=G;g.activeTexture(g.TEXTURE0+unit);let t=tex.get(c);if(t){tex.delete(c);g.bindTexture(g.TEXTURE_2D,t)}else{if(tex.size>=18){const[k,v]=tex.entries().next().value;g.deleteTexture(v);tex.delete(k)}t=texture(g);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,c)}tex.set(c,t)}
function renderGPU(img){const{cv,g,U}=G,w=img.width,h=img.height,u=Math.max(w,h)/1100,one=(n,v)=>g.uniform1f(U(n),v);
if(G.size!=w+'x'+h){G.size=w+'x'+h;cv.width=w;cv.height=h;g.activeTexture(g.TEXTURE0);for(const b of G.fb){g.deleteFramebuffer(b.f);g.deleteTexture(b.t)}
G.fb=[0,1].map(()=>{const t=texture(g);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,w,h,0,g.RGBA,g.UNSIGNED_BYTE,null);const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);return{f,t}})}
g.viewport(0,0,w,h);const blur=(on,n)=>on?cached(img,'s'+n,()=>soft(img,n)):img;let prev=null,i=0;
const layers=[{a:PROFILES[S.profile]||{}},{a:S.g},...S.masks.filter(m=>!m.off).map(m=>({a:m.adj,m}))].filter(l=>Object.values(l.a).some(v=>v));
const pass=(target,copy,flip)=>{g.bindFramebuffer(g.FRAMEBUFFER,target);g.activeTexture(g.TEXTURE0);if(prev)g.bindTexture(g.TEXTURE_2D,prev);else bind(0,img);one('copy',copy);one('flip',flip);g.drawArrays(g.TRIANGLES,0,3)};
for(const{a,m}of layers){const v=k=>a[k]||0;g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,null);
bind(1,img);bind(2,blur(a.cla||a.dz,14*u));bind(3,blur(a.smooth||a.blur||a.cnr||a.tex,7*u));bind(4,blur(a.shp||a.nr||a.tex,Math.max(1.5,2*u)));bind(5,m?raster(m,w,h,img):img);bind(6,a.fsl||a.fsh?lowPass(img,fsR()*u):img);bind(7,a.fsl?lowPass(img,fsR()*u*3):img);one('fsl',v('fsl')/100);one('fsh',v('fsh')/100);
one('useMask',m?1:0);one('amt',m?(m.amt??100)/100:1);one('smoothA',v('smooth')/100);one('blurA',v('blur')/100);one('shp',v('shp')/50);one('cla',v('cla')/120);one('expo',2**(v('exp')/60));one('con',1+v('con')/130);
one('dz',v('dz')/100);one('tex',v('tex')/60);for(const k of['wh','bk','hi','sh','temp','tint','c0','c1','c2','c3','c4','grain'])one(k,v(k));one('grain',v('grain')*.6);one('sat',v('sat')/100);one('vib',v('vib')/100);one('bal',v('bal')/250);one('vig',v('vig')/55);
for(const[n,z]of[['gs','s'],['gm','m'],['gh','h']])g.uniform3fv(U(n),v(z+'A')?hue(v(z+'H')).map(q=>q*v(z+'A')*.7):[0,0,0]);
one('nr',v('nr')/100);one('cnr',v('cnr')/100);for(let j=0;j<5;j++)g.uniform3f(U('p'+j),v('r'+j),v('g'+j),v('b'+j));one('gsz',Math.max(1,u));one('useMix',BANDS.some((_,j)=>a['h'+j]||a['s'+j]||a['l'+j])?1:0);const mx=[];for(let j=0;j<9;j++)mx.push(v('h'+j%8),v('s'+j%8),v('l'+j%8));g.uniform3fv(U('mx3'),mx);
const b=G.fb[i^=1];pass(b.f,0,0);prev=b.t}
const T=S.lut&&luts[S.lut.id];if(T){bind(5,T.c);one('lutN',T.n);one('lutA',S.lut.amt/100);const b=G.fb[i^=1];pass(b.f,3,0);prev=b.t}
pass(null,1,1);const out=C(w,h);X(out).drawImage(cv,0,0);return out}
const gpuReady=img=>G&&!G.g.isContextLost()&&Math.max(img.width,img.height)<=G.max;
const PROFILES={Standard:{},Vivid:{sat:12,vib:18,con:10},Portrait:{con:-8,temp:6,sh:10,sat:-4},Landscape:{cla:18,vib:22,s3:20,s5:20},Neutral:{con:-18,sat:-10,hi:-12,sh:12},Monochrome:{sat:-100,con:12}};
const pwl=(a,p,x)=>{const q=Math.min(255,Math.max(0,x))/63.75,i=Math.min(3,q|0),u=a[p+i]||0;return(u+((a[p+(i+1)]||0)-u)*(q-i))*.64};
function lens(img){const L=S.lens||{};if(!gpuReady(img)||!(L.dist||L.ca||L.vig))return img;return cached(img,'L'+JSON.stringify(L),()=>{const{cv,g,U}=G;cv.width=img.width;cv.height=img.height;G.size='';g.viewport(0,0,img.width,img.height);g.bindFramebuffer(g.FRAMEBUFFER,null);bind(0,img);g.uniform1f(U('copy'),2);g.uniform1f(U('flip'),1);g.uniform1f(U('lk'),(L.dist||0)/250);g.uniform1f(U('lca'),(L.ca||0)/20000);g.uniform1f(U('lv'),(L.vig||0)/100);g.drawArrays(g.TRIANGLES,0,3);const c=C(img.width,img.height);X(c).drawImage(cv,0,0);return c})}
const render=src=>{const img=withSky(lens(src));return gpuReady(img)?renderGPU(img):renderCPU(img)};
function draw(){if(!base||busy)return;busy=true;requestAnimationFrame(()=>{busy=false;if(((!drag||!drag.live)&&!grip)||!cache){const img=quick&&!G?cached(base,'draft',()=>small(base,520)):base;cache=render(img)}paint()})}
function newMask(){S.masks.push({adj:{},shapes:[],feather:40});sel=S.masks.length-1}
function btn(box,text,fn,on){const b=document.createElement('button');b.textContent=text;if(on)b.className='on';b.onclick=fn;(box.nodeType?box:$(box)).append(b);return b}
function slider(box,name,min,max,val,fn,cls){const l=document.createElement('label'),r=document.createElement('input'),o=document.createElement('output'),n=document.createElement('span');r.type='range';r.min=min;r.max=max;r.value=o.value=val;r.className=cls||'';n.textContent=name;let fresh=true;
r.oninput=()=>{if(fresh){snap();fresh=false}o.value=r.value;quick=true;fn(+r.value);draw()};r.onchange=()=>{fresh=true;quick=false;draw()};n.ondblclick=()=>{r.value=Math.max(min,0);r.oninput();r.onchange()};l.append(n,r,o);(box.nodeType?box:$(box)).append(l)}
let mode='Edit',cat='Light',chan=0,mix=0;
const I={Presets:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',Edit:'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',Masks:'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9',Crop:'M7 2v15h15M2 7h15v15',Text:'M5 6V4h14v2M12 4v16M9 20h6',Stickers:'M12 3a9 9 0 1 0 9 9l-9-9M12 3v6a3 3 0 0 0 3 3h6M8 14c2 3 6 3 8 0',Frames:'M4 4h16v16H4zM8 8h8v8H8z',Overlays:'M8 8h12v12H8zM4 16V4h12M11 17l3-3l3 3',theme:'M12 3a9 9 0 1 0 9 9c-5 2-11-4-9-9',Retouch:'M4 20L15 9M17 3v4M15 5h4M20 10v3M10 3v2',
radial:'M12 4c5 0 9 3.5 9 8s-4 8-9 8s-9-3.5-9-8s4-8 9-8M12 11v2',linear:'M3 7h18M3 12h18M3 17h3M10 17h4M18 17h3',brush:'M20 4L10 14M9 15c-3 0-3 4-6 5c4 2 8 0 8-3z',lasso:'M12 4c5 0 9 2.5 9 6s-4 6-9 6s-9-2.5-9-6s4-6 9-6M7 15c0 3-1 5-3 6',color:'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11',subject:'M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8M4 21c1-5 4-7 8-7s7 2 8 7',sky:'M7 18h10a4 4 0 0 0 0-8a6 6 0 0 0-11-1a4.5 4.5 0 0 0 1 9',
edit:'M12 3v18M3 12h18M9 6l3-3l3 3M9 18l3 3l3-3M6 9l-3 3l3 3M18 9l3 3l-3 3',heal:'M5 15L15 5l4 4L9 19zM10 10l4 4',clone:'M8 8h12v12H8zM4 16V4h12',liquify:'M3 8c3-4 6 4 9 0s6 4 9 0M3 16c3-4 6 4 9 0s6 4 9 0',
open:'M3 7h6l2 2h10v10H3z',undo:'M9 6L4 11l5 5M4 11h10a5 5 0 0 1 0 10',redo:'M15 6l5 5l-5 5M20 11H10a5 5 0 0 0 0 10',eye:'M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7M12 9.5v5'};
const ico=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+I[k]+'"/></svg>';
function tile(box,icon,text,fn,on){const b=btn(box,'',fn,on);b.classList.add('tile');b.innerHTML=ico(icon);b.append(text);return b}
function tbtn(icon,label,fn){const b=btn('top','',fn);b.innerHTML=ico(icon);b.title=label;b.setAttribute('aria-label',label);return b}
const CATS={Light:['exp','Exposure','con','Contrast','hi','Highlights','sh','Shadows','wh','Whites','bk','Blacks'],Colour:['temp','Warmth','tint','Tint','vib','Vibrance','sat','Saturation'],Curve:[],Mixer:[],LUT:[],Frequency:['fsl','Even tones','fsh','Texture detail'],Grade:['sH','Shadow hue','sA','Shadow amount','mH','Mid hue','mA','Mid amount','hH','Light hue','hA','Light amount','bal','Balance'],Detail:['tex','Texture','shp','Sharpen','nr','Noise reduce','cnr','Colour noise','smooth','Smooth skin'],Effects:['cla','Clarity','dz','Dehaze','blur','Blur','vig','Vignette','grain','Grain'],Optics:[],Profile:[]};
function graph(box,xs,keys,a,toY,fromY,back,colour){const k=Math.min(4,(window.devicePixelRatio||1)*1.25),c=C(300*k,130*k),x=c.getContext('2d');x.scale(k,k);c.className='graph';let on=-1;
const paintG=()=>{x.clearRect(0,0,300,130);back(x);const P=xs.map((p,i)=>[8+p*284,8+toY(i,a[keys[i]]||0)*114]);x.strokeStyle=colour;x.lineWidth=2;x.beginPath();P.forEach(p=>x.lineTo(...p));x.stroke();x.fillStyle='#fff';for(const p of P){x.beginPath();x.arc(...p,6,0,7);x.fill()}};
const move=e=>{const b=c.getBoundingClientRect(),y=((e.clientY-b.top)/b.height*130-8)/114;a[keys[on]]=Math.round(clamp(fromY(on,y),-100,100));paintG();draw()};
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);const b=c.getBoundingClientRect(),p=((e.clientX-b.left)/b.width*300-8)/284;on=xs.reduce((n,v,i)=>Math.abs(v-p)<Math.abs(xs[n]-p)?i:n,0);snap();quick=true;move(e)};
c.onpointermove=e=>{if(on>=0&&e.buttons)move(e)};c.onpointerup=c.onpointercancel=()=>{on=-1;quick=false;draw()};box.append(c);paintG()}
const row=(box,wrap)=>{const r=document.createElement('div');r.className='row'+(wrap?' wrap':'');box.append(r);return r};
function adjust(a,global){const box=$('panels');for(const k in CATS)if(global||!/Optics|Profile|LUT/.test(k))btn('cats',k,()=>{cat=k;ui()},k==cat);$('cats').style.display='';
if(!global&&/Optics|Profile|LUT/.test(cat))cat='Light';
if(cat=='Curve'){const r=row(box),names=['RGB','Red','Green','Blue'],p='crgb'[chan],keys=[0,1,2,3,4].map(i=>p+i);names.forEach((n,i)=>btn(r,n,()=>{chan=i;ui()},i==chan));btn(r,'Reset',()=>{snap();keys.forEach(k=>delete a[k]);ui();draw()});
graph(box,[0,.25,.5,.75,1],keys,a,(i,v)=>1-clamp(i/4+v*.64/255,0,1),(i,y)=>(1-y-i/4)*255/.64,x=>{x.strokeStyle='#333';x.lineWidth=1;for(let i=0;i<5;i++){x.strokeRect(8+i*71,8,0,114);x.strokeRect(8,8+i*28.5,284,0)}},['#eee','#ff5d5d','#5fd97a','#5b9dff'][chan])}
if(cat=='Mixer'){const r=row(box),p='hsl'[mix],keys=BANDS.map((_,i)=>p+i);['Hue','Saturation','Luminance'].forEach((n,i)=>btn(r,n,()=>{mix=i;ui()},i==mix));btn(r,'Reset',()=>{snap();keys.forEach(k=>delete a[k]);ui();draw()});
graph(box,BANDS.map((_,i)=>(i+.5)/8),keys,a,(i,v)=>.5-v/200,(i,y)=>(.5-y)*200,x=>{BANDS.forEach((_,i)=>{x.fillStyle='hsl('+HUES[i]+' 80% 50%/.22)';x.fillRect(8+i*35.5,8,35.5,114)});x.fillStyle='#777';x.fillRect(8,65,284,1)},'#fff');
BANDS.forEach((n,i)=>slider(box,n,-100,100,a[p+i]||0,v=>a[p+i]=v))}
if(cat=='Colour'&&global){const r=row(box);btn(r,'Pick white balance',()=>use(tool=='wb'?'pan':'wb'),tool=='wb')}
if(cat=='Frequency'){const r=row(box);for(const[k,n]of[['','Normal'],['low','Tone layer'],['high','Texture layer']])btn(r,n,()=>{fsView=k;ui();draw()},fsView==k);slider(box,'Radius',2,30,fsR(),v=>S.fsR=v);if(global){const h=document.createElement('b');h.textContent='Apply to one area only';box.append(h);const q=row(box,true);for(const[k,n]of[['brush','Brush'],['lasso','Lasso'],['radial','Radial'],['linear','Linear']])btn(q,n,()=>{snap();newMask();S.masks[sel].adj={fsl:S.g.fsl||50,fsh:S.g.fsh||0};delete S.g.fsl;delete S.g.fsh;mode='Masks';use(k)})}}
if(cat=='LUT'){const r=row(box);btn(r,'+ Import .cube',()=>$('cube').click());btn(r,'None',()=>{snap();delete S.lut;ui();draw()},!S.lut);for(const[id,T]of Object.entries(luts))btn(r,T.name,()=>{snap();S.lut={id,amt:S.lut?.amt??100};ui();draw()},S.lut?.id==id);
if(S.lut&&luts[S.lut.id]){slider(box,'Strength',0,100,S.lut.amt,v=>S.lut.amt=v);const q=row(box);btn(q,'Delete this LUT',async()=>{delete luts[S.lut.id];snap();delete S.lut;await saveLuts();ui();draw()})}else{const p=document.createElement('p');p.textContent=Object.keys(luts).length?'Choose a LUT.':'Import a .cube file to grade with it.';box.append(p)}}
const list=CATS[cat];for(let i=0;i<list.length;i+=2){const k=list[i],H=/^[smh]H$/.test(k);slider(box,list[i+1],H||/^(shp|nr|cnr|smooth|blur|grain|[smh]A)$/.test(k)?0:-100,H?359:100,a[k]||0,v=>a[k]=v,H?'hue':'')}
if(cat=='Optics'){const L=S.lens||(S.lens={});for(const[k,n]of[['dist','Distortion'],['ca','Colour fringe'],['vig','Lens vignette']])slider(box,n,-100,100,L[k]||0,v=>(S.lens||(S.lens={}))[k]=v)}
if(cat=='Profile'){const r=row(box,true);for(const n in PROFILES)btn(r,n,()=>{snap();S.profile=n;ui();draw()},(S.profile||'Standard')==n)}}
Object.assign(LOOKS,{'Black & white':{sat:-100,con:15},Burn:{con:35,exp:-8,temp:25,vig:40},Boost:{sat:20,vib:30,cla:25,con:12},Cool:{temp:-35,con:10},Vintage:{temp:25,sat:-25,c0:30,vig:30,grain:25},Dream:{blur:35,exp:8,sh:20},Noir:{sat:-100,con:45,vig:55,grain:30},Matte:{c0:35,c4:-15,con:8}});
function looks(){const box=$('panels'),img=small(base,90),thumb=g=>{const old=S;S={g,masks:[],profile:old.profile};const u=renderCPU(img).toDataURL();S=old;return u};
const find=document.createElement('input');find.className='field';find.placeholder='Search effects';find.value=query;box.append(find);const list=document.createElement('div');box.append(list);
const fill=()=>{list.textContent='';const strip=(title,L)=>{L=L.filter(q=>q[0].toLowerCase().includes(query.toLowerCase()));if(!L.length)return;const h=document.createElement('b');h.textContent=title;list.append(h);const r=row(list);for(const[n,g,i]of L){const b=btn(r,'',()=>{snap();S.g={...g};pick=i;last={name:n,g,amt:100};ui();draw()},last?.name==n);b.classList.add('look');const m=document.createElement('img'),t=document.createElement('span');m.src=thumb(g);m.alt='';t.textContent=n;b.append(m,t)}};
const all=Object.entries(LOOKS).map(([n,g])=>[n,g,-1]);strip('Favourites',all.filter(q=>favs.includes(q[0])));strip('Effects',all);strip('My presets',presets.map((q,i)=>[q.name,q.g,i]))};
find.oninput=()=>{query=find.value;fill()};fill();
if(last){slider(box,'Strength',0,100,last.amt,v=>{last.amt=v;S.g=Object.fromEntries(Object.entries(last.g).map(([k,n])=>[k,/^[smh]H$/.test(k)?n:n*v/100]))});const r=row(box,true);
btn(r,(favs.includes(last.name)?'★':'☆')+' Favourite',()=>{favs=favs.includes(last.name)?favs.filter(n=>n!=last.name):[...favs,last.name];try{localStorage.setItem('darkroom-favs',JSON.stringify(favs))}catch{}ui()});
btn(r,'Paint this effect',()=>{snap();const a={...S.g};S.g={};newMask();S.masks[sel].adj=a;mode='Masks';use('brush')})}
const name=document.createElement('input');name.className='field';name.placeholder='Name this preset';box.append(name);const r=row(box,true);
btn(r,'Save preset',()=>{presets.push({name:name.value.trim()||'Preset '+(presets.length+1),g:{...S.g}});pick=presets.length-1;keep();ui()});btn(r,'Import Lightroom',()=>$('lr').click());
if(presets[pick]){if(dl)btn(r,'Export Lightroom',()=>exportPreset(presets[pick]));btn(r,'Delete',()=>{presets.splice(pick,1);pick=-1;keep();ui()})}}
function addItem(text,extra){snap();S.items.push({text,x:.5,y:.5,size:8,font:'Manrope',color:'#ffffff',bold:true,op:100,blend:'source-over',...extra});item=S.items.length-1;ovtab='Adjust';ui();paint()}
function addOverlay(id,extra){const a=asset(id);snap();const o=orient(frame(base,S.crop));S.items.push({img:id,x:.5,y:.5,size:Math.round(100*Math.max(1,o.height/o.width*a.width/a.height)),op:70,blend:'screen',rot:0,fade:0,...extra});item=S.items.length-1;ui();paint()}
let ovtab='Add';const thumbs={};
function overlayPanel(){const box=$('panels');if(!S.items[item]?.img){const i=S.items.findLastIndex(q=>q.img);item=i;if(i>=0)paint()}
const t=S.items[item]?.img?S.items[item]:null;if(!t){ovtab='Add';ovt='move'}
if(t){const r=row(box);r.classList.add('seg');for(const n of['Add','Adjust','Area','Arrange'])btn(r,n,()=>{ovtab=n;ovt='move';ui();paint()},ovtab==n)}
if(ovtab=='Add'){const r=row(box),mine=btn(r,'',()=>$('ovl').click());mine.classList.add('look','plus');mine.innerHTML='<i>+</i><span>My image</span>';
for(const n in GEN){const id='gen:'+n,b=btn(r,'',()=>addOverlay(id,n=='Colour wash'?{blend:'soft-light'}:n=='Fog'?{blend:'source-over'}:{}));b.classList.add('look');if(!thumbs[id]){const c=C(96,96),x=X(c);x.fillStyle='#10131a';x.fillRect(0,0,96,96);x.drawImage(asset(id),-24,0,144,96);thumbs[id]=c.toDataURL()}const m=new Image();m.src=thumbs[id];m.alt='';const l=document.createElement('span');l.textContent=n;b.append(m,l)}return}
const act=(r,icon,name,fn,on)=>tile(r,icon,name,fn,on);
if(ovtab=='Adjust'){chips(box,'Blend',BLENDS.map(n=>[n,n=='source-over'?'normal':n]),t.blend,v=>t.blend=v);slider(box,'Opacity',0,100,t.op,v=>t.op=v);slider(box,'Size',5,400,t.size,v=>t.size=v);slider(box,'Rotate',-180,180,t.rot,v=>t.rot=v);slider(box,'Soft edges',0,100,t.fade,v=>t.fade=v)}
if(ovtab=='Area'){const r=row(box);for(const[k,i,n]of[['move','edit','Move'],['erase','brush','Erase'],['restore','undo','Restore'],['lasso','lasso','Lasso']])act(r,i,n,()=>{ovt=k;ui();paint()},ovt==k);act(r,'theme','Invert',()=>{snap();t.inv=!t.inv;ui();paint()},t.inv);act(r,'redo','Reset',()=>{snap();t.cut=[];t.inv=false;ui();paint()});if(ovt=='erase'||ovt=='restore')slider(box,'Brush size',2,60,size,v=>size=v)}
if(ovtab=='Arrange'){const r=row(box),move=d=>{const k=clamp(item+d,0,S.items.length-1);snap();[S.items[item],S.items[k]]=[S.items[k],S.items[item]];item=k;ui();paint()};
act(r,'Crop','Fill',()=>{snap();const a=asset(t.img),o=orient(frame(base,S.crop));Object.assign(t,{x:.5,y:.5,rot:0,size:Math.round(100*Math.max(1,o.height/o.width*a.width/a.height))});ui();paint()});
act(r,'clone','Flip',()=>{snap();t.mirror=!t.mirror;paint()});act(r,'redo','Forward',()=>move(1));act(r,'undo','Back',()=>move(-1));act(r,'heal','Delete',()=>{snap();S.items.splice(item,1);item=-1;ovtab='Add';ovt='move';ui();paint()})}}
function chips(box,title,list,cur,set){const h=document.createElement('b');h.textContent=title;box.append(h);const r=row(box);for(const[v,n]of list){const b=btn(r,n,()=>{snap();set(v);for(const q of r.children)q.classList.toggle('on',q==b);paint()},v==cur)}}
const toHex=(h,l)=>{const f=n=>{const k=(n+h/30)%12,v=l/100-Math.min(l,100-l)/100*Math.max(-1,Math.min(k-3,9-k,1));return Math.round(v*255).toString(16).padStart(2,'0')};return'#'+f(0)+f(8)+f(4)};
function picker(box,value,set){const h=document.createElement('b');h.textContent='Colour';box.append(h);const r=row(box);let hu=0,li=50;
for(const c of['#ffffff','#000000','#8b919d','#ff4d4d','#ff9f1a','#ffd93d','#3ecf8e','#22c1dc','#5b9dff','#8b5cf6','#ff5fa2']){const b=btn(r,'',()=>{snap();set(c);paint()},false);b.style.cssText='background:'+c+';width:34px;padding:0;border-radius:50%';b.setAttribute('aria-label','Colour '+c)}
slider(box,'Hue',0,359,0,v=>{hu=v;set(toHex(hu,li))},'hue');slider(box,'Lightness',0,100,50,v=>{li=v;set(toHex(hu,li))})}
function decor(){if(mode=='Overlays')return overlayPanel();const box=$('panels');
if(mode=='Frames'){const F=S.frame||{style:'',color:'#ffffff',width:4},set=o=>{snap();S.frame={...F,...o};ui();paint()};const r=row(box,true);for(const n of['None','Solid','Line','Instant','Rounded','Cinema'])btn(r,n,()=>set({style:n=='None'?'':n}),(F.style||'None')==n);
picker(box,F.color,v=>S.frame={...F,...S.frame,color:v});slider(box,'Width',1,15,F.width,v=>S.frame={...F,width:v});return}
const t=S.items[item]&&!S.items[item].img?S.items[item]:null;
if(mode=='Text'){const r=row(box,true);btn(r,'+ Add text',()=>addItem('Your text'));btn(r,'Load my font',()=>$('font').click())}
else{const r=row(box,true);for(const e of['★','♥','✦','➜','✓','😀','😎','🔥','🎉','🌸','🌿','☀️','🌙','✈️','📷','🎵','👑','💬'])btn(r,e,()=>addItem(e,{size:16})).classList.add('big')}
if(!t)return;
if(mode=='Text'){const a=document.createElement('textarea');a.className='field';a.rows=2;a.value=t.text;a.onfocus=snap;a.oninput=()=>{t.text=a.value;paint()};box.append(a);
chips(box,'Font',FONTS.map(n=>[n,n]),t.font,v=>{t.font=v;document.fonts.load('20px "'+v+'"').then(paint)})}
const r=row(box,true);if(mode=='Text'){btn(r,'Bold',()=>{snap();t.bold=!t.bold;ui();paint()},t.bold);btn(r,'Italic',()=>{snap();t.italic=!t.italic;ui();paint()},t.italic)}
btn(r,'Delete',()=>{snap();S.items.splice(item,1);item=-1;ui();paint()});
slider(box,'Size',2,40,t.size,v=>t.size=v);slider(box,'Opacity',0,100,t.op,v=>t.op=v);slider(box,'Rotate',-180,180,t.rot||0,v=>t.rot=v);picker(box,t.color,v=>t.color=v);
chips(box,'Blend',BLENDS.map(n=>[n,n=='source-over'?'normal':n]),t.blend,v=>t.blend=v)}
function describe(a,b){const A=JSON.parse(a),B=JSON.parse(b),same=(x,y)=>JSON.stringify(x)==JSON.stringify(y),names={};for(const L of Object.values(CATS))for(let i=0;i<L.length;i+=2)names[L[i]]=L[i+1];
const adj=(x={},y={})=>{const k=Object.keys({...x,...y}).filter(k=>(x[k]||0)!=(y[k]||0));if(!k.length)return'';if(k.length>1)return'Several adjustments';const q=k[0],n=names[q]||(/^[crgb]\d$/.test(q)?'Tone curve':/^[hsl]\d$/.test(q)?'Colour mixer':'Adjustment');return n+' '+(y[q]||0)};
if(B.fix.length!=A.fix.length){const o=B.fix.at(-1)||{};return B.fix.length<A.fix.length?'Retouch removed':o.db?(o.db>0?'Dodge':'Burn'):o.rs?'Restore':o.w?'Liquify':o.fs?(o.fs=='tone'?'Tone brush':'Texture brush'):o.heal?'Heal':'Clone'}
if(!same(A.g,B.g))return adj(A.g,B.g)||'Adjustment';if(A.masks.length!=B.masks.length)return B.masks.length>A.masks.length?'Added mask':'Deleted mask';
for(let i=0;i<B.masks.length;i++)if(!same(A.masks[i],B.masks[i]))return'Mask '+(i+1)+': '+(adj(A.masks[i].adj,B.masks[i].adj)||'area changed');
if((A.items||[]).length!=(B.items||[]).length)return(B.items||[]).length>(A.items||[]).length?'Added layer item':'Deleted layer item';
for(const[k,n]of[['items','Text or overlay change'],['crop','Crop'],['angle','Straighten'],['pv','Perspective'],['ph','Perspective'],['turn','Rotate'],['mirror','Flip'],['lut','LUT'],['profile','Profile'],['lens','Optics'],['frame','Frame'],['fsR','Frequency radius']])if(!same(A[k],B[k]))return n;return''}
function jump(n){const all=[...hist,copy(),...future.slice().reverse()];S=JSON.parse(all[n]);hist=all.slice(0,n);future=all.slice(n+1).reverse();sel=Math.min(sel,S.masks.length-1);item=-1;rebuild();ui()}
function historyPanel(){const box=$('panels'),all=[...hist,copy(),...future.slice().reverse()],h=document.createElement('b');h.textContent='History';box.append(h);
for(let i=all.length-1;i>=0;i--){const name=i?describe(all[i-1],all[i]):'Start';if(!name&&i!=hist.length)continue;const b=btn(box,name||'Current',()=>jump(i),i==hist.length);b.style.cssText='display:block;width:100%;text-align:left;margin:4px 0'+(i>hist.length?';opacity:.45':'')}}
function use(t){tool=t;cloneSrc=cloneOff=null;ui();draw()}
function ui(){const sc=document.querySelector('aside').scrollTop,sx=[...document.querySelectorAll('aside .row')].map(r=>r.scrollLeft);for(const i of['zoom','top','tools','sub','opts','layers','mops','panels','cats'])$(i).textContent='';$('cats').style.display='none';
const t=document.createElement('b');t.textContent='Darkroom';t.title=G?'GPU processing':'CPU processing';$('top').append(t);
tbtn('open','Open photo',()=>$('file').click());tbtn('undo','Undo',()=>time(hist,future));tbtn('redo','Redo',()=>time(future,hist));
const c=tbtn('eye','Hold to see original',()=>{});c.onpointerdown=()=>{if(!cache)return;compare=true;paint()};c.onpointerup=c.onpointerleave=c.onpointercancel=()=>{if(compare){compare=false;paint()}};
if(S)btn('zoom','History',()=>{mode='History';use('pan')},mode=='History');
if(S)btn('zoom','Split',()=>{split=split==null?.5:null;if(split!=null){tool='pan';if(mode!='Edit'&&mode!='Presets')mode='Edit'}ui();draw()},split!=null);
for(const[n,z]of[['−',1/1.5],['Fit',0],['+',1.5]])btn('zoom',n,()=>{zoom=z?clamp(zoom*z,1,8):1;fit();draw()});
if(dl&&S)btn('top','Export',()=>{mode='Export';split=null;use('pan')},mode=='Export'||true);
tbtn('theme','Light or dark',()=>{const d=document.documentElement;d.dataset.theme=d.dataset.theme=='light'?'dark':'light'});
$('tray').textContent='';if(docs.length>1)docs.forEach((d,i)=>{const b=btn('tray','',()=>openDoc(i),i==cur),m=new Image();m.src=d.thumb;m.alt='Photo '+(i+1);b.append(m)});
for(const n of['Presets','Edit','Crop','Masks','Retouch','Overlays','Text','Stickers','Frames'])tile('tools',n,n=='Presets'?'Effects':n,()=>{mode=n;if(!S)return ui();use(n=='Crop'?'crop':n=='Retouch'?'heal':n=='Masks'?(sel<0?'radial':'edit'):/Text|Stickers|Frames|Overlays/.test(n)?'place':'pan')},n==mode);
$('hint').textContent=msg||{dodge:'Paint to lighten.',burn:'Paint to darken.',restore:'Paint to erase retouching and bring back the original.',ftone:'Paint to even out blotchy colour and keep the texture.',ftex:'Tap or paint over blemishes to replace texture only.',wb:'Tap something that should be neutral grey or white.',place:mode=='Overlays'&&ovt!='move'?'Draw on the selected overlay.':mode=='Frames'?'':'Tap an item to select it, then drag to move.',pan:'',crop:'Drag the corners or inside the frame.',edit:'Drag dots to move, resize or rotate the mask.',brush:'Paint over the area.',lasso:'Draw around the area.',radial:'Drag from the centre outwards.',linear:'Drag from full effect to none.',color:'Tap a colour to select it.',heal:'Tap a blemish to remove it.',clone:cloneSrc?'Paint to copy.':'Tap the spot to copy from.',liquify:'Drag to push, or tap to bloat and pinch.'}[tool];msg='';V.style.touchAction=tool=='pan'&&split==null?'auto':'none';
if(!S){$('panels').textContent='Open a photo to see your editing controls.';return}
if(mode=='History')historyPanel();if(mode=='Export'){exportPanel();wmPanel();const r=row($('panels'),true);btn(r,'Delete saved session',forget)}if(mode=='Presets')looks();if(/Text|Stickers|Frames|Overlays/.test(mode))decor();
if(mode=='Edit'){btn('sub','Auto enhance',()=>{snap();const p=X(base).getImageData(0,0,base.width,base.height).data;let s=0;for(let i=0;i<p.length;i+=40)s+=p[i+1];s/=p.length/40;Object.assign(S.g,{exp:Math.round(clamp(Math.log2(118/(s||1))*35,-40,40)),con:12,sh:18,hi:-15,vib:20,cla:15});ui();draw()});if(docs.length>1)btn('sub','Apply to all photos',applyAll);btn('sub','Histogram',()=>{showHist=!showHist;ui();paint()},showHist);btn('sub','Clipping',()=>{showClip=!showClip;ui();paint()},showClip);btn('sub','Reset edits',()=>{snap();S.g={};S.lens={};S.profile='Standard';ui();draw()});adjust(S.g,true)}
if(mode=='Crop'){btn('mops','Rotate 90°',()=>{snap();S.turn=((S.turn||0)+(S.mirror?3:1))%4;msg='Rotated. Tap another tab to see it.';ui();draw()});btn('mops','Flip',()=>{snap();S.mirror=!S.mirror;msg='Flipped. Tap another tab to see it.';ui();draw()});for(const[n,r]of[['Free',0],['Original',base.width/base.height],['1:1',1],['4:5',.8],['3:2',1.5],['16:9',16/9],['9:16',9/16]])btn('sub',n,()=>setRatio(r));btn('sub','Reset',()=>{snap();S.crop={x:0,y:0,w:1,h:1};S.angle=0;S.ratio=0;S.pv=S.ph=0;ui();draw()});slider('opts','Straighten',-45,45,S.angle||0,v=>S.angle=v);slider('opts','Vertical',-60,60,S.pv||0,v=>S.pv=v);slider('opts','Horizontal',-60,60,S.ph||0,v=>S.ph=v)}
if(mode=='Retouch'){for(const[k,n]of[['heal','Heal'],['clone','Clone'],['liquify','Liquify'],['ftone','Tone'],['ftex','Texture'],['restore','Restore'],['dodge','Dodge'],['burn','Burn']])tile('sub',k=='dodge'?'eye':k=='burn'?'theme':k=='ftone'?'brush':k=='ftex'?'heal':k=='restore'?'undo':k,n,()=>use(k),tool==k);slider('opts','Tool size',1,40,size,v=>size=v);if(tool=='dodge'||tool=='burn'){slider('opts','Exposure',1,100,dbPower,v=>dbPower=v);const r=row($('opts'));r.style.padding='6px 0';for(const n of['All','Shadows','Midtones','Highlights'])btn(r,n,()=>{dbRange=n;ui()},dbRange==n)}if(/^ft/.test(tool)){slider('opts','Strength',5,100,power,v=>power=v);slider('opts','Radius',2,30,fsR(),v=>S.fsR=v)}if(tool=='liquify'){for(const k of['push','bloat','pinch'])btn('mops',k[0].toUpperCase()+k.slice(1),()=>{liq=k;ui()},k==liq);slider('opts','Strength',5,100,power,v=>power=v)}}
if(mode=='Masks'){for(const[k,n]of[['radial','Radial'],['linear','Linear'],['brush','Brush'],['lasso','Lasso'],['color','Colour'],['edit','Move']])tile('sub',k,n,()=>use(k),tool==k);
const add=(type,extra)=>{snap();newMask();const k=S.masks[sel];k.shapes.push(type);Object.assign(k,extra);use(extra.sky?'brush':'edit')};
tile('sub','color','Luminosity',()=>add({t:'all'},{lo:65,hi:100}));tile('sub','subject','Subject',()=>add({t:'subject'},{}));tile('sub','sky','Sky',()=>add({t:'sky',tol:18},{sky:'Blue sky',feather:10}));
S.masks.forEach((m,i)=>btn('layers','Mask '+(i+1),()=>{sel=i;use('edit')},i==sel));btn('layers','+ New mask',()=>{snap();newMask();use('radial')});
if(/brush/.test(tool))slider('opts','Tool size',1,40,size,v=>size=v);const m=S.masks[sel];
if(m){const flip=(t,k)=>btn('mops',t,()=>{snap();m[k]=!m[k];ui();draw()},m[k]);btn('mops','Erase',()=>{erase=!erase;ui()},erase);flip('Invert','inv');flip('Overlay','show');flip('Hide','off');
btn('mops','Duplicate',()=>{snap();S.masks.push(JSON.parse(JSON.stringify(m)));sel=S.masks.length-1;ui();draw()});btn('mops','Delete',()=>{snap();S.masks.splice(sel,1);sel=-1;use('radial')});if(dl)btn('mops','Export cutout',()=>save(true));
slider('opts','Amount',0,100,m.amt??100,v=>m.amt=v);slider('opts','Feather',0,100,m.feather,v=>m.feather=v);
{const r=row($('opts'),true);r.style.padding='6px 0';for(const[n,lo,hi]of[['All tones',0,100],['Shadows',0,35],['Midtones',30,70],['Highlights',65,100]])btn(r,n,()=>{snap();m.lo=lo;m.hi=hi;ui();draw()},(m.lo??0)==lo&&(m.hi??100)==hi);slider('opts','Darkest',0,100,m.lo??0,v=>m.lo=v);slider('opts','Brightest',0,100,m.hi??100,v=>m.hi=v)}const cs=m.shapes.filter(q=>q.t=='color').pop();if(cs)slider('opts','Colour range',10,200,cs.tol,v=>cs.tol=v);
const sk=m.shapes.find(q=>q.t=='sky');if(sk){const r=row($('opts'),true);r.style.padding='6px 0';for(const n of[...Object.keys(SKIES),'No new sky'])btn(r,n,()=>{snap();m.sky=SKIES[n]?n:'';ui();draw()},(m.sky||'No new sky')==n);btn(r,'My sky photo',()=>$('sky').click(),m.sky=='Photo');slider('opts','Sky detection',5,45,sk.tol,v=>sk.tol=v)}
adjust(m.adj,false)}}
document.querySelector('aside').scrollTop=sc;document.querySelectorAll('aside .row').forEach((r,i)=>r.scrollLeft=sx[i]||0)}
const at=e=>{const b=V.getBoundingClientRect();return[(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]};
const pos=e=>{const[u,v]=unorient(...at(e)),c=view(),W=base.width,H=base.height,[kv,kh]=keys(),fx=c.x+u*c.w,fy=.5+(c.y+v*c.h-.5)*tilt(kh,fx),x=(fx-.5)*tilt(kv,fy)*W,y=(fy-.5)*H,a=-(S.angle||0)*Math.PI/180,k=zoomK();return[.5+(x*Math.cos(a)-y*Math.sin(a))/k/W,.5+(x*Math.sin(a)+y*Math.cos(a))/k/H]};
let grip;const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function setRatio(r){snap();S.ratio=r;if(r){const q=base.width/base.height,w=Math.min(1,r/q),h=Math.min(1,q/r);S.crop={x:(1-w)/2,y:(1-h)/2,w,h}}draw()}
function dragCrop(p){const c=S.crop;if(!grip.corner){c.x=clamp(c.x+p[0]-grip.last[0],0,1-c.w);c.y=clamp(c.y+p[1]-grip.last[1],0,1-c.h);grip.last=p;return}
const[ax,ay]=grip.anchor,sx=grip.sx,sy=grip.sy,maxW=sx>0?1-ax:ax,maxH=sy>0?1-ay:ay;let w=clamp((p[0]-ax)*sx,.05,maxW),h=clamp((p[1]-ay)*sy,.05,maxH);
if(S.ratio){const k=base.width/base.height/S.ratio;h=w*k;if(h>maxH){h=maxH;w=h/k}}S.crop={x:sx>0?ax:ax-w,y:sy>0?ay:ay-h,w,h}}

function stamp(p,heal){const M=Math.max(base.width,base.height),r=size/200,R=r*M;let dx,dy;
if(heal){const x=X(base),n=R*2|0||2,at=(px,py)=>x.getImageData(px-R,py-R,n,n).data,cx=p[0]*base.width,cy=p[1]*base.height,T=at(cx,cy);let best=1e18;
for(let k=0;k<12;k++){const ox=Math.cos(k*.524)*R*2.3,oy=Math.sin(k*.524)*R*2.3,Q=at(cx+ox,cy+oy);let e=0;for(let i=0;i<n*n;i++){if(Math.hypot(i%n-R,(i/n|0)-R)<R*.75)continue;for(let j=0;j<3;j++)e+=(T[i*4+j]-Q[i*4+j])**2;if(!Q[i*4+3])e+=1e6}if(e<best){best=e;dx=ox/base.width;dy=oy/base.height}}}
else{cloneOff=cloneOff||[cloneSrc[0]-p[0],cloneSrc[1]-p[1]];[dx,dy]=cloneOff}
const op={x:p[0],y:p[1],r,dx,dy,heal};S.fix.push(op);base=healed(base,[op]);draw()}
V.onpointerdown=e=>{if(S&&tool=='pan'&&split!=null){V.setPointerCapture(e.pointerId);grip={split:true};split=clamp(at(e)[0],0,1);paint();return}
if(tool=='pan'||!S)return;V.setPointerCapture(e.pointerId);
if(tool=='place'){const[u,v]=at(e);const o=S.items[item];if(mode=='Overlays'&&ovt!='move'&&o?.img){snap();const q={t:ovt=='lasso'?'lasso':'brush',e:ovt!='restore',r:size/(2*o.size),p:[local(o,[u,v])]};o.cut=[...(o.cut||[]),q];grip={cut:q,item:o};paint();return}item=S.items.findLastIndex(t=>(mode=='Overlays')==!!t.img&&Math.abs(u-t.x)<t.w/2+.02&&Math.abs(v-t.y)<t.h/2+.02);if(item>=0){snap();grip={item:S.items[item],last:[u,v]}}ui();paint();return}

if(tool=='crop'){snap();const p=at(e),c=S.crop,b=V.getBoundingClientRect();grip={last:p};for(const a of[0,1])for(const d of[0,1])if(Math.hypot((c.x+a*c.w-p[0])*b.width,(c.y+d*c.h-p[1])*b.height)<28)grip={corner:true,anchor:[c.x+(1-a)*c.w,c.y+(1-d)*c.h],sx:a?1:-1,sy:d?1:-1};return}
const p=pos(e),px=[p[0]*base.width,p[1]*base.height];
if(tool=='clone'&&!cloneSrc){cloneSrc=p;ui();return}
if(tool=='wb'){const x=clamp(px[0]-2,0,base.width-5),y=clamp(px[1]-2,0,base.height-5),d=X(base).getImageData(x,y,5,5).data,e=2**((S.g.exp||0)/60),k=1+(S.g.con||0)/130,[R,Gr,B]=[0,1,2].map(z=>{let t=0;for(let i=z;i<d.length;i+=4)t+=d[i];return(t/25*e-128)*k+128});
if(Math.max(R,Gr,B)>252||Math.max(R,Gr,B)<12){msg='That spot is too bright or too dark. Try another.';ui();return}
snap();S.g.temp=Math.round(clamp((B-R)/.8,-100,100));S.g.tint=Math.round(clamp((Gr-(R+B)/2)/.3,-100,100));tool='pan';msg='White balance set.';ui();draw();return}
if(tool=='edit'&&sel<0)return;snap();
if(/^(ft|restore|dodge|burn)/.test(tool)){drag={last:p};freqStamp(p);return}
if(tool=='liquify'){drag={last:p};if(liq!='push')liquify(p,p);return}
if(tool=='heal'||tool=='clone'){cloneOff=null;drag={last:p};stamp(p,tool=='heal');return}
const h=handles().find(h=>Math.hypot(h.p[0]-px[0],h.p[1]-px[1])<20*unit());
if(h){drag={h,last:p,live:true};return}
if(tool=='edit'){drag={all:S.masks[sel].shapes,last:p,live:true};draw();return}
if(sel<0)newMask();const m=S.masks[sel],s={t:tool,e:erase};
if(tool=='color'){const c=X(base).getImageData(Math.min(base.width-1,px[0]),Math.min(base.height-1,px[1]),1,1).data;s.c=[c[0],c[1],c[2]];s.tol=60;m.shapes.push(s);ui();draw();return}
if(tool=='brush'){s.r=size/200/zoom**.5;s.p=[p]}else if(tool=='lasso')s.p=[p];else s.a=s.b=p;
m.shapes.push(s);drag={s,live:true};draw()};
function shift(s,d){if(s.a){s.a=[s.a[0]+d[0],s.a[1]+d[1]];s.b=[s.b[0]+d[0],s.b[1]+d[1]]}else{const o=s.o||[0,0];s.o=[o[0]+d[0],o[1]+d[1]]}}
V.onpointermove=e=>{if(grip?.split){if(e.buttons){split=clamp(at(e)[0],0,1);paint()}return}if(tool=='place'){if(grip&&e.buttons){const p=at(e),t=grip.item;if(grip.cut){grip.cut.p.push(local(t,p));paint();return}t.x+=p[0]-grip.last[0];t.y+=p[1]-grip.last[1];grip.last=p;paint()}return}if(tool=='crop'){if(grip&&e.buttons){dragCrop(at(e));draw()}return}if(!drag||!e.buttons)return;const p=pos(e),{s,h,all,last}=drag;
if(s){if(s.p)s.p.push(p);else s.b=p}
else if(all){for(const q of all)shift(q,[p[0]-last[0],p[1]-last[1]]);drag.last=p}
else if(h){const t=h.s;if(h.k=='c'){shift(t,[p[0]-last[0],p[1]-last[1]]);drag.last=p}else if(h.k=='a'||h.k=='b')t[h.k]=p;else{const q=rad(t),x=p[0]*base.width-q.c[0],y=p[1]*base.height-q.c[1];
if(h.k=='r')t.ang=Math.atan2(y,x)+Math.PI/2;else{const len=Math.max(3,Math.abs(h.k=='x'?x*Math.cos(q.g)+y*Math.sin(q.g):y*Math.cos(q.g)-x*Math.sin(q.g)));t.b=h.k=='x'?[t.a[0]+len/base.width,t.b[1]]:[t.b[0],t.a[1]+len/base.height]}}}
else{if(/^(ft|restore|dodge|burn)/.test(tool)&&Math.hypot(p[0]-last[0],p[1]-last[1])>size/400){freqStamp(p);drag.last=p}if(tool=='liquify'&&Math.hypot(p[0]-last[0],p[1]-last[1])>size/800){liquify(last,p);drag.last=p}if(tool=='clone'&&Math.hypot(p[0]-last[0],p[1]-last[1])>size/500){drag.last=p;stamp(p,false)}return}
draw()};
V.onpointerup=V.onpointercancel=()=>{grip=null;if(drag){if(drag.s&&(drag.s.t=='radial'||drag.s.t=='linear'))tool='edit';drag=null;ui();draw()}};
$('sky').onchange=async e=>{const f=e.target.files[0],m=S&&S.masks[sel];if(!f||!m)return;try{skyPhoto=small(await createImageBitmap(f),2400);skyId++;snap();m.sky='Photo'}catch{msg='That sky photo could not be opened.'}e.target.value='';ui();draw()};
const MAP={Contrast2012:'con',Highlights2012:'hi',Shadows2012:'sh',Clarity2012:'cla',Vibrance:'vib',Saturation:'sat',GrainAmount:'grain',SplitToningShadowHue:'sH',SplitToningShadowSaturation:'sA',ColorGradeMidtoneHue:'mH',ColorGradeMidtoneSat:'mA',SplitToningHighlightHue:'hH',SplitToningHighlightSaturation:'hA',SplitToningBalance:'bal',Whites2012:'wh',Blacks2012:'bk',Dehaze:'dz',Texture:'tex',LuminanceSmoothing:'nr',ColorNoiseReduction:'cnr'};
BANDS.forEach((n,i)=>{MAP['HueAdjustment'+n]='h'+i;MAP['SaturationAdjustment'+n]='s'+i;MAP['LuminanceAdjustment'+n]='l'+i});
function readPreset(t){const get=k=>{const m=t.match(new RegExp('(?:crs:|\\b)'+k+'(?:\\s*=\\s*"?|>)\\s*([+-]?[0-9.]+)'));return m?+m[1]:null},g={};let found=0;const set=(k,v)=>{if(v!==null&&!isNaN(v)){g[k]=Math.round(v);found++}};
for(const k in MAP)set(MAP[k],get(k));
const ex=get('Exposure2012');if(ex!==null)set('exp',clamp(ex*60,-100,100));
let v=get('IncrementalTemperature');if(v===null&&get('Temperature')!==null)v=clamp((get('Temperature')-5500)/50,-100,100);set('temp',v);set('tint',get('IncrementalTint')??get('Tint'));
v=get('Sharpness');if(v!==null)set('shp',v/1.5);v=get('PostCropVignetteAmount');if(v!==null)set('vig',-v);
if(/ConvertToGrayscale\s*(=\s*"?|>)\s*true/i.test(t))g.sat=-100;
for(const[suf,key]of[['','c'],['Red','r'],['Green','g'],['Blue','b']]){const m=t.match(new RegExp('ToneCurvePV2012'+suf+'\\s*(?:>|=\\s*\\{)([\\s\\S]*?)(?:</crs:ToneCurvePV2012'+suf+'>|\\})')),n=m?(m[1].replace(/rdf:\w+/g,'').match(/\d+/g)||[]).map(Number):[],pts=[];for(let i=0;i+1<n.length;i+=2)pts.push([n[i],n[i+1]]);
const curve=x=>{let i=0;while(i<pts.length-2&&x>pts[i+1][0])i++;const[a,b]=[pts[i],pts[i+1]];return a[1]+(b[1]-a[1])*clamp((x-a[0])/(b[0]-a[0]||1),0,1)};
[0,64,128,191,255].forEach((x,i)=>{let d=pts.length>1?(curve(x)-x)/.64:0;if(d)set(key+i,clamp(d,-100,100))})}
return found?g:null}
const esc=t=>t.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
function writePreset(p){const g=p.g,a={PresetType:'Normal',UUID:Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase(),Version:'15.0',ProcessVersion:'11.0',HasSettings:'True',SupportsAmount:'False',SupportsColor:'True',SupportsMonochrome:'True',SupportsNormalDynamicRange:'True',SupportsSceneReferred:'True',SupportsOutputReferred:'True',Exposure2012:((g.exp||0)/60).toFixed(2)};
for(const k in MAP)a[k]=g[MAP[k]]||0;Object.assign(a,{IncrementalTemperature:g.temp||0,IncrementalTint:g.tint||0,Sharpness:Math.round((g.shp||0)*1.5),PostCropVignetteAmount:-(g.vig||0),ToneCurveName2012:'Custom'});
const curve=(suf,key)=>'<crs:ToneCurvePV2012'+suf+'><rdf:Seq>'+[0,64,128,191,255].map((x,i)=>'<rdf:li>'+x+', '+Math.round(clamp(x+(g[key+i]||0)*.64,0,255))+'</rdf:li>').join('')+'</rdf:Seq></crs:ToneCurvePV2012'+suf+'>';
return '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:crs="http://ns.adobe.com/camera-raw-settings/1.0/" '+Object.entries(a).map(([k,v])=>'crs:'+k+'="'+v+'"').join(' ')+'><crs:Name><rdf:Alt><rdf:li xml:lang="x-default">'+esc(p.name)+'</rdf:li></rdf:Alt></crs:Name>'+curve('','c')+curve('Red','r')+curve('Green','g')+curve('Blue','b')+'</rdf:Description></rdf:RDF></x:xmpmeta>'}
async function exportPreset(p){const base=p.name.replace(/[^\w \-]/g,'').trim()||'preset',x=writePreset(p);try{await dl.save(dl.direct?{filename:base+'.xmp',data:new Blob([x])}:{filename:base+'.zip',data:zipAll([[base+'.xmp',x]])});msg='Preset exported.'}catch{msg='Not exported. Tap Export Lightroom to try again.'}ui()}
$('lr').onchange=async e=>{let n=0,bad=0;for(const f of e.target.files){const t=await f.text(),g=readPreset(t);if(g){presets.push({name:f.name.replace(/\.(xmp|lrtemplate)$/i,''),g});n++}else bad++}e.target.value='';if(n){pick=presets.length-1;if(S){snap();S.g={...presets[pick].g}}}msg='Imported '+n+' preset(s).'+(bad?' '+bad+' had no settings Darkroom can use.':'');keep();ui();draw()};
const PHONE=/iPhone|iPad|Android/i.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Mac/.test(navigator.userAgent),MAXP=PHONE?16.7e6:50e6;
async function decode(file){const b=await createImageBitmap(file),k=Math.min(1,Math.sqrt(MAXP/(b.width*b.height))),c=C(Math.floor(b.width*k),Math.floor(b.height*k));X(c).drawImage(b,0,0,c.width,c.height);const info={w:b.width,h:b.height,reduced:k<1};b.close();return{c,info}}
let opening=false,exp={type:'jpeg',q:92,edge:0},working=false;
async function openDoc(i){if(opening)return;opening=true;try{const{c,info}=await decode(docs[i].file);if(cur>=0)Object.assign(docs[cur],{S,hist,future});cur=i;({S,hist,future}=docs[i]);full=c;docs[i].info=info;sel=-1;item=-1;zoom=1;tool='pan';mode='Edit';cache=null;if(info.reduced)msg='This photo is very large, so it was reduced to '+c.width+' × '+c.height+' for this device.';V.style.display='block';$('empty').hidden=true;rebuild()}catch{msg='That photo could not be opened.'}opening=false;ui()}
$('file').onchange=async e=>{const first=docs.length;for(const file of[...e.target.files].slice(0,30)){try{const{c}=await decode(file);docs.push({file,thumb:small(c,90).toDataURL(),hist:[],future:[],S:{g:{},masks:[],fix:[],items:[],crop:{x:0,y:0,w:1,h:1},angle:0}})}catch{msg='A file could not be opened. Try JPEG or PNG.'}}e.target.value='';if(docs.length>first)openDoc(first);else ui()};
async function saveLuts(){try{const list=[];for(const[id,T]of Object.entries(luts))list.push({id,name:T.name,n:T.n,px:X(T.c).getImageData(0,0,T.c.width,T.c.height)});await store('readwrite',o=>o.put(list,'luts'))}catch{msg='The LUT works now but could not be stored on this device.'}}
$('cube').onchange=async e=>{let bad=0;for(const file of e.target.files){const T=readCube(await file.text());if(!T){bad++;continue}const id='lut'+Date.now()+Object.keys(luts).length;luts[id]={...T,name:file.name.replace(/\.cube$/i,'')};if(S){snap();S.lut={id,amt:100}}}e.target.value='';msg=bad?bad+' file(s) were not 3D .cube LUTs.':'';await saveLuts();ui();draw()};
$('ovl').onchange=async e=>{const file=e.target.files[0];if(!file||!S)return;try{const id='user:'+Date.now();assets[id]=small(await createImageBitmap(file),2400);addOverlay(id,{size:60,blend:'source-over',op:100})}catch{msg='That image could not be opened.';ui()}e.target.value=''};
$('logo').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{wm.logo=small(await createImageBitmap(f),600).toDataURL('image/png');saveWm();loadLogo()}catch{msg='That logo could not be opened.'}e.target.value='';setTimeout(()=>{ui();draw()},100)};
$('font').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const n=f.name.replace(/\.\w+$/,''),face=new FontFace(n,await f.arrayBuffer());document.fonts.add(await face.load());FONTS.push(n);const t=S.items[item];if(t)t.font=n}catch{msg='That font could not be loaded.'}e.target.value='';ui();draw()};
function outSize(){const c=S.crop,w=Math.round(c.w*full.width),h=Math.round(c.h*full.height),k=exp.edge?Math.min(1,exp.edge/Math.max(w,h)):1,d=[Math.round(w*k),Math.round(h*k)];return(S.turn||0)%2?d.reverse():d}
function release(){if(G){for(const t of G.tex.values())G.g.deleteTexture(t);G.tex.clear();G.size='';for(const b of G.fb){G.g.deleteFramebuffer(b.f);G.g.deleteTexture(b.t)}G.fb=[]}}
async function build(cutout,m){release();const img=healed(full),c=C(img.width,img.height);X(c).drawImage(render(img),0,0);
if(cutout){X(c).globalCompositeOperation='destination-in';X(c).drawImage(raster(m,c.width,c.height,img),0,0)}
let o=cutout?frame(c,S.crop):decorate(orient(frame(c,S.crop)));
const k=exp.edge?Math.min(1,exp.edge/Math.max(o.width,o.height)):1;if(k<1){const r=C(Math.round(o.width*k),Math.round(o.height*k)),x=X(r);x.imageSmoothingQuality='high';x.drawImage(o,0,0,r.width,r.height);o=r}
if(!cutout)o=watermark(o);
const type=cutout?'png':exp.type,blob=await new Promise(r=>o.toBlob(r,'image/'+type,exp.q/100));if(!blob)throw 0;const real=blob.type.split('/')[1];
return{blob,o,type,real,ext:real=='jpeg'?'jpg':real}}
const pause=()=>new Promise(r=>setTimeout(r,60)),stem=d=>(d?.file.name||'photo').replace(/\.\w+$/,'');
async function save(cutout){if(!base||working)return;const m=S.masks[sel];if(cutout&&!m){msg='Select the mask you want to cut out first.';return ui()}
working=true;msg='Preparing your file. Large photos take longer.';ui();await pause();
try{const r=await build(cutout,m);await dl.save({filename:stem(docs[cur])+(cutout?'-cutout.':'-edited.')+r.ext,data:r.blob});
msg='Saved '+r.o.width+' × '+r.o.height+', '+(r.blob.size/1048576).toFixed(1)+' MB.'+(r.real!=r.type?' This browser cannot make '+r.type.toUpperCase()+', so it saved '+r.real.toUpperCase()+'.':'')}
catch{msg='Export did not finish. Try a smaller size, or tap Export again.'}
release();working=false;ui();draw()}
async function saveAll(){if(working||docs.length<2)return;working=true;opening=true;const keepS=S,keepFull=full,files=[],failed=[];
for(let i=0;i<docs.length;i++){msg='Exporting photo '+(i+1)+' of '+docs.length+'…';$('hint').textContent=msg;await pause();
try{S=i==cur?keepS:docs[i].S;full=i==cur?keepFull:(await decode(docs[i].file)).c;const r=await build(false);files.push([(i+1)+'-'+stem(docs[i])+'-edited.'+r.ext,new Uint8Array(await r.blob.arrayBuffer())])}catch{failed.push(i+1)}}
S=keepS;full=keepFull;release();
try{if(!files.length)throw 0;await dl.save({filename:'darkroom-batch.zip',data:zipAll(files)});msg='Saved '+files.length+' photo(s) in one zip.'+(failed.length?' Could not export photo '+failed.join(', ')+'.':'')}catch{msg='Batch export did not finish. Try a smaller size or fewer photos.'}
working=false;opening=false;ui();draw()}
function applyAll(){const look=JSON.stringify({g:S.g,lens:S.lens||{},profile:S.profile||'Standard',lut:S.lut||null});docs.forEach((d,i)=>{if(i==cur)return;d.hist.push(JSON.stringify(d.S));d.future=[];Object.assign(d.S,JSON.parse(look))});msg='Edits copied to '+(docs.length-1)+' other photo(s).';ui()}
let wm={on:false,text:'',pos:'Bottom right',size:25,op:70,logo:''},logo=null;try{Object.assign(wm,JSON.parse(localStorage.getItem('darkroom-wm')))}catch{}
function loadLogo(){logo=null;if(!wm.logo)return;const i=new Image();i.onload=()=>{logo=i;draw()};i.src=wm.logo}loadLogo();
function saveWm(){try{localStorage.setItem('darkroom-wm',JSON.stringify(wm))}catch{}}
function watermark(c){if(!wm.on||!(logo||wm.text))return c;const x=c.getContext('2d'),W=c.width,H=c.height,pad=Math.min(W,H)*.03;x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=wm.op/100;
let w=W*wm.size/100,h,px;if(logo)h=w*logo.height/logo.width;else{x.font='700 100px Manrope, sans-serif';px=100*w/Math.max(1,x.measureText(wm.text).width);h=px}
const X0=/left/.test(wm.pos)?pad:/right/.test(wm.pos)?W-w-pad:(W-w)/2,Y0=/Top/.test(wm.pos)?pad:/Bottom/.test(wm.pos)?H-h-pad:(H-h)/2;
if(logo)x.drawImage(logo,X0,Y0,w,h);else{x.font='700 '+px+'px Manrope, sans-serif';x.textBaseline='top';x.fillStyle='#fff';x.shadowColor='#000a';x.shadowBlur=px/8;x.fillText(wm.text,X0,Y0)}x.restore();return c}
function wmPanel(){const box=$('panels'),set=()=>{saveWm();ui();paint()},h=document.createElement('b');h.textContent='Watermark';box.append(h);let r=row(box,true);btn(r,wm.on?'On':'Off',()=>{wm.on=!wm.on;set()},wm.on);if(!wm.on)return;
btn(r,'Choose logo',()=>$('logo').click());if(wm.logo)btn(r,'Remove logo',()=>{wm.logo='';loadLogo();set()});
if(!wm.logo){const i=document.createElement('input');i.className='field';i.placeholder='Your name or studio';i.value=wm.text;i.oninput=()=>{wm.text=i.value;saveWm();paint()};box.append(i)}
r=row(box,true);for(const p of['Top left','Top right','Centre','Bottom left','Bottom right'])btn(r,p,()=>{wm.pos=p;set()},wm.pos==p);
slider(box,'Size',5,80,wm.size,v=>{wm.size=v;saveWm()});slider(box,'Opacity',10,100,wm.op,v=>{wm.op=v;saveWm()})}
function exportPanel(){const box=$('panels'),head=t=>{const h=document.createElement('b');h.textContent=t;box.append(h);return row(box,true)};
let r=head('Format');for(const t of['jpeg','png','webp'])btn(r,t.toUpperCase(),()=>{exp.type=t;ui()},exp.type==t);
r=head('Longest side');for(const[n,v]of[['Original',0],['4000 px',4000],['2048 px',2048],['1080 px',1080]])btn(r,n,()=>{exp.edge=v;ui()},exp.edge==v);
if(exp.type!='png'){const l=document.createElement('label'),i=document.createElement('input'),o=document.createElement('output');i.type='range';i.min=50;i.max=100;i.value=o.value=exp.q;i.oninput=()=>o.value=exp.q=+i.value;l.append('Quality',i,o);box.append(l)}
const p=document.createElement('p');p.textContent='Output: '+outSize().join(' × ')+' pixels';box.append(p);
r=row(box,true);if(dl)btn(r,working?'Working…':'Save photo',()=>save(false),true);else p.textContent+='. Saving is not available here.';
if(docs.length>1){r=head('Batch');btn(r,'Apply edits to all',applyAll);if(dl)btn(r,'Export all '+docs.length+' photos',saveAll)}}
let db,savedOverlays=0,savedCount=0,lastState='',lastSky=0,saving=false,autosave=true,savedNote='';
const idb=()=>db||(db=new Promise((ok,no)=>{const q=indexedDB.open('darkroom',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)}));
async function store(mode,run){const t=(await idb()).transaction('s',mode),out=run(t.objectStore('s'));return new Promise((ok,no)=>{t.oncomplete=()=>ok(out.result);t.onerror=t.onabort=()=>no(t.error)})}
async function saveSession(){if(!autosave||saving||opening||working||drag||cur<0)return;saving=true;try{
const state=JSON.stringify({cur,docs:docs.map((d,i)=>({S:i==cur?S:d.S,hist:(i==cur?hist:d.hist).slice(-30)}))});
if(docs.length!=savedCount){const files=docs.map(d=>({file:d.file,thumb:d.thumb}));await store('readwrite',o=>{o.put(files,'files');return o.put(state,'state')});savedCount=docs.length;lastState=state}
else if(state!=lastState){await store('readwrite',o=>o.put(state,'state'));lastState=state}
if(skyId!=lastSky&&skyPhoto){const b=await new Promise(r=>skyPhoto.toBlob(r,'image/jpeg',.92));await store('readwrite',o=>o.put(b,'sky'));lastSky=skyId}
const mine=Object.keys(assets).filter(k=>k.startsWith('user:'));if(mine.length!=savedOverlays){const list=[];for(const id of mine)list.push([id,await new Promise(r=>assets[id].toBlob(r,'image/png'))]);await store('readwrite',o=>o.put(list,'overlays'));savedOverlays=mine.length}
savedNote='Saved on this device'}catch{if(savedNote!='fail'){savedNote='fail';msg='This session could not be saved. Device storage may be full or blocked.';ui()}}saving=false}
async function resume(){try{const files=await store('readonly',o=>o.get('files')),state=JSON.parse(await store('readonly',o=>o.get('state')));
const sky=await store('readonly',o=>o.get('sky'));if(sky){skyPhoto=small(await createImageBitmap(sky),2400);lastSky=++skyId}
for(const[id,b]of await store('readonly',o=>o.get('overlays'))||[])assets[id]=small(await createImageBitmap(b),2400);savedOverlays=Object.keys(assets).filter(k=>k.startsWith('user:')).length;
docs=files.map((d,i)=>({...d,...state.docs[i],future:[]}));savedCount=docs.length;cur=-1;await openDoc(state.cur)}catch{msg='The saved session could not be opened.';ui()}}
async function forget(){autosave=false;try{await store('readwrite',o=>{for(const k of['files','state','sky','overlays'])o.delete(k);return o.count()});msg='Saved session deleted. Reload to start saving again.'}catch{msg='Could not delete the saved session.'}$('resume').textContent='';ui()}
(async()=>{try{const f=await store('readonly',o=>o.get('files'));if(!f||!f.length||docs.length)return;const box=$('resume'),p=document.createElement('p');p.textContent='You have a saved session with '+f.length+' photo(s). Opening new photos replaces it.';box.append(p);btn(box,'Resume session',resume,true)}catch{}})();
(async()=>{try{for(const q of await store('readonly',o=>o.get('luts'))||[]){const c=C(q.n*q.n,q.n);X(c).putImageData(q.px,0,0);luts[q.id]={c,n:q.n,name:q.name}}draw()}catch{}})();
setInterval(saveSession,2000);document.addEventListener('visibilitychange',()=>{if(document.hidden)saveSession()});
new ResizeObserver(fit).observe($('stage'));ui();dl={direct:true,async save({filename,data}){const l=document.createElement('a');l.href=URL.createObjectURL(data);l.download=filename;document.body.append(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(l.href),10000)}};ui();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
