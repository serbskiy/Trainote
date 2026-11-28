// Deterministic brand PNG generator; no third-party packages.
import {writeFileSync} from 'node:fs';
function makePng(size,mode){
 const channels=mode==='icon'?3:4,bytes=new Uint8Array(size*(size*channels+1));
 const seg=(x,y,ax,ay,bx,by,r)=>{const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));return (x-ax-t*dx)**2+(y-ay-t*dy)**2<=r*r;};
 const colors=[[20,21,27,mode==='icon'?255:0],[245,244,249,255],[188,169,255,255]];
 for(let y=0;y<size;y++){let off=y*(size*channels+1);bytes[off++]=1;let prev=[0,0,0,0];for(let x=0;x<size;x++){let a=(x+.5)*1024/size,b=(y+.5)*1024/size;if(mode==='adaptive'){a=(a-512)/.72+512;b=(b-512)/.72+512;}let index=seg(a,b,270,300,754,300,52)||seg(a,b,465,300,465,724,52)?1:0;if(seg(a,b,571,656,654,739,48)||seg(a,b,654,739,797,564,48))index=2;const color=colors[index];for(let c=0;c<channels;c++){bytes[off++]=(color[c]-prev[c]+256)&255;prev[c]=color[c];}}}
 // A zlib stream using fixed Huffman symbols and distance-one runs.
 let out=[0x78,0x01],buf=0,bits=0;const write=(v,n)=>{buf|=v<<bits;bits+=n;while(bits>=8){out.push(buf&255);buf>>>=8;bits-=8;}};const rev=(v,n)=>{let r=0;for(let i=0;i<n;i++){r=(r<<1)|(v&1);v>>>=1;}return r;};
 const sym=n=>{if(n<=143)write(rev(0x30+n,8),8);else if(n<=255)write(rev(0x190+n-144,9),9);else if(n<=279)write(rev(n-256,7),7);else write(rev(0xc0+n-280,8),8);};
 const base=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],extra=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
 write(3,3);for(let i=0;i<bytes.length;){let n=0;if(i&&bytes[i]===bytes[i-1])while(n<258&&i+n<bytes.length&&bytes[i+n]===bytes[i-1])n++;if(n>=3){let k=base.length-1;while(base[k]>n)k--;sym(257+k);write(n-base[k],extra[k]);write(0,5);i+=n;}else{sym(bytes[i]);i++;}}sym(256);if(bits)out.push(buf&255);let s1=1,s2=0;for(const v of bytes){s1=(s1+v)%65521;s2=(s2+s1)%65521;}const u32=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];out.push(...u32((s2<<16)|s1));
 const crc=data=>{let c=-1;for(const b of data){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^-1)>>>0;};const chunk=(name,data)=>{const body=[...name].map(x=>x.charCodeAt(0)).concat(data);return [...u32(data.length),...body,...u32(crc(body))];};return Uint8Array.from([137,80,78,71,13,10,26,10,...chunk('IHDR',[...u32(size),...u32(size),8,channels===3?2:6,0,0,0]),...chunk('IDAT',out),...chunk('IEND',[])]);
}
for(const [path,size,mode] of [["assets/icon.png",1024,"icon"],["assets/adaptive-icon.png",1024,"adaptive"],["assets/favicon.png",64,"icon"],["assets/splash-icon.png",512,"transparent"]])writeFileSync(new URL('../'+path,import.meta.url),makePng(size,mode));
