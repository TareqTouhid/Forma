// End-to-end: real browser against the real server and a throwaway database.  Run: node tests/e2e.js
const {chromium}=require('playwright');const {spawn,execFileSync}=require('child_process');const fs=require('fs'),os=require('os'),path=require('path');
const DB=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'forma-e2e-')),'e2e.db'),PORT=8799,URL=`http://127.0.0.1:${PORT}`;
const start=()=>spawn('python3',[path.join(__dirname,'..','server','forma_server.py')],{env:{...process.env,FORMA_DB:DB,FORMA_PORT:String(PORT),FORMA_QUIET:'1'},stdio:'inherit'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const api=async p=>(await fetch(URL+'/api'+p)).json();
const until=async(fn,ms=8000)=>{const t=Date.now();while(Date.now()-t<ms){try{const v=await fn();if(v)return v}catch{}await sleep(250)}return null};
const saved=p=>p.waitForFunction(()=>/saved/.test(document.getElementById('forma-db-badge')?.textContent||''),null,{timeout:8000});
(async()=>{
  let srv=start();await sleep(1200);
  const b=await chromium.launch();const errs=[];
  const mk=async()=>{const c=await b.newContext();const p=await c.newPage();p.on('pageerror',e=>errs.push(String(e)));await p.goto(URL);await p.waitForFunction(()=>window.FormaSync&&FormaSync.active(),null,{timeout:8000});return p};
  // 1. create an RFQ through the real form
  const a=await mk();ok(/Database/.test(await a.textContent('#forma-db-badge')),'badge shows database mode');
  await a.evaluate(()=>go('RFQs'));await a.getByRole('button',{name:/New RFQ/}).first().click();
  await a.fill('input[name=title]','E2E persistence test RFQ');await a.fill('textarea[name=description]','Created by the end-to-end test');
  await a.fill('input[name=item]','Test item');await a.locator('input[name=qty]').first().fill('5');
  await a.locator('#rfqForm button[type=submit], .modal button:has-text("Publish"), .modal button:has-text("Save")').first().click();
  const mine=await until(async()=>(await api('/c/rfqs?limit=1000')).items.find(r=>r.title==='E2E persistence test RFQ'));
  ok(!!mine,'RFQ exists in the database via GET /api/c/rfqs ('+(mine&&mine.id)+')');
  // 2. a brand-new browser (empty localStorage) sees it
  const c2=await mk();const seen=await c2.evaluate(()=>S.rfqs.some(r=>r.title==='E2E persistence test RFQ'));
  ok(seen,'fresh browser profile loads the new RFQ from the database');
  // 3. update through the UI-level function, check the audit log recorded who/what
  await c2.evaluate(id=>{S.role='admin';changeRFQ(id,'Cancelled')},mine.id);await until(async()=>(await api('/c/rfqs/'+mine.id)).status==='Cancelled');
  const au=(await api('/audit?collection=rfqs&record_id='+mine.id)).entries.map(e=>e.action);
  ok(au.includes('create')&&au.includes('update'),'server audit log has create + update for the RFQ: '+au);
  ok((await api('/c/rfqs/'+mine.id)).status==='Cancelled','status change stored');
  // 4. first browser picks the change up by polling
  await a.waitForFunction(id=>S.rfqs.find(r=>r.id===id).status==='Cancelled',mine.id,{timeout:15000}).then(()=>ok(true,'other open tab received the change by polling'),()=>ok(false,'polling did not deliver the change'));
  // 5. survives a server restart
  srv.kill();await sleep(600);srv=start();await sleep(1200);
  ok((await api('/c/rfqs/'+mine.id)).title==='E2E persistence test RFQ','data survives a server restart');
  // 6. offline then back: change is queued and delivered
  srv.kill();await sleep(500);
  await c2.evaluate(()=>{S.tickets.unshift({id:'T-E2E',subject:'made while offline',priority:'Low',description:'x',status:'Open'});save()});
  await sleep(1500);ok(/unreachable/.test(await c2.textContent('#forma-db-badge')),'badge says database unreachable while server is down');
  srv=start();await sleep(6500);
  ok((await api('/c/tickets')).items.some(t=>t.id==='T-E2E'),'offline change delivered after the server came back');
  // 7. without the server: static mode still works
  const f=await b.newPage();f.on('pageerror',e=>errs.push(String(e)));await f.goto('file://'+path.join(__dirname,'..','forma-live','index.html'));await sleep(1200);
  ok(/Local demo/.test(await f.textContent('#forma-db-badge')),'file:// copy falls back to local demo mode');
  // 8. reset restores the seed
  await c2.evaluate(()=>FormaSync.reset());await sleep(1500);
  ok(!(await api('/c/rfqs?limit=1000')).items.some(r=>r.id===mine.id),'reset re-seeds the database');
  const real=errs.filter(e=>!/Satoshi|404/.test(e));ok(real.length===0,'no page errors '+JSON.stringify(real));
  await b.close();srv.kill();console.log(fails?`\n${fails} FAILED`:'\nall passed');process.exit(fails?1:0);
})();
