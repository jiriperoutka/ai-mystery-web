'use strict';
const $=id=>document.getElementById(id);
const paths={
 folder:'M3 19V5a1 1 0 0 1 1-1h6l2 3h8a1 1 0 0 1 1 1v11H3Z M3 10h18',
 star:'M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z',
 map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2Z M9 3v15 M15 6v15',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 1 1 4.7 2.45C12 12.5 12 13 12 14 M12 17v.1',
 focus:'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0 M16 16l5 5',
 x:'M6 6l12 12M18 6 6 18',
 grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 list:'M4 5h.2M9 5h12M4 12h.2M9 12h12M4 19h.2M9 19h12',
 photo:'M3 4h18v16H3z M3 16l5-5 5 5 3-3 5 5 M16 8.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0',
 doc:'M5 3h9l5 5v13H5Z M14 3v6h5 M9 13h6 M9 17h4',
 comm:'M2 10v4M6 7v10M10 3v18M14 8v8M18 5v14M22 10v4',
 log:'M3 4h18v16H3z M7 9l3 3-3 3M13 15h4',
 compare:'M3 4h7v16H3z M14 4h7v16h-7z',
 print:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6z M17 11.5h1',
 plus:'M4 12h16 M12 4v16',minus:'M4 12h16'
};
const el=(tag,cls='',txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a};
const attr=(node,key,value)=>node.setAttribute(key,String(value));
function icon(name){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
 attr(svg,'viewBox','0 0 24 24');attr(svg,'aria-hidden','true');attr(path,'d',paths[name]);svg.append(path);return svg
}
for(const i of document.querySelectorAll('i[data-icon]'))i.replaceWith(icon(i.dataset.icon));
const byId=new Map(ARCHIVE.map(r=>[r.id,r]));
const groupNames={all:'Vše',photo:'Snímky',doc:'Dokumenty',log:'Provoz',comm:'Komunikace'};
const fold=s=>s.toLocaleLowerCase('cs').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\d]/gu,'');
const storageKey='mv-prospector/rs9/favorites-v1';
let favorites=new Set(),sessionOnly=false;
try{favorites=new Set(JSON.parse(localStorage.getItem(storageKey)||'[]').filter(v=>byId.has(v)))}catch{sessionOnly=true}
let category='all',mode='grid',savedOnly=false,visible=[],noticeTimer,lastTrigger,routeHome='archiv';
const query=$('query'),reader=$('reader'),info=$('info');
function notify(txt){
 clearTimeout(noticeTimer);$('toast').textContent=txt;noticeTimer=setTimeout(()=>$('toast').textContent='',2500)
}
function button(title,shape,onClick,cls=''){
 const b=el('button',cls);b.type='button';b.title=title;attr(b,'aria-label',title);
 if(shape)b.append(icon(shape));b.onclick=onClick;return b
}
function starLabel(b,r){
 const marked=favorites.has(r.id);attr(b,'aria-pressed',marked);
 b.title=marked?'Odebrat z uložených':'Uložit';attr(b,'aria-label',b.title+' · '+r.label)
}
function bookmark(r){
 const b=button('Uložit','star',()=>{
  const remove=favorites.has(r.id);
  if(remove)favorites.delete(r.id);else favorites.add(r.id);
  try{localStorage.setItem(storageKey,JSON.stringify([...favorites]))}catch{sessionOnly=true}
  $('saved-count').textContent=favorites.size;
  if(savedOnly)render();
  for(const n of document.querySelectorAll('[data-star="'+r.id+'"]'))starLabel(n,r);
  if(!reader.open)notify(remove?'Odebráno z uložených':(sessionOnly?'Uloženo do zavření stránky':'Uloženo v tomto prohlížeči'));
 },'star');
 b.dataset.star=r.id;starLabel(b,r);return b
}
function thumbnail(r){
 const kind=r.type==='map'?'map':r.cat;
 const art=el('div','art '+kind);attr(art,'aria-hidden',true);
 if(r.image){
  const img=el('img');img.src=r.image;img.alt='';img.loading='lazy';art.append(img)
 }else if(kind==='comm'){
  const wave=icon('comm');attr(wave,'viewBox','0 0 300 100');attr(wave,'class','wave');
  let line='';
  for(let n=0;n<75;n++){
   const h=2+Math.abs(Math.sin(n*.134+r.id.length)*Math.sin(n*17.27+r.id.length)*36);
   line+='M'+(2+n*4)+' '+(50-h)+'v'+(h*2)+' ';
  }
  attr(wave.firstElementChild,'d',line);art.append(wave)
 }else{
  const sheet=el('div','sheet');
  if(kind==='log')sheet.textContent=r.text.trim().split('\n').slice(0,7).join('\n');
  else{sheet.append(el('b','',r.origin.toUpperCase()));for(let n=0;n<12;n++)sheet.append(el('i'))}
  art.append(sheet)
 }
 const code=el('span','code');code.append(icon(kind),r.id);art.append(code);return art
}
function card(r){
 const item=el('article','card'),a=el('a','open'),desc=el('div','desc'),meta=el('p','meta');
 a.href='#'+r.id;attr(a,'aria-label',r.id+' · '+r.label+' · '+r.origin+' · '+r.date);
 meta.append(r.origin,el('b','','/'),r.date);if(!r.image||r.map)desc.append(el('h2','',r.label));desc.append(meta);
 a.append(thumbnail(r),el('span','small-code',r.id),desc);item.append(a,bookmark(r));return item
}
function clearFilters(){
 category='all';query.value='';render()
}
for(const [key,name] of Object.entries(groupNames)){
 const btn=button(name,null,()=>{category=key;render()});
 btn.dataset.cat=key;btn.append(name,el('span'));$('filters').append(btn)
}
function render(){
 const pool=ARCHIVE.filter(r=>!savedOnly||favorites.has(r.id));
 const search=fold(query.value);
 const found=pool.filter(r=>[r.id,r.label,r.origin,r.title,r.date,r.caption||''].some(s=>fold(s).includes(search)));
 const matches=(a,k)=>a.filter(r=>k==='all'||r.cat===k);
 visible=matches(found,category);
 for(const b of $('filters').children){
  const n=matches(found,b.dataset.cat).length;
  attr(b,'aria-pressed',category===b.dataset.cat);b.lastElementChild.textContent=n;
 }
 $('saved-count').textContent=favorites.size;
 $('count').textContent='Počet záznamů ve výběru '+visible.length;
 $('clear').hidden=!query.value;
 $('items').className=mode;$('items').replaceChildren(...visible.map(card));
 for(const k of ['list','grid'])attr($(k),'aria-pressed',k===mode);
 $('empty').hidden=visible.length>0;
 if(!visible.length){
  const [ico,h,p,b]=$('empty').children,none=savedOnly&&!pool.length;
  ico.replaceWith(icon(none?'star':'search'));
  h.textContent=none?'Zatím nic uloženého':'Žádná shoda';
  p.textContent=none?'Záložkou na snímku nebo dokumentu si ho uložíte pro příští návštěvu v tomto prohlížeči.':'Zkuste jiný název či kód nebo zrušte filtry.';
  b.textContent=none?'Procházet archiv':'Zrušit filtry';b.onclick=()=>none?location.hash='archiv':clearFilters()
 }
}
for(const k of ['list','grid'])$(k).onclick=()=>{mode=k;render()};
query.oninput=render;query.onkeydown=e=>{if(e.key==='Escape'){query.value='';render()}};
$('searchbar').onsubmit=e=>{e.preventDefault();if(visible.length===1)location.hash=visible[0].id};
$('clear').onclick=()=>{query.value='';render();query.focus()};
$('top').onclick=()=>{window.scrollTo(0,0);$('all').focus({preventScroll:true})};
$('about').onclick=()=>{info.showModal();info.scrollTop=0};
for(const [key,flag] of [['all',false],['saved',true]]){
 $(key).onclick=()=>{if(flag===savedOnly){clearFilters();window.scrollTo(0,0)}}
}
document.querySelector('.brand').onclick=()=>{clearFilters();window.scrollTo(0,0)};

