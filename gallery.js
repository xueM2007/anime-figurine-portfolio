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
  const thumbs = keys.map((key,i)=>{
    const b = document.createElement('button');
    b.title = labels[i];
    b.setAttribute('aria-label', labels[i]);
    b.style.setProperty('--pos', (i%4*100/3)+'% '+(Math.floor(i/4)*100/3)+'%');
    b.onclick = ()=>select(i);
    grid.append(b);
    return b;
  });
  function select(i) {
    index = (i+keys.length)%keys.length;
    const detail = index>=11;
    const imageVersion = section.id === 'neo' && bare ? '?v=neo-a1-1225' : revision;
    const path = base+(bare&&!detail?'bare/':'')+keys[index]+'.jpg'+imageVersion;
    const mode = detail?'近景':modes[Number(bare)].textContent;
    const label = mode+' · '+labels[index]+'　'+pad(index+1)+' / '+keys.length;
    if(picture.getAttribute('src')!==path) picture.src = path;
    picture.classList.toggle('detail',detail);
    picture.alt = title+' · '+mode+' · '+labels[index];
    caption.textContent = label;
    modes.forEach((button,n)=>button.setAttribute('aria-pressed',n===Number(bare)));
    thumbs.forEach((button,n)=>button.setAttribute('aria-pressed',n===index));
    grid.style.setProperty('--sheet','url("'+base+(bare?'bare':'standard')+'.webp'+imageVersion+'")');
    if(viewer.open) {
      const large = viewer.querySelector('img');
      large.src = path;
      large.alt = picture.alt;
      viewer.querySelector('a').href = path;
      viewer.querySelector('.toolbar span').textContent = title;
      viewer.querySelector('.caption').textContent = label;
    }
  }
  const move = delta=>select(index+delta);
  modes.forEach((b,n)=>b.onclick=()=>{bare=Boolean(n);select(index>=11?0:index)});
  section.querySelector('.prev').onclick = ()=>move(-1);
  section.querySelector('.next').onclick = ()=>move(1);
  const open = section.querySelector('.open');
  open.onclick = ()=>{active=move;viewer.showModal();select(index)};
  swipe(open,move);
  section.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();
      move(e.key==='ArrowRight'?1:-1);
      if(grid.contains(e.target)) thumbs[index].focus({preventScroll:true});
    }
  });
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
