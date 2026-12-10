/* Forma P0 pack C: PO change orders, fee scheduling, hosted-checkout simulation, payment reliability,
   platform fee e-invoices, messaging tools, notification delivery, admin operations.
   Everything is simulated in the browser. All names and figures are fictional. */
(function(){
try{
if(typeof S==='undefined'||!window.P0||window.P0C)return;
const C=window.P0C={};
const E=P0.E,sim=P0.sim,H=P0.hash;
const ts=()=>clockDate()+' '+new Date().toTimeString().slice(0,5);
const dd=d=>Math.round((new Date(d)-new Date(clockDate()))/864e5);
const hh=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h};
const pad=(n,w=4)=>String(n).padStart(w,'0');
const fv=n=>money(n);
function ens(){
 if(Array.isArray(S.feeSchedule))S.feeSchedule={submission:S.fee||150,vat:S.vat||15,refundWindow:7,quoteValidity:30,sealedMin:3};
 if(!S.p0c)S.p0c={co:[],fees:[],cfgV:[],taxLog:[],msgMeta:{},q:'',prefs:{},revoked:false,mod:[],seeded:0,rep:{from:'2027-01-01',to:'2027-01-31',tz:'Asia/Riyadh',type:'Orders'},acting:'Faisal Qahtani',sup:{}};
 const c=S.p0c;
 if(!c.seeded){c.seeded=1;
  c.fees.push({id:'FS-1',eff:'2026-10-01',base:100,cats:{},by:'Faisal Qahtani',at:'2026-09-20 10:00',note:'Launch pricing'});
  c.fees.push({id:'FS-2',eff:'2027-01-01',base:150,cats:{'Logistics':200,'Professional services':250},by:'Yousef Daghestani',at:'2026-12-18 14:30',note:'Per-category fees for services'});
  c.fees.push({id:'FS-3',eff:'2027-03-01',base:175,cats:{'Logistics':220,'Professional services':250},by:'Yousef Daghestani',at:'2027-01-12 09:15',note:'Scheduled increase'});
  c.cfgV.push({v:1,at:'2026-10-01 09:00',by:'Faisal Qahtani',note:'Baseline',snap:{fee:100,vat:15,refundWindow:7,quoteValidity:30,sealedMin:3}});
  c.cfgV.push({v:2,at:'2027-01-01 08:00',by:'Yousef Daghestani',note:'Fee revision',snap:{fee:150,vat:15,refundWindow:7,quoteValidity:30,sealedMin:3}});
  c.mod.push({id:'MOD-1',type:'Message abuse',ref:'Atlas Technology / RFQ-0042',reason:'Off-platform payment request',by:'Al Noor Holdings',status:'Open',assignee:'',hidden:false,at:'2027-01-19 16:10',due:'2027-01-20 16:10'});
  c.mod.push({id:'MOD-2',type:'Listing',ref:'RFQ-0049',reason:'Misleading category',by:'Nexa Supply Co.',status:'In review',assignee:'Sara Qahtani',hidden:false,at:'2027-01-18 09:00',due:'2027-01-19 09:00'});
  c.mod.push({id:'MOD-3',type:'Rating',ref:'PO-2027-0101',reason:'Contains personal phone number',by:'Gulf Pioneer Industrial',status:'Resolved',assignee:'Sara Qahtani',hidden:true,at:'2027-01-15 11:30',due:'2027-01-16 11:30'});
  S.messages.forEach((m,i)=>{c.msgMeta[i]={scope:m.rfq?'RFQ '+m.rfq:'Support',unread:i===1?2:0,atts:[]}});
  S.messages[1]&&S.messages[1].msgs.push({text:'Please see the delivery schedule attached.',mine:false,att:'delivery-schedule.pdf'});
  c.msgMeta[1]&&c.msgMeta[1].atts.push({name:'delivery-schedule.pdf',size:'182 KB',scan:'Clean',at:'2027-01-19 17:02'});
  /* provider events + e-invoices */
  S.ledger.filter(p=>p.status==='Succeeded').forEach((p,i,a)=>{if(i<a.length-1||a.length<2)S.providerEvents.push({id:'EVT-'+pad(S.providerEvents.length+1),type:'payment.succeeded',tx:p.id,key:'idem_'+H(p.id),at:p.date,dup:false})});
  save();
 }
 S.ledger.filter(p=>p.status==='Succeeded'&&!S.einvoices.some(e=>e.tx===p.id)).forEach(p=>{const n=S.einvoices.length+1,net=p.fee||0,vat=Math.round(net*(S.vat||15))/100;S.einvoices.push({id:'FEI-2027-'+pad(n),tx:p.id,supplier:p.supplier,net,vat,total:net+vat,uuid:H(p.id+'u')+'-'+H(p.id+'v'),hash:H(p.id+'h')+H(p.id+'i'),status:'Cleared (simulated)',at:p.date||clockDate()})});
 return c;
}
C.ens=ens;ens();
const _r0=render;render=function(){try{ens()}catch(e){console.error(e)}return _r0()};
const _go=go;
const FEES=()=>S.feeSchedule;

/* ---------- PO-02: acknowledgement discrepancy and numbered change orders ---------- */
const _od=orderDetail;
orderDetail=function(id){_od(id);
 const o=S.orders.find(x=>x.id===id),m=document.querySelector('.modal');if(!m)return;
 const cos=S.p0c.co.filter(c=>c.po===id);
 if(S.role==='supplier'&&o.status==='Issued'){const ab=[...m.querySelectorAll('button')].find(b=>/orderStatus\(.*Acknowledged/.test(b.getAttribute('onclick')||''));if(ab)ab.insertAdjacentHTML('afterend',' '+btn('Acknowledge with discrepancy',`P0C.discrepancy('${id}')`))}
 if(cos.length){const dv=m.querySelector('.divider');const h=`<div class="notice" style="margin-top:12px"><strong>Change orders</strong>${cos.map(c=>`<div class="listitem"><span>${c.id} · ${E(c.type)}: ${E(c.detail)}</span>${pill(c.status)}</div>`).join('')}</div>`;if(dv)dv.insertAdjacentHTML('beforebegin',h);else m.insertAdjacentHTML('beforeend',h)}};
C.discrepancy=id=>formModal('Acknowledge with a discrepancy',`P0C.saveCO(event,'${id}')`,`<p class="sub">If something on the purchase order does not match your quotation, record it here. The buyer must accept or reject the proposed change order before fulfilment starts.</p>`+choose('type','What does not match?',['Unit price','Quantity','Delivery date','Payment terms','Item specification'])+textField('proposed','Your proposed value','','text','required')+area('detail','Explanation'),'Send to buyer');
C.saveCO=(ev,id)=>{ev.preventDefault();const f=ev.target,o=S.orders.find(x=>x.id===id),n=S.p0c.co.filter(c=>c.po===id).length+1;
 const co={id:`CO-${id.slice(-4)}-${n}`,po:id,type:f.type.value,proposed:f.proposed.value,detail:f.detail.value||f.proposed.value,by:S.supplierOrg,status:'Awaiting buyer',at:ts()};
 S.p0c.co.push(co);o.history=o.history||[];o.history.push({status:'Acknowledged with discrepancy ('+co.id+')',date:new Date().toISOString()});
 closeModal();mutate('Change order '+co.id+' sent to buyer','Received orders')};
C.coDecide=(cid,ok)=>{const c=S.p0c.co.find(x=>x.id===cid),o=S.orders.find(x=>x.id===c.po);
 const finish=reason=>{c.status=ok?'Accepted':'Rejected';c.decided=ts();c.reason=reason||'';o.history.push({status:'Change order '+c.id+' '+c.status.toLowerCase(),date:new Date().toISOString()});
  if(ok){o.version=(o.version||1)+1;if(c.type==='Delivery date')o.deliveryDate=c.proposed;if(o.status==='Issued')o.status='Acknowledged'}
  closeModal();mutate('Change order '+c.id+' '+c.status.toLowerCase(),'Purchase orders')};
 if(ok)return finish();
 formModal('Reject change order',`event.preventDefault();P0C._rej(this.why.value)`,area('why','Reason for rejection'),'Reject');C._rej=finish};
const coCard=()=>{const mine=S.p0c.co.filter(c=>S.role==='buyer'||c.by===S.supplierOrg);
 return card('Change orders'+' <span class="pill info">Numbered</span>',mine.length?table(['Change order','PO','Type','Proposed','Status','At',''],mine.map(c=>[c.id,c.po,E(c.type),E(c.proposed),pill(c.status),E(c.at),S.role==='buyer'&&c.status==='Awaiting buyer'?btn('Accept',`P0C.coDecide('${c.id}',true)`,'primary')+' '+btn('Reject',`P0C.coDecide('${c.id}',false)`):E(c.reason||'')])):'<p class="sub">No change orders yet. Suppliers can raise one from a purchase order that is still awaiting acknowledgement.</p>')};
P0.after('buyer:Purchase orders',coCard);P0.after('supplier:Received orders',coCard);

/* ---------- PAY-01: fee scheduling ---------- */
const feeOn=(date,cat)=>{const v=S.p0c.fees.filter(f=>f.eff<=date).sort((a,b)=>b.eff.localeCompare(a.eff))[0];return v?(v.cats[cat]!=null?v.cats[cat]:v.base):S.fee};
C.feeOn=feeOn;
const feeCard=()=>{const fs=[...S.p0c.fees].sort((a,b)=>a.eff.localeCompare(b.eff)),cur=fs.filter(f=>f.eff<=clockDate()).pop();
 return card('Fee schedule with effective dates',`<p class="sub">Fees apply from their effective date and never change quotations already paid. Today in the demo is ${clockDate()}.</p>`+table(['Version','Effective','Base fee','Per-category overrides','Status','Set by'],fs.map(f=>[f.id,f.eff,fv(f.base),Object.keys(f.cats).length?Object.entries(f.cats).map(([k,v])=>E(k)+': '+fv(v)).join('<br>'):'—',pill(f===cur?'Active':f.eff>clockDate()?'Scheduled':'Superseded'),E(f.by)+'<small>'+E(f.at)+'</small>']))+`<div class="row" style="margin-top:12px;gap:8px">${btn('Schedule a new fee','P0C.feeForm()','primary')}${btn('Preview fee for a category','P0C.feePreview()')}</div>`)};
C.feeForm=()=>formModal('Schedule a fee change',`P0C.saveFee(event)`,textField('eff','Effective date',addDays(clockDate(),14),'date','required min="'+clockDate()+'"')+textField('base','Base submission fee (SAR)',S.fee,'number','min="0" required')+S.categories.map(c=>textField('c_'+hh(c),c+' override (blank = base)','','number','min="0"')).join('')+textField('note','Reason','', 'text','required'),'Schedule');
function addDays(d,n){const x=new Date(d);x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)}
C.saveFee=ev=>{ev.preventDefault();const f=ev.target,cats={};S.categories.forEach(c=>{const v=f['c_'+hh(c)].value;if(v!=='')cats[c]=Number(v)});
 S.p0c.fees.push({id:'FS-'+(S.p0c.fees.length+1),eff:f.eff.value,base:Number(f.base.value),cats,by:S.p0c.acting,at:ts(),note:f.note.value});closeModal();mutate('Fee change scheduled for '+f.eff.value,page)};
C.feePreview=()=>formModal('Preview the fee',`event.preventDefault();P0C.showFee(this)`,textField('d','On date',clockDate(),'date','required')+choose('cat','Category',S.categories),'Calculate');
C.showFee=f=>{const v=feeOn(f.d.value,f.cat.value);closeModal();modal('Fee preview',`<div class="big">${fv(v)}</div><p class="sub">${E(f.cat.value)} on ${E(f.d.value)}, excluding ${S.vat}% VAT (${fv(v*S.vat/100)}).</p>`)};
P0.after('admin:Categories & fees',feeCard);P0.after('admin:Fees & policies',feeCard);

/* ---------- PAY-02 / PAY-03: hosted checkout simulation, idempotency, callbacks, reconciliation ---------- */
const _pq=payQuote;
payQuote=function(id,status){if(status==='Succeeded'&&!C._in&&S.role==='supplier')return C.checkout(id);return _pq(id,status)};
C.checkout=id=>{const o=S.offers.find(x=>x.id===id);if(!o)return;const key='idem_'+H(id+':'+(S.p0c.sup[id]=(S.p0c.sup[id]||0)+1));
 modal('Secure checkout (simulated)',`<div class="notice"><strong>Simulated hosted checkout.</strong> This page imitates a payment provider's hosted page (Mada, cards, STC Pay). No card data is collected and no money moves.</div>
 <div class="card" style="margin-top:12px"><div class="row" style="justify-content:space-between"><strong>Forma marketplace</strong><span class="pill info">Sandbox</span></div><p class="sub">Quotation ${E(id)} · submission fee</p><div class="big">${fv((o.fee||0)*(1+S.vat/100))}</div><small>${fv(o.fee||0)} + ${S.vat}% VAT · idempotency key <code>${key}</code></small></div>
 <form class="stack" onsubmit="event.preventDefault();P0C.threeDS('${id}','${key}',this.method.value)">${choose('method','Payment method',S.cfg.methods||['Card','Mada','STC Pay'])}${textField('card','Test card number','4111 1111 1111 1111','text','required inputmode="numeric" autocomplete="off"')}<div class="modalfoot"><button class="btn primary">Pay now</button></div></form>`)};
C.threeDS=(id,key,method)=>{modal('Bank verification (simulated)',`<p>Your bank sent a one-time code. In this demo the code is <strong>123456</strong>.</p><form class="stack" onsubmit="event.preventDefault();P0C.pay('${id}','${key}','${method}',this.otp.value)">${textField('otp','One-time code','','text','required inputmode="numeric" maxlength="6"')}<div class="modalfoot"><button class="btn primary">Confirm</button></div></form>`)};
C.pay=(id,key,method,otp)=>{if(otp!=='123456'){toast('Code not accepted. Use 123456 in this demo.');S.providerEvents.push({id:'EVT-'+pad(S.providerEvents.length+1),type:'payment.failed',tx:id,key,at:ts(),dup:false});save();return}
 closeModal();C._in=1;try{_pq(id,'Succeeded')}finally{C._in=0}
 const p=S.ledger.find(x=>x.quote===id);if(p){p.idem=key;p.method=method;S.providerEvents.push({id:'EVT-'+pad(S.providerEvents.length+1),type:'payment.succeeded',tx:p.id,key,at:ts(),dup:false});ens()}save()};
C.replay=eid=>{const e=S.providerEvents.find(x=>x.id===eid);S.providerEvents.push({id:'EVT-'+pad(S.providerEvents.length+1),type:e.type,tx:e.tx,key:e.key,at:ts(),dup:true});log('Provider callback replayed for '+e.tx+' (ignored as duplicate)');render();toast('Duplicate callback ignored: same idempotency key, no second charge.')};
C.reconcile=txid=>{const p=S.ledger.find(x=>x.id===txid);if(p.status==='Pending'){p.status='Expired';const o=S.offers.find(x=>x.id===p.quote);if(o&&o.status==='Payment pending')o.status='Draft';S.providerEvents.push({id:'EVT-'+pad(S.providerEvents.length+1),type:'payment.expired',tx:p.id,key:'idem_'+H(p.id),at:ts(),dup:false})}
 else S.providerEvents.push({id:'EVT-'+pad(S.providerEvents.length+1),type:'payment.succeeded',tx:p.id,key:'idem_'+H(p.id),at:ts(),dup:false,reconciled:true});
 mutate('Reconciled '+txid,'Payments')};
const payRel=()=>{const ev=S.providerEvents,rows=S.ledger.map(p=>{const e=ev.filter(x=>x.tx===p.id&&!x.dup),has=e.length>0,okk=p.status==='Succeeded'?e.some(x=>x.type==='payment.succeeded'):p.status==='Pending'?false:true;
  return [p.id,E(p.supplier),fv(p.fee),pill(p.status),has?e.map(x=>x.type.replace('payment.','')).join(', '):'—',okk?pill('Matched'):pill('Needs attention'),okk?'':btn('Reconcile',`P0C.reconcile('${p.id}')`)]});
 return card('Provider callbacks and reconciliation'+' <span class="pill info">Simulated</span>',`<p class="sub">Every payment attempt carries an idempotency key. A repeated callback with the same key is recorded and ignored, so a supplier is never charged twice.</p>`+table(['Transaction','Supplier','Fee','Ledger','Provider events','Reconciliation',''],rows)+`<h4 style="margin:16px 0 8px">Event log</h4>`+table(['Event','Type','Transaction','Idempotency key','At','Result',''],ev.slice(-8).reverse().map(e=>[e.id,E(e.type),E(e.tx),'<code>'+E(e.key)+'</code>',E(e.at),e.dup?pill('Ignored (duplicate)'):pill(e.reconciled?'Reconciled':'Processed'),e.dup||e.type!=='payment.succeeded'?'':btn('Replay callback',`P0C.replay('${e.id}')`)])))};
P0.after('admin:Payments',payRel);

/* ---------- PAY-07: platform fee e-invoices ---------- */
C.einv=id=>{const e=S.einvoices.find(x=>x.id===id);modal(e.id,`<div class="notice"><strong>Simulated e-invoice.</strong> Mirrors the structure of a cleared tax invoice. Not submitted to any tax authority.</div><div class="card" style="margin-top:12px"><div class="row" style="justify-content:space-between"><strong>Forma Marketplace Co.</strong><span class="pill ok">${E(e.status)}</span></div><p class="sub">Bill to ${E(e.supplier)} · issued ${E(e.at)} · ref ${E(e.tx)}</p>${table(['Description','Net','VAT '+S.vat+'%','Total'],[['Quotation submission fee',fv(e.net),fv(e.vat),fv(e.total)]])}<p class="footnote">UUID ${E(e.uuid)}<br>Hash ${E(e.hash)}</p><div style="width:96px;height:96px;background:repeating-conic-gradient(#0b1f3a 0 25%,#fff 0 50%) 0 0/16px 16px;border:6px solid #fff;outline:1px solid #ccc" aria-label="Sample QR code"></div></div>`)};
const einvCard=()=>{const rows=S.einvoices.filter(e=>S.role==='admin'||e.supplier===S.supplierOrg);return card('Platform fee e-invoices'+' <span class="pill info">Simulated</span>',rows.length?table(['Invoice','Supplier','Net','VAT','Total','Status',''],rows.map(e=>[e.id,E(e.supplier),fv(e.net),fv(e.vat),fv(e.total),pill(e.status),btn('View',`P0C.einv('${e.id}')`)])):'<p class="sub">An e-invoice is issued automatically when a submission fee is paid.</p>')};
P0.after('admin:Payments',einvCard);P0.after('supplier:Billing',einvCard);

/* ---------- MSG-01 / MSG-02: messaging tools ---------- */
C.setQ=v=>{S.p0c.q=v;const el=document.getElementById('msgTools');if(el)el.outerHTML=msgCard();const i=document.getElementById('msgq');if(i){i.focus();i.setSelectionRange(v.length,v.length)}};
C.open=i=>{thread=i;S.p0c.msgMeta[i]&&(S.p0c.msgMeta[i].unread=0);save();render()};
const msgCard=()=>{const q=(S.p0c.q||'').toLowerCase(),M=S.p0c.msgMeta;
 const rows=S.messages.map((m,i)=>({m,i,meta:M[i]||(M[i]={scope:'RFQ',unread:0,atts:[]})})).filter(x=>!q||x.m.name.toLowerCase().includes(q)||(x.m.rfq||'').toLowerCase().includes(q)||x.m.msgs.some(g=>g.text.toLowerCase().includes(q)));
 const cur=M[thread]||{atts:[]},unread=Object.values(M).reduce((a,b)=>a+(b.unread||0),0);
 return `<div id="msgTools">`+card('Conversation tools',`<div class="row" style="gap:8px;flex-wrap:wrap"><input id="msgq" type="search" placeholder="Search all conversations" value="${E(S.p0c.q||'')}" oninput="P0C.setQ(this.value)" style="flex:1;min-width:220px" aria-label="Search conversations"><span class="pill info">${unread} unread</span></div>`+table(['Conversation','Scope','Unread','Last message',''],rows.map(({m,i,meta})=>[E(m.name),pill(meta.scope||'RFQ'),meta.unread?'<strong>'+meta.unread+'</strong>':'0',E((m.msgs[m.msgs.length-1]||{}).text||'').slice(0,60),btn('Open',`P0C.open(${i})`)]))+(rows.length?'':'<p class="sub">No conversation matches your search.</p>')+`<div class="row" style="margin-top:12px;gap:8px">${btn('Attach a file to this conversation','P0C.attach()','primary')}${btn('Report abuse','P0C.report()')}</div><h4 style="margin:16px 0 8px">Attachments in the open conversation</h4>`+(cur.atts.length?table(['File','Size','Scan','Added'],cur.atts.map(a=>[E(a.name),E(a.size),pill(a.scan),E(a.at)])):'<p class="sub">No files shared yet.</p>')+`<p class="footnote">Messages stay linked to a record (RFQ, quotation, purchase order or support). Files are scanned before the other side can open them. Simulated scanner.</p>`)+`</div>`};
P0.after('buyer:Messages',msgCard);P0.after('supplier:Messages',msgCard);P0.after('admin:Messages',msgCard);
C.attach=()=>formModal('Attach a file',`P0C.doAttach(event)`,`<label class="field">File<input type="file" name="file" required></label><p class="sub">Allowed: ${E((S.cfg.types||[]).join(', '))}. Maximum ${S.cfg.fileMB} MB.</p>`,'Scan and attach');
C.doAttach=ev=>{ev.preventDefault();const f=ev.target.file.files[0];if(!f)return;const ext=(f.name.split('.').pop()||'').toLowerCase(),mb=f.size/1048576;
 if(!(S.cfg.types||[]).includes(ext)){closeModal();return toast('File type .'+ext+' is not allowed.')}
 if(mb>S.cfg.fileMB){closeModal();return toast('File is larger than '+S.cfg.fileMB+' MB.')}
 const bad=/virus|malware|eicar/i.test(f.name),meta=S.p0c.msgMeta[thread]||(S.p0c.msgMeta[thread]={scope:'RFQ',unread:0,atts:[]});
 meta.atts.push({name:f.name,size:(f.size/1024).toFixed(0)+' KB',scan:bad?'Quarantined':'Clean',at:ts()});
 if(bad){S.p0c.mod.push({id:'MOD-'+(S.p0c.mod.length+1),type:'File quarantine',ref:f.name,reason:'Scanner flagged the file',by:'System scanner',status:'Open',assignee:'',hidden:true,at:ts(),due:addDays(clockDate(),1)+' '+ts().slice(11)})}
 else S.messages[thread].msgs.push({text:'📎 '+f.name,mine:true,att:f.name});
 log(bad?'File quarantined: '+f.name:'File attached: '+f.name);closeModal();render();toast(bad?'File quarantined. Staff were notified and the other side cannot open it.':'File scanned: clean. Attached.')};
C.report=()=>formModal('Report this conversation',`P0C.doReport(event)`,choose('reason','Reason',['Off-platform payment request','Harassment or abuse','Spam or advertising','Sharing personal data','Other'])+area('note','What happened? (optional)'),'Send report');
C.doReport=ev=>{ev.preventDefault();const f=ev.target,m=S.messages[thread];S.p0c.mod.push({id:'MOD-'+(S.p0c.mod.length+1),type:'Message abuse',ref:m.name+(m.rfq?' / '+m.rfq:''),reason:f.reason.value+(f.note.value?': '+f.note.value:''),by:S.role==='supplier'?S.supplierOrg:S.buyerOrg,status:'Open',assignee:'',hidden:false,at:ts(),due:addDays(clockDate(),1)+' '+ts().slice(11)});
 closeModal();mutate('Conversation reported to moderators','Messages')};

/* ---------- NOT-01: delivery channels, grouping, deep-link recheck ---------- */
const cats=[['RFQ',/RFQ|clarif|amend/i,'RFQs'],['Quotation',/quot|offer|bid/i,'My quotations'],['Award & order',/award|PO|order/i,'Purchase orders'],['Payment & invoice',/payment|fee|invoice|receipt/i,'Payments'],['Account & security',/verif|password|sign|2FA|session/i,'Security & privacy']];
const catOf=t=>(cats.find(c=>c[1].test(t))||['General',0,'Overview'])[0];
const pageOf=c=>(cats.find(x=>x[0]===c)||[0,0,'Overview'])[2];
C.deep=c=>{const pg=pageOf(c),allowed=!S.p0c.revoked&&(navs[S.role]||[]).some(n=>n[0]===pg||pg==='Overview');
 if(!allowed){log('Deep link blocked after permission re-check: '+pg);return toast('Access was re-checked when you opened this link and your role cannot open it now.')}
 go(pg)};
C.pref=(k,ch,v)=>{const p=S.p0c.prefs[k]||(S.p0c.prefs[k]={app:true,email:true,sms:false});p[ch]=v;save()};
const notifCard=()=>{const ns=S.notices.slice(0,40),g={};ns.forEach(t=>{(g[catOf(t)]=g[catOf(t)]||[]).push(t)});
 const names=[...cats.map(c=>c[0]),'General'];
 return card('Delivery channels'+' <span class="pill info">Simulated</span>',`<p class="sub">Choose how each kind of event reaches you. Email and SMS are simulated; the outbox below shows what would be sent.</p>`+table(['Event type','In-app','Email','SMS'],names.map(k=>{const p=S.p0c.prefs[k]||{app:true,email:true,sms:false};return [k,...['app','email','sms'].map(ch=>`<input type="checkbox" ${p[ch]?'checked':''} aria-label="${k} ${ch}" onchange="P0C.pref('${k}','${ch}',this.checked)">`)]}))+`<label class="field" style="margin-top:12px"><span><input type="checkbox" ${S.p0c.revoked?'checked':''} onchange="S.p0c.revoked=this.checked;save()"> Demo: pretend my access to linked records was just revoked</span></label>`)
 +card('Grouped notifications',Object.keys(g).length?Object.entries(g).map(([k,v])=>`<div class="listitem"><div style="flex:1"><strong>${k}</strong> <span class="pill">${v.length}</span><br><small>${E(v[0])}${v.length>1?' and '+(v.length-1)+' more':''}</small></div>${btn('Open',`P0C.deep('${k}')`)}</div>`).join(''):'<p class="sub">Nothing to show.</p>')
 +card('Email outbox (simulated)',table(['To','Subject','Sent','Status'],ns.slice(0,6).map((t,i)=>[E(S.role==='supplier'?'sales@nexa-supply.example':S.role==='admin'?'ops@forma.example':'procurement@alnoor.example'),E(t.slice(0,70)),clockDate()+' 0'+(8+i)+':1'+i,pill((S.p0c.prefs[catOf(t)]||{email:true}).email?'Queued':'Skipped by preference')])))};
['buyer','supplier','admin'].forEach(r=>P0.after(r+':Notifications',notifCard));

/* ---------- ADM-01: operations dashboard ---------- */
const sla=m=>{const due=new Date(m.due.replace(' ','T')),now=new Date(clockDate()+'T12:00');return m.status==='Resolved'?'Met':due<now?'Breached':'On track'};
const docsExp=()=>S.companies.filter(c=>hh(c.name)%3===0).map(c=>({org:c.name,doc:'Commercial registration',exp:addDays(clockDate(),5+hh(c.name)%40)})).sort((a,b)=>a.exp.localeCompare(b.exp));
const opsCard=()=>{const stuck=S.ledger.filter(p=>p.status==='Pending'),ex=docsExp().filter(d=>dd(d.exp)<=30),br=S.p0c.mod.filter(m=>sla(m)==='Breached'),tk=S.tickets.filter(t=>t.status==='Open');
 return `<div class="grid stats">${metric('Stuck payments',stuck.length,'Pending over 24 h')}${metric('Documents expiring',ex.length,'Within 30 days')}${metric('SLA breaches',br.length,'Moderation cases')}${metric('Open tickets',tk.length,'Support queue')}</div>`+card('Needs attention today',table(['Area','Item','Detail',''],[...stuck.map(p=>['Payments',p.id,E(p.supplier)+' · '+fv(p.fee),btn('Reconcile',`P0C.reconcile('${p.id}')`)]),...ex.slice(0,4).map(d=>['Documents',E(d.org),d.doc+' expires '+d.exp+' ('+dd(d.exp)+' days)',btn('Open',"go('Verification')")]),...br.map(m=>['Moderation',m.id,E(m.type)+' · due '+E(m.due),btn('Open',"go('Moderation')")])]))};
P0.after('admin:Overview',opsCard);

/* ---------- ADM-03: taxonomy ---------- */
const tlog=(t)=>{S.p0c.taxLog.unshift({t,by:S.p0c.acting,at:ts()});log(t)};
C.taxEdit=id=>{const c=S.taxonomy.find(x=>x.id===id);formModal('Edit category',`P0C.taxSave(event,'${id}')`,textField('en','English name',c.en,'text','required')+textField('ar','Arabic name',c.ar,'text','required dir="rtl"')+textField('al','Aliases (comma separated)',(c.aliases||[]).join(', '),'text'),'Save')};
C.taxSave=(ev,id)=>{ev.preventDefault();const f=ev.target,c=S.taxonomy.find(x=>x.id===id);c.en=f.en.value;c.ar=f.ar.value;c.aliases=f.al.value.split(',').map(s=>s.trim()).filter(Boolean);closeModal();tlog('Category '+id+' updated');mutate('Category saved','Categories & fees')};
C.taxToggle=id=>{const c=S.taxonomy.find(x=>x.id===id);c.active=!c.active;if(!c.parent){S.inactiveCats=S.inactiveCats||[];if(c.active)S.inactiveCats=S.inactiveCats.filter(x=>x!==c.en);else S.inactiveCats.push(c.en)}tlog('Category '+c.en+(c.active?' activated':' deactivated'));render()};
C.taxAdd=()=>formModal('Add subcategory',`P0C.taxNew(event)`,choose('parent','Parent',S.taxonomy.filter(c=>!c.parent).map(c=>c.id+' · '+c.en))+textField('en','English name','','text','required')+textField('ar','Arabic name','','text','required dir="rtl"'),'Add');
C.taxNew=ev=>{ev.preventDefault();const f=ev.target,pid=f.parent.value.split(' · ')[0],n=S.taxonomy.filter(c=>c.parent===pid).length+1;S.taxonomy.push({id:pid+'.'+n,en:f.en.value,ar:f.ar.value,parent:pid,aliases:[],active:true});closeModal();tlog('Subcategory added under '+pid);mutate('Subcategory added','Categories & fees')};
const taxCard=()=>card('Category taxonomy (localized)',table(['Code','English','العربية','Aliases','State',''],S.taxonomy.map(c=>[c.id,(c.parent?'&nbsp;&nbsp;&nbsp;↳ ':'<strong>')+E(c.en)+(c.parent?'':'</strong>'),`<span dir="rtl">${E(c.ar)}</span>`,E((c.aliases||[]).join(', '))||'—',pill(c.active?'Active':'Inactive'),btn('Edit',`P0C.taxEdit('${c.id}')`)+' '+btn(c.active?'Deactivate':'Activate',`P0C.taxToggle('${c.id}')`)]))+`<div style="margin-top:12px">${btn('Add subcategory','P0C.taxAdd()','primary')}</div>`+(S.p0c.taxLog.length?`<h4 style="margin:16px 0 8px">Change history</h4>`+table(['Change','By','At'],S.p0c.taxLog.slice(0,6).map(l=>[E(l.t),E(l.by),E(l.at)])):''));
P0.after('admin:Categories & fees',taxCard);

/* ---------- ADM-04: marketplace supervision ---------- */
C.sup=(id,kind)=>formModal(kind+' '+id,`P0C.doSup(event,'${id}','${kind}')`,`<p class="sub">The owner is notified with your reason. Every action is written to the audit log and can be reversed by an administrator.</p>`+area('why','Reason (required)'),kind);
C.doSup=(ev,id,kind)=>{ev.preventDefault();const r=S.rfqs.find(x=>x.id===id);r.prevStatus=r.status;r.supervision={kind,reason:ev.target.why.value,by:S.p0c.acting,at:ts()};r.status=kind==='Freeze'?'Frozen':'Removed';closeModal();mutate('RFQ '+id+' '+(kind==='Freeze'?'frozen':'removed')+': '+r.supervision.reason,'Marketplace records')};
C.unsup=id=>{const r=S.rfqs.find(x=>x.id===id);r.status=r.prevStatus||'Published';r.supervision=null;mutate('RFQ '+id+' restored','Marketplace records')};
const supCard=()=>card('Marketplace supervision',table(['RFQ','Title','Owner','Status','Supervision',''],S.rfqs.slice(0,14).map(r=>[r.id,E(r.title),E(r.owner||''),pill(r.status),r.supervision?E(r.supervision.kind+': '+r.supervision.reason):'—',r.supervision?btn('Restore',`P0C.unsup('${r.id}')`):(['Published','Open'].includes(r.status)?btn('Freeze',`P0C.sup('${r.id}','Freeze')`)+' '+btn('Remove',`P0C.sup('${r.id}','Remove')`):'')])));
P0.after('admin:Marketplace records',supCard);

/* ---------- ADM-05: versioned configuration ---------- */
const curSnap=()=>({fee:S.fee,vat:S.vat,refundWindow:FEES().refundWindow,quoteValidity:FEES().quoteValidity,sealedMin:FEES().sealedMin});
const diff=(a,b)=>Object.keys(b).filter(k=>a[k]!==b[k]).map(k=>`${k}: ${a[k]} → ${b[k]}`);
C.cfgForm=()=>{const s=curSnap();formModal('Change configuration',`P0C.cfgPrev(event)`,textField('fee','Submission fee (SAR)',s.fee,'number','min="0" required')+textField('vat','VAT %',s.vat,'number','min="0" max="100" required')+textField('refundWindow','Refund window (days)',s.refundWindow,'number','min="0" required')+textField('quoteValidity','Default quote validity (days)',s.quoteValidity,'number','min="1" required')+textField('note','Reason for change','','text','required'),'Preview changes')};
C.cfgPrev=ev=>{ev.preventDefault();const f=ev.target,n={fee:+f.fee.value,vat:+f.vat.value,refundWindow:+f.refundWindow.value,quoteValidity:+f.quoteValidity.value,sealedMin:curSnap().sealedMin},d=diff(curSnap(),n);C._n=n;C._note=f.note.value;closeModal();
 modal('Review before publishing',d.length?`<p>These settings will change:</p><ul>${d.map(x=>'<li>'+E(x)+'</li>').join('')}</ul><div class="modalfoot">${btn('Publish as version '+(S.p0c.cfgV.length+1),'P0C.cfgPub()','primary')}</div>`:'<p>Nothing changed.</p>')};
C.apply=n=>{S.fee=n.fee;S.vat=n.vat;Object.assign(FEES(),{submission:n.fee,vat:n.vat,refundWindow:n.refundWindow,quoteValidity:n.quoteValidity,sealedMin:n.sealedMin})};
C.cfgPub=()=>{C.apply(C._n);S.p0c.cfgV.push({v:S.p0c.cfgV.length+1,at:ts(),by:S.p0c.acting,note:C._note,snap:C._n});closeModal();mutate('Configuration version '+S.p0c.cfgV.length+' published',page)};
C.rollback=v=>{const x=S.p0c.cfgV.find(y=>y.v===v);C.apply(x.snap);S.p0c.cfgV.push({v:S.p0c.cfgV.length+1,at:ts(),by:S.p0c.acting,note:'Rollback to version '+v,snap:{...x.snap}});mutate('Rolled back to version '+v,page)};
const cfgCard=()=>{const vs=[...S.p0c.cfgV].reverse();return card('Configuration versions',`<p class="sub">Changes are previewed before they go live. Any earlier version can be restored; a restore creates a new version so the history stays complete.</p>`+table(['Version','When','By','Note','Settings',''],vs.map((x,i)=>[(i===0?'<strong>v'+x.v+' · live</strong>':'v'+x.v),E(x.at),E(x.by),E(x.note),Object.entries(x.snap).map(([k,v])=>k+' '+v).join(' · '),i===0?'':btn('Roll back',`P0C.rollback(${x.v})`)]))+`<div style="margin-top:12px">${btn('Change configuration','P0C.cfgForm()','primary')}</div>`)};
P0.after('admin:Fees & policies',cfgCard);

/* ---------- ADM-07: reports ---------- */
C.rep=(k,v)=>{S.p0c.rep[k]=v;render()};
C.exportRep=()=>{const me=S.staff.find(s=>s.name===S.p0c.acting);if(!me||!['Super admin','Finance'].includes(me.role)){log('Report export denied for '+S.p0c.acting);return toast('Export needs the Finance or Super admin role. Your role is '+(me?me.role:'unknown')+'.')}
 const r=repRows();const csv=[r.h.join(','),...r.rows.map(x=>x.join(','))].join('\n');log('Report exported by '+me.name+' ('+S.p0c.rep.type+', '+S.p0c.rep.from+' to '+S.p0c.rep.to+')');modal('Export preview',`<p class="sub">Downloads are disabled in this preview, so the file content is shown here. Watermarked for ${E(me.name)}.</p><pre style="white-space:pre-wrap;background:#f6f8fb;padding:12px;border-radius:8px">${E(csv)}\n# exported by ${E(me.name)} · timezone ${E(S.p0c.rep.tz)}</pre>`)};
function repRows(){const r=S.p0c.rep,inR=d=>{d=String(d||'').slice(0,10);return d>=r.from&&d<=r.to};
 if(r.type==='Orders')return{h:['PO','Supplier','Amount','Status','Date'],rows:S.orders.filter(o=>inR(o.date)).map(o=>[o.id,o.supplier,o.amount,o.status,o.date])};
 if(r.type==='Fee payments')return{h:['Transaction','Supplier','Fee','Status','Date'],rows:S.ledger.filter(p=>inR(p.date)).map(p=>[p.id,p.supplier,p.fee,p.status,p.date])};
 return{h:['Case','Type','Status','Assignee','Opened'],rows:S.p0c.mod.filter(m=>inR(m.at)).map(m=>[m.id,m.type,m.status,m.assignee||'-',m.at.slice(0,10)])}}
const repCard=()=>{const r=S.p0c.rep,d=repRows(),tzo=r.tz==='UTC'?'UTC':'UTC+3';
 return card('Report builder',`<div class="row" style="gap:8px;flex-wrap:wrap;align-items:end"><label class="field">Report<select onchange="P0C.rep('type',this.value)">${['Orders','Fee payments','Moderation'].map(x=>`<option ${x===r.type?'selected':''}>${x}</option>`).join('')}</select></label><label class="field">From<input type="date" value="${r.from}" onchange="P0C.rep('from',this.value)"></label><label class="field">To<input type="date" value="${r.to}" onchange="P0C.rep('to',this.value)"></label><label class="field">Time zone<select onchange="P0C.rep('tz',this.value)">${['Asia/Riyadh','UTC'].map(x=>`<option ${x===r.tz?'selected':''}>${x}</option>`).join('')}</select></label><label class="field">Acting as<select onchange="S.p0c.acting=this.value;save();render()">${S.staff.map(s=>`<option ${s.name===S.p0c.acting?'selected':''}>${E(s.name)}</option>`).join('')}</select></label></div><p class="sub">${d.rows.length} rows between ${r.from} and ${r.to} (${tzo}). Export is limited to Finance and Super admin roles.</p>`+table(d.h,d.rows.slice(0,10).map(x=>x.map(E)))+`<div style="margin-top:12px">${btn('Export report','P0C.exportRep()','primary')}</div>`)};
P0.after('admin:Reports',repCard);

/* ---------- ADM-08: moderation queue with assignment and SLA ---------- */
C.assign=(id,who)=>{const m=S.p0c.mod.find(x=>x.id===id);m.assignee=who;if(who&&m.status==='Open')m.status='In review';log(id+' assigned to '+(who||'nobody'));save();render()};
C.hide=id=>{const m=S.p0c.mod.find(x=>x.id===id);m.hidden=!m.hidden;log(id+(m.hidden?' content hidden':' content restored'));save();render()};
C.resolve=id=>{const m=S.p0c.mod.find(x=>x.id===id);m.status='Resolved';log(id+' resolved');save();render()};
const modCard=()=>card('Moderation and support queue',`<p class="sub">Reports from messages, listings and ratings. Each case has a 24-hour response target.</p>`+table(['Case','Type','Subject','Reason','Assignee','SLA','Content',''],S.p0c.mod.map(m=>[m.id,E(m.type),E(m.ref),E(m.reason),`<select aria-label="Assign ${m.id}" onchange="P0C.assign('${m.id}',this.value)"><option value="">Unassigned</option>${S.staff.filter(s=>/Support|Super/.test(s.role)).map(s=>`<option ${s.name===m.assignee?'selected':''}>${E(s.name)}</option>`).join('')}</select>`,pill(sla(m))+'<small>due '+E(m.due)+'</small>',pill(m.hidden?'Hidden':'Visible')+' '+btn(m.hidden?'Restore':'Hide',`P0C.hide('${m.id}')`),m.status==='Resolved'?pill('Resolved'):btn('Resolve',`P0C.resolve('${m.id}')`)])));
P0.after('admin:Moderation',modCard);P0.after('admin:Disputes & support',modCard);
}catch(e){console.error('P0C failed',e)}
})();