function table(rows){
 const box=el('div','table'),t=el('table');box.tabIndex=0;
 const header=t.createTHead(),body=t.createTBody();
 rows.forEach((cols,i)=>{
  const row=(i?body:header).insertRow();
  for(const s of cols){const td=el(i?'td':'th','',s);if(!i)td.scope='col';row.append(td)}
 });
 box.append(t);return box
}
function paper(r){
 const body=el('div','paper '+r.type);
 body.dataset.file=r.id;
 if(['DOC_003','DOC_008'].includes(r.id))body.classList.add('entries');
 if(['DOC_002','NOTE_002'].includes(r.id))body.classList.add('journal');
 if(r.type==='log'){body.append(el('pre','',r.text));return body}
 for(const s of r.text.trim().split(/\n\s*\n/)){
  if(s.startsWith('|')){
   const rows=s.split('\n').map(l=>l.trim().slice(1,-1).split('|').map(v=>v.trim())).filter(row=>!row.every(cell=>/^[-: ]+$/.test(cell)));
   body.append(table(rows));continue
  }
  if(s==='---'){body.append(el('hr'));continue}
  const [lead,...more]=s.split('\n'),p=el('p');
  if(more.length&&(/^\d\d\. \d\d\./.test(lead)||lead.startsWith('OD:')||/^[A-ZÁÉĚÍČŠŽŘŤŮÚÝĎ ]+:$/.test(lead))){
    p.append(el('strong','',lead),'\n',more.join('\n'))
  }else p.textContent=s;
  if(lead.startsWith('OD:'))p.classList.add('dispatch',lead.startsWith('OD: MALÝ')?'incoming':'outgoing');
  if(more.length&&/^\d\d\. \d\d\./.test(lead))p.classList.add('entry');
  body.append(p)
 }
 return body
}
function imageBody(r){
 const content=el('div','display'),fig=el('figure','viewport'),img=el('img'),tools=el('div','zoom');
 const rail=el('div','rail');
 img.src=r.image;img.alt=r.label+' · '+r.origin;img.draggable=false;
 let scale=1,drag=null;
 let clearDeck=null;
 function apply(newScale,focusDeck=false){
   if(!focusDeck&&clearDeck)clearDeck();
   const x=(fig.scrollLeft+fig.clientWidth/2)/Math.max(1,fig.scrollWidth);
   const y=(fig.scrollTop+fig.clientHeight/2)/Math.max(1,fig.scrollHeight);
   scale=Math.max(1,Math.min(6,newScale));
   rail.style.width=scale*100+'%';rail.style.height=scale*100+'%';
   fig.scrollLeft=x*fig.scrollWidth-fig.clientWidth/2;fig.scrollTop=y*fig.scrollHeight-fig.clientHeight/2;
   reset.textContent=Math.round(100*scale)+' %';minus.disabled=scale<=1;plus.disabled=scale>=6;
   fig.classList.toggle('magnified',scale>1)
 }
 const minus=button('Oddálit','minus',()=>apply(scale/1.5));
 const plus=button('Přiblížit','plus',()=>apply(scale*1.5));
 const reset=button('Původní velikost',null,()=>apply(1));
 tools.append(minus,reset,plus);fig.tabIndex=0;rail.append(img);fig.append(rail);
 fig.ondblclick=()=>apply(scale>1?1:2);
 fig.onpointerdown=e=>{
  if(scale<=1||e.pointerType!=='mouse'||e.button)return;
  drag=[e.clientX,e.clientY,fig.scrollLeft,fig.scrollTop];fig.setPointerCapture(e.pointerId)
 };
 fig.onpointermove=e=>{if(drag){fig.scrollLeft=drag[2]+drag[0]-e.clientX;fig.scrollTop=drag[3]+drag[1]-e.clientY}};
 fig.onlostpointercapture=()=>{drag=null};
 const foot=el('div','image-info');foot.append(tools);
 content.append(fig,foot);apply(1);
 if(r.map){
  content.classList.add('blueprint');
  const panel=el('div','deck-panel'), grid=el('div','deck-keys'), readout=el('div','deck-readout');
  const whole=el('a','drawing-link','Otevřít celý výkres ↗');
  whole.href=r.image;whole.target='_blank';whole.rel='noopener';
  whole.setAttribute('aria-label','Otevřít celý výkres v nové kartě');
  attr(grid,'role','group');attr(grid,'aria-label','Výběr paluby');
  attr(readout,'aria-live','polite');attr(readout,'aria-atomic','true');
  const keyGroup=[];
  const labels=r.map.rows.slice(1);
  const marker=el('span','deck-marker');
  marker.hidden=true;attr(marker,'aria-hidden','true');rail.append(marker);
  const focusDeck=(index,wing=0)=>{
    const w=fig.clientWidth,h=fig.clientHeight,y=238+index*105+(index===8?18:0);
    const fit=Math.max(1,Math.min(w,h*1680/1350));
    const target=wing?Math.max(990,Math.min(1750,2.55*w)):w>=740?w:Math.min(995,2.1*w);
    apply(Math.max(1,Math.min(5,target/fit)),true);
    const width=Math.min(rail.clientWidth,rail.clientHeight*1680/1350);
    const u=width/1680,x=wing<0?420:wing>0?1170:840;
    const pos=(rail.clientHeight-1350*u)/2+y*u;
    fig.scrollLeft=(rail.clientWidth-w)/2+(x-840)*u;
    fig.scrollTop=pos-h/2;
    marker.style.top=pos+'px';marker.style.width=width*.95+'px';marker.style.height=(98*u)+'px';
    marker.hidden=false;
  };
  const select=(index)=>{
    keyGroup.forEach((b,j)=>attr(b,'aria-pressed',j===index));
    readout.replaceChildren();marker.hidden=true;
    if(index<0){
      readout.append(el('strong','','Devět palub'),el('p','','Vyberte palubu a pak klepněte na větev, kterou chcete přiblížit.'));
      return
    }
    const [n,left,right]=labels[index];
    for(const [tag,txt,wing] of [['Levá větev',left,-1],['Pravá větev',right,1]]){
      const part=button(tag+' · '+txt,null,()=>{
        focusDeck(index,wing);
        for(const item of readout.children)attr(item,'aria-pressed',item===part)
      });
      part.append(el('strong','',tag),el('span','',txt));
      attr(part,'aria-pressed',false);readout.append(part)
    }
    focusDeck(index);
  };
  labels.forEach(([n],i)=>{
    const b=button('Paluba D'+n,null,()=>select(i));
    b.textContent='D'+n;keyGroup.push(b);grid.append(b)
  });
  clearDeck=()=>select(-1);
  clearDeck();
  panel.append(el('div','deck-title','Paluby'),grid,readout,tools,whole);
  fig.setAttribute('aria-label','Schéma lodi. Pro posun přiblíženého výkresu použijte šipky.');
  content.replaceChildren(fig,panel);
  const trans=el('details');trans.append(el('summary','','Textový přehled palub'),table(r.map.rows),el('p','',r.map.note));content.append(trans)
 }
 return content
}
function record(r){
 const side=el('article','side'),head=el('div','record-head'),txt=el('div');
 side.dataset.record=r.id;side.tabIndex=0;
 txt.append(el('div','record-id',r.id+'  /  '+r.origin),el('h2','',r.image&&!r.map?r.date:r.title));head.append(txt,bookmark(r));
 side.append(head);
 if(r.audio){
  const audio=el('audio');audio.src=r.audio;audio.controls=true;audio.preload='none';
  audio.setAttribute('aria-label','První spojení s Kamilou');
  audio.onplay=()=>document.querySelectorAll('audio').forEach(x=>{if(x!==audio)x.pause()});
  reader.addEventListener('close',()=>audio.pause(),{once:true});
  side.append(audio)
 }
 side.append(r.image?imageBody(r):paper(r));return side
}
let reading=[];
function toggleTab(k){
 [...$('tabs').children].forEach((t,i)=>attr(t,'aria-pressed',i===k));
 [...$('sides').children].forEach((s,i)=>s.classList.toggle('active',i===k))
}
function chooser(open){
 $('chooser').hidden=!open;attr($('compare'),'aria-expanded',open);
 if(open){
  const select=$('other');select.replaceChildren(new Option('Vyberte záznam…',''));
  for(const r of ARCHIVE)if(r.id!==reading[0])select.add(new Option(r.id+' · '+r.label,r.id));
  select.focus()
 }
}
$('compare').onclick=()=>{
 if(reading.length===2){location.hash=reading[0];return}
 chooser($('chooser').hidden)
};
$('other').onchange=e=>{if(e.target.value)location.hash=reading[0]+'+'+e.target.value};
$('print').onclick=()=>window.print();
function present(keys){
 const pair=keys.length===2;
 reading=keys;
 chooser(false);reader.classList.toggle('pair',pair);reader.classList.toggle('visual',!pair&&!!byId.get(keys[0]).image);
 $('reader-name').textContent=pair?'Porovnání':keys[0];
 const action=pair?'Ukončit porovnání':'Porovnat';
 $('compare').lastElementChild.textContent=action;$('compare').title=action;attr($('compare'),'aria-label',action);
 $('tabs').hidden=!pair;
 $('tabs').replaceChildren(...keys.map((key,i)=>{const t=button(key,null,()=>toggleTab(i));t.textContent=key;return t}));
 $('sides').querySelectorAll('audio').forEach(player=>player.pause());
 const old=$('sides').firstElementChild,keep=old?.dataset.record===keys[0]&&reader.open;
 const previous=keep?old.scrollTop:0;
 $('sides').replaceChildren(...keys.map((key,i)=>i===0&&keep?old:record(byId.get(key))));
 toggleTab(0);
 if(!reader.open){lastTrigger=document.activeElement;reader.showModal()}
 $('sides').firstElementChild.scrollTop=previous;
 reader.querySelector('[data-close]').focus({preventScroll:true});
 document.title=keys.map(k=>byId.get(k).label).join(' + ')+' · MV Prospector'
}
function exitReader(){
 history.replaceState(null,'','#'+routeHome);
 route()
}
reader.oncancel=e=>{e.preventDefault();if(!$('chooser').hidden)chooser(false);else exitReader()};
for(const d of [info,reader]){
 const quit=()=>d===reader?exitReader():d.close();
 d.querySelector('[data-close]').onclick=quit;
 d.onclick=e=>{if(e.target===d){const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)quit()}}
}
const defaultCopy=$('subtitle').textContent;
function route(){
 const hash=location.hash.slice(1),ids=hash.split('+');
 if(ids.length<=2&&new Set(ids).size===ids.length&&ids.every(k=>byId.has(k))){
  if(info.open)info.close();
  present(ids);return
 }
 const wasOpen=reader.open;
 if(wasOpen){reader.close();$('sides').replaceChildren();reading=[]}
 const saved=hash==='ulozene',changed=saved!==savedOnly;
 routeHome=saved?'ulozene':'archiv';
 if(changed){
  savedOnly=saved;query.value='';category='all';window.scrollTo(0,0)
 }
 $('all').setAttribute('aria-current',saved?'false':'page');$('saved').setAttribute('aria-current',saved?'page':'false');
 $('heading').textContent=saved?'Uložené záznamy':'Palubní archiv';
 $('subtitle').textContent=saved?'Váš výběr snímků a dokumentů v tomto prohlížeči. Záložku odstraníte opětovným klepnutím.':defaultCopy;
 document.title=$('heading').textContent+' · MV Prospector';
 if(changed||!$('items').children.length)render();
 if(wasOpen&&lastTrigger?.isConnected)lastTrigger.focus({preventScroll:true});
}
window.addEventListener('hashchange',route);
window.addEventListener('storage',e=>{
 if(e.key!==storageKey)return;
 try{favorites=new Set(JSON.parse(e.newValue||'[]').filter(v=>byId.has(v)));render();
 for(const n of reader.querySelectorAll('[data-star]'))starLabel(n,byId.get(n.dataset.star))}catch{}
});
render();route();

