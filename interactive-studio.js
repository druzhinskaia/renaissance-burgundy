'use strict';
const RP_CUTOUTS = {"milo":"r-v1-cutout-milo.webp","noah":"r-v1-cutout-noah.webp","dave":"r-v1-cutout-dave.webp"};
'use strict';

const RenaissanceFilms = (() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const completed = new Set();
  const sources = {
    regula: { file:'renaissance-regula', opening:'renaissance-regula-opening.mp4', id:10, label:'Binova · Regula+Bluna' },
    bluna: { file:'renaissance-bluna', opening:'renaissance-bluna-opening.mp4', id:17, label:'Binova · Bluna+Lab' },
    living: { file:'renaissance-living', id:2150, label:'Giulio Marelli · Milo' },
  };
  let mediaObserver;
  let revealObserver;
  const manualPause = new WeakSet();

  function mediaMarkup(which, { primary=false, caption=true, customClass='' }={}) {
    const scene = sources[which];
    const poster = scene.file+'-final.webp';
    const start = scene.opening ? poster : scene.file+'-start.webp';
    return `<figure class="rf-film ${customClass}" data-rf-film="${scene.file}" data-rf-start="${start}">
      <div class="rf-visual">
        <img class="rf-poster" src="${poster}" alt="${scene.label} в финальной композиции" ${primary?'fetchpriority="high"':'loading="lazy"'} decoding="async">
        <video playsinline muted preload="none" aria-hidden="true" poster="${start}" data-rf-src="${scene.opening || scene.file+'.mp4'}"></video>
        <button type="button" class="rf-pause" aria-label="Поставить видео на паузу" hidden></button>
      </div>
      ${caption?`<figcaption class="rf-caption"><span>${scene.label} · визуализация</span><button type="button" class="inline-link rf-model" data-product="${scene.id}">Карточка модели</button></figcaption>`:''}
    </figure>`;
  }

  function selectedKitchen() {
    return document.body.dataset.design === 'architecture' ? 'bluna' : 'regula';
  }

  function livingSection() {
    return `<section class="shell rf-living-section" id="ri-living" aria-labelledby="rf-living-title">
      <div class="rf-heading"><div><h2 id="rf-living-title">Гостиная с Milo</h2><p>Диван Giulio Marelli в современной гостиной.</p></div><a class="button button-dark" href="#room-plan">Примерить в своей комнате</a></div>
      ${mediaMarkup('living')}
    </section>`;
  }

  function studioPage() {
    return `${pageIntro('Интерьерная студия','Кухня и гостиная собираются из моделей нашего каталога.')}
      <section class="shell rf-section" aria-labelledby="rf-kitchen-title">
        <div class="rf-heading"><h2 id="rf-kitchen-title">Как складывается кухня</h2><a class="button button-outline" href="#contacts">Обсудить проект</a></div>
        ${mediaMarkup(selectedKitchen(),{primary:true})}
      </section>
      ${livingSection()}`;
  }

  function after(node, markup) {
    node?.insertAdjacentHTML('afterend',markup);
  }

  function mountHome() {
    const design = document.body.dataset.design;
    if (design === 'architecture') {
      const current = main.querySelector('.architecture-photo');
      if (current) current.outerHTML = mediaMarkup('bluna',{primary:true,customClass:'rf-hero-wide'});
      const actions=main.querySelector('.architecture-heading');
      if (actions) {
        const cta = actions.querySelector('.button');
        if (cta) cta.outerHTML = `<div class="rf-hero-actions">${cta.outerHTML}<a class="inline-link" href="#room-plan">Проект по фото</a></div>`;
      }
      after(main.querySelector('.architecture-categories') || main.firstElementChild,livingSection());
      return;
    }
    if (design === 'gallery') {
      const firstProject=main.querySelector('.gallery-film-slot');
      if (firstProject) firstProject.outerHTML=mediaMarkup('regula',{primary:true,customClass:'rf-gallery-hero'});
      const projects=main.querySelector('.gallery-projects');
      if (projects) projects.classList.add('rf-gallery-spread');
      after(main.querySelector('.gallery-home .gallery-about-spread') || main.firstElementChild,livingSection());
      return;
    }
    const hero=main.querySelector('.hero-media');
    if (hero) hero.innerHTML=mediaMarkup('regula',{primary:true,customClass:'rf-hero-panel'});
    after(main.querySelector('.home-stock') || main.firstElementChild,livingSection());
  }

  function setPause(root, paused) {
    const button = root.querySelector('.rf-pause');
    button.setAttribute('aria-label',paused?'Продолжить видео':'Поставить видео на паузу');
    button.dataset.paused = String(paused);
  }

  function finish(root) {
    const vid = root.querySelector('video');
    root.querySelector('.rf-poster').src = root.dataset.rfFilm+'-final.webp';
    root.classList.remove('rf-playing');
    root.querySelector('.rf-pause').hidden=true;
    vid.pause();
  }

  function wireMovies() {
    mediaObserver?.disconnect();
    const figures=[...main.querySelectorAll('[data-rf-film]')];
    if (reduced.matches || !('IntersectionObserver' in window)) {
      figures.forEach(finish);
      return;
    }
    mediaObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const root=entry.target;
        const vid=root.querySelector('video');
        const ready=entry.isIntersecting && entry.intersectionRatio>=.18;
        if (!ready) {
          if (!vid.paused) vid.pause();
          root.querySelector('.rf-pause').hidden=true;
          continue;
        }
        if (completed.has(root.dataset.rfFilm)) {finish(root);continue;}
        if (manualPause.has(root)) {
          root.querySelector('.rf-pause').hidden=false;
          continue;
        }
        if (!vid.getAttribute('src')) {
          root.querySelector('.rf-poster').src=root.dataset.rfStart;
          vid.src=vid.dataset.rfSrc;
        }
        const attempt=vid.play();
        attempt?.catch((error)=>{
          if (error?.name==='AbortError') return;
          completed.add(root.dataset.rfFilm);
          finish(root);
        });
      }
    },{threshold:[0,.18]});
    for (const root of figures) {
      const vid=root.querySelector('video');
      const control=root.querySelector('.rf-pause');
      if (completed.has(root.dataset.rfFilm)) continue;
      vid.muted=true;
      vid.addEventListener('playing',()=>{
        root.classList.add('rf-playing');
        control.hidden=false;
        setPause(root,false);
      });
      vid.addEventListener('ended',()=>{
        completed.add(root.dataset.rfFilm);
        finish(root);
      });
      vid.addEventListener('error',()=>{
        completed.add(root.dataset.rfFilm);
        finish(root);
      });
      control.addEventListener('click',()=>{
        if (vid.paused) {
          manualPause.delete(root);
          vid.play()?.catch(()=>finish(root));
        } else {
          manualPause.add(root);
          vid.pause();
          setPause(root,true);
        }
      });
      mediaObserver.observe(root);
    }
  }

  function wireReveals() {
    revealObserver?.disconnect();
    if (reduced.matches || !('IntersectionObserver' in window)) return;
    revealObserver=new IntersectionObserver((entries)=>{
      for (const {target,isIntersecting} of entries) {
        if (!isIntersecting) continue;
        target.classList.remove('rf-enter-pending');
        target.classList.add('rf-entered');
        revealObserver.unobserve(target);
      }
    },{rootMargin:'0px 0px -14px 0px'});
    main.querySelectorAll('.collection,.project-card,.about-steps > div,.rf-living-section,.material-samples figure').forEach((el)=>{
      if (el.getBoundingClientRect().top<=innerHeight+30) return;
      el.classList.add('rf-enter-pending');
      revealObserver.observe(el);
    });
  }

  function mount(page) {
    if (page==='home') mountHome();
    wireMovies();
    wireReveals();
    if (page==='studio' && (params.get('view')==='living' || params.has('sofa'))) {
      requestAnimationFrame(()=>document.querySelector('#ri-living')?.scrollIntoView({behavior:'instant'}));
    }
  }
  reduced.addEventListener?.('change',()=>{
    main.querySelectorAll('[data-rf-film]').forEach(finish);
    main.querySelectorAll('.rf-enter-pending').forEach((el)=>el.classList.remove('rf-enter-pending'));
    wireMovies();
  });
  return {mount,studioPage};
})();

