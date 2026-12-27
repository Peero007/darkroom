// @ts-nocheck: moved unchanged from the single-file app; type it next.
function boxBlur(a,n,r){const t=new Float32Array(a.length),o=Float32Array.from(a);for(let pass=0;pass<2;pass++){for(const[from,to,step,line]of[[o,t,4,n*4],[t,o,n*4,4]])for(let j=0;j<n;j++)for(let z=0;z<3;z++){const at=i=>from[j*line+Math.max(0,Math.min(n-1,i))*step+z];let sum=0;for(let i=-r;i<=r;i++)sum+=at(i);for(let i=0;i<n;i++){to[j*line+i*step+z]=sum/(2*r+1);sum+=at(i+r+1)-at(i-r)}}}return o}
export { boxBlur };
