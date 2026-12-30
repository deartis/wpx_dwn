const repo = 'deartis/wpx_dwn';
const byId = id => document.getElementById(id);
const packages = [
  {ext:'apk', name:'Android', pattern:/^wpx-\d+\.apk$/i},
  {ext:'deb', name:'Linux', pattern:/^wpx-radio_[\d.]+-\d+_amd64\.deb$/i}
];

async function releases(path) {
  const response = await fetch('https://api.github.com/repos/'+repo+'/releases'+path, {
    cache:'no-store', credentials:'omit', signal:AbortSignal.timeout(10000)
  });
  if (!response.ok) throw Error('Release indisponível');
  return response.json();
}

function showPackage({ext, name, pattern}, release) {
  if (release.draft || release.prerelease) return false;
  const file = release.assets.find(a => pattern.test(a.name) &&
    a.browser_download_url.startsWith('https://github.com/'+repo+'/releases/download/'));
  if (!file) return false;
  const link = byId(ext);
  link.href = file.browser_download_url;
  link.querySelector('span').textContent = 'Baixar para '+name;
  const tag = release.tag_name.replace(/-build(\d+)/i,' · Build $1');
  const size = (file.size/1048576).toLocaleString('pt-BR',{maximumFractionDigits:1});
  byId(ext+'-meta').textContent = tag+' · '+size+' MB';
  if (/^sha256:[a-f0-9]{64}$/i.test(file.digest)) {
    const hash = byId(ext+'-hash');
    const button = byId(ext+'-copy');
    hash.textContent = file.digest.slice(7);
    byId('integridade').hidden = byId(ext+'-verify').hidden = false;
    button.onclick = async () => {
      try {
        await navigator.clipboard.writeText(hash.textContent);
        button.textContent = 'Copiado!';
      } catch {
        button.textContent = 'Selecione o código para copiar';
      }
    };
  }
  return true;
}

async function latest() {
  const current = await releases('/latest');
  let missing = packages.filter(pkg => !showPackage(pkg,current));
  for (let page=1; missing.length; page++) {
    const history = await releases('?per_page=100&page='+page);
    missing = missing.filter(pkg => !history.some(r => showPackage(pkg,r)));
    if (history.length < 100) break;
  }
}
// Os links HTML levam ao histórico se o GitHub estiver indisponível.
latest().catch(()=>{});
