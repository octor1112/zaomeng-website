/* 造梦佰乐官网交互：配置应用、导航、作品网格、对比滑块、工作流、周边流程、滚动出现 */
(function () {
  'use strict';
  const config = window.SiteConfig || { works: {}, workOrder: [], mediaSlots: [] };
  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- 配置 ---- */
  const heroWord = $('[data-hero-word]');
  if (heroWord && config.heroWord) heroWord.textContent = config.heroWord;
  const email = $('[data-contact-email]');
  if (email && config.email) { email.textContent = config.email; email.href = 'mailto:' + config.email; }
  const wechat = $('[data-copy-wechat]');
  if (wechat && config.wechat) {
    wechat.dataset.copyWechat = config.wechat;
    $('span', wechat).textContent = config.wechat;
    wechat.setAttribute('aria-label', '复制微信号 ' + config.wechat);
  }
  const application = $('[data-application-link]');
  if (application) {
    if (config.applicationUrl) { application.href = config.applicationUrl; application.removeAttribute('aria-disabled'); application.target = '_blank'; application.rel = 'noopener'; }
    else application.addEventListener('click', event => event.preventDefault());
  }
  (config.mediaSlots || []).forEach(slot => {
    const video = $('[data-media-slot="' + slot.id + '"]');
    if (!video) return;
    if (slot.poster) video.poster = slot.poster;
    if (slot.src) video.dataset.src = slot.src;
  });
  const year = $('[data-year]');
  if (year) year.textContent = new Date().getFullYear();

  /* ---- 视频：进入视口才加载/播放 ---- */
  function playVideo(video) {
    if (!video || !video.dataset.src) return;
    if (!video.getAttribute('src')) video.src = video.dataset.src;
    const attempt = video.play();
    if (attempt && attempt.catch) attempt.catch(() => {});
  }
  function pauseVideo(video) { if (video && !video.paused) video.pause(); }
  const videoObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const video = entry.target;
      const inFlowStage = video.closest('.flow-stage');
      if (entry.isIntersecting && (!inFlowStage || video.classList.contains('is-active'))) playVideo(video);
      else pauseVideo(video);
    });
  }, { threshold: 0.25 }) : null;
  $$('video[data-media-slot]').forEach(video => { if (videoObserver && !reduceMotion) videoObserver.observe(video); });

  /* ---- 头部 ---- */
  const header = $('[data-header]');
  let ticking = false;
  function onScroll() {
    ticking = false;
    const y = window.scrollY;
    if (header) header.classList.toggle('is-scrolled', y > 24);
    if (heroWord && !reduceMotion && y < window.innerHeight * 1.2) heroWord.style.setProperty('--hero-shift', String(Math.round(y * -0.18)));
  }
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  const menuButton = $('.menu-button');
  const nav = $('#site-nav');
  if (menuButton && nav) {
    const setMenu = open => {
      nav.classList.toggle('open', open);
      header.classList.toggle('menu-open', open);
      menuButton.setAttribute('aria-expanded', String(open));
    };
    menuButton.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
    nav.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuButton.focus(); } });
  }

  /* ---- 滚动带：复制一份实现无缝循环 ---- */
  const marquee = $('[data-marquee]');
  if (marquee) marquee.innerHTML += marquee.innerHTML;

  /* ---- 作品 ---- */
  const grid = $('[data-work-grid]');
  const categoryKeys = { '商业广告': 'commercial', '品牌宣传片': 'brand', '产品视频': 'product', '演唱会视觉': 'concert', 'MV': 'mv', '创意影片': 'creative', '自媒体': 'creator' };
  const dialog = $('[data-film-dialog]');
  const player = $('[data-film-player]');
  let lastTrigger = null;

  function openFilm(work, trigger) {
    if (!dialog || !player) return;
    lastTrigger = trigger;
    $('[data-film-title]').textContent = work.title;
    $('[data-film-category]').textContent = work.category;
    $('[data-film-desc]').textContent = work.description || '';
    player.poster = work.poster || '';
    const note = $('[data-film-note]');
    if (work.video) { player.src = work.video; note.hidden = true; }
    else { player.removeAttribute('src'); player.load(); note.hidden = false; }
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
    if (work.video) { const p = player.play(); if (p && p.catch) p.catch(() => {}); }
  }
  function closeFilm() {
    if (!dialog) return;
    player.pause();
    if (dialog.open) dialog.close();
  }
  if (dialog) {
    $('[data-film-close]').addEventListener('click', closeFilm);
    dialog.addEventListener('click', event => { if (event.target === dialog) closeFilm(); });
    dialog.addEventListener('close', () => { player.pause(); if (lastTrigger) lastTrigger.focus(); });
  }

  if (grid) {
    const order = (config.workOrder && config.workOrder.length ? config.workOrder : Object.keys(config.works || {}));
    order.filter(id => config.works[id]).forEach(id => {
      const work = config.works[id];
      const card = document.createElement('article');
      card.className = 'work-card';
      card.setAttribute('data-reveal', '');
      card.dataset.category = categoryKeys[work.category] || 'creative';
      const parts = [work.title, work.category, work.description || ''];
      card.dataset.search = (window.LikeLanguage ? window.LikeLanguage.searchText(parts) : parts.join(' ').toLowerCase());

      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', '播放完整成片：' + work.title);
      const media = document.createElement('div');
      media.className = 'work-media';
      if (work.poster) media.style.backgroundImage = "url('" + work.poster.replace(/'/g, "\\'") + "')";
      if (work.video) {
        const preview = document.createElement('video');
        preview.muted = true; preview.loop = true; preview.playsInline = true; preview.preload = 'none';
        preview.poster = work.poster || ''; preview.dataset.src = work.video; preview.setAttribute('aria-hidden', 'true');
        media.append(preview);
        button.addEventListener('mouseenter', () => playVideo(preview));
        button.addEventListener('mouseleave', () => pauseVideo(preview));
      }
      const tag = document.createElement('span'); tag.className = 'work-tag'; tag.textContent = work.category;
      const play = document.createElement('span'); play.className = 'work-play'; play.innerHTML = '<span aria-hidden="true">▶</span> 观看完整成片';
      media.append(tag, play);
      const info = document.createElement('div'); info.className = 'work-info';
      const title = document.createElement('strong'); title.textContent = work.title;
      const cat = document.createElement('span'); cat.textContent = work.category;
      info.append(title, cat);
      button.append(media, info);
      button.addEventListener('click', () => openFilm(work, button));
      card.append(button);
      grid.append(card);
    });

    const search = $('[data-work-search]');
    const empty = $('[data-search-empty]');
    let activeCategory = 'all';
    const update = () => {
      const query = (search && search.value || '').trim().toLowerCase();
      let shown = 0;
      $$('.work-card', grid).forEach(card => {
        const visible = (activeCategory === 'all' || card.dataset.category === activeCategory) && (!query || card.dataset.search.includes(query));
        card.hidden = !visible;
        if (visible) { shown += 1; card.classList.add('is-visible'); }
      });
      if (empty) empty.hidden = shown > 0;
    };
    $$('[data-category-filter]').forEach(button => button.addEventListener('click', () => {
      activeCategory = button.dataset.categoryFilter;
      $$('[data-category-filter]').forEach(other => { const on = other === button; other.classList.toggle('is-active', on); other.setAttribute('aria-pressed', String(on)); });
      update();
    }));
    if (search) search.addEventListener('input', update);
    document.addEventListener('keydown', event => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && search) { event.preventDefault(); search.focus(); }
    });
  }

  /* ---- 前后对比 ---- */
  $$('[data-compare]').forEach(compare => {
    const range = $('.compare-range', compare);
    const set = value => compare.style.setProperty('--pos', value + '%');
    range.addEventListener('input', () => set(range.value));
    // 桌面端鼠标移动即可对比
    compare.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse') return;
      const rect = compare.getBoundingClientRect();
      const value = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
      range.value = value; set(value);
    });
    // 同步两段视频的播放进度
    const videos = $$('video', compare);
    if (videos.length === 2) videos[0].addEventListener('timeupdate', () => {
      if (Math.abs(videos[1].currentTime - videos[0].currentTime) > 0.3 && videos[1].readyState > 1) videos[1].currentTime = videos[0].currentTime;
    });
  });

  /* ---- 工作流切换 ---- */
  const flow = $('[data-flow]');
  if (flow) {
    const tabs = $$('[data-flow-tab]', flow);
    const videos = $$('.flow-stage video', flow);
    const select = (index, focus) => {
      tabs.forEach((tab, i) => {
        const on = i === index;
        tab.classList.toggle('is-active', on);
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
        if (on && focus) tab.focus();
      });
      videos.forEach((video, i) => {
        video.classList.toggle('is-active', i === index);
        if (i === index && !reduceMotion) playVideo(video); else pauseVideo(video);
      });
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(i));
      tab.addEventListener('keydown', event => {
        const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
        if (!(event.key in keys)) return;
        event.preventDefault();
        select((i + keys[event.key] + tabs.length) % tabs.length, true);
      });
    });
  }

  /* ---- 数字到实体 ---- */
  const prod = $('[data-prod]');
  if (prod) {
    const range = $('.prod-range', prod);
    const steps = $$('[data-step]', prod);
    const title = $('[data-prod-title]', prod), desc = $('[data-prod-desc]', prod), count = $('[data-prod-count]', prod);
    let current = -1;
    const render = () => {
      const value = Number(range.value);
      prod.style.setProperty('--progress', String(value / 100));
      range.style.setProperty('--progress', String(value / 100));
      const index = Math.min(steps.length - 1, Math.round((value / 100) * (steps.length - 1)));
      range.setAttribute('aria-valuetext', steps[index].dataset.title);
      if (index === current) return;
      current = index;
      steps.forEach((step, i) => { step.classList.toggle('is-active', i === index); step.classList.toggle('is-done', i < index); });
      title.textContent = steps[index].dataset.title;
      desc.textContent = steps[index].dataset.description;
      count.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(steps.length).padStart(2, '0');
    };
    range.addEventListener('input', render);
    render();
    // 第一次出现时自动演示一遍
    if ('IntersectionObserver' in window && !reduceMotion) {
      const demo = new IntersectionObserver(entries => {
        if (!entries[0].isIntersecting) return;
        demo.disconnect();
        const start = performance.now();
        const tick = now => {
          if (prod.dataset.touched) return;
          const t = Math.min(1, (now - start) / 2600);
          range.value = Math.round((1 - Math.pow(1 - t, 3)) * 100);
          render();
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }, { threshold: 0.5 });
      demo.observe(prod);
      range.addEventListener('pointerdown', () => { prod.dataset.touched = '1'; });
    }
  }

  /* ---- 滚动出现 ---- */
  const revealItems = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    document.documentElement.classList.add('reveal-ready');
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('is-visible'); revealObserver.unobserve(entry.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealItems.forEach((item, i) => {
      item.style.transitionDelay = (item.classList.contains('work-card') || item.classList.contains('cap-card') || item.classList.contains('ind-card')) ? ((i % 3) * 90) + 'ms' : '';
      revealObserver.observe(item);
    });
  } else revealItems.forEach(item => item.classList.add('is-visible'));
})();
