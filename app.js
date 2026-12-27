const repo = 'deartis/wpx_dwn';
const byId = id => document.getElementById(id);
async function latest() {
  const response = await fetch('https://api.github.com/repos/'+repo+'/releases/latest', {
    cache:'no-store', credentials:'omit', signal:AbortSignal.timeout(10000)
  });
  if (!response.ok) throw Error('Release indisponível');
  const release = await response.json();
  const apk = release.assets.find(asset => /^wpx-\d+\.apk$/i.test(asset.name)) ||
    release.assets.find(asset => /\.apk$/i.test(asset.name));
  if (!apk || !apk.browser_download_url.startsWith('https://github.com/'+repo+'/releases/download/')) return;
  const tag = release.tag_name.replace(/-build(\d+)/i,' • Build $1');
  const size = (apk.size/1048576).toLocaleString('pt-BR',{maximumFractionDigits:1});
  byId('apk').href = apk.browser_download_url;
  byId('apk').querySelector('span').textContent = 'Baixar APK para Android';
  byId('meta').textContent = tag+' • '+size+' MB • Android 7.0+';
  if (/^sha256:[a-f0-9]{64}$/i.test(apk.digest)) {
    byId('hash').textContent = apk.digest.slice(7);
    byId('verify').hidden = false;
  }
}
byId('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(byId('hash').textContent);
    byId('copy').textContent = 'Copiado!';
  } catch {
    byId('copy').textContent = 'Selecione o código para copiar';
  }
};
latest().catch(()=>{byId('meta').textContent='Em Assets, escolha o arquivo .apk • Android 7.0+';});
