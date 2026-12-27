// Pixel operations for the retouching brushes. Positions and sizes are fractions of the photo.
import { boxBlur } from './blur';

interface Spot { x: number; y: number; r: number; st: number }
export interface Warp extends Spot { w: 'push' | 'bloat' | 'pinch'; mx: number; my: number }
export interface Freq extends Spot { fs: 'tone' | 'tex'; br: number; dx: number; dy: number }
export interface Dodge extends Spot { db: 1 | -1; range: 'All' | 'Shadows' | 'Midtones' | 'Highlights' }

export function warp(x: CanvasRenderingContext2D, c: HTMLCanvasElement, o: Warp){const M=Math.max(c.width,c.height),r=Math.max(4,o.r*M),mx=o.mx*c.width,my=o.my*c.height,pad=Math.ceil(r*1.3+Math.hypot(mx,my))+2,x0=Math.floor(o.x*c.width)-pad,y0=Math.floor(o.y*c.height)-pad,n=pad*2+1,A=x.getImageData(x0,y0,n,n),B=x.getImageData(x0,y0,n,n),a=A.data,b=B.data,cx=o.x*c.width-x0,cy=o.y*c.height-y0;
for(let j=Math.max(0,cy-r|0);j<Math.min(n,cy+r+1);j++)for(let i=Math.max(0,cx-r|0);i<Math.min(n,cx+r+1);i++){const ex=i-cx,ey=j-cy,q=(ex*ex+ey*ey)/(r*r);if(q>=1)continue;const t=(1-q)*(1-q)*o.st;let u,v;
if(o.w=='push'){u=i-mx*t;v=j-my*t}else{const k=1+(o.w=='bloat'?-.18:.18)*t;u=cx+ex*k;v=cy+ey*k}
u=Math.max(0,Math.min(n-2,u));v=Math.max(0,Math.min(n-2,v));const U=u|0,V0=v|0,fu=u-U,fv=v-V0,p=(V0*n+U)*4,d=(j*n+i)*4;if(!a[p+3]||!a[p+n*4+7])continue;
for(let z=0;z<3;z++)b[d+z]=(a[p+z]*(1-fu)+a[p+4+z]*fu)*(1-fv)+(a[p+n*4+z]*(1-fu)+a[p+n*4+4+z]*fu)*fv}
x.putImageData(B,x0,y0)}

export function freq(x: CanvasRenderingContext2D, c: HTMLCanvasElement, o: Freq){const M=Math.max(c.width,c.height),R=Math.max(3,o.r*M|0),br=Math.max(1,o.br*M|0),pad=br*3,n=(R+pad)*2+1,x0=(o.x*c.width|0)-R-pad,y0=(o.y*c.height|0)-R-pad,D=x.getImageData(x0,y0,n,n),d=D.data,low=boxBlur(d,n,br);
const other=o.fs=='tone'?boxBlur(low,n,br*3):null,P=o.fs=='tex'?x.getImageData(x0+(o.dx*c.width|0),y0+(o.dy*c.height|0),n,n).data:null,pl=P&&boxBlur(P,n,br),mid=R+pad;
for(let j=pad;j<n-pad;j++)for(let i=pad;i<n-pad;i++){const q=Math.hypot(i-mid,j-mid)/R;if(q>1)continue;const p=(j*n+i)*4;if(!d[p+3]||P&&!P[p+3])continue;const k=Math.min(1,(1-q)*2)*o.st;for(let z=0;z<3;z++){const v=other?other[p+z]+d[p+z]-low[p+z]:low[p+z]+P![p+z]-pl![p+z];d[p+z]+=(v-d[p+z])*k}}
x.putImageData(D,x0,y0)}

export function dodge(x: CanvasRenderingContext2D, c: HTMLCanvasElement, o: Dodge){const M=Math.max(c.width,c.height),r=Math.max(2,o.r*M|0),n=r*2+1,x0=(o.x*c.width|0)-r,y0=(o.y*c.height|0)-r,D=x.getImageData(x0,y0,n,n),d=D.data;
for(let i=0;i<n*n;i++){const q=((i%n-r)**2+((i/n|0)-r)**2)/(r*r),p=i*4;if(q>=1||!d[p+3])continue;const l=(.3*d[p]+.59*d[p+1]+.11*d[p+2])/255,w=o.range=='Shadows'?(1-l)**2:o.range=='Highlights'?l*l:o.range=='Midtones'?4*l*(1-l):1,k=(1-q)**2*o.st*w*.25;for(let z=0;z<3;z++)d[p+z]+=o.db>0?(255-d[p+z])*k:-d[p+z]*k}
x.putImageData(D,x0,y0)}
