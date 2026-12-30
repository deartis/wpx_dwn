const repo = 'deartis/wpx_dwn';
const byId = id => document.getElementById(id);

// ── 1. Downloads automáticos (GitHub Releases + fallback VPS latest.json) ──
const packages = [
  { ext: 'apk', name: 'Android', pattern: /^wpx-\d+\.apk$/i },
  { ext: 'deb', name: 'Linux', pattern: /^wpx-radio_[\d.]+-\d+_amd64\.deb$/i },
];

function wireCopy(ext, sha) {
  if (!/^[a-f0-9]{64}$/i.test(sha)) return;
  const hash = byId(ext + '-hash');
  const button = byId(ext + '-copy');
  if (!hash || !button) return;
  hash.textContent = sha;
  byId('integridade').hidden = byId(ext + '-verify').hidden = false;
  button.onclick = async () => {
    try {
      await navigator.clipboard.writeText(sha);
      button.textContent = 'Copiado!';
      setTimeout(() => { button.textContent = 'Copiar hash'; }, 1800);
    } catch {
      button.textContent = 'Selecione para copiar';
    }
  };
}

async function releases(path) {
  const response = await fetch('https://api.github.com/repos/' + repo + '/releases' + path, {
    cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw Error('Release indisponível');
  return response.json();
}

function showPackage({ ext, name, pattern }, release) {
  if (release.draft || release.prerelease) return false;
  const file = release.assets.find(a => pattern.test(a.name) &&
    a.browser_download_url.startsWith('https://github.com/' + repo + '/releases/download/'));
  if (!file) return false;
  const link = byId(ext);
  if (!link) return true;
  link.href = file.browser_download_url;
  link.querySelector('span').textContent = 'Baixar para ' + name;
  const tag = release.tag_name.replace(/-build(\d+)/i, ' · Build $1');
  const size = (file.size / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  byId(ext + '-meta').textContent = tag + ' · ' + size + ' MB';
  if (typeof file.digest === 'string' && /^sha256:[a-f0-9]{64}$/i.test(file.digest)) {
    wireCopy(ext, file.digest.slice(7));
  }
  return true;
}

async function tryVpsManifest() {
  try {
    const url = location.hostname === 'wpx.jalsl.com'
      ? '/updates/latest.json'
      : 'https://wpx.jalsl.com/updates/latest.json';
    const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(6000) });
    if (!res.ok) return false;
    const m = await res.json();
    if (!m || !m.build || !m.version) return false;
    const link = byId('apk');
    const base = location.hostname === 'wpx.jalsl.com' ? '/updates/' : 'https://wpx.jalsl.com/updates/';
    link.href = base + 'wpx-' + m.build + '.apk';
    const size = m.bytes ? (m.bytes / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' MB' : 'APK';
    byId('apk-meta').textContent = 'v' + m.version + ' · Build ' + m.build + ' · ' + size;
    if (m.sha256) wireCopy('apk', m.sha256);
    return true;
  } catch {
    return false;
  }
}

async function latest() {
  let okGithub = false;
  try {
    const current = await releases('/latest');
    let missing = packages.filter(pkg => !showPackage(pkg, current));
    for (let page = 1; missing.length; page++) {
      const history = await releases('?per_page=100&page=' + page);
      missing = missing.filter(pkg => !history.some(r => showPackage(pkg, r)));
      if (history.length < 100) break;
    }
    okGithub = !missing.some(p => p.ext === 'apk');
  } catch {
    okGithub = false;
  }
  if (!okGithub) await tryVpsManifest();
}
latest().catch(() => {});

// ── 2. Abas de instalação (Android / Linux) ──
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const target = btn.dataset.tab;
    byId('tab-android').hidden = target !== 'android';
    byId('tab-linux').hidden = target !== 'linux';
  });
});