'use strict';

const RenaissancePlan = (() => {
  const maxItems=4;
  const cutouts={2148:'dave',2150:'milo',2151:'noah'};
  const positions={auto:'По пожеланиям',left:'Слева',center:'По центру',right:'Справа'};
  const coordinates={left:29,center:50,right:71};
  const salonEmail='mebelitalii@list.ru';
  const emailSubject='Проект по фото — подборка и расчёт';
  const state={photo:'',file:null,ratio:1.55,items:[],wishes:'',tone:'neutral'};
  const get=(selector,root=document)=>root.querySelector(selector);
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  let searchTimer;
  let photoRequest=0;
  let database;
  let saveRevision=0;
  let savedDraft=false;
  let draftSaving=false;
  let storageProblem=false;
  let routeNotice='';
  let currentStep='';

  function storage() {
    if (!database) {
      database=new Promise((resolve,reject)=>{
        const request=indexedDB.open('renaissance-room-plan',1);
        request.onupgradeneeded=()=>request.result.createObjectStore('drafts');
        request.onsuccess=()=>resolve(request.result);
        request.onerror=()=>reject(request.error);
        request.onblocked=()=>reject(new Error('Draft storage blocked'));
      });
    }
    return database;
  }

  function setPhoto(file,ratio) {
    if (state.photo) URL.revokeObjectURL(state.photo);
    state.file=file;
    state.photo=file?URL.createObjectURL(file):'';
    state.ratio=ratio;
  }

  let draftPromise;
  function restoreDraft() {
    if (!draftPromise) {
      draftPromise=storage().then((db)=>new Promise((resolve,reject)=>{
        const request=db.transaction('drafts','readonly').objectStore('drafts').get('current');
        request.onsuccess=()=>resolve(request.result);
        request.onerror=()=>reject(request.error);
      })).then((saved)=>{
        if (!saved) return;
        if (saved.file instanceof Blob) setPhoto(saved.file,saved.ratio);
        state.items=(Array.isArray(saved.items)?saved.items:[]).slice(0,maxItems);
        state.wishes=String(saved.wishes || '');
        state.tone=saved.tone || 'neutral';
        savedDraft=true;
      }).catch(()=>{storageProblem=true;});
    }
    return draftPromise;
  }

  function updateDraftNotice() {
    const status=get('#rp-draft-note');
    const clear=get('[data-rp-action="clear"]');
    if (!status || !clear) return;
    status.textContent=storageProblem?'Автосохранение недоступно в этом браузере. Сохраните проект в PDF перед закрытием.':
      draftSaving?'Сохраняем черновик…':savedDraft?'Черновик сохранён на этом устройстве.':'Проект сохраняется на этом устройстве.';
    clear.hidden=!Boolean(state.file || state.items.length || state.wishes);
  }

  async function saveDraft() {
    const revision=++saveRevision;
    draftSaving=true;
    updateDraftNotice();
    const saved={file:state.file,ratio:state.ratio,items:state.items.map((entry)=>({...entry})),wishes:state.wishes,tone:state.tone};
    const hasDraft=Boolean(saved.file || saved.items.length || saved.wishes);
    try {
      const db=await storage();
      if (revision!==saveRevision) return;
      await new Promise((resolve,reject)=>{
        const transaction=db.transaction('drafts','readwrite');
        const drafts=transaction.objectStore('drafts');
        if (hasDraft) drafts.put(saved,'current');
        else drafts.delete('current');
        transaction.oncomplete=resolve;
        transaction.onabort=transaction.onerror=()=>reject(transaction.error);
      });
      if (revision===saveRevision) {savedDraft=hasDraft;storageProblem=false;}
    } catch {storageProblem=true;}
    if (revision===saveRevision) draftSaving=false;
    updateDraftNotice();
  }

  function page() {
    return `${pageIntro('Проект по фото','Примерьте мебель Renaissance на фото вашей комнаты.')}
    <div class="shell page-content rp-layout">
      <nav class="rp-flow" aria-label="Шаги проекта"><ol>
        <li><button type="button" data-rp-step="photo"><span aria-hidden="true">1</span>Фото</button></li>
        <li><button type="button" data-rp-step="models"><span aria-hidden="true">2</span>Мебель</button></li>
        <li><button type="button" data-rp-step="result"><span aria-hidden="true">3</span>Результат</button></li>
      </ol></nav>
      <section class="rp-workspace" aria-labelledby="rp-stage-title">
        <h2 id="rp-stage-title" tabindex="-1">Ваша комната</h2>
        <div class="rp-stage" id="rp-stage"></div>
        <p class="rp-photo-note" id="rp-photo-note" role="status"></p>
        <section id="rp-reference-items" class="rp-reference-items" aria-labelledby="rp-reference-title" hidden>
          <h3 id="rp-reference-title">Модели в подборке</h3><div id="rp-reference-grid" class="rp-reference-grid"></div>
        </section>
        <div class="rp-stage-actions" hidden>
          <button type="button" class="button button-dark" data-rp-action="consult" aria-controls="rp-consult" aria-expanded="false" disabled>Получить подборку и расчёт</button>
          <button type="button" class="button button-outline" data-rp-action="print" disabled>Сохранить или распечатать</button>
          <button type="button" class="button button-outline" data-rp-action="prompt" aria-controls="rp-prompt" aria-expanded="false" disabled>Подготовить запрос для ИИ</button>
        </div>
        <section id="rp-consult" class="rp-prompt" aria-labelledby="rp-consult-title" hidden>
          <h3 id="rp-consult-title">Запрос в салон Renaissance</h3>
          <p>В письмо войдут фото комнаты, выбранные модели и ваши пожелания. Мы подготовим файл письма на адрес ${salonEmail}, который можно открыть и отправить из почтового приложения.</p>
          <label class="rp-consent"><input type="checkbox" id="rp-consent"> <span>Согласен передать фото и данные проекта салону Renaissance для подготовки подборки и расчёта.</span></label>
          <div class="rp-delivery-actions">
            <button type="button" class="button button-dark" data-rp-action="download-email" disabled>Скачать письмо с фото</button>
            <button type="button" class="button button-outline" data-rp-action="open-email" disabled>Открыть почту</button>
          </div>
          <p class="rp-help">Если приложение не открывает файл письма, нажмите «Открыть почту» и прикрепите скачанное фото.</p>
          <button type="button" class="inline-link" data-rp-action="download-photo" disabled>Скачать фото для письма</button>
          <p id="rp-delivery-status" class="rp-help" role="status"></p>
        </section>
        <div id="rp-prompt" class="rp-prompt" hidden></div>
        <div id="rp-print-details" class="rp-print-details"></div>
      </section>
      <section class="rp-settings" aria-label="Настройки проекта">
        <div class="rp-upload-panel" id="rp-photo-step">
          <button type="button" class="button button-outline" data-rp-action="upload"><span id="rp-upload-label">Добавить фото комнаты</span> ${icon('arrow')}</button>
          <input type="file" id="rp-file" aria-label="Фото комнаты" accept="image/*" hidden>
          <p class="rp-help" id="rp-upload-note">Снимите комнату так, чтобы были видны пол и место для мебели.</p>
        </div>
        <h2 class="rp-form-heading" id="rp-model-step">Модели из каталога</h2>
        <input class="rp-search" id="rp-search" type="search" aria-labelledby="rp-model-step" placeholder="Название, фабрика или артикул" autocomplete="off">
        <div id="rp-results" class="rp-results"></div>
        <div id="rp-selection" class="rp-selection"></div>
        <label class="rp-field"><span>Пожелания</span><textarea id="rp-wishes" maxlength="1600" rows="3" placeholder="Например, диван слева, кресло справа, тёплый вечерний свет">${esc(state.wishes)}</textarea></label>
        <p class="rp-help">Эскиз учитывает указания о расположении и свете. Остальные пожелания войдут в подборку.</p>
        <button type="button" class="button button-dark" data-rp-action="compose">Собрать эскиз</button>
        <p class="rp-help" id="rp-settings-note" role="status"></p>
        <div class="rp-draft"><p class="rp-help" id="rp-draft-note" role="status"></p><button class="inline-link" type="button" data-rp-action="clear" hidden>Удалить черновик</button></div>
      </section>
    </div>`;
  }

  function thumbnail(item) {
    const path=item.image || item.full;
    if (!path) return '';
    const name=cutouts[item.id];
    return previewPath(path) || (name ? RP_CUTOUTS[name] : source(path));
  }

  function findItems(value) {
    const terms=normalize(value.trim()).split(/\s+/).filter(Boolean);
    if (!terms.length) return [2150,2151,2148,1].map(id=>byId.get(id)).filter(Boolean);
    return data.products.filter((item)=>{
      const search=normalize([item.name,item.brand,item.sku,item.model].join(' '));
      return terms.every((term)=>search.includes(term));
    }).slice(0,7);
  }

  function drawSearch() {
    const search=get('#rp-search');
    const out=get('#rp-results');
    if (!search || !out) return;
    const items=findItems(search.value);
    out.innerHTML=items.map((item)=>{
      const src=thumbnail(item);
      const saved=state.items.some(({id})=>id===item.id);
      return `<button class="rp-result" type="button" data-rp-add="${item.id}" aria-pressed="${saved}" aria-label="Добавить в эскиз: ${esc(item.name)}">
        ${src?`<img src="${esc(src)}" alt="" loading="lazy">`:'<span class="rp-result-placeholder"></span>'}<span><strong>${esc(item.name)}</strong><small>${esc([item.brand,item.sku].filter(Boolean).join(' · '))}</small></span><b aria-hidden="true">${saved?'✓':'+'}</b>
      </button>`;
    }).join('') || '<p class="rp-help">Подходящих моделей не найдено.</p>';
  }

  function drawSelection() {
    const selection=get('#rp-selection');
    if (!selection) return;
    selection.innerHTML=state.items.length?`<p class="rp-select-label">Выбрано ${state.items.length} из ${maxItems}</p>
      ${state.items.map((entry)=>{
        const item=byId.get(entry.id);
        return `<div class="rp-selected">
          <div><strong>${esc(item.name)}</strong><span>${esc(item.brand || item.sku || '')}</span></div>
          <div class="rp-item-options">
            <label><span>Расположение</span><select data-rp-side="${entry.id}" aria-label="Расположение: ${esc(item.name)}">${Object.entries(positions).map(([key,label])=>`<option value="${key}"${entry.side===key?' selected':''}>${label}</option>`).join('')}</select></label>
            ${cutouts[entry.id]?`<label><span>Масштаб</span><input type="range" min="14" max="68" value="${entry.scale}" step="1" data-rp-scale="${entry.id}" aria-label="Масштаб: ${esc(item.name)}"></label>`:''}
          </div>
          <button class="rp-remove" type="button" data-rp-remove="${entry.id}" aria-label="Убрать: ${esc(item.name)}">×</button>
        </div>`;
      }).join('')}`:'<p class="rp-help">Можно добавить до четырёх моделей.</p>';
  }

  function drawPrint() {
    const target=get('#rp-print-details');
    if (!target) return;
    target.innerHTML=`<h2>Подборка Renaissance</h2>
      ${state.wishes.trim()?`<h3>Пожелания</h3><p>${esc(state.wishes).replaceAll('\n','<br>')}</p>`:''}
      <h3>Каталог</h3><ul>${state.items.map((entry)=>{
        const item=byId.get(entry.id);
        return `<li><a href="${esc(source(item.path))}">${esc(item.name)}</a> · ${esc(item.brand || item.sku || 'Renaissance')} · ${esc(item.cost||'Уточнить стоимость')}</li>`;
      }).join('')}</ul><p>Композиционный эскиз. Размеры и монтаж уточняются по замерам.</p>`;
  }

  function positionElement(el, entry) {
    el.style.setProperty('--rp-x',entry.x+'%');
    el.style.setProperty('--rp-y',entry.y+'%');
    el.style.setProperty('--rp-size',entry.scale+'%');
  }

  function wireMovables(stage) {
    for (const el of stage.querySelectorAll('[data-rp-position]')) {
      const entry=state.items.find((candidate)=>candidate.id===Number(el.dataset.rpPosition));
      let drag;
      el.addEventListener('pointerdown',(event)=>{
        if (!event.isPrimary || (event.pointerType==='mouse' && event.button!==0)) return;
        drag={id:event.pointerId,x:event.clientX,y:event.clientY,startX:entry.x,startY:entry.y};
        el.setPointerCapture(event.pointerId);
        el.classList.add('rp-dragging');
      });
      el.addEventListener('pointermove',(event)=>{
        if (drag?.id!==event.pointerId) return;
        entry.x=clamp(drag.startX+(event.clientX-drag.x)*100/stage.clientWidth,8,92);
        entry.y=clamp(drag.startY+(event.clientY-drag.y)*100/stage.clientHeight,20,99);
        positionElement(el,entry);
      });
      for(const type of ['pointerup','pointercancel','lostpointercapture']) el.addEventListener(type,()=>{
        if (drag && (Math.abs(entry.x-drag.startX)>0.1 || Math.abs(entry.y-drag.startY)>0.1)) {
          entry.manual=true;
          entry.side='auto';
          const side=get(`[data-rp-side="${entry.id}"]`);
          if (side) side.value='auto';
          refreshPrompt();
          void saveDraft();
        }
        drag=undefined;
        el.classList.remove('rp-dragging');
      });
      el.addEventListener('keydown',(event)=>{
        const directions={ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]};
        const direction=directions[event.key];
        if (!direction) return;
        event.preventDefault();
        entry.x=clamp(entry.x+direction[0],8,92);
        entry.y=clamp(entry.y+direction[1],20,99);
        positionElement(el,entry);
        entry.manual=true;
        entry.side='auto';
        const side=get(`[data-rp-side="${entry.id}"]`);
        if (side) side.value='auto';
        refreshPrompt();
        void saveDraft();
      });
    }
  }

  function updateSteps() {
    if (currentStep==='result' && (!state.file || !state.items.length)) currentStep='';
    const current=currentStep || (state.file?'models':'photo');
    for (const step of document.querySelectorAll('[data-rp-step]')) {
      if (step.dataset.rpStep===current) step.setAttribute('aria-current','step');
      else step.removeAttribute('aria-current');
    }
    get('#rp-upload-label').textContent=state.file?'Заменить фото комнаты':'Добавить фото комнаты';
    get('#rp-upload-note').textContent=state.file?'Фото добавлено и хранится на этом устройстве.':'Снимите комнату так, чтобы были видны пол и место для мебели.';
  }

  function showStep(which) {
    const target=get({photo:'[data-rp-action="upload"]',models:'#rp-search',result:'#rp-stage-title'}[which]);
    if (!target) return;
    if (which==='result' && (!state.file || !state.items.length)) {
      const first=state.file?'models':'photo';
      settingsNote(state.file?'Выберите хотя бы одну модель.':'Добавьте фото комнаты.');
      showStep(first);
      return;
    }
    currentStep=which;
    updateSteps();
    if (which!=='models') target.focus({preventScroll:true});
    target.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }

  function drawReferences(items) {
    const panel=get('#rp-reference-items');
    panel.hidden=!state.file || !items.length;
    get('#rp-reference-grid').innerHTML=panel.hidden?'':items.map(({id})=>{
      const item=byId.get(id);
      const photo=thumbnail(item);
      return `<button class="rp-reference" type="button" data-product="${id}" aria-label="Карточка модели: ${esc(item.name)}">
        ${photo?`<img src="${esc(photo)}" alt="" loading="lazy">`:'<span class="rp-result-placeholder"></span>'}
        <span><strong>${esc(item.name)}</strong><small>${esc(item.brand || item.sku || '')}</small></span>${icon('arrow')}</button>`;
    }).join('');
  }

  function drawStage(note) {
    const stage=get('#rp-stage');
    const feedback=get('#rp-photo-note');
    if (!stage || !feedback) return;
    const references=state.items.filter(({id})=>!cutouts[id]);
    const overlays=state.items.filter(({id})=>cutouts[id]);
    stage.dataset.tone=state.tone;
    stage.classList.toggle('rp-loaded',Boolean(state.photo));
    if (!state.photo) {
      stage.innerHTML='<div class="rp-empty-stage"><strong>Здесь появится эскиз</strong><span>Загрузите фото комнаты, чтобы начать.</span></div>';
      stage.style.removeProperty('aspect-ratio');
    } else {
      stage.style.aspectRatio=String(state.ratio);
      stage.style.setProperty('--rp-ratio',state.ratio);
      stage.innerHTML=`<img class="rp-room-photo" src="${esc(state.photo)}" alt="Загруженное фото комнаты">
        ${overlays.map((entry)=>{
          const item=byId.get(entry.id);
          return `<button class="rp-layer rp-cutout" type="button" data-rp-position="${entry.id}" style="--rp-x:${entry.x}%;--rp-y:${entry.y}%;--rp-size:${entry.scale}%" aria-label="${esc(item.name)}, перетащите или переместите клавишами со стрелками">
            <img src="${RP_CUTOUTS[cutouts[entry.id]]}" alt="${esc(item.name)}" draggable="false"><span>${esc(item.name)}</span></button>`;
        }).join('')}`;
      wireMovables(stage);
    }
    const canExport=Boolean(state.file && state.items.length);
    for(const action of ['print','prompt','consult']) get(`[data-rp-action="${action}"]`).disabled=!canExport;
    get('.rp-stage-actions').hidden=!canExport;
    feedback.textContent=note || (overlays.length && canExport?'Перетащите предметы на фото или настройте масштаб.':'');
    drawReferences(references);
    updateSteps();
    if (!canExport) {
      get('#rp-prompt').hidden=true;
      get('#rp-consult').hidden=true;
      get('[data-rp-action="prompt"]').setAttribute('aria-expanded','false');
      get('[data-rp-action="consult"]').setAttribute('aria-expanded','false');
      get('#rp-consent').checked=false;
    }
    syncDelivery();
    refreshPrompt();
    drawPrint();
    updateDraftNotice();
  }

  function place(item,index) {
    return {id:item.id,x:48+(index%2?1:-1)*Math.ceil(index/2)*15,y:index===0?86:85+(index%2)*4,scale:cutouts[item.id]?(index===0?44:33):24,side:'auto',manual:false};
  }

  function settingsNote(text='') {
    const feedback=get('#rp-settings-note');
    if (feedback) feedback.textContent=text;
    else routeNotice=text;
  }

  function updatePlan() {
    drawSearch();
    drawSelection();
    drawStage();
    void saveDraft();
  }

  function add(id,notice=false) {
    const item=byId.get(id);
    if (!item) return;
    if (state.items.some((entry)=>entry.id===id)) {
      if (notice) return;
      remove(id);
      return;
    }
    if (state.items.length>=maxItems) {
      settingsNote('Уберите одну модель, чтобы добавить другую.');
      return;
    }
    state.items.push(place(item,state.items.length));
    settingsNote(notice ? 'Модель добавлена в проект.' : '');
    updatePlan();
  }

  function remove(id) {
    state.items=state.items.filter((entry)=>entry.id!==id);
    settingsNote();
    updatePlan();
  }

  async function loadPhoto(file) {
    if (!file) return;
    const request=++photoRequest;
    const objectUrl=URL.createObjectURL(file);
    try {
      const photo=new Image();
      photo.src=objectUrl;
      await photo.decode();
      if (request!==photoRequest) return;
      const scale=Math.min(1,1800/Math.max(photo.naturalWidth,photo.naturalHeight));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(photo.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(photo.naturalHeight*scale));
      const context=canvas.getContext('2d',{alpha:false});
      context.fillStyle='#fff';
      context.fillRect(0,0,canvas.width,canvas.height);
      context.drawImage(photo,0,0,canvas.width,canvas.height);
      const jpeg=await new Promise((resolve)=>canvas.toBlob(resolve,'image/jpeg',.88));
      if (request!==photoRequest) return;
      if (!jpeg) throw new Error('Empty image');
      setPhoto(jpeg,canvas.width/canvas.height);
      settingsNote();
      currentStep='models';
      drawStage();
      void saveDraft();
    } catch {
      if (request===photoRequest) settingsNote('Не удалось открыть фото. Попробуйте JPEG, PNG или WebP.');
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  const roomKinds=[/диван/,/кухн/,/кресл/,/кроват/,/стол/,/стул/,/комод/,/шкаф/,/тумб/,/светильник/];
  function sideFromText(phrase) {
    if (/слева|левее|лев(?:ую|ой|ый)/.test(phrase)) return 'left';
    if (/справа|правее|прав(?:ую|ой|ый)/.test(phrase)) return 'right';
    if (/по центру|в центр|посередине/.test(phrase)) return 'center';
    return '';
  }

  function identifySide(item,clauses,items) {
    const words=(value)=>' '+normalize(value).replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' ';
    const identifiers=[item.model,item.name,item.sku].filter(Boolean).map(words);
    const exact=clauses.find(({text})=>identifiers.some((id)=>words(text).includes(id)));
    if (exact) return exact.side;
    const title=normalize(item.name);
    const kind=cutouts[item.id] ? roomKinds[0] : roomKinds.find((pattern)=>pattern.test(title));
    if (!kind || items.filter(({id})=>kind.test(normalize(byId.get(id).name)) || (kind===roomKinds[0] && cutouts[id])).length!==1) return '';
    return clauses.find(({text})=>kind.test(text))?.side || '';
  }

  function adjustPosition(entry,side) {
    entry.x=clamp(coordinates[side],entry.scale/2,100-entry.scale/2);
  }

  function compose() {
    if (!state.file || !state.items.length) {settingsNote('Сначала загрузите фото и добавьте хотя бы одну модель.');return;}
    settingsNote();
    const wish=normalize(state.wishes);
    const clauses=wish.split(/[,.!;]+|\s+а\s+|\s+и\s+/)
      .map((text)=>({text,side:sideFromText(text)})).filter(({side})=>side);
    state.tone=/вечер|приглуш|сумер/.test(wish)?'evening':/тепл|уют|мягк.*свет/.test(wish)?'warm':/светле|дневн|естествен.*свет/.test(wish)?'day':'neutral';
    for (const entry of state.items) {
      if (entry.manual && entry.side==='auto') continue;
      const side=entry.side==='auto'
        ? identifySide(byId.get(entry.id),clauses,state.items) || (state.items.length===1 ? clauses[0]?.side : '')
        : entry.side;
      if (side) adjustPosition(entry,side);
    }
    currentStep='result';
    drawStage(state.items.some(({id})=>cutouts[id])
      ?'Эскиз готов. Расположение и масштаб можно уточнить вручную.'
      :'Подборка готова. Фотографии моделей находятся под снимком комнаты.');
    void saveDraft();
    showStep('result');
  }

  function promptForAi() {
    return [
      'Создай фотореалистичную визуализацию на основе приложенного фото моей комнаты. Сохрани форму комнаты, окна, двери, пол и перспективу. Используй выбранные модели Renaissance. По возможности сохраняй реальные пропорции и отделку моделей. Если не хватает фото или размеров, сначала уточни их.',
      'Выбранные модели:',
      ...state.items.map(({id,x})=>{
        const item=byId.get(id);
        const position=x<40?'слева':x>60?'справа':'по центру';
        return `— ${item.name}, ${item.brand || 'Renaissance'}${item.sku?', арт. '+item.sku:''} (${position}). ${source(item.path)}`;
      }),
      state.wishes.trim()?'Пожелания клиента: '+state.wishes.trim():'',
    ].filter(Boolean).join('\n');
  }

  function refreshPrompt() {
    const field=get('#rp-prompt textarea');
    if (!field) return;
    field.value=promptForAi();
    get('[data-rp-action="copy-prompt"]').textContent='Скопировать запрос';
  }

  function showPrompt() {
    const box=get('#rp-prompt');
    if (!box || !state.file || !state.items.length) return;
    box.hidden=false;
    get('[data-rp-action="prompt"]').setAttribute('aria-expanded','true');
    if (!box.firstElementChild) {
      box.innerHTML=`<h3>Запрос для ИИ-визуализации</h3><p>Вставьте запрос в ChatGPT и прикрепите фото комнаты. Если важна точная форма модели, добавьте и её фото.</p><textarea aria-label="Запрос для ИИ" readonly></textarea><div><button type="button" class="button button-outline" data-rp-action="copy-prompt">Скопировать запрос</button><a class="inline-link" href="https://chatgpt.com/" target="_blank" rel="noopener">Открыть ChatGPT</a></div>`;
    }
    refreshPrompt();
  }

  function syncDelivery() {
    const consent=get('#rp-consent');
    if (!consent) return;
    const enabled=consent.checked && state.items.length && state.file;
    for (const action of ['download-email','open-email','download-photo']) get(`[data-rp-action="${action}"]`).disabled=!enabled;
    get('#rp-delivery-status').textContent='';
  }

  function showDelivery() {
    if (!state.file || !state.items.length) return;
    const panel=get('#rp-consult');
    panel.hidden=false;
    get('[data-rp-action="consult"]').setAttribute('aria-expanded','true');
    get('#rp-consent').focus({preventScroll:true});
    panel.scrollIntoView({block:'nearest'});
  }

  function emailText() {
    const products=state.items.map(({id})=>{
      const item=byId.get(id);
      return `— ${item.name} · ${item.brand || 'Renaissance'}${item.sku?', арт. '+item.sku:''}\n${source(item.path)}`;
    });
    return ['Здравствуйте! Прошу подготовить подборку и расчёт по моей комнате.',
      'Выбранные модели:',products.join('\n'),
      state.wishes.trim()?`Пожелания:\n${state.wishes.trim()}`:'Пожелания обсудим при уточнении проекта.',
      'Фото комнаты в приложении.'].join('\n\n');
  }

  function base64(bytes) {
    let binary='';
    for(let start=0;start<bytes.length;start+=16384) {
      binary+=String.fromCharCode(...bytes.subarray(start,start+16384));
    }
    return btoa(binary);
  }

  function downloadFile(file,name) {
    const url=URL.createObjectURL(file);
    const link=document.createElement('a');
    link.href=url;
    link.download=name;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }

  async function downloadEmail() {
    const consent=get('#rp-consent');
    const status=get('#rp-delivery-status');
    if (!consent?.checked || !state.file || !state.items.length) return;
    const photo=state.file;
    const text=emailText();
    try {
      const photoBytes=new Uint8Array(await photo.arrayBuffer());
      if (!consent.isConnected || !consent.checked) return;
      const wrap=(encoded)=>encoded.match(/.{1,76}/g).join('\r\n');
      const encoder=new TextEncoder();
      const subject='Подборка Renaissance';
      const boundary='renaissance-room-'+Date.now();
      const eml=[
        `To: ${salonEmail}`,`Subject: =?UTF-8?B?${base64(encoder.encode(subject))}?=`,
        'X-Unsent: 1','MIME-Version: 1.0',`Content-Type: multipart/mixed; boundary="${boundary}"`,'',
        `--${boundary}`,'Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',
        wrap(base64(encoder.encode(text))),'',
        `--${boundary}`,'Content-Type: image/jpeg; name="room.jpg"',
        'Content-Transfer-Encoding: base64','Content-Disposition: attachment; filename="room.jpg"','',
        wrap(base64(photoBytes)),'',`--${boundary}--`,'',
      ].join('\r\n');
      downloadFile(new Blob([eml],{type:'message/rfc822'}),'Renaissance-project.eml');
      status.textContent='Письмо с фото подготовлено. Откройте скачанный файл в почтовом приложении и отправьте его.';
    } catch {
      status.textContent='Не удалось подготовить файл. Откройте почту и приложите скачанное фото.';
    }
  }

  function clearDraft() {
    if (!confirm('Удалить фото, выбранные модели и пожелания с этого устройства?')) return;
    photoRequest++;
    setPhoto(null,1.55);
    state.items=[];
    state.wishes='';
    state.tone='neutral';
    currentStep='';
    get('#rp-file').value='';
    get('#rp-search').value='';
    get('#rp-wishes').value='';
    settingsNote('Черновик удалён.');
    updatePlan();
  }

  async function addFromCatalog(id) {
    await restoreDraft();
    state.items=state.items.filter((entry)=>byId.has(entry.id));
    add(id,true);
    if (productDialog.open) productDialog.close();
    if (activePage!=='room-plan') location.hash='#room-plan';
  }

  document.addEventListener('change',(event)=>{
    const target=event.target;
    if (target.id==='rp-file') void loadPhoto(target.files?.[0]);
    if (target.id==='rp-consent') syncDelivery();
    if (target.matches('[data-rp-side]')) {
      const entry=state.items.find(({id})=>id===Number(target.dataset.rpSide));
      if (!entry || !Object.hasOwn(positions,target.value)) return;
      entry.side=target.value;
      entry.manual=false;
      if (target.value!=='auto') adjustPosition(entry,target.value);
      drawStage();
      void saveDraft();
    }
  });
  document.addEventListener('input',(event)=>{
    if (event.target.id==='rp-search') {
      clearTimeout(searchTimer);
      searchTimer=setTimeout(drawSearch,100);
    } else if (event.target.id==='rp-wishes') {
      state.wishes=event.target.value;
      drawPrint();
      refreshPrompt();
      void saveDraft();
    } else if (event.target.matches('[data-rp-scale]')) {
      const entry=state.items.find(({id})=>id===Number(event.target.dataset.rpScale));
      const layer=get(`[data-rp-position="${entry?.id}"]`);
      if (entry) {
        entry.scale=Number(event.target.value);
        if (entry.side!=='auto') adjustPosition(entry,entry.side);
        if (layer) positionElement(layer,entry);
        refreshPrompt();
        void saveDraft();
      }
    }
  });
  document.addEventListener('click',(event)=>{
    const step=event.target.closest('[data-rp-step]');
    if (step) {showStep(step.dataset.rpStep);return;}
    const addControl=event.target.closest('[data-rp-add]');
    if (addControl) {add(Number(addControl.dataset.rpAdd));return;}
    const removeControl=event.target.closest('[data-rp-remove]');
    if (removeControl) {remove(Number(removeControl.dataset.rpRemove));return;}
    const fromCatalog=event.target.closest('[data-rp-catalog]');
    if (fromCatalog) {void addFromCatalog(Number(fromCatalog.dataset.rpCatalog));return;}
    const control=event.target.closest('[data-rp-action]');
    switch (control?.dataset.rpAction) {
      case 'upload': get('#rp-file').click(); break;
      case 'compose': compose(); break;
      case 'clear': clearDraft(); break;
      case 'print':
        if (state.file && state.items.length) {drawPrint();window.print();}
        break;
      case 'consult': showDelivery(); break;
      case 'prompt': showPrompt(); break;
      case 'download-email': void downloadEmail(); break;
      case 'open-email':
        if (get('#rp-consent')?.checked && state.file && state.items.length) {
          location.href=`mailto:${salonEmail}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailText())}`;
        }
        break;
      case 'download-photo':
        if (get('#rp-consent')?.checked && state.file && state.items.length) downloadFile(state.file,'Renaissance-room.jpg');
        break;
      case 'copy-prompt': {
        const field=get('#rp-prompt textarea');
        if (!field) break;
        refreshPrompt();
        (navigator.clipboard?.writeText(field.value) || Promise.reject()).then(()=>{control.textContent='Запрос скопирован';}).catch(()=>{field.select();});
        break;
      }
    }
  });

  function mount(page) {
    if (page!=='room-plan') return;
    state.items=state.items.filter((entry)=>byId.has(entry.id));
    drawSearch();drawSelection();drawStage();
    settingsNote(routeNotice);
    routeNotice='';
  }
  function cardAction(item) {
    return `<button type="button" class="button button-outline" data-rp-catalog="${item.id}">${cutouts[item.id]?'Примерить в своей комнате':'Добавить в проект по фото'}</button>`;
  }
  return {page,mount,cardAction,restoreDraft};
})();

const RenaissanceStudio = (() => {
  const compareLimit=3;
  const storeKey='renaissance-compare-v1';
  const $=(selector,root=document)=>root.querySelector(selector);
  const numberRange=(value,min,max)=>Math.min(max,Math.max(min,value));
  const button=(label,action,attrs='')=>`<button type="button" class="button button-outline" data-ri-action="${action}" ${attrs}>${label}</button>`;
  let selected;
  let photoState=null;
  let noticeTimer;
  try {
    const stored=JSON.parse(localStorage.getItem(storeKey)||'[]');
    selected=new Set(Array.isArray(stored)?stored.filter(Number.isInteger).slice(0,compareLimit):[]);
  } catch {
    selected=new Set();
  }
  function compareButton(item) {
    return `<button type="button" class="ri-compare-button" data-ri-compare="${item.id}" aria-pressed="${selected.has(item.id)}" aria-label="Сравнить: ${esc(item.name)}">${selected.has(item.id) ? 'В сравнении' : 'Сравнить'}</button>`;
  }


  function comparePage() {
    const items = [...selected].map((id) => byId.get(id)).filter(Boolean);
    return `${pageIntro('Сравнение моделей','Собери до трёх моделей из каталога и сопоставь цену, фабрику и характеристики.')}
      <section class="shell page-content ri-compare-page">
        ${items.length ? `<div class="ri-compare-grid">${items.map((item) =>
          `<article class="ri-compare-card">
            <button type="button" class="ri-photo-toggle" data-ri-action="product" data-ri-product="${item.id}" aria-label="Открыть товар: ${esc(item.name)}">${imageMarkup(item.image || item.full,item.name)}</button>
            <div class="ri-compare-copy"><h2>${esc(item.name)}</h2>
              <dl>${[['Цена',item.cost],['Фабрика',item.brand],['Стиль',item.style],['Артикул',item.sku],['Наличие',item.stock?'В наличии':'Уточнить у салона']].map(([label,value]) => `<div><dt>${label}</dt><dd>${esc(value||'Уточнить у салона')}</dd></div>`).join('')}</dl>
              ${compareButton(item)}
            </div>
          </article>`
        ).join('')}</div>` : '<div class="empty"><h2>Пока нет моделей</h2><p>Нажми «Сравнить» на карточках, которые хочешь сопоставить.</p><a class="button button-outline" href="#search">Открыть каталог</a></div>'}
      </section>`;
  }


  function syncCompare() {
    const count = $('#ri-compare-count');
    if (count) {
      count.hidden = !selected.size;
      count.textContent = selected.size;
      count.closest('a').setAttribute('aria-label', selected.size ? `Сравнение, выбрано моделей: ${selected.size}` : 'Сравнение моделей');
    }
    document.querySelectorAll('[data-ri-compare]').forEach((el) => {
      const isOn = selected.has(Number(el.dataset.riCompare));
      el.setAttribute('aria-pressed',String(isOn));
      el.textContent = isOn ? 'В сравнении' : 'Сравнить';
    });
  }


  function flash(message) {
    let notice = $('#ri-notice');
    if (!notice) {
      notice = document.createElement('p');
      notice.id = 'ri-notice';
      notice.className = 'ri-notice';
      notice.setAttribute('role','status');
    }
    const openDialogs = [...document.querySelectorAll('dialog[open]')];
    (openDialogs.at(-1) || document.body).append(notice);
    notice.textContent = message;
    notice.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.hidden = true; },2500);
  }


  function toggleCompare(id) {
    if (!byId.has(id)) return;
    if (selected.has(id)) selected.delete(id);
    else if (selected.size < compareLimit) selected.add(id);
    else {
      flash('Убери одну модель, чтобы добавить другую');
      return;
    }
    try { localStorage.setItem(storeKey,JSON.stringify([...selected])); } catch {}
    if (activePage === 'compare' && !productDialog.open) {
      render({resetScroll:false});
      $('[data-ri-compare]',main)?.focus({preventScroll:true});
    } else syncCompare();
    flash(selected.has(id) ? 'Модель добавлена в сравнение' : 'Модель убрана из сравнения');
  }


  function photoItems() {
    return [...new Set([currentProduct.full || currentProduct.image,...(currentProduct.gallery || [])].filter(Boolean))]
      .map((path)=>({path,alt:currentProduct.name,fallback:currentProduct.image}));
  }


  function viewer() {
    let dialog = $('#ri-photo-dialog');
    if (dialog) return dialog;
    dialog = document.createElement('dialog');
    dialog.id = 'ri-photo-dialog';
    dialog.className = 'dialog ri-photo-dialog';
    dialog.setAttribute('aria-labelledby','ri-photo-title');
    dialog.innerHTML = `<div class="ri-viewer-head"><div><h2 id="ri-photo-title"></h2><p id="ri-photo-count"></p></div>${button('Закрыть','close-photo')}</div>
      <div class="ri-viewer-frame" data-ri-photo></div>
      <div class="ri-viewer-controls">${button('Назад','previous-photo')}${button('Вперёд','next-photo')}${button('Увеличить','toggle-zoom','aria-pressed="false"')}<a class="inline-link" data-ri-original target="_blank" rel="noopener">На действующем сайте</a></div>`;
    dialog.addEventListener('keydown', (event) => {
      if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      stepPhoto(event.key==='ArrowLeft'?-1:1);
    });
    document.body.append(dialog);
    return dialog;
  }


  function paintPhoto() {
    if (!photoState) return;
    const {dialog,items,index} = photoState;
    const item = items[index];
    $('#ri-photo-title',dialog).textContent = item.alt;
    $('#ri-photo-count',dialog).textContent = items.length>1 ? `${index+1} из ${items.length}` : '';
    const panel = $('[data-ri-photo]',dialog);
    panel.classList.remove('ri-photo-zoomed');
    panel.innerHTML = imageMarkup(item.path,item.alt,'',{lazy:false,fallback:item.fallback});
    const zoom = $('[data-ri-action="toggle-zoom"]',dialog);
    zoom.setAttribute('aria-pressed','false');
    zoom.textContent='Увеличить';
    for (const action of ['previous-photo','next-photo']) $(`[data-ri-action="${action}"]`,dialog).disabled=items.length<2;
    $('[data-ri-original]',dialog).href = photoState.hrefs[index];
  }


  function openViewer(items,hrefs,index=0) {
    if (!items.length) return;
    const dialog = viewer();
    photoState = {dialog,items,hrefs,index};
    paintPhoto();
    dialog.showModal();
  }


  function stepPhoto(step) {
    if (!photoState || photoState.items.length<2) return;
    const {index,items} = photoState;
    photoState.index = (index+step+items.length)%items.length;
    paintPhoto();
  }

  document.addEventListener('click',(event)=>{
    const compare=event.target.closest('[data-ri-compare]');
    if (compare) {toggleCompare(Number(compare.dataset.riCompare));return;}
    const control=event.target.closest('[data-ri-action]');
    if (!control) {
      const link=event.target.closest('.project-card a, .gallery-project a');
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target!=='_blank') return;
      const path=new URL(link.href).pathname;
      const projects=data.projects.filter((item)=>item.image);
      const index=projects.findIndex((item)=>item.path===path);
      if (index<0) return;
      event.preventDefault();
      openViewer(projects.map((item)=>({path:item.image,alt:item.name})),projects.map((item)=>source(item.path)),index);
      return;
    }
    switch(control.dataset.riAction) {
      case 'photo': {
        if (!currentProduct) break;
        const images=photoItems();
        const index=Number(productDialog.dataset.galleryIndex)||0;
        openViewer(images,images.map(()=>source(currentProduct.path)),numberRange(index,0,Math.max(0,images.length-1)));
        break;
      }
      case 'close-photo': viewer().close(); break;
      case 'previous-photo': stepPhoto(-1); break;
      case 'next-photo': stepPhoto(1); break;
      case 'toggle-zoom': {
        const panel=$('[data-ri-photo]',viewer());
        const zoom=panel.classList.toggle('ri-photo-zoomed');
        control.setAttribute('aria-pressed',String(zoom));
        control.textContent=zoom?'Уменьшить':'Увеличить';
        break;
      }
    }
  });
  return {
    mount(page) {RenaissanceFilms.mount(page);RenaissancePlan.mount(page);syncCompare();},
    studioPage:RenaissanceFilms.studioPage,
    comparePage,
    compareButton,
    photoControl:(item)=>(item.full||item.image)?button('Увеличить фото','photo'):'',
  };
})();
