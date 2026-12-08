import {events,categories} from './events.js';
import {DEFAULT_ORIGIN,validOrigin,coordinates,ageLabel,eventYear,clamp} from './model.js';
import {drawScene,exportDrawing} from './drawing.js';
const $=s=>document.querySelector(s),drawing=$('#drawing');
const initialView=()=>({yaw:-.45,pitch:.38,zoom:1,panX:0,panY:0});
let origin={...DEFAULT_ORIGIN},view=initialView(),selected=null,width=1440,height=1000;
try{const saved=JSON.parse(localStorage.getItem('eveneedle-origin-v1')||'null');if(validOrigin(saved))origin=saved;}catch{}
function render(){
  width=Math.max(1100,drawing.clientWidth);height=drawing.clientHeight;
  drawing.setAttribute('viewBox',`0 0 ${width} ${height}`);
  try{
    const {svg,hidden}=drawScene(events,origin,view,{width,height,selected});
    drawing.innerHTML=svg;
    drawing.dataset.hidden=String(hidden);
    $('#event-count').textContent=hidden?`${events.length-hidden} / ${events.length} 个事件 · ${hidden} 个在所选日期之后`:`${events.length} 个事件 · 全部同时呈现`;
  }catch(err){
    drawing.innerHTML='';
    $('#event-count').textContent='图形生成失败';
    $('#status').textContent='图形生成失败：'+err.message;
    console.error(err);
  }
  drawing.dataset.yaw=String(view.yaw);drawing.dataset.pitch=String(view.pitch);drawing.dataset.zoom=String(view.zoom);drawing.dataset.selected=selected||'';
  $('#origin-open').textContent=`${origin.name.toUpperCase()} · ${Math.abs(origin.lat)}°${origin.lat>=0?'N':'S'} / ${Math.abs(origin.lon)}°${origin.lon>=0?'E':'W'}`;
  $('#origin-date').textContent=origin.date;
}
function select(id,focus=false){
  const e=events.find(e=>e.id===id);if(!e)return;selected=id;render();const c=coordinates(e,origin);
  $('#detail-date').textContent=eventYear(e)+' / '+categories[e.category].name;
  $('#detail-title').textContent=e.title;$('#detail-note').textContent=e.note;$('#detail-precision').textContent=e.precision;
  const rows=[['t · 距今',ageLabel(c.age)],['r · 地表距离',c.located?'约 '+Math.round(c.distance).toLocaleString('zh-CN')+' km':'不适用'],['θ · 初始方位',c.located?(c.bearing==null?'未定义':c.bearing.toFixed(1)+'°'):'不适用'],['参考地点',e.place]];
  $('#detail-values').replaceChildren(...rows.map(([key,value])=>{const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=key;dd.textContent=value;row.append(dt,dd);return row;}));
  const source=$('#detail-source');source.href=e.source;source.textContent=e.authority;
  $('#detail').hidden=false;$('#origin-panel').hidden=true;
  if(focus)drawing.querySelector(`.event-label[data-event="${CSS.escape(id)}"]`)?.focus({preventScroll:true});
}
function closeDetail(){selected=null;$('#detail').hidden=true;render();}
$('#detail-close').onclick=closeDetail;
$('#reset').onclick=()=>{view=initialView();closeDetail();};
const pointers=new Map();let drag=null,pinchDistance=0,moved=false;
function separation(){const p=[...pointers.values()];return p.length===2?Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y):0;}
drawing.onpointerdown=e=>{if(e.button!==0)return;drawing.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1){drag={x:e.clientX,y:e.clientY,...view,pan:e.shiftKey,id:e.target.closest('[data-event]')?.dataset.event};moved=false;}else{pinchDistance=separation();moved=true;}drawing.classList.add('dragging');};
drawing.onpointermove=e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const next=separation();if(pinchDistance)view.zoom=clamp(view.zoom*next/pinchDistance,.5,2.5);pinchDistance=next;moved=true;render();return;}if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>4)moved=true;if(moved){if(drag.pan){view.panX=drag.panX+dx;view.panY=drag.panY+dy;}else{view.yaw=drag.yaw+dx*.007;view.pitch=clamp(drag.pitch+dy*.005,-.12,1.4);}render();}};
function release(e){const click=e.type==='pointerup'&&!moved&&pointers.size===1,id=drag?.id;pointers.delete(e.pointerId);drag=null;pinchDistance=0;if(!pointers.size)drawing.classList.remove('dragging');if(click&&id)select(id);}
drawing.onpointerup=release;drawing.onpointercancel=release;
drawing.addEventListener('wheel',e=>{e.preventDefault();view.zoom=clamp(view.zoom*Math.exp(-clamp(e.deltaY,-100,100)*.002),.5,2.5);render();},{passive:false});
drawing.onkeydown=e=>{
  const pin=e.target.closest('[data-event]');if(pin&&['Enter',' '].includes(e.key)){e.preventDefault();select(pin.dataset.event,true);return;}
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','0'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')view.yaw-=.1;if(e.key==='ArrowRight')view.yaw+=.1;if(e.key==='ArrowUp')view.pitch=clamp(view.pitch-.08,-.12,1.4);if(e.key==='ArrowDown')view.pitch=clamp(view.pitch+.08,-.12,1.4);if(e.key==='+'||e.key==='=')view.zoom=clamp(view.zoom*1.15,.5,2.5);if(e.key==='-')view.zoom=clamp(view.zoom/1.15,.5,2.5);if(e.key==='0')view=initialView();render();drawing.focus({preventScroll:true});}
};
$('#origin-open').onclick=()=>{const panel=$('#origin-panel');panel.hidden=!panel.hidden;$('#origin-open').setAttribute('aria-expanded',String(!panel.hidden));$('#detail').hidden=true;for(const key of ['name','lat','lon','date'])$('#origin-form').elements[key].value=origin[key];};
$('#origin-close').onclick=()=>{$('#origin-panel').hidden=true;$('#origin-open').setAttribute('aria-expanded','false');};
function saveOrigin(){try{localStorage.setItem('eveneedle-origin-v1',JSON.stringify(origin));}catch{$('#status').textContent='浏览器未允许保存原点；本次观察仍可使用。';}}
function selectedIsFuture(){return selected&&coordinates(events.find(e=>e.id===selected),origin).future;}
$('#origin-form').onsubmit=e=>{e.preventDefault();const f=e.target.elements,next={name:f.name.value.trim(),lat:Number(f.lat.value),lon:Number(f.lon.value),date:f.date.value};if(!validOrigin(next)){$('#status').textContent='请输入有效的名称、经纬度和 1900-01-01 至 2026-12-08 之间的日期。';return;}origin=next;saveOrigin();if(selectedIsFuture()){selected=null;$('#detail').hidden=true;}render();if(selected)select(selected);};
$('#origin-reset').onclick=()=>{origin={...DEFAULT_ORIGIN};saveOrigin();render();if(selected)select(selected);for(const key of ['name','lat','lon','date'])$('#origin-form').elements[key].value=origin[key];};
$('#sources-open').onclick=()=>$('#sources').showModal();$('#sources-close').onclick=()=>$('#sources').close();
for(const e of [...events].sort((a,b)=>coordinates(b,origin).age-coordinates(a,origin).age)){
  const row=document.createElement('div'),title=document.createElement('strong'),meta=document.createElement('small'),link=document.createElement('a');title.textContent=e.title+' · '+eventYear(e);meta.textContent=e.precision+' / '+e.place;link.href=e.source;link.textContent=e.authority;link.target='_blank';link.rel='noopener noreferrer';row.append(title,meta,link);$('#source-list').append(row);
}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);}
$('#data-export').onclick=e=>{e.preventDefault();download(new Blob([JSON.stringify({schema:'eveneedle-events-v1',origin,events},null,2)],{type:'application/json'}),'eveneedle-events.json');};
$('#svg-export').onclick=()=>download(new Blob([exportDrawing(events,origin,view,selected)],{type:'image/svg+xml;charset=utf-8'}),'eveneedle.svg');
$('#png-export').onclick=async()=>{const b=$('#png-export');b.disabled=true;try{await document.fonts.ready;const url=URL.createObjectURL(new Blob([exportDrawing(events,origin,view,selected)],{type:'image/svg+xml;charset=utf-8'}));try{const img=new Image();img.src=url;await img.decode();const c=document.createElement('canvas');c.width=3600;c.height=2880;c.getContext('2d').drawImage(img,0,0,3600,2880);const blob=await new Promise(r=>c.toBlob(r,'image/png'));if(!blob)throw Error('PNG 生成失败');download(blob,'eveneedle.png');}finally{URL.revokeObjectURL(url);}}catch(err){$('#status').textContent=err.message;}finally{b.disabled=false;}};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeDetail();$('#origin-panel').hidden=true;$('#origin-open').setAttribute('aria-expanded','false');}});
const scroller=$('.drawing-scroll');let scrollerTouched=false;
function centerScroller(){if(scroller.scrollWidth>scroller.clientWidth+2)scroller.scrollLeft=(scroller.scrollWidth-scroller.clientWidth)/2;}
scroller.addEventListener('pointerdown',()=>{scrollerTouched=true;},{passive:true});
$('#scroll-left').onclick=()=>{scrollerTouched=true;scroller.scrollBy({left:-scroller.clientWidth*.6,behavior:'smooth'});};
$('#scroll-right').onclick=()=>{scrollerTouched=true;scroller.scrollBy({left:scroller.clientWidth*.6,behavior:'smooth'});};
function handleResize(){render();if(innerWidth<=700&&!scrollerTouched)requestAnimationFrame(centerScroller);}
window.addEventListener('resize',handleResize);render();
if(innerWidth<=700)requestAnimationFrame(centerScroller);
// All records stay in the scene on every input. No time ranges, filters, routing, or animation loop.
