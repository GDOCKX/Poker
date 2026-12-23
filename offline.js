// Packs the whole game into one HTML file that needs no internet. Runs first, to see the page before the game changes it.
(function () {
  const css = document.getElementById('css').textContent, clean = document.body.cloneNode(true); clean.querySelectorAll('script').forEach(s => s.remove());
  const body = clean.innerHTML, scripts = () => [...document.querySelectorAll('script[data-own]')].map(s => s.getAttribute('src'));
  const get = async (f, as) => { const r = await fetch(f); if (!r.ok) throw Error(`${f}: ${r.status}`); return r[as](); };
  const dataURL = async f => { const b = new Uint8Array(await get(f, 'arrayBuffer')); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return `data:${f.endsWith('.jpg') ? 'image/jpeg' : 'font/woff2'};base64,${btoa(s)}`; };
  const json = x => JSON.stringify(x).replace(/</g, '\\u003c'), script = code => `<script>${code.replace(/<\/script/gi, '<\\/script')}\n</script>\n`;

  async function pack(pictures) { // pictures: ids of the art styles
    const files = scripts(); if (!files.includes('game.js')) throw Error('The page is not complete'); const fonts = [...new Set(css.match(/[\w-]+\.woff2/g) || [])];
    const [code, type, pics] = await Promise.all([Promise.all(files.map(f => get(f, 'text'))), Promise.all(fonts.map(dataURL)), Promise.all(pictures.map(id => dataURL(`style-${id}.jpg`)))]);
    const style = fonts.reduce((s, f, i) => s.split(f).join(type[i]), css), saved = {};
    try { for (const k of Object.keys(localStorage)) if (k.startsWith('holdem-')) saved[k] = localStorage.getItem(k); } catch { }
    // Your progress comes along, but never over progress the copy already has.
    const start = `window.PACKED = ${json(Object.fromEntries(pictures.map((id, i) => [id, pics[i]])))};\ntry { if (!Object.keys(localStorage).some(k => k.startsWith('holdem-'))) for (const [k, v] of Object.entries(${json(saved)})) localStorage.setItem(k, v); } catch { }`;
    return `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Back room hold'em</title>\n<style>${style}</style>\n</head>\n<body>${body}\n${script(start)}${code.map(script).join('')}</body>\n</html>\n`;
  }
  // How this page can hand over a file: through Claude, as an ordinary download, or not at all (null).
  async function saver() {
    if (window.PACKED || location.protocol === 'file:') return null;
    if (window.claude?.use) { const d = await window.claude.use('downloads'); return d && ((filename, data) => d.save({ filename, data })); }
    return async (name, data) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'text/html' })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
  }
  // On its own website (not inside Claude) the game can be installed as an app that works without internet. Needs sw.js and manifest.webmanifest beside it.
  const site = !window.PACKED && !window.claude && 'serviceWorker' in navigator && location.protocol !== 'file:', app = { ready: false, installed: matchMedia('(display-mode: standalone)').matches, ask: null, changed: null };
  const news = () => app.changed?.();
  if (site) {
    const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.append(l);
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); app.ask = async () => { app.ask = null; e.prompt(); await e.userChoice; news(); }; news(); });
    addEventListener('appinstalled', () => { app.installed = true; news(); });
    navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { app.ready = true; news(); }).catch(() => { });
  }
  window.Offline = { pack, saver, app };
})();
