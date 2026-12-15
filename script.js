const $ = selector => document.querySelector(selector);
const copy = {
  ru: ['Праздник в небе Казахстана', 'Видео пока недоступно', 'Анимация снега', 'Смотреть на YouTube', 'Не удалось загрузить материалы. Обновите страницу.'],
  kk: ['Қазақстан аспанындағы мереке', 'Видео әзірге қолжетімсіз', 'Қар анимациясы', 'YouTube сайтында көру', 'Материалдар жүктелмеді. Бетті жаңартыңыз.']
};
function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function save(key, value) {
  try { localStorage.setItem(key, value); } catch {}
}
let lang = read('language') || (navigator.language.startsWith('kk') ? 'kk' : 'ru');
if (!['kk','ru'].includes(lang)) lang = 'ru';
let snow = read('snow') === null ? !matchMedia('(prefers-reduced-motion: reduce)').matches : read('snow') === 'true';
let items = [], active = -1, failed = false;
function snowfall() {
  $('#effect').setAttribute('aria-pressed', snow);
  $('#flakes').textContent = '';
  if (!snow) return;
  for (let n=0; n<35; n++) {
    const flake = document.createElement('em');
    const size = 2 + Math.random()*4;
    flake.style.cssText = 'width:'+size+'px;height:'+size+'px;left:'+Math.random()*100+'%;animation-duration:'+(6+Math.random()*9)+'s;animation-delay:-'+Math.random()*15+'s';
    $('#flakes').append(flake);
  }
}
$('#effect').onclick = () => {
  snow = !snow;
  save('snow', snow);
  snowfall();
};
const value = input => typeof input === 'string' ? input.trim() : '';
function youtubeId(source) {
  try {
    const url = new URL(source);
    if (url.protocol !== 'https:') return '';
    const host = url.hostname.replace(/^(www|m)\./,'');
    const [,route,id] = url.pathname.split('/');
    let key = '';
    if (host === 'youtu.be') key = route;
    if (['youtube.com','youtube-nocookie.com'].includes(host)) {
      if (route === 'watch') key = url.searchParams.get('v');
      if (['embed','shorts','live'].includes(route)) key = id;
    }
    return /^[\w-]{11}$/.test(key || '') ? key : '';
  } catch { return ''; }
}
function details(card) {
  const info = card[lang] || {};
  const t = copy[lang];
  const panel = document.createElement('div');
  panel.className = 'detail';
  panel.innerHTML = '<div class="summary"><div>—</div><p></p></div><div class="media"></div>';
  const picture = panel.querySelector('.summary div');
  if (!("image" in card)) picture.remove();
  if (value(card.image)) {
    const img = new Image();
    img.alt = value(info.alt);
    img.onerror = () => picture.textContent = '—';
    picture.replaceChildren(img);
    img.src = card.image;
  }
  panel.querySelector('p').textContent = value(info.description) || '—';
  const media = panel.querySelector('.media');
  if (!("video" in info || "youtube" in info)) {
    media.remove();
    panel.classList.add("text-only");
    return panel;
  }
  const id = youtubeId(info.youtube);
  const title = value(info.title) || 'ASPAN SHOW';
  function fallback() {
    if (id) {
      const frame = document.createElement('iframe');
      frame.title = title;
      frame.allowFullscreen = true;
      frame.allow = 'fullscreen; encrypted-media; picture-in-picture';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?playsinline=1&autoplay=0';
      media.prepend(frame);
    } else {
      const message = document.createElement('p');
      message.className = 'empty';
      message.textContent = t[1];
      media.prepend(message);
    }
  }
  if (value(info.video)) {
    const player = document.createElement('video');
    player.controls = player.playsInline = true;
    player.preload = 'metadata';
    player.setAttribute('aria-label',title);
    player.onerror = () => {
      if (!panel.isConnected) return;
      player.remove();
      fallback();
    };
    player.src = info.video;
    media.append(player);
  } else fallback();
  if (id) {
    const link = document.createElement('a');
    link.target = '_blank';
    link.rel = 'noopener';
    link.href = 'https://www.youtube.com/watch?v=' + id;
    link.textContent = t[3] + ' ↗';
    media.append(link);
  }
  return panel;
}
function stopMedia(row) {
  const player = row.querySelector('video');
  if (player) {
    player.onerror = null;
    player.pause();
    player.removeAttribute('src');
    player.load();
  }
  row.querySelector('iframe')?.remove();
}
function toggle(index) {
  const rows = [...$('#list').children];
  const heights = rows.map(row => row.offsetHeight);
  active = active === index ? -1 : index;
  rows.forEach((row,i) => {
    row.getAnimations?.().forEach(animation => animation.cancel());
    stopMedia(row);
    row.querySelector('.detail')?.remove();
    row.firstElementChild.setAttribute('aria-expanded',i === active);
    if (i === active) row.append(details(items[i]));
  });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const ends = rows.map(row => row.offsetHeight);
    rows.forEach((row,i) => {
      if (ends[i] !== heights[i]) row.animate?.(
        [{height: heights[i]+'px'}, {height: ends[i]+'px'}],
        {duration:260,easing:'ease-out'});
    });
  }
  setTimeout(()=>{
    if (index === active && rows[index].getBoundingClientRect().top < 0)
      rows[index].scrollIntoView();
  },280);
}
function render() {
  const t = copy[lang];
  document.documentElement.lang = lang;
  $('#subtitle').textContent = t[0];
  $('#effect').setAttribute('aria-label',t[2]);
  document.querySelectorAll('nav button').forEach(button => {
    button.setAttribute('aria-pressed',button.lang===lang);
    button.onclick = () => {
      if (lang===button.lang) return;
      lang = button.lang;
      save('language', lang);
      render();
    };
  });
  const list = $('#list');
  stopMedia(list);
  list.textContent = failed ? t[4] : '';
  items.forEach((card,index) => {
    const row = document.createElement('article');
    const button = document.createElement('button');
    button.innerHTML = '<i aria-hidden="true"><svg><use/></svg></i><strong></strong><b aria-hidden="true"></b>';
    button.querySelector('strong').textContent = value(card[lang]?.title) || '—';
    const icon = ['spark','sun','snow','shield'].includes(card.icon) ? card.icon : 'shield';
    button.querySelector('i').className = icon;
    button.querySelector('use').setAttribute('href','assets/icons/set.svg#'+icon);
    button.setAttribute('aria-expanded',index===active);
    button.onclick = () => toggle(index);
    row.append(button);
    if (index===active) row.append(details(card));
    list.append(row);
  });
}
snowfall();
render();
fetch('data/content.json').then(response=>{
  if (!response.ok) throw Error(response.status);
  return response.json();
}).then(data=>{
  if (!Array.isArray(data)) throw Error('JSON');
  items=data.filter(Boolean);
  render();
}).catch(()=>{ items=[]; failed=true; render(); });
