// [INPUT]: 读取扩展清单与跳转脚本。
// [OUTPUT]: 验证双向跳转与注入范围。
// [POS]: 在模拟页面中执行内容脚本。
// [PROTOCOL]: Update this header on change, then check AGENTS.md
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const projectRoot = path.resolve(__dirname, '..');

// Only the DOM boundary and window.open are doubled; every case runs the real content script.
function loadBridger(href, {inFrame = false, links = []} = {}) {
  const elements = [];
  class Element extends EventTarget {
    constructor(tagName) {
      super();
      this.tagName = tagName;
      this.children = [];
    }
    append(...children) {
      this.children.push(...children);
    }
    attachShadow() {
      this.shadowRoot = new Element('#shadow-root');
      return this.shadowRoot;
    }
    setAttribute(name, value) {
      this[name] = value;
    }
  }
  const body = new Element('body');
  const document = {
    body,
    querySelectorAll: () => links,
    createElement(tagName) {
      const element = new Element(tagName);
      elements.push(element);
      return element;
    },
    getElementById(id) {
      return elements.find(element => element.id === id) || null;
    },
  };
  const opened = [];
  const window = {
    location: {href},
    open: (...args) => opened.push(args),
  };
  window.top = inFrame ? {} : window;
  window.self = window;
  const chrome = {runtime: {getURL: resource => `chrome-extension://bridger-test/${resource}`}};
  const context = vm.createContext({document, window, URL, chrome, MutationObserver: class { observe() {} }});
  const source = fs.readFileSync(path.join(projectRoot, 'src/content/index.js'), 'utf8');
  const run = () => vm.runInContext(source, context, {filename: 'content.js'});
  run();
  return {
    body,
    elements,
    opened,
    window,
    run,
    get button() { return elements.find(element => element.tagName === 'button'); },
  };
}

test('manifest restricts automatic injection to source sites and Gallery Lens and the top frame', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(projectRoot, 'public/manifest.json'), 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.name, 'E-Hentai Bridger');
  assert.deepEqual(manifest.icons, {
    '16': 'icons/16.png',
    '32': 'icons/32.png',
    '48': 'icons/48.png',
    '128': 'icons/128.png',
  });
  assert.equal(manifest.content_scripts.length, 2);
  assert.deepEqual(manifest.content_scripts[1], {
    matches: ['https://e-gallery.bugstack.top/*', 'http://localhost/*', 'http://127.0.0.1/*'],
    include_globs: ['https://e-gallery.bugstack.top/*', 'http://localhost:8765/*', 'http://127.0.0.1:8765/*'],
    js: ['content.js'],
    run_at: 'document_idle',
    all_frames: false,
  });
  const script = manifest.content_scripts[0];
  assert.deepEqual(script.matches, ['https://e-hentai.org/*', 'https://exhentai.org/*']);
  assert.equal(script.all_frames, false);
  assert.equal(script.run_at, 'document_idle');
  assert.ok(!script.match_about_blank);
  assert.ok(!script.match_origin_as_fallback);
  assert.deepEqual(script.js, ['content.js', 'results.js']);
  assert.deepEqual(script.css, ['results.css']);
  assert.deepEqual(manifest.permissions, ['storage']);
  for (const key of ['host_permissions', 'optional_permissions', 'optional_host_permissions']) {
    assert.equal(manifest[key]?.length || 0, 0);
  }
  assert.equal(manifest.background, undefined);
  assert.equal(manifest.action, undefined);
  assert.deepEqual(manifest.web_accessible_resources, [{
    resources: ['icons/128.png'],
    matches: ['https://e-hentai.org/*', 'https://exhentai.org/*', 'https://e-gallery.bugstack.top/*', 'http://localhost/*', 'http://127.0.0.1/*'],
  }]);
});

test('the button displays the packaged project icon with an accessible name and no visible text', () => {
  const bridger = loadBridger('https://exhentai.org/');
  const icon = bridger.button.children.find(element => element.tagName === 'img');
  assert.ok(icon);
  assert.equal(icon.src, 'chrome-extension://bridger-test/icons/128.png');
  assert.equal(icon.alt, '');
  assert.equal(bridger.button.textContent || '', '');
  assert.equal(bridger.button['aria-label'], '在 Gallery Lens 中打开');
  assert.equal(bridger.button.title, '在新标签页中打开 Gallery Lens');
});

for (const host of ['e-hentai.org', 'exhentai.org']) {
  test(`${host}: plain homepage opens the Gallery Lens homepage without a source parameter`, () => {
    const bridger = loadBridger(`https://${host}/`);
    assert.ok(bridger.button);
    assert.equal(bridger.button.disabled, false);
    assert.equal(bridger.button.title, '在新标签页中打开 Gallery Lens');
    bridger.button.dispatchEvent(new Event('click'));
    assert.deepEqual(bridger.opened, [['https://e-gallery.bugstack.top/', '_blank', 'noopener,noreferrer']]);
  });

  for (const [sourcePath, expectedPath] of [
    ['/g/4263226/4c2ab5ac26/', '/gallery'],
    ['/?f_search=landscape&page=2', '/'],
    ['/uploader/Example', '/'],
    ['/s/abcd/4263226-1', '/image'],
    ['/?f_search=other%3A%22ai+generated%24%22&f_cats=2&next=4263226', '/'],
    ['/tag/landscape', '/'],
  ]) {
    test(`${host}${sourcePath}: opens the matching Gallery Lens route with the complete source URL`, () => {
      const sourceUrl = `https://${host}${sourcePath}`;
      const bridger = loadBridger(sourceUrl);
      assert.equal(bridger.button.disabled, false);
      assert.equal(bridger.button['aria-label'], '在 Gallery Lens 中打开');
      bridger.button.dispatchEvent(new Event('click'));
      assert.equal(bridger.opened.length, 1);
      const [targetUrl, target, features] = bridger.opened[0];
      const parsed = new URL(targetUrl);
      assert.equal(parsed.origin, 'https://e-gallery.bugstack.top');
      assert.equal(parsed.pathname, expectedPath);
      assert.deepEqual([...parsed.searchParams.keys()], ['url']);
      assert.equal(parsed.searchParams.get('url'), sourceUrl);
      assert.equal(parsed.hash, '');
      assert.equal(target, '_blank');
      assert.equal(features, 'noopener,noreferrer');
    });
  }
}

