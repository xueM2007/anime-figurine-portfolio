'use strict';
const sets = {
  standing: ['hero front angle-a east se back sw west angle-b high high-left portrait face earrings hair backbow', '肖像 眼神 星坠 卷发 腰饰'],
  starleap: ['hero front angle-a angle-b se back sw west nw high high-left portrait face rightHand hair hands', '肖像 眼神 点颊 后发 手势'],
  neo: ['hero front angle-b east se back sw west angle-a high high-left portrait sideface crown locks half', '静望 侧颜 耳饰 后发 半身'],
  vivlos: ['hero front angle-b east se back sw west angle-a high high-left portrait smile sideface braid anchor', '开口笑 浅笑 侧颜 发带 锚饰']
};
const viewer = document.querySelector('dialog');
let active;
const pad = n => String(n).padStart(2,'0');
const previewMap = window.galleryPreviewMap || {};
const cache = new Map();
const slowNetwork = navigator.connection?.saveData || /(^|-)2g$/.test(navigator.connection?.effectiveType || '');
function prepare(url, priority='low') {
  if (cache.has(url)) return cache.get(url);
  const img = new Image();
  img.decoding = 'async';
  img.fetchPriority = priority;
  const promise = new Promise((resolve,reject)=>{
    img.onload = () => (img.decode ? img.decode().catch(()=>{}) : Promise.resolve()).then(()=>resolve(url));
    img.onerror = () => {cache.delete(url);reject(new Error(url));};
    img.src = url;
  });
  cache.set(url,promise);
  if(cache.size>24) cache.delete(cache.keys().next().value);
  return promise;
}

function swipe(el, move) {
  let origin;
  el.addEventListener('pointerdown', e => {
    origin = e.isPrimary ? [e.clientX,e.clientY] : null;
  });
  el.addEventListener('pointercancel', () => {origin = null});
  el.addEventListener('pointerup', e => {
    if (!origin) return;
    const x = e.clientX-origin[0], y = e.clientY-origin[1];
    origin = null;
    if (Math.abs(x) > Math.max(36,Math.abs(y)*1.5)) {
      move(x < 0 ? 1 : -1);
      const block = ev => {ev.preventDefault();ev.stopImmediatePropagation()};
      el.addEventListener('click',block,{once:true,capture:true});
      setTimeout(()=>el.removeEventListener('click',block,true),350);
    }
  });
}

