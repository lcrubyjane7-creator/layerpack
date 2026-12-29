'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{encodePSD,packBits,cropRGBA,naturalCompare}=require('./codec.js');
function unpack(a){const o=[];for(let i=0;i<a.length;){let x=a[i++];if(x<128){for(let j=0;j<x+1;j++)o.push(a[i++])}else if(x>128){const v=a[i++];for(let j=0;j<257-x;j++)o.push(v)}}return Uint8Array.from(o)}
for(let n of [1,2,3,127,128,129,256,4096])for(let mode of [0,1,2]){
 const a=Uint8Array.from({length:n},(_,i)=>mode===0?76:mode===1?i%256:(i*37+Math.floor(i/9)*9)%251);
 assert.deepEqual(unpack(packBits(a)),a)
}
assert.deepEqual(['frame10','frame2','frame1'].sort(naturalCompare),['frame1','frame2','frame10']);
let a=new Uint8Array(5*4*4);a[(1*5+2)*4+3]=255;a[(2*5+3)*4+3]=1;
let c=cropRGBA(a,5,4);assert.deepEqual([c.x,c.y,c.w,c.h],[2,1,2,2]);
assert.deepEqual(cropRGBA(new Uint8Array(4),1,1),{x:0,y:0,w:1,h:1,data:new Uint8Array(4)});
assert.throws(()=>encodePSD({width:1,height:1,layers:[],composite:new Uint8Array(4)}));
let empty=new Uint8Array(16),blue=new Uint8Array(16);blue.set([0,0,255,255],4);
const px=encodePSD({width:2,height:2,layers:[{name:'透明',data:empty},{name:'Layer 2',data:blue,visible:false,opacity:.5}],composite:empty});
assert.equal(Buffer.from(px.subarray(0,4)).toString(),'8BPS');
let v=new DataView(px.buffer);assert.equal(v.getUint16(4,false),1);assert.equal(v.getUint16(12,false),4);assert.equal(v.getUint32(14,false),2);assert.equal(v.getUint32(18,false),2);
assert.equal(v.getInt16(42,false),-2);
fs.writeFileSync(path.join(__dirname,'test-small.psd'),px);
console.log('PASS 24 PackBits cases, natural sorting, alpha crop/empty, validation, PSD header + layer count');