test('pages without a matching Gallery Lens route open the homepage', () => {
  for (const path of ['/g/arbitrary-value', '/g/', '/g', '/favorites.php', '/#part']) {
    const bridger = loadBridger(`https://e-hentai.org${path}`);
    bridger.button.dispatchEvent(new Event('click'));
    assert.equal(bridger.opened[0][0], 'https://e-gallery.bugstack.top/');
  }
});

test('the supplied gallery example is encoded exactly once', () => {
  const bridger = loadBridger('https://exhentai.org/g/4263226/4c2ab5ac26/');
  bridger.button.dispatchEvent(new Event('click'));
  assert.equal(bridger.opened[0][0], 'https://e-gallery.bugstack.top/gallery?url=https%3A%2F%2Fexhentai.org%2Fg%2F4263226%2F4c2ab5ac26%2F');
});

test('query parameters, Chinese, plus, percent escapes and fragments survive one decoding pass', () => {
  const sourceUrl = 'https://e-hentai.org/?f_search=中文+a%2Bb%25&f_cats=0&page=2#位置';
  const bridger = loadBridger(sourceUrl);
  bridger.button.dispatchEvent(new Event('click'));
  const targetUrl = new URL(bridger.opened[0][0]);
  assert.equal(targetUrl.searchParams.get('url'), sourceUrl);
  assert.deepEqual([...targetUrl.searchParams.keys()], ['url']);
  assert.equal(targetUrl.hash, '');
});

for (const sourceUrl of [
  'http://e-hentai.org/g/1/abc/',
  'http://exhentai.org/',
  'https://example.com/',
  'https://e-gallery.bugstack.top/image',
  'http://localhost:8766/',
  'https://www.e-hentai.org/',
  'https://forums.e-hentai.org/',
  'https://e-hentai.org.evil.example/',
  'https://exhentai.org.evil.example/',
  'https://e-hentai.org@evil.example/',
  'https://e-hentai.org:8443/',
  'https://exhentai.org:8443/',
]) {
  test(`${sourceUrl}: runtime guard leaves the page untouched`, () => {
    const bridger = loadBridger(sourceUrl);
    assert.equal(bridger.body.children.length, 0);
    assert.equal(bridger.button, undefined);
    assert.equal(bridger.opened.length, 0);
  });
}

test('matching sites do not receive a button inside an iframe', () => {
  const bridger = loadBridger('https://exhentai.org/g/1/abc/', {inFrame: true});
  assert.equal(bridger.button, undefined);
});

test('repeated injection does not add duplicate buttons', () => {
  const bridger = loadBridger('https://exhentai.org/g/1/abc/');
  bridger.run();
  assert.equal(bridger.body.children.length, 1);
  assert.equal(bridger.elements.filter(element => element.tagName === 'button').length, 1);
});

test('clicking reads the current URL instead of the URL at injection time', () => {
  const bridger = loadBridger('https://e-hentai.org/?f_search=old');
  bridger.window.location.href = 'https://e-hentai.org/g/4263226/4c2ab5ac26/?p=2';
  bridger.button.dispatchEvent(new Event('click'));
  const targetUrl = new URL(bridger.opened[0][0]);
  assert.equal(targetUrl.pathname, '/gallery');
  assert.equal(targetUrl.searchParams.get('url'), bridger.window.location.href);
});

test('clicking after a URL change to the homepage opens the Gallery Lens homepage', () => {
  const bridger = loadBridger('https://exhentai.org/g/1/abc/');
  bridger.window.location.href = 'https://exhentai.org/';
  bridger.button.dispatchEvent(new Event('click'));
  assert.equal(bridger.opened[0][0], 'https://e-gallery.bugstack.top/');
});

test('clicking after a URL change to another origin cannot open a tab', () => {
  const bridger = loadBridger('https://exhentai.org/g/1/abc/');
  bridger.window.location.href = 'https://example.com/';
  bridger.button.dispatchEvent(new Event('click'));
  assert.equal(bridger.opened.length, 0);
});

for (const origin of ['https://e-gallery.bugstack.top', 'http://localhost:8765', 'http://127.0.0.1:8765']) {
  for (const route of ['/', '/gallery']) {
    test('返回源站 ' + origin + route, () => {
      const link = {textContent: ' 返回源站 ', href: route === '/' ? 'https://e-hentai.org/' : 'https://e-hentai.org/g/1/abc/'};
      const bridge = loadBridger(origin + route, {links: [link]});
      assert.equal(bridge.button['aria-label'], '返回源站');
      link.href = route === '/' ? 'https://exhentai.org/?f_search=a%20b' : 'https://e-hentai.org/g/1/abc/?p=2';
      bridge.button.dispatchEvent(new Event('click'));
      assert.deepEqual(bridge.opened, [[link.href, '_blank', 'noopener,noreferrer']]);
      link.href = 'https://example.com/';
      bridge.button.dispatchEvent(new Event('click'));
      assert.equal(bridge.opened.length, 1);
    });
  }
}
