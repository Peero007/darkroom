const CRC=new Uint32Array(256).map((_,i)=>{let c=i;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
function zipAll(files: [string, string | Uint8Array][]) {const E=new TextEncoder(),parts: Uint8Array[]=[],dirs: Uint8Array[]=[];let at=0,dirLen=0;const rec=(len: number,fill: (v: DataView) => void)=>{const u=new Uint8Array(len);fill(new DataView(u.buffer));return u};
for(const[name,data]of files){const n=E.encode(name),d=typeof data=='string'?E.encode(data):data;let c=~0;for(let i=0;i<d.length;i++)c=CRC[(c^d[i])&255]^(c>>>8);c=~c>>>0;
const common=(v: DataView,o: number)=>{v.setUint16(o,20,true);v.setUint16(o+2,0x800,true);v.setUint32(o+10,c,true);v.setUint32(o+14,d.length,true);v.setUint32(o+18,d.length,true);v.setUint16(o+22,n.length,true)};
parts.push(rec(30,v=>{v.setUint32(0,0x04034b50,true);common(v,4)}),n,d);dirs.push(rec(46,v=>{v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);common(v,6);v.setUint32(42,at,true)}),n);at+=30+n.length+d.length;dirLen+=46+n.length}
const end=rec(22,v=>{v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);v.setUint32(12,dirLen,true);v.setUint32(16,at,true)});
return new Blob([...parts,...dirs,end])}
export { zipAll };
