/* Forma sync layer. When the page is served by server/forma_server.py, the database is the source of truth:
   - on load the whole app state is read from GET /api/state
   - every save() is diffed per top-level key and written with PUT /api/state/<key> (optimistic concurrency by revision)
   - other tabs/browsers are picked up by polling
   Opened without that server (file://, static hosting, the Claude artifact viewer) it silently stays in the old
   browser-only mode and says so in the badge. Nothing here changes what the UI does, only where data lives. */
(function(){
  if(typeof S==='undefined')return;
  const VIEW=['role','theme','locale','actor','signedIn','buyerOrg','supplierOrg']; // per-browser, never sent
  let mode='local',revs={},last={},timer=null,busy=false,again=false,retry=4000,badge=null,seen=0;
  const key=()=>{try{return localStorage.getItem('forma-write-key')||''}catch{return''}};
  const hdr=()=>{const h={'Content-Type':'application/json','X-Forma-Role':(window.roles&&roles[S.role])||S.role||'','X-Forma-Actor':S.actor||''};if(key())h['X-Forma-Key']=key();return h};
  const api=(path,opt={})=>fetch('/api'+path,{cache:'no-store',...opt,headers:{...hdr(),...(opt.headers||{})}});
  function ui(state,title){
    if(!badge){badge=document.createElement('div');badge.id='forma-db-badge';badge.setAttribute('role','status');
      badge.style.cssText='position:fixed;left:10px;bottom:10px;z-index:99999;font:600 11px/1 system-ui,sans-serif;padding:6px 10px;border-radius:99px;background:#28262E;color:#fff;opacity:.88;pointer-events:auto;cursor:default;box-shadow:0 1px 6px rgba(0,0,0,.25)';
      document.body.appendChild(badge)}
    const m={saved:['#3FA66B','Database · saved'],saving:['#F2C14E','Database · saving…'],offline:['#D9534F','Database unreachable · retrying'],local:['#9A93A6','Local demo mode · no database'],conflict:['#F2C14E','Database · reloaded newer data']}[state];
    badge.innerHTML='<span style="display:inline-block;width:8px;height:8px;border-radius:50%;margin-inline-end:6px;background:'+m[0]+'"></span>'+m[1];
    badge.title=title||'';
  }
  function cache(){try{localStorage.setItem('forma-v2',JSON.stringify(S))}catch{}}
  function adopt(state,newRevs,only){
    for(const k of Object.keys(state)){if(VIEW.includes(k)||(only&&!only.includes(k)))continue;S[k]=state[k];last[k]=JSON.stringify(state[k])}
    Object.assign(revs,newRevs);
  }
  function rerender(){try{if(typeof render==='function'){const o=document.getElementById('overlay');if(!o||!o.innerHTML.trim())render()}}catch(e){console.warn('forma-sync render',e)}}
  async function boot(){
    if(location.protocol==='file:'){ui('local','Opened as a file. Data stays in this browser.');return}
    try{
      const r=await api('/state');if(!r.ok)throw 0;const j=await r.json();
      adopt(j.state,j.revs);mode='db';cache();ui('saved','Reads and writes go to the SQLite database on the server.');rerender();
      setInterval(poll,8000);window.addEventListener('pagehide',()=>flush(true));
    }catch{ui('local','No database server found at /api. Data stays in this browser.')}
  }
  async function poll(){
    if(mode!=='db'||busy||timer)return;
    try{const r=await api('/state');if(!r.ok)return;const j=await r.json();
      const ch=Object.keys(j.revs).filter(k=>j.revs[k]!==revs[k]&&!VIEW.includes(k));
      if(ch.length){adopt(j.state,j.revs,ch);cache();rerender();ui('saved','Updated from the database ('+ch.join(', ')+')')}
    }catch{}
  }
  async function flush(unload){
    if(mode!=='db'){return}
    if(busy){again=true;return}
    busy=true;timer=null;let failed=false;
    try{
      for(const k of Object.keys(S)){
        if(VIEW.includes(k))continue;
        const str=JSON.stringify(S[k]);if(str===last[k])continue;
        ui('saving');
        const r=await api('/state/'+encodeURIComponent(k),{method:'PUT',keepalive:!!unload&&str.length<60000,body:JSON.stringify({value:S[k],base_rev:revs[k]===undefined?null:revs[k]})});
        if(r.status===409){ // someone else wrote this key first: the database wins, tell the user
          const g=await (await api('/state/'+encodeURIComponent(k))).json();
          S[k]=g.value;last[k]=JSON.stringify(g.value);revs[k]=g.rev;cache();ui('conflict','Another session changed "'+k+'". Your copy was refreshed from the database.');
          if(typeof toast==='function')toast('Someone else just changed '+k+'. Showing the latest saved version.');rerender();continue}
        if(r.status===401){ui('offline','Write key required. Set localStorage "forma-write-key".');failed=true;break}
        if(!r.ok)throw new Error('HTTP '+r.status);
        const j=await r.json();revs[k]=j.rev;last[k]=str;
      }
      if(!failed){ui('saved','All changes are saved in the database.');retry=4000}
    }catch(e){failed=true;ui('offline','Could not reach the server. Changes are kept in this browser and will be sent when it is back.');setTimeout(()=>flush(),retry);retry=Math.min(retry*2,60000)}
    busy=false;
    if(again){again=false;queue()}
  }
  function queue(){if(mode!=='db')return;cache();clearTimeout(timer);timer=setTimeout(()=>flush(),350)}
  async function reset(){
    const r=await api('/admin/reset',{method:'POST',headers:{'X-Confirm':'reset'}});
    if(!r.ok){if(typeof toast==='function')toast('Reset refused by the server');return}
    const j=await (await api('/state')).json();revs={};last={};adopt(j.state,j.revs);cache();
    if(typeof role==='function')role('buyer');else location.reload();
    if(typeof toast==='function')toast('Database re-seeded with the demo data');
  }
  window.FormaSync={queue,flush,reset,active:()=>mode==='db',mode:()=>mode,revs:()=>({...revs})};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
