'use strict';
// Cloudflare Pages Direct Upload. Send only the catalog and its public models and guides.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { setTimeout: wait } = require('node:timers/promises');
const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API_TOKEN: token, GITHUB_SHA: sha } = process.env;
const {libraries,redirects}=require('./catalog.cjs');
const mime = {html:'text/html',md:'text/markdown',txt:'text/plain',svg:'image/svg+xml'};
function assets({files,folder}) {
  return files.map(file => {
    const data = fs.readFileSync(path.join(__dirname, folder, file));
    const value = data.toString('base64');
    const ext = path.extname(file).slice(1);
    if (!Object.hasOwn(mime,ext)) throw Error('Unknown asset type '+file);
    const key = createHash('sha256').update(value + ext).digest('hex').slice(0,32);
    return { file, data, upload: { key, base64: true, value, metadata: { contentType: mime[ext]+'; charset=utf-8' } } };
  });
}
async function api(endpoint, body, key = token) {
  const headers = { Authorization: 'Bearer ' + key };
  const method = body === undefined ? 'GET' : 'POST';
  if (method === 'POST' && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }
  const res = await fetch('https://api.cloudflare.com/client/v4' + endpoint, {
    method, headers, body, signal: AbortSignal.timeout(60000), redirect: 'error'
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    const codes = (json.errors || []).map(e => e.code).join(',');
    const error = Error('Cloudflare ' + endpoint.split('/').pop() + ' returned ' + res.status + ' (' + codes + ')');
    error.status = res.status;
    throw error;
  }
  return json.result;
}
async function verify(items, version, {site}) {
  for (let attempt = 0; attempt < 18; attempt++) {
    const matches = await Promise.all(items.map(async ({file, data}) => {
      const url = site + file.replace(/(^|\/)index\.html$/,'$1') + '?build=' + version;
      try {
        const res = await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000)});
        return res.ok && data.equals(Buffer.from(await res.arrayBuffer()));
      } catch { return false; }
    }));
    if (matches.every(Boolean)) {
      console.log(site+' · All ' + items.length + ' live files match this build.');
      return;
    }
    await wait(4000);
  }
  throw Error('Production files do not match this build.');
}
async function publish(library) {
  const project='/accounts/'+account+'/pages/projects/'+library.pages;
  const items = assets(library);
  if (process.argv[2] === '--verify') return verify(items,sha || Date.now(),library);
  if (!account || !token || !/^[0-9a-f]{40}$/.test(sha) ||
      process.env.GITHUB_REPOSITORY !== 'Acstc9/3d-silicon' || process.env.GITHUB_REF !== 'refs/heads/main') {
    throw Error('Only the production workflow on main can publish.');
  }
  const target = await api(project);
  if (target.subdomain !== library.pages+'.pages.dev' || target.production_branch !== 'main') {
    throw Error('Unexpected Pages project or production branch.');
  }
  const {jwt} = await api(project + '/upload-token');
  const manifest = Object.fromEntries(items.map(({file,upload})=>['/' + file,upload.key]));
  const hashes = Object.values(manifest);
  const missing = await api('/pages/assets/check-missing',{hashes},jwt);
  if (missing.length) {
    await api('/pages/assets/upload',items.map(item=>item.upload).filter(u=>missing.includes(u.key)),jwt);
  }
  await api('/pages/assets/upsert-hashes',{hashes},jwt);
  const form = new FormData();
  form.set('manifest', JSON.stringify(manifest));
  if(library===libraries.silicon)form.append('_redirects',new File([fs.readFileSync(path.join(__dirname,'public/_redirects'))],'_redirects'));
  form.set('branch','main');
  form.set('commit_hash',sha);
  form.set('commit_message',library.name+' ' + sha.slice(0,12));
  const deployment = await api(project + '/deployments',form);
  if (deployment.environment !== 'production') throw Error('Expected a production deployment.');
  console.log('Deployment ' + deployment.id + ' for ' + sha);
  // Pages can return a deployment ID before the status endpoint can see it.
  for (let i = 0; i < 40; i++) {
    await wait(3000);
    const record = await api(project + '/deployments/' + deployment.id).catch(error => {
      if (error.status === 404 && i < 10) return null;
      throw error;
    });
    const stage = record?.latest_stage;
    if (stage?.status === 'failure' || stage?.status === 'canceled') throw Error('Pages deployment failed.');
    if (stage?.name === 'deploy' && stage.status === 'success') return verify(items, sha, library);
  }
  throw Error('Timed out waiting for Pages.');
}
async function release(){
  // Make destinations live first. Old links keep working until both checks pass.
  for(const library of [libraries.mathematics,libraries.electronics,libraries.silicon])await publish(library);
  for(const route of redirects().trim().split('\n')){
    const [source,destination]=route.split(' ');
    if(source.endsWith('/index.html')||(!source.endsWith('/')&&!source.endsWith('.md')))continue;
    for(let n=0;n<5;n++){
      const response=await fetch(new URL(source,libraries.silicon.site),{redirect:'manual',signal:AbortSignal.timeout(15000)}).catch(()=>null);
      if(response?.status===301 && response.headers.get('location')===destination)break;
      if(n===4)throw Error('Unexpected redirect '+source);
      await wait(2500);
    }
  }
  console.log('All legacy circuit links verified.');
}
release().catch(error => { console.error(error.message); process.exitCode = 1; });
