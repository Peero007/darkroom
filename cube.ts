// @ts-nocheck: moved unchanged from the single-file app; type it next.
import { C, X } from './canvas';
function readCube(text){let N=0,lo=[0,0,0],hi=[1,1,1];const v=[];for(const line of text.split(/\r?\n/)){const p=line.trim().split(/\s+/);if(p[0]=='LUT_3D_SIZE')N=+p[1];else if(p[0]=='DOMAIN_MIN')lo=p.slice(1).map(Number);else if(p[0]=='DOMAIN_MAX')hi=p.slice(1).map(Number);else if(p.length==3&&!isNaN(+p[0]))v.push(p.map(Number))}
if(!(N>1&&N<=129)||v.length<N*N*N)return null;const n=Math.min(N,33),c=C(n*n,n),img=X(c).createImageData(n*n,n),d=img.data,at=(r,g,b,z)=>v[b*N*N+g*N+r][z],k=(N-1)/(n-1);
for(let b=0;b<n;b++)for(let g=0;g<n;g++)for(let r=0;r<n;r++){const x=[r,g,b].map((q,z)=>Math.max(0,Math.min(N-1,(q/(n-1)-lo[z])/(hi[z]-lo[z])*(N-1)))),a=x.map(Math.floor),h=a.map(q=>Math.min(N-1,q+1)),t=x.map((q,z)=>q-a[z]),p=(g*n*n+b*n+r)*4;
for(let z=0;z<3;z++){const L=(G0,B0)=>at(a[0],G0,B0,z)*(1-t[0])+at(h[0],G0,B0,z)*t[0];d[p+z]=255*((L(a[1],a[2])*(1-t[1])+L(h[1],a[2])*t[1])*(1-t[2])+(L(a[1],h[2])*(1-t[1])+L(h[1],h[2])*t[1])*t[2])}d[p+3]=255}
X(c).putImageData(img,0,0);return{c,n}}
export { readCube };