// ── 3. Simulador Interativo da Frota no Hero ──
const skins = [
  { id: 'presidential', label: 'Presidential', name: 'WPX 1000 PRESIDENTIAL', series: 'FLAGSHIP', accent: '#D4AF37', bg: '#060608', surf: '#131318', freq: '27.185 MHz', ch: 'CH 19', extra: 'OPUS HD · BEEP ON' },
  { id: 'master',       label: 'Master',       name: 'WPX 1000 MASTER',       series: 'MASTER SERIES', accent: '#00E5FF', bg: '#05080C', surf: '#13171C', freq: '27.115 MHz', ch: 'CH 13', extra: 'FFT LIVE · DSP ON' },
  { id: 'tactical',     label: 'Tactical',     name: 'WPX 900 TACTICAL',      series: 'FIELD OPS', accent: '#84CC16', bg: '#090C08', surf: '#161C14', freq: '27.065 MHz', ch: 'CH 09', extra: 'DUAL WATCH · M1–M4' },
  { id: 'studio',       label: 'Studio',       name: 'WPX 750 STUDIO',        series: 'BROADCAST', accent: '#8B5CF6', bg: '#09090D', surf: '#16161F', freq: '27.205 MHz', ch: 'CH 20', extra: 'EQ 10B · VU L/R' },
  { id: 'explorer',     label: 'Explorer',     name: 'WPX 500 EXPLORER',      series: 'DX TACTICAL', accent: '#38BDF8', bg: '#0A0E12', surf: '#10161D', freq: '27.255 MHz', ch: 'CH 23', extra: 'RADAR 60FPS · GPS ✓' },
  { id: 'classic',      label: 'Classic DX',   name: 'WPX 350 CLASSIC DX',    series: 'HERITAGE', accent: '#F59E0B', bg: '#0D0B09', surf: '#1C140D', freq: '27.185 MHz', ch: 'CH 19', extra: 'S-METER · PT-500' },
  { id: 'roadking',     label: 'Road King',    name: 'WPX 200 ROAD KING',     series: 'HIGHWAY', accent: '#FF9F1C', bg: '#07080A', surf: '#14171D', freq: '27.185 MHz', ch: 'CH 19', extra: 'RODOVIA · BEEP ON' },
];

const switcher = byId('skin-switcher');
const smeter = byId('smeter');
const bars = [];
if (smeter) {
  for (let i = 0; i < 16; i++) {
    const el = document.createElement('i');
    smeter.appendChild(el);
    bars.push(el);
  }
}

let isTx = false;
function renderSmeter(level) {
  bars.forEach((b, idx) => {
    b.className = idx < level ? (idx >= 12 ? 'hot' : 'on') : '';
  });
}

function applySkin(s) {
  const root = document.documentElement;
  root.style.setProperty('--accent', s.accent);
  root.style.setProperty('--accent-glow', s.accent + '38');
  root.style.setProperty('--rig-bg', s.bg);
  root.style.setProperty('--rig-surface', s.surf);
  byId('rig-name').textContent = s.name;
  byId('rig-series').textContent = s.series;
  byId('lcd-freq').textContent = s.freq;
  byId('lcd-ch').textContent = s.ch;
  byId('lcd-extra').textContent = s.extra;
  switcher.querySelectorAll('.skin-pill').forEach(p => {
    p.classList.toggle('active', p.dataset.id === s.id);
  });
}

if (switcher) {
  skins.forEach((s, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'skin-pill mono' + (i === 0 ? ' active' : '');
    btn.dataset.id = s.id;
    btn.innerHTML = '<span class="sw" style="background:' + s.accent + '"></span>' + s.label;
    btn.addEventListener('click', () => applySkin(s));
    switcher.appendChild(btn);
  });
  applySkin(skins[0]);
}

// Animação sutil do S-Meter (RX em repouso, pico em TX)
setInterval(() => {
  const lvl = isTx
    ? 11 + Math.floor(Math.random() * 5)
    : 4 + Math.floor(Math.random() * 5);
  renderSmeter(lvl);
}, 220);

const pttBtn = byId('demo-ptt');
const statusEl = byId('lcd-status');
function setTx(on) {
  isTx = on;
  if (!pttBtn || !statusEl) return;
  pttBtn.classList.toggle('tx', on);
  statusEl.classList.toggle('tx', on);
  statusEl.textContent = on ? '● TX · TRANSMITINDO' : '● RX PRONTO';
  pttBtn.textContent = on ? 'NO AR · SOLTE PARA OUVIR' : 'SEGURE PARA TESTAR PTT · ESPAÇO NO PC';
}
if (pttBtn) {
  pttBtn.addEventListener('pointerdown', () => setTx(true));
  window.addEventListener('pointerup', () => setTx(false));
  pttBtn.addEventListener('pointerleave', () => setTx(false));
}
