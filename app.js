'use strict';
const $=id=>document.getElementById(id);
const preview=$('preview'),ctx=preview.getContext('2d',{willReadFrequently:true});
let layers=[],nextId=0,working=false;
function state(s,error=false){$('status').textContent=s;$('status').classList.toggle('err',error)}
function loadImage(src){return new Promise((ok,bad)=>{let im=new Image;im.onload=()=>ok(im);im.onerror=()=>bad(Error('Could not decode the image.'));im.src=src})}
function dimensions(arr=layers){return {w:Math.max(1,...arr.map(x=>x.img.naturalWidth)),h:Math.max(1,...arr.map(x=>x.img.naturalHeight))}}
function capacity(arr){const {w,h}=dimensions(arr);if(arr.length>60||w>4096||h>4096||w*h*arr.length>64000000)throw Error('Too large: max 60 layers, 4096 px per side and 64M total canvas pixels.')}
function makeLayer(name,img){return {id:++nextId,name,img,visible:true,opacity:1}}
function render(){const {w,h}=dimensions();preview.width=w;preview.height=h;$('dim').textContent=layers.length?w+' × '+h+' px':'—';$('count').textContent=layers.length+' layer'+(layers.length===1?'':'s');preview.hidden=!layers.length;$('empty').hidden=!!layers.length;
 for(const l of layers){if(l.visible){ctx.globalAlpha=l.opacity;ctx.drawImage(l.img,Math.floor((w-l.img.naturalWidth)/2),Math.floor((h-l.img.naturalHeight)/2))}}
 ctx.globalAlpha=1;$('export').disabled=!layers.length||working}
function icon(label,content,action,disabled=false){let b=document.createElement('button');b.type='button';b.className='icon';b.title=label;b.setAttribute('aria-label',label);b.textContent=content;b.disabled=disabled||working;b.onclick=()=>{if(!working)action()};return b}
function stack(){const list=$('stack');list.replaceChildren();if(!layers.length){let p=document.createElement('p');p.className='empty';p.textContent='No layers yet.';list.append(p);return}
 for(let i=layers.length-1;i>=0;i--){const l=layers[i],row=document.createElement('div');row.className='layer'+(!l.visible?' off':'');
 const image=document.createElement('img');image.className='thumb';image.alt='';image.src=l.img.src;
 const name=document.createElement('div');name.className='lname';let input=document.createElement('input');input.value=l.name;input.maxLength=180;input.setAttribute('aria-label','Layer name');input.disabled=working;input.oninput=e=>{l.name=e.target.value};
 let slider=document.createElement('input');slider.type='range';slider.min=0;slider.max=100;slider.value=Math.round(l.opacity*100);slider.className='opacity';slider.setAttribute('aria-label','Layer opacity');let op=document.createElement('small');op.className='opval';op.textContent=slider.value+'%';slider.disabled=working;slider.oninput=()=>{l.opacity=+slider.value/100;op.textContent=slider.value+'%';render()};
 name.append(input,slider,op);const controls=document.createElement('div');controls.className='righticons';
 controls.append(icon(l.visible?'Hide layer':'Show layer',l.visible?'◉':'○',()=>{l.visible=!l.visible;refresh()}),icon('Move layer up','↑',()=>{[layers[i],layers[i+1]]=[layers[i+1],layers[i]];refresh()},i===layers.length-1),icon('Remove layer','×',()=>{if(l.img.src.startsWith('blob:'))URL.revokeObjectURL(l.img.src);layers.splice(i,1);refresh()}),icon('Move layer down','↓',()=>{[layers[i],layers[i-1]]=[layers[i-1],layers[i]];refresh()},i===0));row.append(image,name,controls);list.append(row)
 }}
function refresh(){render();stack()}
async function addFiles(files){if(working)return;working=true;state('Decoding images…');render();const added=[];let committed=false;try{
 let f=[...files].filter(f=>['image/png','image/jpeg','image/webp'].includes(f.type)||/\.(png|jpe?g|webp)$/i.test(f.name)).sort((a,b)=>Layerpack.naturalCompare(a.name,b.name));if(!f.length)throw Error('Choose PNG, JPEG or WebP images.');
 if(f.length+layers.length>60)throw Error('Maximum 60 layers.');
 for(const file of f){let src=URL.createObjectURL(file);try{let im=await loadImage(src);added.push(makeLayer(file.name.replace(/\.[^.]+$/,''),im));capacity([...layers,...added])}catch(e){URL.revokeObjectURL(src);throw e}}
 layers=[...layers,...added];committed=true;state('Added '+added.length+' image'+(added.length===1?'':'s')+'.')
 }catch(e){state(e.message,true)}finally{if(!committed)for(const l of added)URL.revokeObjectURL(l.img.src);working=false;refresh()}}
async function demo(){if(working)return;working=true;state('Loading original example…');try{
 const next=[];for(const f of window.LAYERPACK_DEMO)next.push(makeLayer(f.name,await loadImage(f.url)));capacity(next);
 for(const l of layers)if(l.img.src.startsWith('blob:'))URL.revokeObjectURL(l.img.src);
 layers=next;$('filename').value='night-line';state('Original Night Line demo loaded. All 11 layers are independently editable.')
 }catch(e){state(e.message,true)}finally{working=false;refresh()}}
$('files').onchange=e=>{addFiles(e.target.files);e.target.value=''};
$('clear').onclick=()=>{if(working)return;for(let l of layers)if(l.img.src.startsWith('blob:'))URL.revokeObjectURL(l.img.src);layers=[];state('Cleared');refresh()};
$('demo').onclick=demo;
const drop=$('drop');drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag')};drop.ondragleave=()=>drop.classList.remove('drag');drop.ondrop=e=>{e.preventDefault();drop.classList.remove('drag');addFiles(e.dataTransfer.files)};
$('export').onclick=async()=>{if(working||!layers.length)return;working=true;refresh();state('Encoding the PSD…');await new Promise(r=>setTimeout(r,40));try{
 const {w,h}=dimensions();capacity(layers);const cv=document.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d',{willReadFrequently:true});const binaryLayers=[];
 for(const l of layers){cx.clearRect(0,0,w,h);cx.drawImage(l.img,Math.floor((w-l.img.naturalWidth)/2),Math.floor((h-l.img.naturalHeight)/2));binaryLayers.push({name:l.name,visible:l.visible,opacity:l.opacity,data:cx.getImageData(0,0,w,h).data})}
 const merged=ctx.getImageData(0,0,w,h).data;const bytes=Layerpack.encodePSD({width:w,height:h,layers:binaryLayers,composite:merged});const blob=new Blob([bytes],{type:'image/vnd.adobe.photoshop'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=($('filename').value.trim().replace(/[\\/:*?"<>|]/g,'-').replace(/\.psd$/i,'')||'layers')+'.psd';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);state('Exported '+layers.length+' layers · '+(blob.size/1024).toFixed(1)+' KiB.')
 }catch(e){state(e.message,true)}finally{working=false;refresh()}};
demo();
