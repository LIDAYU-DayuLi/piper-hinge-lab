'use strict';
const $=id=>document.getElementById(id), icon=s=>'<svg aria-hidden="true"><use href="#'+s+'"/></svg>';
const pad=n=>String(n).padStart(2,'0');
const link='media/scene/';
const video=$('scene'),base=$('baseclip'),viewer=$('viewer'),still=$('still');
let index=0,showClip=false,selected=0,allRows=false;
const safePlay=v=>{const action=v.play();if(action)action.catch(()=>{});};
const nav=[...document.querySelectorAll('nav a')];
function activeSection(){
  let chosen=nav.filter(a=>document.querySelector(a.hash).getBoundingClientRect().top<145).pop()||nav[0];
  if(window.scrollY+innerHeight>=document.documentElement.scrollHeight-10)chosen=nav.at(-1);
  nav.forEach(a=>a===chosen?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
}
addEventListener('scroll',activeSection,{passive:true});
addEventListener('resize',activeSection);
activeSection();
categories.forEach((row,i)=>{
  const b=document.createElement('button');
  b.setAttribute('aria-label',row.category+'，查看样本和原速视频');
  b.innerHTML='<img alt="" width="800" height="440" loading="lazy" src="media/'+row.tile+'">';
  b.onclick=()=>viewItem(i,false);
  $('hotspots').append(b);
});
const count=categories.length;
function showViewer(title,big){
  video.pause();base.pause();
  $('viewerTitle').textContent=title;
  $('viewarea').className='viewarea'+(big?' big':'');
  still.classList.remove('zoomed');
  $('vbottom').hidden=big;
  if(!viewer.open)viewer.showModal();
  $('viewarea').scrollTo(0,0);
}
function viewItem(i,asClip){
  index=(i+count)%count;
  showClip=asClip;
  const row=categories[index];
  showViewer(row.category+' · #'+row.idx,false);
  still.hidden=asClip;base.hidden=!asClip;
  still.src='media/'+row.tile;still.alt=row.category+'，左闭合、右开启';
  $('imgNo').textContent=pad(index+1)+' / '+count;
  const size=row.scale===1?'原尺寸':'等比缩小至 '+(row.scale*100).toFixed(1)+'%';
  $('imgNote').textContent=size+' · '+(asClip?'打开和关上分别模拟':'左闭合，右开启 '+row.angles[1].toFixed(1)+'°');
  $('getMedia').href='media/'+(asClip?row.clip:row.tile);
  $('toggleClip').innerHTML=asClip?'查看图片':icon('play')+'播放开合视频';
  if(asClip){base.src='media/'+row.clip;safePlay(base);}
}
function bigPhoto(title,src){
  still.src=src;still.alt=title;still.hidden=false;base.hidden=true;
  $('getMedia').href=src;
  showViewer(title,true);
}
$('fullAtlas').onclick=()=>bigPhoto('25 类开合对照 · 点击图片缩放','media/atlas.jpg');
still.onclick=e=>{
  if(!$('viewarea').classList.contains('big'))return;
  const a=$('viewarea'),r=still.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  if(still.classList.toggle('zoomed')){
    a.scrollLeft=x*still.clientWidth-a.clientWidth/2;a.scrollTop=y*still.clientHeight-a.clientHeight/2;
  }else a.scrollTo(0,0);
};
$('prev').onclick=()=>viewItem(index-1,showClip);
$('next').onclick=()=>viewItem(index+1,showClip);
$('toggleClip').onclick=()=>viewItem(index,!showClip);
$('closeViewer').onclick=()=>viewer.close();
viewer.onclose=()=>{base.pause();base.removeAttribute('src');base.load();};
viewer.onclick=e=>{if(e.target===viewer){const r=viewer.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)viewer.close();}};
viewer.onkeydown=e=>{
  if($('vbottom').hidden||e.target===base)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();viewItem(index+(e.key==='ArrowLeft'?-1:1),showClip);}
};
const fmt=n=>n.toFixed(2)+' s';
function showTime(t){
  const s=shots[selected],frame=Math.max(0,Math.min(s.frames-1,Math.floor(t*s.fps+1e-4)));
  const val=a=>(Math.round(a[Math.min(frame,a.length-1)]*10)/10).toFixed(1)+'°';
  $('opening').textContent=val(s.open);$('closing').textContent=val(s.close);
  $('clock').textContent=t.toFixed(2)+' / '+fmt(s.seconds);
  const x=1000*frame/(s.frames-1);
  $('needle').setAttribute('d','M'+x+' 0v64');
  $('jump').value=x;
  $('jump').setAttribute('aria-valuetext',fmt(t));
}
function scene(n,play){
  selected=n;
  const s=shots[n];
  [...$('shotlist').children].forEach((b,j)=>b.setAttribute('aria-pressed',j===n));
  $('sceneDl').href=link+s.video;
  video.poster=link+s.poster;
  video.src=link+s.video;
  video.setAttribute('aria-label',s.category+'仿真回放，左画面打开，右画面关上');
  const peak=Math.max(...s.open,...s.close,1),low=Math.min(0,...s.close,...s.open);
  function draw(series){return Array.from({length:s.frames},(_,i)=>(i?'L':'M')+(1000*i/(s.frames-1)).toFixed(2)+' '+(61-58*(series[Math.min(series.length-1,i)]-low)/(peak-low)).toFixed(2)).join('');}
  $('openLine').setAttribute('d',draw(s.open));$('closeLine').setAttribute('d',draw(s.close));
  $('sceneTitle').textContent=s.category+' #'+s.asset_id+' · '+s.openArm+'打开，'+s.closeArm+'关上';
  $('sceneNote').textContent=s.look+'桌面，'+s.lamp+'，侧灯色温 '+s.temperature+' K，曝光 '+(s.ev>=0?'+':'')+s.ev.toFixed(2)+' EV。物体'+(s.scale===1?'保持原尺寸':'等比缩小至原尺寸的 '+(100*s.scale).toFixed(1)+'%')+'。';
  $('compare').onclick=()=>bigPhoto(s.short+' · 上方原场景，下方外观随机化',link+s.slug+'-compare.jpg');
  showTime(0);
  if(play)safePlay(video);
}
$('sceneNote').insertAdjacentHTML('afterend','<button id="compare">'+icon('zoom')+'对比同一帧的原场景和随机场景</button>');
shots.forEach((s,i)=>{
  const b=document.createElement('button');
  b.innerHTML='<img src="'+link+s.slug+'-tn.jpg" alt="" loading="lazy"><span><b>'+s.short+'</b><small>'+s.look+' · '+s.lamp+' · '+fmt(s.seconds)+'</small></span>';
  b.onclick=()=>scene(i,true);
  $('shotlist').append(b);
});
let ticking=0;
function tick(){
  showTime(video.currentTime);
  if(!video.paused&&!video.ended)ticking=requestAnimationFrame(tick);
}
video.onplay=()=>{cancelAnimationFrame(ticking);tick();};
video.onpause=()=>{cancelAnimationFrame(ticking);showTime(video.currentTime);};
video.onseeked=video.onended=()=>showTime(video.currentTime);
$('jump').oninput=e=>{const t=+e.target.value*shots[selected].seconds/1000;video.currentTime=t;showTime(t);};
scene(0,false);
function updateTable(){
  const key=$('search').value.trim(),matches=categories.filter(r=>r.category.includes(key));
  const showing=allRows||key.length>0?matches:matches.slice(0,8);
  $('counts').replaceChildren();
  for(const r of showing){
    const row=document.createElement('tr');
    row.innerHTML='<td><button class="cellbtn"><img src="media/'+r.tile+'" alt="" loading="lazy"><span>'+r.category+'</span></button></td>'+[r.count,r.original,r.scaled].map(v=>'<td>'+v+'</td>').join('');
    row.querySelector('button').onclick=()=>viewItem(r.group-1,false);
    $('counts').append(row);
  }
  if(!matches.length)$('counts').innerHTML='<tr><td colspan="4" class="empty">没有找到这个类别</td></tr>';
  $('countmsg').textContent='显示 '+showing.length+' / '+matches.length+' 类，共 '+matches.reduce((n,x)=>n+x.count,0)+' 件';
  $('more').hidden=matches.length<=8||key.length>0;
  $('more').setAttribute('aria-expanded',String(allRows));
  $('more').innerHTML=(allRows?'收起':'展开全部 '+matches.length+' 类')+icon('chev');
}
$('search').oninput=updateTable;
$('more').onclick=()=>{allRows=!allRows;updateTable();if(!allRows)$('coverage').scrollIntoView();};
updateTable();
const expandAtlas=document.createElement('button');
expandAtlas.className='mobile-more';
expandAtlas.setAttribute('aria-expanded','false');
expandAtlas.innerHTML='展开全部 25 类图片'+icon('chev');
expandAtlas.onclick=()=>{
 const expanded=$('hotspots').classList.toggle('all');
 expandAtlas.innerHTML=(expanded?'收起图鉴':'展开全部 25 类图片')+icon('chev');
 expandAtlas.setAttribute('aria-expanded',String(expanded));
 if(!expanded)$('atlas').scrollIntoView();
};
document.querySelector('.board').after(expandAtlas);
