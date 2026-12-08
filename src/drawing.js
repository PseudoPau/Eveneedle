import {categories} from './events.js';
import {coordinates,project,timeHeight,distanceRadius,WORLD_RADIUS,WORLD_HEIGHT,ageLabel,eventYear,escapeXML} from './model.js';
const n=x=>+x.toFixed(2);
export function drawScene(data,origin,view,{width=1440,height=1000,selected=null}={}){
  const P=v=>project(v,view,width,height),xy=v=>P(v).slice(0,2).map(n).join(',');
  const line=(a,b,color='#b8bec6',dash='',weight=1)=>`<path d="M${xy(a)}L${xy(b)}" fill="none" stroke="${color}" stroke-width="${weight}" ${dash?`stroke-dasharray="${dash}"`:''}/>`;
  const text=(x,y,s,size=12,color='#596273',anchor='start')=>`<text x="${n(x)}" y="${n(y)}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${escapeXML(s)}</text>`;
  const at=(v,s,size,color,anchor)=>{const [x,y]=P(v);return text(x,y,s,size,color,anchor);};
  const circle=(r,z,color='#dce0e5',dash='',weight=1)=>`<polyline points="${Array.from({length:97},(_,i)=>xy([r*Math.sin(i*Math.PI/48),r*Math.cos(i*Math.PI/48),z])).join(' ')}" fill="none" stroke="${color}" stroke-width="${weight}" ${dash?`stroke-dasharray="${dash}"`:''}/>`;
  const all=data.map(e=>({e,...coordinates(e,origin)}));
  const mapped=all.filter(d=>!d.future),hidden=all.length-mapped.length;
  let svg=`<g stroke-linecap="round" stroke-linejoin="round">`;
  // A single distance plane. Time never changes the radial distance or the geographic bearing.
  for(const d of [5000,10000,15000,20000])svg+=circle(distanceRadius(d),0,d===20000?'#9aa5b3':'#d4dbe2');
  for(let angle=0;angle<360;angle+=30){const a=angle*Math.PI/180;svg+=line([0,0,0],[WORLD_RADIUS*Math.sin(a),WORLD_RADIUS*Math.cos(a),0],angle%90?'#e3e6ea':'#bac3ce');}
  for(const d of [5000,10000,15000,20000]){const a=235*Math.PI/180,r=distanceRadius(d);svg+=at([r*Math.sin(a),r*Math.cos(a),0],(d/1000)+'k km',11,'#697789','end');}
  for(const [a,t] of [[0,'N / 北'],[90,'E / 东'],[180,'S / 南'],[270,'W / 西']]){const q=a*Math.PI/180;svg+=at([(WORLD_RADIUS+32)*Math.sin(q),(WORLD_RADIUS+32)*Math.cos(q),0],t,12,'#536278','middle');}
  svg+=line([0,0,0],[0,0,WORLD_HEIGHT+24],'#cf2765','',1.7);
  for(const age of [1,10,100,1000,1e4,1e5,1e6,1e7,1e8,1e9,13.8e9]){const z=timeHeight(age),[x,y]=P([0,0,z]),label=ageLabel(age);svg+=`<path d="M${n(x-3)},${n(y)}h6" stroke="#cf2765"/>`+`<rect x="${n(x+5)}" y="${n(y-9)}" width="${n(label.length*7.2+7)}" height="13" fill="#fff" opacity=".86"/>`+text(x+8,y+4,label,11,'#b53163');}
  const [ax,ay]=P([0,0,WORLD_HEIGHT+47]);svg+=text(ax,ay,'t / 距今时间 ↑',13,'#b53163','middle');
  const [ox,oy]=P([0,0,0]);svg+=`<circle cx="${n(ox)}" cy="${n(oy)}" r="5" fill="#cf2765"/>`+text(ox,oy+23,'此地 · 此刻',12,'#b53163','middle');
  const sorted=mapped.filter(d=>d.located).sort((a,b)=>P(a.position)[2]-P(b.position)[2]);
  // Stems are actual same-place histories; they are not random trails or an autonomous animation.
  for(const d of sorted){const v=d.position,base=[v[0],v[1],0],c=categories[d.e.category].color,active=d.e.id===selected;
    svg+=line(base,v,c,active?'':'2 4',active?1.8:.65);
    if(active){svg+=line([0,0,0],base,c,'',1.7)+circle(d.r,0,c,'4 4');svg+=line([0,0,d.height],v,c,'3 4',.8);}
    const [x,y]=P(v);svg+=`<g class="geo-pin" data-event="${escapeXML(d.e.id)}" data-located="true"><title>${escapeXML(d.e.title+' · '+eventYear(d.e))}</title><circle cx="${n(x)}" cy="${n(y)}" r="14" fill="transparent"/><circle class="point" cx="${n(x)}" cy="${n(y)}" r="${active?6:3.5}" fill="${active?'#fff':c}" stroke="${c}" stroke-width="${active?2.5:1}"/></g>`;
  }
  // Hollow time registrations are annotations on the time axis, NOT zero-distance geographical pins.
  for(const d of mapped.filter(d=>!d.located)){const [x,y]=P([0,0,d.height]),c=categories[d.e.category].color;svg+=`<g class="time-pin" data-event="${escapeXML(d.e.id)}" data-located="false"><title>${escapeXML(d.e.title+' · 仅时间定位')}</title><path d="M${n(x-4)},${n(y)}l4,-4 4,4 -4,4Z" fill="white" stroke="${c}" stroke-width="${d.e.id===selected?2.5:1.3}"/></g>`;}
  // All labels stay on the same drawing. Leader lines fan out coincident time registrations.
  const anchors=mapped.map(d=>{const [x,y]=P(d.position||[0,0,d.height]);return {...d,x,y};});
  const byX=[...anchors].sort((a,b)=>a.x-b.x),half=Math.ceil(byX.length/2);
  const groups=[byX.slice(0,half),byX.slice(half)];
  for(let side=0;side<2;side++){
    const group=groups[side].sort((a,b)=>a.y-b.y),top=76,bottom=height-85,gap=Math.min(28,(bottom-top)/Math.max(1,group.length));
    let positions=group.map((d,i)=>Math.max(top+i*gap,Math.min(bottom-(group.length-i-1)*gap,d.y)));
    for(let i=1;i<positions.length;i++)positions[i]=Math.max(positions[i],positions[i-1]+gap);
    for(let i=positions.length-2;i>=0;i--)positions[i]=Math.min(positions[i],positions[i+1]-gap);
    for(const [i,d] of group.entries()){
      const y=positions[i],x=side===0?28:width-270,end=side===0?x+242:x-10,c=categories[d.e.category].color,active=d.e.id===selected;
      svg+=`<g class="event-label" data-event="${escapeXML(d.e.id)}" role="button" tabindex="0" aria-pressed="${active}" aria-label="${escapeXML(d.e.title+'，'+eventYear(d.e))}"><path class="leader" d="M${n(d.x)},${n(d.y)}L${n(side===0?end+18:end-18)},${n(y-4)}H${n(end)}" fill="none" stroke="${active?c:'#b6bdc7'}" stroke-width="${active?1.5:.65}"/><rect x="${x-5}" y="${n(y-19)}" width="250" height="27" fill="${active?'#f0f4f8':'white'}" fill-opacity=".96"/><text x="${x}" y="${n(y-5)}" font-size="12.5" fill="${active?c:'#263446'}">${d.located?'●':'◇'} ${escapeXML(d.e.title)}</text><text x="${x+13}" y="${n(y+7)}" font-size="10" fill="#7a8492">${escapeXML(eventYear(d.e))}</text></g>`;
    }
  }
  svg+=`</g>`;
  return {svg,mapped,hidden};
}
export function exportDrawing(data,origin,view,selected=null){
  const width=1800,height=1350,{svg,hidden}=drawScene(data,origin,view,{width,height,selected});
  const shown=data.length-hidden;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1440" viewBox="0 0 1800 1440"><title>Eveneedle · 以此刻为原点</title><desc>一张连续三维圆柱坐标图。半径为地表距离，角度为初始地理方位，高度为距今时间的 log(1+t)。所绘事件同时呈现；菱形仅标时间，不伪造未知空间坐标。</desc><style>text{font-family:Arial,'PingFang SC','Microsoft YaHei',sans-serif}.event-label{cursor:default}</style><rect width="1800" height="1440" fill="white"/><text x="30" y="34" font-size="15" fill="#1a2c43" letter-spacing="2">EVENEEDLE / 以此刻为原点</text><text x="1770" y="34" text-anchor="end" font-size="12" fill="#627084">${escapeXML(origin.name)} · ${origin.lat}°, ${origin.lon}° · ${escapeXML(origin.date)}</text><g transform="translate(0 35)">${svg}</g><path d="M28 1386H1772" stroke="#c6ced7"/><text x="30" y="1410" font-size="12" fill="#536278">r 距离（km，线性） · θ 初始方位（正北顺时针） · t 距今年数（log(1+t)，连续） · ${shown} 个事件同时呈现 · ◇ 仅时间定位${hidden?` · ${hidden} 个在所选日期之后未绘入`:''}</text><text x="30" y="1431" font-size="11" fill="#768294">原创重绘 / 2026-12-08 · 来源及年代精度见逐项元数据 · https://github.com/PseudoPau/Eveneedle</text><metadata>${escapeXML(JSON.stringify({schema:'eveneedle-v1',mapping:{radius:'great-circle distance km',angle:'initial bearing clockwise from north',height:'log1p years before origin'},origin,events:data}))}</metadata></svg>`;
}
