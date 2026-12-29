/* Layerpack PSD v1 encoder. RGB, 8 bit, cropped normal pixel layers. No dependencies. */
(function(root,factory){const api=factory(); if(typeof module==='object'&&module.exports)module.exports=api;else root.Layerpack=api})(typeof globalThis!=='undefined'?globalThis:this,()=>{
'use strict';
const concat=chunks=>{const n=chunks.reduce((s,b)=>s+b.length,0),a=new Uint8Array(n);let t=0;for(const b of chunks){a.set(b,t);t+=b.length}return a};
const ascii=s=>Uint8Array.from(s,c=>c.charCodeAt(0)&255);
const n16=n=>{let a=new Uint8Array(2);new DataView(a.buffer).setUint16(0,n,false);return a};
const n32=n=>{let a=new Uint8Array(4);new DataView(a.buffer).setUint32(0,n,false);return a};
const zeros=n=>new Uint8Array(n);
const pad=(a,n)=>concat([a,zeros((n-a.length%n)%n)]);
function packBits(src){const out=new Uint8Array(src.length+Math.ceil(src.length/128)+2);let i=0,j=0;
 while(i<src.length){let start=i;while(i+1<src.length&&src[i+1]===src[i]&&i-start<127)i++;
 if(i-start>=2){out[j++]=257-(i-start+1);out[j++]=src[i];i++;continue}
 i=start;
 while(i<src.length&&i-start<128){if(i>start&&i+2<src.length&&src[i]===src[i+1]&&src[i]===src[i+2])break;i++}
 out[j++]=i-start-1;out.set(src.subarray(start,i),j);j+=i-start}
 return out.slice(0,j)}
function channelRows(data,w,h,k){const lengths=[],rows=[];let row=new Uint8Array(w);for(let y=0;y<h;y++){for(let x=0;x<w;x++)row[x]=data[(y*w+x)*4+k];let b=packBits(row);lengths.push(n16(b.length));rows.push(b)}return {lengths,rows}}
function channel(data,w,h,k){const {lengths,rows}=channelRows(data,w,h,k);return concat([n16(1),...lengths,...rows])}
function cropRGBA(data,w,h){let l=w,t=h,r=0,b=0;for(let y=0;y<h;y++){for(let x=0;x<w;x++){if(data[(y*w+x)*4+3]){if(x<l)l=x;if(x>=r)r=x+1;if(y<t)t=y;if(y>=b)b=y+1}}}
 if(r===0)return {x:0,y:0,w:1,h:1,data:zeros(4)};
 let cw=r-l,ch=b-t,buf=new Uint8Array(cw*ch*4);
 for(let y=0;y<ch;y++)buf.set(data.subarray(((t+y)*w+l)*4,((t+y)*w+r)*4),y*cw*4)
 return {x:l,y:t,w:cw,h:ch,data:buf}}
function passthruName(s){const a=ascii(s.replace(/[^\x20-\x7e]/g,'?').slice(0,255)||'Layer');return pad(concat([Uint8Array.of(a.length),a]),4)}
function unicodeName(s){let a=new Uint8Array(4+s.length*2),v=new DataView(a.buffer);v.setUint32(0,s.length,false);for(let i=0;i<s.length;i++)v.setUint16(4+i*2,s.charCodeAt(i),false);return a}
function tagged(key,body){return concat([ascii('8BIM'),ascii(key),n32(body.length),pad(body,2)])}
function naturalCompare(a,b){return new Intl.Collator('en',{numeric:true,sensitivity:'base'}).compare(a,b)}
function encodePSD({width:w,height:h,layers,composite}){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>4096||h>4096)throw Error('Canvas must be 1–4096 px per side.')
 if(!Array.isArray(layers)||!layers.length||layers.length>60||w*h*layers.length>64000000)throw Error('Layer budget exceeded (max 60 layers / 64 million canvas pixels).')
 if(!composite||composite.length!==w*h*4)throw Error('Composite size mismatch.')
 const layerRecords=[],pixels=[];let dataSize=0;
 // Input bottom-to-top; on disk top-to-bottom.
 for(const layer of [...layers].reverse()){
  if(!layer.data||layer.data.length!==w*h*4)throw Error('Layer buffer size mismatch.')
  const c=cropRGBA(layer.data,w,h),name=String(layer.name||'Layer').slice(0,180),channels=[[-1,3],[0,0],[1,1],[2,2]].map(([id,k])=>[id,channel(c.data,c.w,c.h,k)])
  const extra=concat([n32(0),n32(0),passthruName(name),tagged('luni',unicodeName(name))])
  const opacity=Math.max(0,Math.min(255,Math.round(Number.isFinite(layer.opacity)?layer.opacity*255:255)));
  layerRecords.push(concat([n32(c.y),n32(c.x),n32(c.y+c.h),n32(c.x+c.w),n16(4),...channels.flatMap(([id,data])=>[n16(id),n32(data.length)]),ascii('8BIMnorm'),Uint8Array.of(opacity,0,layer.visible===false?2:0,0),n32(extra.length),extra]))
  for(const [,buf] of channels){pixels.push(buf);dataSize+=buf.length}
 }
 // Merged alpha channel is declared by negative layer count. Straight alpha
 // in layers; the composite stores RGB+alpha without flattening a white background.
 const li=pad(concat([n16(-layers.length),...layerRecords,...pixels]),2)
 const lm=concat([n32(li.length),li,n32(0)])
 const rr=[0,1,2,3].map(k=>channelRows(composite,w,h,k))
 const header=concat([ascii('8BPS'),n16(1),zeros(6),n16(4),n32(h),n32(w),n16(8),n16(3),n32(0),n32(0),n32(lm.length),lm])
 return concat([header,n16(1),...rr.flatMap(z=>z.lengths),...rr.flatMap(z=>z.rows)])
}
return {encodePSD,packBits,cropRGBA,naturalCompare};
})
