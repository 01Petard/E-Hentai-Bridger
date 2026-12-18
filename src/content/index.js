// [INPUT]: 读取源站地址、Gallery Lens 搜索会话和画廊参数，监听扩展全局位置变化。
// [OUTPUT]: 在源站与 Gallery Lens 之间双向跳转。
// [POS]: Bridger 注入的右侧可拖动跳转按钮。
// [PROTOCOL]: Update this header on change, then check AGENTS.md

(() => {
  'use strict';

  const sourceOrigins = ['https://e-hentai.org', 'https://exhentai.org'];
  const currentUrl = new URL(window.location.href);
  const returning = ['https://e-gallery.bugstack.top', 'http://localhost:8765', 'http://127.0.0.1:8765'].includes(currentUrl.origin)
    && ['/', '/gallery'].includes(currentUrl.pathname) && !currentUrl.searchParams.has('inbox');
  if (window.self !== window.top || (!returning && !sourceOrigins.includes(currentUrl.origin))) return;
  if (document.getElementById('gallery-lens-bridger')) return;

  function targetUrl(sourceUrl) {
    if (returning) {
      const page = new URL(sourceUrl);
      const gallery = page.pathname === '/gallery';
      const linked = page.searchParams.get('url');
      const session = window.history?.state?.gallerySearchSession;
      let href = gallery ? linked : session?.requestUrl || linked;
      if (!href) {
        // 兼容旧版页头。新版搜索首页的品牌链接指向当前选中的源站。
        href = Array.from(document.querySelectorAll('.source-navigation-header .header-actions a[href]'))
          .find(anchor => anchor.textContent.trim() === '返回源站')?.href;
        if (!href && !gallery) href = document.querySelector('.source-navigation-header a.brand[href]')?.href;
      }
      if (!href || !URL.canParse(href)) return '';
      const target = new URL(href);
      if (!sourceOrigins.includes(target.origin) || target.username || target.password) return '';
      if (gallery ? !/^\/g\/\d+\/[a-f0-9]+\/?$/i.test(target.pathname)
        : !/^\/(?:(?:tag|uploader)\/[^/]+\/?)?$/.test(target.pathname)) return '';
      return target.href;
    }
    const url = new URL(sourceUrl);
    if (!sourceOrigins.includes(url.origin) || url.username || url.password) return '';
    const destination = new URL('https://e-gallery.bugstack.top/');
    if (/^\/g\/\d+\/[a-f0-9]+\/?$/i.test(url.pathname)) destination.pathname = '/gallery';
    else if (/^\/s\/[a-f0-9]+\/\d+-\d+\/?$/i.test(url.pathname)) destination.pathname = '/image';
    else if (!(url.pathname === '/' && url.search) && !/^\/(?:tag|uploader)\/[^/]+\/?$/.test(url.pathname)) return destination.href;
    return destination.href + '?url=' + encodeURIComponent(sourceUrl);
  }

  const host = document.createElement('div');
  host.id = 'gallery-lens-bridger';
  const shadow = host.attachShadow({mode: 'open'});
  const style = document.createElement('style');
  style.textContent = `
    :host {
      all: initial !important;
      position: fixed !important;
      top: var(--bridger-y, 16px) !important;
      transform: translateY(calc(-1 * var(--bridger-y, 0%))) !important;
      right: 0 !important;
      height: 36px !important;
      bottom: auto !important;
      left: auto !important;
      z-index: 2147483647 !important;
      display: block !important;
    }
    button {
      all: initial;
      box-sizing: border-box;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      padding: 0;
      border: 0;
      border-radius: 9px;
      background: transparent;
      box-shadow: 0 2px 8px rgb(0 0 0 / 18%);
      touch-action: none;
      user-select: none;
      cursor: pointer;
      opacity: 0.5;
    }
    button:active { cursor: ns-resize; }
    button:hover { opacity: 1; }
    button:focus-visible {
      opacity: 1;
      outline: 3px solid #38bdf8;
      outline-offset: 3px;
    }
    img {
      display: block;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }
  `;

  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', returning ? '返回源站' : '在 Gallery Lens 中打开');
  if (returning) {
    const refresh = () => { button.disabled = !targetUrl(window.location.href); };
    refresh();
    const observer = new MutationObserver(refresh);
    observer.observe(document.body, {childList: true, subtree: true, attributes: true, attributeFilter: ['href']});
  } else {
    button.disabled = !targetUrl(window.location.href);
  }
  button.title = returning ? '在新标签页中返回源站' : '在新标签页中打开 Gallery Lens';
  const icon = document.createElement('img');
  icon.src = chrome.runtime.getURL('icons/128.png');
  icon.alt = '';
  icon.draggable = false;
  button.append(icon);
  // 同一百分比定位视口和按钮自身，窗口缩放后仍能完整显示。
  let drag;
  let moved = false;
  let position;
  let savedPosition;
  function place(ratio) {
    position = Math.max(0, Math.min(1, ratio));
    host.style.setProperty('--bridger-y', position * 100 + '%');
  }
  function syncPosition(ratio) {
    savedPosition = Number.isFinite(ratio) ? ratio : null;
    if (drag) return;
    if (savedPosition === null) host.style.removeProperty('--bridger-y');
    else place(savedPosition);
  }
  chrome.storage?.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.buttonPosition) syncPosition(changes.buttonPosition.newValue);
  });
  chrome.storage?.local.get('buttonPosition').then(({buttonPosition}) => {
    // 初始读取不能覆盖其他标签页刚写入的位置。
    if (savedPosition === undefined) syncPosition(buttonPosition);
  }).catch(() => { /* 存储不可用时保留默认位置。 */ });

  button.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    button.setPointerCapture(event.pointerId);
    moved = false;
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY, top: button.getBoundingClientRect().top};
  });
  button.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const dy = event.clientY - drag.y;
    if (!moved && Math.hypot(event.clientX - drag.x, dy) < 5) return;
    moved = true;
    place((drag.top + dy) / Math.max(1, window.innerHeight - button.offsetHeight));
  });
  button.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return;
    drag = undefined;
    if (moved) {
      savedPosition = position;
      chrome.storage.local.set({buttonPosition: position}).catch(() => { /* 本页仍保留拖动位置。 */ });
    } else if (savedPosition !== undefined) {
      syncPosition(savedPosition);
    }
  });
  button.addEventListener('lostpointercapture', event => {
    if (drag?.id !== event.pointerId) return;
    drag = undefined;
    syncPosition(savedPosition);
  });
  button.addEventListener('click', event => {
    if (moved && event.detail) return;
    // 页内翻页后重新读取目标地址。
    const destination = targetUrl(window.location.href);
    if (destination) window.open(destination, '_blank', 'noopener,noreferrer');
  });

  shadow.append(style, button);
  document.body.append(host);
})();