function gallery(section) {
  const [files,details] = sets[section.id];
  const keys = files.split(' ');
  const labels = ('全身 正面 右前侧 右侧 右后侧 背面 左后侧 左侧 左前侧 右俯视 左俯视 '+details).split(' ');
  const base = 'images/'+section.dataset.slug+'/';
  const title = section.querySelector('h2').textContent;
  const revision = ['neo','vivlos'].includes(section.id) ? '' : '?v=hw01';
  const picture = section.querySelector('.open img');
  const caption = section.querySelector('.caption');
  const grid = section.querySelector('.thumbs');
  const modes = [...section.querySelectorAll('.modes button')];
  let bare = new URLSearchParams(location.search).get('look')==='bare';
  let index = section.id==='neo' && !bare ? 11 : 0;
  let selectedToken = 0, visible = false, timer;
  const originalPath = (n,mode=bare) => {
    n = (n+keys.length)%keys.length;
    const ver = section.id === 'neo' && mode ? '?v=neo-a1-1225' : revision;
    return base+(mode&&n<11?'bare/':'')+keys[n]+'.jpg'+ver;
  };
  const previewPath = (n,mode=bare) => {
    const original=originalPath(n,mode);
    return previewMap[original.split('?')[0]] || original;
  };
  function warm(n,mode=bare) {
    if(!slowNetwork) prepare(previewPath(n,mode)).catch(()=>{});
  }
  function scheduleWarm() {
    clearTimeout(timer);
    if(!visible || slowNetwork) return;
    const snapshot = selectedToken;
    const candidates=[index+1,index-1,index+2,index-2];
    timer=setTimeout(async()=>{
      for(const n of candidates) {
        if(snapshot!==selectedToken || !visible) break;
        await prepare(previewPath(n)).catch(()=>{});
      }
      if(snapshot===selectedToken && visible && index<11) warm(index,!bare);
    },120);
  }
  const thumbs = keys.map((key,i)=>{
    const b = document.createElement('button');
    b.title = labels[i];
    b.setAttribute('aria-label', labels[i]);
    b.style.setProperty('--pos', (i%4*100/3)+'% '+(Math.floor(i/4)*100/3)+'%');
    b.onclick = ()=>select(i);
    b.addEventListener('pointerenter',()=>warm(i));
    b.addEventListener('focus',()=>warm(i));
    grid.append(b);
    return b;
  });
  function select(i) {
    index = (i+keys.length)%keys.length;
    const detail = index>=11;
    const imageVersion = section.id === 'neo' && bare ? '?v=neo-a1-1225' : revision;
    const original = originalPath(index);
    const path = previewPath(index);
    const token = ++selectedToken;
    const mode = detail?'近景':modes[Number(bare)].textContent;
    const label = mode+' · '+labels[index]+'　'+pad(index+1)+' / '+keys.length;
    const alt = title+' · '+mode+' · '+labels[index];
    const show = url => {
      if(token!==selectedToken) return;
      if(picture.getAttribute('src')!==url) picture.src=url;
      picture.classList.toggle('detail',detail);
      picture.alt=alt;
      if(viewer.open && active===move){
        const large=viewer.querySelector('img');
        if(large.getAttribute('src')!==url) large.src=url;
        large.alt=alt;
      }
      picture.removeAttribute('aria-busy');
    };
    picture.setAttribute('aria-busy','true');
    if(picture.getAttribute('src')===path && picture.complete && picture.naturalWidth) show(path);
    else if(!visible && !viewer.open && !picture.complete) {
      picture.src=path;
      picture.alt=alt;
      picture.classList.toggle('detail',detail);
      picture.removeAttribute('aria-busy');
    } else prepare(path,'high').then(show).catch(()=>prepare(original,'high').then(show).catch(()=>picture.removeAttribute('aria-busy')));
    scheduleWarm();
    caption.textContent = label;
    modes.forEach((button,n)=>button.setAttribute('aria-pressed',n===Number(bare)));
    thumbs.forEach((button,n)=>button.setAttribute('aria-pressed',n===index));
    grid.style.setProperty('--sheet','url("'+base+(bare?'bare':'standard')+'.webp'+imageVersion+'")');
    if(viewer.open && active===move) {
      viewer.querySelector('a').href = original;
      viewer.querySelector('.toolbar span').textContent = title;
      viewer.querySelector('.caption').textContent = label;
    }
  }
  const move = delta=>select(index+delta);
  modes.forEach((b,n)=>{b.onclick=()=>{bare=Boolean(n);select(index>=11?0:index)};b.addEventListener('pointerenter',()=>warm(index>=11?0:index,Boolean(n)));});
  section.querySelector('.prev').onclick = ()=>move(-1);
  section.querySelector('.next').onclick = ()=>move(1);
  const open = section.querySelector('.open');
  open.onclick = ()=>{active=move;viewer.querySelector('img').src=picture.currentSrc||picture.src;viewer.showModal();select(index)};
  swipe(open,move);
  section.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();
      move(e.key==='ArrowRight'?1:-1);
      if(grid.contains(e.target)) thumbs[index].focus({preventScroll:true});
    }
  });
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible) scheduleWarm();else clearTimeout(timer);},{rootMargin:'120px'}).observe(section);
  } else visible=true;
  select(index);
}
document.querySelectorAll('.project').forEach(gallery);
viewer.querySelector('.close').onclick = ()=>viewer.close();
viewer.querySelector('.prev').onclick = ()=>active(-1);
viewer.querySelector('.next').onclick = ()=>active(1);
swipe(viewer.querySelector('.full'),step=>active(step));
viewer.addEventListener('keydown',e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();
    active(e.key==='ArrowRight'?1:-1);
  }
});
