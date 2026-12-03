/* Bilingual text enhancement. Existing DOM, media sources and interaction state stay intact. */
(function (root) {
  'use strict';
  const english = typeof module === 'object' && module.exports ? require('./translations.js') : root.LikeEnglishStrings;
  const normalize = text => String(text).trim().replace(/\s+/g, ' ');
  function translate(text) {
    const source = String(text), key = normalize(source);
    let result = english[key], match;
    if (result == null) {
      if ((match = key.match(/^播放完整成片：(.*)$/))) result = 'Play film: ' + translate(match[1]);
      else if ((match = key.match(/^全部 (\d+) 项作品视频$/))) result = 'All ' + match[1] + ' films';
      else if ((match = key.match(/^显示 (\d+) 项作品视频$/))) result = match[1] + ' films shown';
      else if ((match = key.match(/^显示 (\d+) \/ (\d+) 项作品$/))) result = match[1] + ' of ' + match[2] + ' projects';
      else if (/^正在缓冲.*…$/.test(key)) result = 'Buffering…';
      else if ((match = key.match(/^复制微信号 (.+)$/))) result = 'Copy WeChat ID ' + match[1];
      else if ((match = key.match(/^请长按或手动复制微信号：(.+)$/))) result = 'Press and hold to copy this WeChat ID: ' + match[1];
      else if ((match = key.match(/^(原始素材|最终成片|视频)载入失败（媒体错误 (\d+)）$/))) result = ({'原始素材':'Original footage','最终成片':'Final film','视频':'Video'}[match[1]]) + ' couldn’t load (media error ' + match[2] + ')';
      else if ((match = key.match(/^([\d:]+)，共 ([\d:]+)$/))) result = match[1] + ' of ' + match[2];
    }
    return result == null ? source : source.replace(source.trim(), result);
  }
  function chooseLanguage(query, saved) { return ['zh','en'].includes(query) ? query : (saved === 'en' ? 'en' : 'zh'); }
  function searchText(parts) { return parts.concat(parts.map(translate)).join(' ').toLocaleLowerCase(); }
  const api = { translate, chooseLanguage, searchText };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  const document = root.document;
  if (!document || !english) return;
  const storageKey = 'website-framework-language';
  let saved;
  try { saved = root.localStorage.getItem(storageKey); } catch (_) { /* Private browsing can block storage. */ }
  let language = chooseLanguage(new URL(root.location.href).searchParams.get('lang'), saved);
  let observer;
  const textRecords = new Map(), attributeRecords = new Map();
  const translatedAttributes = ['aria-label','aria-valuetext','alt','title','placeholder'];
  const ignored = 'script,style,textarea,svg,canvas,[data-no-i18n],.brand-name-cn';
  function ignoredElement(element) { return !element || !!element.closest(ignored); }
  function syncText(node) {
    if (ignoredElement(node.parentElement)) return;
    const current = node.nodeValue;
    let record = textRecords.get(node);
    if (!record || current !== record.last) record = { source: current, last: current };
    if (translate(record.source) === record.source) { textRecords.delete(node); return; }
    const next = language === 'en' ? translate(record.source) : record.source;
    record.last = next; textRecords.set(node, record);
    if (current !== next) node.nodeValue = next;
  }
  function syncAttribute(element, name) {
    if (ignoredElement(element)) return;
    const current = element.getAttribute(name);
    if (current === null) return;
    let records = attributeRecords.get(element);
    if (!records) records = new Map();
    let record = records.get(name);
    if (!record || current !== record.last) record = { source: current, last: current };
    if (translate(record.source) === record.source) { records.delete(name); return; }
    const next = language === 'en' ? translate(record.source) : record.source;
    record.last = next; records.set(name, record); attributeRecords.set(element, records);
    if (current !== next) element.setAttribute(name, next);
  }
  function visit(node) {
    if (node.nodeType === 3) { syncText(node); return; }
    if (node.nodeType !== 1 || ignoredElement(node)) return;
    translatedAttributes.forEach(name => { if (node.hasAttribute(name)) syncAttribute(node, name); });
    Array.from(node.childNodes).forEach(visit);
  }
  function processMutations(records) {
    // Ignore style/classes, animation frames, video time and media sources.
    // Only changed text, new subtrees and user-facing labels are processed.
    records.forEach(record => {
      if (record.type === 'characterData') syncText(record.target);
      else if (record.type === 'attributes') syncAttribute(record.target, record.attributeName);
      else record.addedNodes.forEach(visit);
    });
  }
  const originalMetadata = new Map();
  document.querySelectorAll('meta[name="description"],meta[name="keywords"],meta[property="og:title"],meta[property="og:description"]').forEach(meta => originalMetadata.set(meta, meta.content));
  const originalTitle = document.title;
  function updateMetadata() {
    document.title = language === 'en' ? translate(originalTitle) : originalTitle;
    originalMetadata.forEach((source, meta) => { meta.content = language === 'en' ? translate(source) : source; });
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.href = new URL('./', root.location.href).href + (language === 'en' ? '?lang=en' : '?lang=zh');
    const locale = document.querySelector('meta[property="og:locale"]');
    if (locale) locale.content = language === 'en' ? 'en_US' : 'zh_CN';
  }
  function updateLinks() {
    document.querySelectorAll('[data-language]').forEach(link => {
      const value = link.dataset.language;
      link.setAttribute('aria-current', value === language ? 'true' : 'false');
      const url = new URL(root.location.href); url.searchParams.set('lang', value);
      link.href = url.pathname + url.search + url.hash;
    });
    const brand = document.querySelector('.brand');
    if (brand) brand.href = './?lang=' + language;
  }
  function setLanguage(next, options) {
    if (!['zh','en'].includes(next)) return;
    if (observer) processMutations(observer.takeRecords());
    language = next;
    document.documentElement.lang = language === 'en' ? 'en' : 'zh-CN';
    visit(document.body);
    // Detached transient nodes are discarded; reconnecting subtrees are rebound by the observer.
    textRecords.forEach((_,node) => { if (!node.isConnected) textRecords.delete(node); });
    attributeRecords.forEach((_,element) => { if (!element.isConnected) attributeRecords.delete(element); });
    updateMetadata();
    if (options && options.persist) { try { root.localStorage.setItem(storageKey, language); } catch (_) {} }
    if (options && options.url) {
      const url = new URL(root.location.href); url.searchParams.set('lang', language);
      try { root.history.replaceState(root.history.state, '', url.pathname + url.search + url.hash); } catch (_) {}
    }
    updateLinks();
    document.dispatchEvent(new CustomEvent('like:languagechange', {detail:{language}}));
    // Existing hero and chapter measurements already respond to resize.
    root.dispatchEvent(new Event('resize'));
  }
  api.setLanguage = setLanguage;
  Object.defineProperty(api, 'language', {get:() => language});
  root.LikeLanguage = api;
  document.querySelectorAll('[data-language]').forEach(link => link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setLanguage(link.dataset.language, {persist:true,url:true});
  }));
  root.addEventListener('popstate', () => {
    let stored; try { stored = root.localStorage.getItem(storageKey); } catch (_) {}
    setLanguage(chooseLanguage(new URL(root.location.href).searchParams.get('lang'), stored));
  });
  root.addEventListener('hashchange', updateLinks);
  setLanguage(language, {persist:true});
  if ('MutationObserver' in root) {
    observer = new MutationObserver(processMutations);
    observer.observe(document.body, {subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:translatedAttributes});
  }
})(typeof window === 'object' ? window : this);
