import {coordinates,eventDistanceScale,DEFAULT_ORIGIN,eventYear,orbitPoint,project,axisPoint,radialPoint,timeline,ANCIENT_LEN,MODERN_LEN,TOP_YEAR,yearOf} from '../src/model.js';
const palette={cosmos:'#b69cff',earth:'#57c6a0',culture:'#6ea8ff',history:'#e0526a',science:'#ff9a55',personal:'#f0c674'};
const catName={cosmos:'宇宙',earth:'地球与生命',culture:'聚落与文化',history:'社会与历史',science:'科学技术',personal:'我的事件'};
const regionPalette={europe:'#6ea8ff',asia:'#e0526a',americas:'#57c6a0',africa:'#ff9a55','middle-east':'#b69cff',oceania:'#f0c674',other:'#d7c29b'};
const regionName={europe:'欧洲',asia:'亚洲',americas:'美洲',africa:'非洲','middle-east':'中东',oceania:'大洋洲',other:'其他'};
const regionOf=e=>{const p=e.point;if(!p)return 'other';const {lat,lon}=p;if(25<=lon&&lon<=65&&12<=lat&&lat<=42)return 'middle-east';if(-25<=lon&&lon<=45&&35<=lat&&lat<=72)return 'europe';if(-20<=lon&&lon<=55&&-35<=lat&&lat<=37)return 'africa';if(45<=lon&&lon<=180&&-10<=lat&&lat<=80)return 'asia';if(-170<=lon&&lon<=-30&&-60<=lat&&lat<=75)return 'americas';if(110<=lon&&lon<=180&&-50<=lat&&lat<=0)return 'oceania';return 'other';};
let colorMode='category';
let catalogOpen=false;
const allEvents=(await (await fetch('../events.json')).json()).events;
let origin={...DEFAULT_ORIGIN};
let maxDistance=eventDistanceScale(allEvents,origin);
const view={yaw:1.05,pitch:-.1,zoom:1,panX:0,panY:0};
const canvas=document.getElementById('sky'),ctx=canvas.getContext('2d');
let w=0,h=0,dpr=1,hovered=null,selected=null,drag=null,moved=false,positions=[];
const relatedIds=id=>{
  const e=allEvents.find(x=>x.id===id); if(!e) return new Set();
  return new Set(allEvents.filter(o=>o.id!==id&&o.threads?.some(t=>e.threads?.includes(t))).map(o=>o.id));
};
function resize(){
  const r=canvas.getBoundingClientRect(); dpr=Math.min(2,window.devicePixelRatio||1); w=r.width; h=r.height;
  canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr); ctx.setTransform(dpr,0,0,dpr,0,0); layout(); draw();
}
function layout(){
  positions=allEvents.map(e=>{
    const c=coordinates(e,origin,maxDistance), p=project(orbitPoint(c.position,view.yaw,view.pitch),view,w,h);
    return {e,c,x:p[0],y:p[1],depth:p[2]};
  }).filter(d=>Number.isFinite(d.x)&&Number.isFinite(d.y));
  positions.sort((a,b)=>a.depth-b.depth);
}
function axisScreen(){
  const N=64, pts=[], z=ANCIENT_LEN/(ANCIENT_LEN+MODERN_LEN);
  for(let i=0;i<=N;i++){
    const s=-ANCIENT_LEN+(ANCIENT_LEN+MODERN_LEN)*i/N;
    const p=project(orbitPoint(axisPoint(s),view.yaw,view.pitch),view,w,h);
    const v=i/N; let width;
    if(v<=z) width=5.4-0.3*(v/z);
    else { const m=(v-z)/(1-z); width=1.1+2.9*Math.exp(-m*35); }
    pts.push({x:p[0],y:p[1],width});
  }
  return pts;
}
function drawAxis(){
  const pts=axisScreen(), left=[],right=[];
  for(let i=0;i<pts.length;i++){
    const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];
    const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
    left.push([pts[i].x+nx*pts[i].width/2,pts[i].y+ny*pts[i].width/2]);
    right.push([pts[i].x-nx*pts[i].width/2,pts[i].y-ny*pts[i].width/2]);
  }
  const grad=ctx.createLinearGradient(pts[0].x,pts[0].y,pts[pts.length-1].x,pts[pts.length-1].y);
  grad.addColorStop(0,'#8b6b43');grad.addColorStop(.55,'#c9a66d');grad.addColorStop(1,'#f2dfb8');
  ctx.save();ctx.shadowColor='#e8c17a';ctx.shadowBlur=5;ctx.fillStyle=grad;ctx.beginPath();
  ctx.moveTo(...left[0]);for(const p of left.slice(1))ctx.lineTo(...p);for(const p of right.slice().reverse())ctx.lineTo(...p);ctx.closePath();ctx.fill();ctx.restore();
  const top=pts[pts.length-1],prev=pts[pts.length-2],ang=Math.atan2(top.y-prev.y,top.x-prev.x);
  ctx.fillStyle='#f2dfb8';ctx.beginPath();ctx.moveTo(top.x,top.y);ctx.lineTo(top.x-Math.cos(ang-.55)*7,top.y-Math.sin(ang-.55)*9);ctx.lineTo(top.x-Math.cos(ang+.55)*7,top.y-Math.sin(ang+.55)*9);ctx.closePath();ctx.fill();
  const z=project(orbitPoint(axisPoint(0),view.yaw,view.pitch),view,w,h);
  ctx.strokeStyle='#f2dfb8';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(z[0]-4,z[1]);ctx.lineTo(z[0]+4,z[1]);ctx.stroke();
  ctx.fillStyle='#f2dfb8';ctx.font='600 11px -apple-system,BlinkMacSystemFont,PingFang SC,sans-serif';ctx.fillText('0',z[0]+8,z[1]-7);
  // Origin marker: a cross, and a DOM label placed at its projection.
  ctx.save();ctx.strokeStyle='#f0c674';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(z[0]-5,z[1]);ctx.lineTo(z[0]+5,z[1]);ctx.moveTo(z[0],z[1]-5);ctx.lineTo(z[0],z[1]+5);ctx.stroke();ctx.restore();
  const tag=document.getElementById('origin-tag'); if(tag){tag.style.left=Math.max(tag.offsetWidth+8,Math.min(w-8,z[0]-12))+'px';tag.style.top=Math.max(35,Math.min(h-40,z[1]-12))+'px';}
  const ticks=[[-13.8e9,'138 亿年前'],[-1e6,'100 万年前'],[-1000,'公元前 1000 年'],[0,''],[1000,'1000'],[1800,'1800'],[1900,'1900'],[1950,'1950'],[2000,'2000'],[TOP_YEAR,'2026']];
  ctx.font='10px -apple-system,BlinkMacSystemFont,PingFang SC,sans-serif';
  for(const [year,label] of ticks){
    if(!label)continue;const s=timeline(year).s,p=project(orbitPoint(axisPoint(s),view.yaw,view.pitch),view,w,h);
    ctx.fillStyle='#d7c29b';ctx.fillText(label,p[0]+10,p[1]+4);
  }
}
function drawCompass(){
  const o=project(orbitPoint(axisPoint(0),view.yaw,view.pitch),view,w,h);
  const size=Math.max(28,Math.min(46,w/35));
  ctx.save();ctx.strokeStyle='rgba(215,194,155,.18)';ctx.lineWidth=1;
  for(const [a,label] of [[0,'N 北'],[90,'E 东'],[180,'S 南'],[270,'W 西']]){
    const p=project(orbitPoint(radialPoint(a*Math.PI/180,120,0),view.yaw,view.pitch),view,w,h);
    let dx=p[0]-o[0],dy=p[1]-o[1];const len=Math.hypot(dx,dy)||1;dx/=len;dy/=len;
    const cand=[];
    if(dx>0)cand.push((w-72-o[0])/dx); else if(dx<0)cand.push((72-o[0])/dx);
    if(dy>0)cand.push((h-72-o[1])/dy); else if(dy<0)cand.push((72-o[1])/dy);
    const t=Math.max(0,Math.min(...cand.filter(v=>v>0),Math.hypot(w,h)));
    const ex=o[0]+dx*t,ey=o[1]+dy*t;
    ctx.beginPath();ctx.moveTo(o[0],o[1]);ctx.lineTo(ex,ey);ctx.stroke();
    ctx.globalAlpha=1;ctx.fillStyle='rgba(242,234,216,.14)';ctx.font=`900 ${size}px -apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
    const lx=Math.max(80,Math.min(w-80,ex-dx*58)),ly=Math.max(60,Math.min(h-50,ey-dy*58));
    ctx.fillText(label,lx,ly);
  }
  ctx.restore();
}
function draw(){
  ctx.clearRect(0,0,w,h);
  drawCompass();
  drawAxis();
  const rel=hovered?relatedIds(hovered):new Set();
  if(hovered){
    const a=positions.find(d=>d.e.id===hovered);
    if(a){ctx.save();ctx.strokeStyle='rgba(240,198,116,.32)';ctx.lineWidth=.7;ctx.setLineDash([2,5]);ctx.beginPath();
      [...rel].slice(0,24).forEach(id=>{const b=positions.find(d=>d.e.id===id);if(b){ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);}});ctx.stroke();ctx.restore();}
  }
  for(const d of positions){
    const id=d.e.id, hot=id===hovered, on=rel.has(id), active=id===selected;
    const dim=hovered&&!hot&&!on&&!active;
    const c=colorMode==='region'?(regionPalette[regionOf(d.e)]||'#d7c29b'):(palette[d.e.category]||'#d7c29b');
    const radius=hot?4.2:on?3:active?4:(d.e.anchor?2.2:1.15);
    ctx.globalAlpha=dim?.12:(d.e.anchor?1:.72);
    ctx.beginPath();if(d.c.located){ctx.arc(d.x,d.y,radius,0,Math.PI*2);}else{const r=radius*1.5;ctx.moveTo(d.x,d.y-r);ctx.lineTo(d.x+r,d.y);ctx.lineTo(d.x,d.y+r);ctx.lineTo(d.x-r,d.y);ctx.closePath();}ctx.fillStyle=hot?'#fff':c;ctx.shadowColor=c;ctx.shadowBlur=hot?18:on?10:d.e.anchor?5:2;if(d.c.located)ctx.fill();else{ctx.strokeStyle=c;ctx.lineWidth=1.2;ctx.stroke();}ctx.shadowBlur=0;
    if(hot){ctx.globalAlpha=1;ctx.strokeStyle=c;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(d.x,d.y,8,0,Math.PI*2);ctx.stroke();}
    if(active){ctx.globalAlpha=1;ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.beginPath();ctx.arc(d.x,d.y,10,0,Math.PI*2);ctx.stroke();}
  }
  ctx.globalAlpha=1;
}
function nearest(x,y){
  let best=null,bd=14;
  for(const d of positions){const dist=Math.hypot(d.x-x,d.y-y);if(dist<bd){bd=dist;best=d;}}
  return best;
}
function card(e,c,x,y){
  const el=document.getElementById('card');
  if(!e){el.classList.remove('on');return;}
  const year=eventYear(e), dist=c.located?Math.round(c.distance).toLocaleString('zh-CN')+' km':'仅时间';
  const bearing=c.located&&c.bearing!=null?c.bearing.toFixed(1)+'°':'—';
  const coords=e.point?`${e.point.lat.toFixed(2)}°, ${e.point.lon.toFixed(2)}°`:'仅时间定位';
  el.innerHTML=`<h3>${escapeHTML(e.title)}</h3><p class="meta">${escapeHTML(year)} · ${catName[e.category]||e.category} · ${dist} · ${bearing}</p><p class="meta">${escapeHTML(e.place||'地点未注明')} · ${coords}</p><p>${escapeHTML(e.note||'')}</p>`;
  el.classList.add('on');
  const compact=innerWidth<=900, safeRight=w-(!compact&&catalogOpen?340:0), safeBottom=h-(compact&&catalogOpen?document.getElementById('catalog').getBoundingClientRect().height:0), cw=el.offsetWidth||240, ch=el.offsetHeight||120;
  let left=x+16, top=y-ch-14;
  if(left+cw>safeRight-8) left=x-cw-16;
  if(top<8) top=y+18;
  el.style.left=Math.max(8,Math.min(left,safeRight-cw-8))+'px';
  el.style.top=Math.max(8,Math.min(top,safeBottom-ch-8))+'px';
}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function setHover(id){hovered=id||null;draw();highlightCatalog();}
function highlightCatalog(){document.querySelectorAll('.row').forEach(r=>r.classList.toggle('hot',r.dataset.id===hovered));}
function showDetail(e,c){
  if(!e)return;selected=e.id;
  const d=document.getElementById('detail');
  const where=e.point?`${e.place||'地点未注明'} · ${e.point.lat.toFixed(2)}°, ${e.point.lon.toFixed(2)}°`:'仅时间定位';
  document.getElementById('detail-meta').textContent=`${eventYear(e)} · ${catName[e.category]||e.category} · ${c.located?Math.round(c.distance).toLocaleString('zh-CN')+' km':'仅时间'} · ${where}`;
  document.getElementById('detail-title').textContent=e.title;document.getElementById('detail-note').textContent=e.note;document.getElementById('detail-precision').textContent=e.precision||'参见来源中的年代与地点定义';const dbp=document.getElementById('detail-dbp');const wikiPrefix='https://en.wikipedia.org/wiki/';const hasDbp=e.id.startsWith('dbp-')&&e.source.startsWith(wikiPrefix);dbp.hidden=!hasDbp;if(hasDbp)dbp.href='https://dbpedia.org/resource/'+e.source.slice(wikiPrefix.length);
  const a=document.getElementById('detail-source');a.href=e.source;a.textContent=e.authority;a.target='_blank';d.classList.add('on');draw();
}
document.getElementById('detail-close').onclick=()=>{selected=null;document.getElementById('detail').classList.remove('on');draw();};
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw:view.yaw,pitch:view.pitch};moved=false;canvas.classList.add('dragging');});
canvas.addEventListener('pointermove',e=>{
  if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>3)moved=true;if(moved){view.yaw=drag.yaw+dx*.007;view.pitch=Math.max(-.55,Math.min(.55,drag.pitch+dy*.005));layout();draw();}return;}
  const r=canvas.getBoundingClientRect(),hx=e.clientX-r.left,hy=e.clientY-r.top,n=nearest(hx,hy);
  if(n){setHover(n.e.id);card(n.e,n.c,n.x,n.y);}else{setHover(null);card(null);}
});
canvas.addEventListener('pointerup',e=>{
  if(drag&&!moved){const r=canvas.getBoundingClientRect(),n=nearest(e.clientX-r.left,e.clientY-r.top);if(n)showDetail(n.e,n.c);}
  drag=null;canvas.classList.remove('dragging');
});
canvas.addEventListener('pointercancel',()=>{drag=null;canvas.classList.remove('dragging');});
canvas.addEventListener('wheel',e=>{e.preventDefault();view.zoom=Math.max(.5,Math.min(4,view.zoom*Math.exp(-Math.max(-100,Math.min(100,e.deltaY))*.002)));layout();draw();},{passive:false});
document.getElementById('reset').onclick=()=>{view.yaw=1.05;view.pitch=-.1;view.zoom=1;layout();draw();};
// catalog
const eras=[['深时','<-1e6'],['远古','<=500'],['中世纪','<=1500'],['近世','<=1800'],['19 世纪','<=1900'],['20 世纪','<=2000'],['21 世纪','<=2026']];
const groups=[];
for(const e of allEvents){const y=yearOf(e);let name='21 世纪';if(y<=-1e6)name='深时';else if(y<=500)name='远古';else if(y<=1500)name='中世纪';else if(y<=1800)name='近世';else if(y<=1900)name='19 世纪';else if(y<=2000)name='20 世纪';const g=groups.find(x=>x.name===name)||(groups.push({name,items:[]}),groups[groups.length-1]);g.items.push(e);}
groups.sort((a,b)=>eras.findIndex(x=>x[0]===a.name)-eras.findIndex(x=>x[0]===b.name));
function renderCatalog(filter=''){
  const q=filter.trim().toLowerCase(),list=document.getElementById('list');list.innerHTML='';let n=0;
  for(const g of groups){const items=g.items.filter(e=>!q||(e.title+' '+eventYear(e)).toLowerCase().includes(q));if(!items.length)continue;const h=document.createElement('div');h.className='group';h.textContent=`${g.name} · ${items.length}`;list.append(h);
    for(const e of items){n++;const row=document.createElement('button');row.type='button';row.className='row';row.dataset.id=e.id;row.style.setProperty('--c',colorMode==='region'?(regionPalette[regionOf(e)]||'#d7c29b'):(palette[e.category]||'#d7c29b'));row.innerHTML=`<span class="dot"></span><span class="t">${escapeHTML(e.title)}</span><span class="y">${escapeHTML(eventYear(e))}</span>`;row.addEventListener('mouseenter',()=>{setHover(e.id);const p=positions.find(d=>d.e.id===e.id);if(p)card(e,coordinates(e,origin,maxDistance),p.x,p.y);});row.addEventListener('mouseleave',()=>{setHover(null);card(null);});row.addEventListener('click',()=>{const p=positions.find(d=>d.e.id===e.id);if(p){showDetail(e,coordinates(e,origin,maxDistance));if(innerWidth<=900)setCatalog(false);}});row.addEventListener('focus',()=>{setHover(e.id);const p=positions.find(d=>d.e.id===e.id);if(p)card(e,coordinates(e,origin,maxDistance),p.x,p.y);});row.addEventListener('blur',()=>{setHover(null);card(null);});list.append(row);}}
  document.getElementById('count').textContent=`${n} / ${allEvents.length} 个事件`;if(!n){const empty=document.createElement('p');empty.className='empty';empty.textContent='没有匹配事件。试试其他标题或年份；图中的全部事件仍然保留。';list.append(empty);}
}
document.getElementById('search').addEventListener('input',e=>renderCatalog(e.target.value));
function setCatalog(open){
  catalogOpen=open;const a=document.getElementById('catalog');a.classList.toggle('open',open);a.inert=!open;document.querySelector('.stage').classList.toggle('catalog-open',open);document.getElementById('catalog-toggle').setAttribute('aria-expanded',String(open));card(null);setHover(null);if(open)document.getElementById('search').focus();else document.getElementById('catalog-toggle').focus();
}
document.getElementById('catalog-toggle').onclick=()=>setCatalog(!catalogOpen);
document.getElementById('catalog-close').onclick=()=>setCatalog(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){setCatalog(false);if(dlg.open)dlg.close();selected=null;document.getElementById('detail').classList.remove('on');setHover(null);card(null);}});
function renderLegend(){const el=document.getElementById('legend');el.innerHTML='';const src=colorMode==='region'?regionPalette:palette;const names=colorMode==='region'?regionName:catName;const counts={};for(const e of allEvents)counts[colorMode==='region'?regionOf(e):e.category]=(counts[colorMode==='region'?regionOf(e):e.category]||0)+1;for(const [k,v] of Object.entries(src)){if(!counts[k])continue;const s=document.createElement('span');s.innerHTML=`<i style="background:${v}"></i>${names[k]||k} ${counts[k]||0}`;el.append(s);}const note=document.createElement('span');note.textContent='◇ 仅时间 '+allEvents.filter(e=>!e.point).length;el.append(note);}
renderLegend();
document.getElementById('color-mode').onclick=()=>{colorMode=colorMode==='category'?'region':'category';const button=document.getElementById('color-mode');button.textContent=colorMode==='category'?'类别着色':'地区着色';button.setAttribute('aria-pressed',String(colorMode==='region'));button.setAttribute('aria-label',colorMode==='category'?'当前按类别着色；切换为地区':'当前按地区着色；切换为类别');renderLegend();renderCatalog(document.getElementById('search').value);draw();};
const dlg=document.getElementById('origin-dialog');
function openOrigin(){
  document.getElementById('origin-input-name').value=origin.name;
  document.getElementById('origin-lat').value=origin.lat;
  document.getElementById('origin-lon').value=origin.lon;
  document.getElementById('origin-name').textContent=origin.name;
  document.getElementById('origin-coord').textContent=`${origin.lat.toFixed(2)}°, ${origin.lon.toFixed(2)}°`;
  dlg.showModal();
}
document.getElementById('origin-tag').addEventListener('click',openOrigin);
document.getElementById('origin-edit').addEventListener('click',openOrigin);
document.getElementById('origin-cancel').addEventListener('click',()=>dlg.close());
document.getElementById('origin-preset').addEventListener('change',e=>{
  const v=e.target.value; if(!v)return; const [lat,lon,name]=v.split(',');
  document.getElementById('origin-lat').value=lat;document.getElementById('origin-lon').value=lon;document.getElementById('origin-input-name').value=name;
});
document.getElementById('origin-form').addEventListener('submit',e=>{
  e.preventDefault();
  const name=document.getElementById('origin-input-name').value.trim()||'自定义原点';
  const lat=Number(document.getElementById('origin-lat').value), lon=Number(document.getElementById('origin-lon').value);
  if(!Number.isFinite(lat)||lat<-90||lat>90||!Number.isFinite(lon)||lon<-180||lon>180){alert('请输入有效纬度和经度');return;}
  origin={...DEFAULT_ORIGIN,name,lat,lon};
  maxDistance=eventDistanceScale(allEvents,origin);
  document.getElementById('origin-name').textContent=name;
  document.getElementById('origin-coord').textContent=`${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;
  dlg.close();layout();draw();
});
canvas.addEventListener('pointerleave',()=>{if(!drag){setHover(null);card(null);}});
canvas.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','0'].includes(e.key))return;
  e.preventDefault();
  if(e.key==='0'){view.yaw=1.05;view.pitch=-.1;view.zoom=1;}
  if(e.key==='ArrowLeft')view.yaw-=.1;if(e.key==='ArrowRight')view.yaw+=.1;
  if(e.key==='ArrowUp')view.pitch=Math.max(-.55,view.pitch-.08);if(e.key==='ArrowDown')view.pitch=Math.min(.55,view.pitch+.08);
  if(e.key==='+'||e.key==='=')view.zoom=Math.min(4,view.zoom*1.15);if(e.key==='-')view.zoom=Math.max(.5,view.zoom/1.15);
  setHover(null);card(null);layout();draw();
});
const about=document.getElementById('about-dialog');document.getElementById('about-open').onclick=()=>about.showModal();
window.addEventListener('resize',resize);
resize();renderCatalog();
