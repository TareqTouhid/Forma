/* Forma P0 pack B: RFQ builder, discovery, clarifications, quote form, amendments, evaluation notes.
   Everything is simulated in the browser. All names and figures are fictional. */
(function(){
try{
if(typeof S==='undefined'||!window.P0||window.P0B)return;
const B=window.P0B={};
const E=P0.E,T=P0.T,sim=P0.sim;
const dd=d=>Math.round((new Date(d)-new Date(clockDate()))/864e5);
const hh=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h};
const fmtT=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
function ens(){
 if(!S.p0b)S.p0b={rfqDraft:null,views:{},seenViews:{},clar:[],noBids:[],notes:{},notices:[],seeded:0,compOnly:false};
 const b=S.p0b;
 if(!b.seeded){b.seeded=1;
  const r45=S.rfqs.find(r=>r.id==='RFQ-0045');
  if(r45&&r45.revision===1){r45.history=r45.history||[];r45.history.push({revision:1,reason:'Added a requirement for dual power supplies and moved the closing date by 3 days.',date:'2027-01-18',previous:{deadline:'2027-01-25',description:r45.description}});r45.revision=2;r45.deadline='2027-01-28';
   [['Atlas Technology',true],['Khobar Digital Hub',false],['Nexa Supply Co.',false]].forEach(([s,a])=>b.notices.push({id:'AMD-'+(b.notices.length+1),rfq:'RFQ-0045',rev:2,supplier:s,at:'2027-01-18 09:12',summary:'Closing date moved to 2027-01-28. Dual power supplies now required.',ack:a,ackAt:a?'2027-01-18 11:40':''}))}
  b.clar.push({id:'CL-1',rfq:'RFQ-0045',line:1,lineName:(S.rfqs.find(r=>r.id==='RFQ-0045')?.items[0]?.name)||'Line 1',supplier:'Atlas Technology',q:'Is a 3-year on-site warranty acceptable instead of 5 years?',a:'Yes, 3 years on-site is acceptable if parts are covered.',broadcast:true,status:'Answered',at:'2027-01-17 10:05',ansAt:'2027-01-17 15:30'});
  b.clar.push({id:'CL-2',rfq:'RFQ-0047',line:0,lineName:'General',supplier:'Nexa Supply Co.',q:'Can delivery to Jubail be split across two dates?',a:'',broadcast:false,status:'Open',at:'2027-01-19 08:41',ansAt:''});
  b.clar.push({id:'CL-3',rfq:'RFQ-0043',line:2,lineName:(S.rfqs.find(r=>r.id==='RFQ-0043')?.items[1]?.name)||'Line 2',supplier:'Gulf Pioneer Industrial',q:'Do you require EN 397 certification or is ANSI acceptable?',a:'EN 397 is required. ANSI alone is not accepted.',broadcast:true,status:'Answered',at:'2027-01-16 13:20',ansAt:'2027-01-16 16:02'});
  b.noBids.push({rfq:'RFQ-0048',supplier:'Hijaz Logistics',reason:'Cannot meet the delivery window',note:'Fleet fully booked until March.',date:'2027-01-15'});
  S.rfqs.forEach(r=>{if(b.views[r.id]==null)b.views[r.id]=12+hh(r.id)%90});
  save();
 }
 return b;
}
B.ens=ens;ens();
const _r0=render;render=function(){try{ens()}catch(e){console.error(e)}return _r0()};

/* ---------------- RFQ builder (RFQ-01, 02, 03) ---------------- */
const lineX=l=>`<input aria-label="SKU or part number" name="sku" placeholder="SKU / part no." value="${E(l.sku||'')}" style="width:120px"><input aria-label="Specification" name="spec" placeholder="Specification" value="${E(l.spec||'')}" style="flex:2;min-width:140px"><input aria-label="Needed by" name="ldate" type="date" value="${E(l.ldate||'')}" style="width:140px"><span class="row" style="gap:2px"><button type="button" class="btn icon" aria-label="Duplicate line" title="Duplicate line" onclick="P0B.lineOp(this,'dup')">⧉</button><button type="button" class="btn icon" aria-label="Move up" title="Move up" onclick="P0B.lineOp(this,'up')">↑</button><button type="button" class="btn icon" aria-label="Move down" title="Move down" onclick="P0B.lineOp(this,'down')">↓</button></span>`;
const _lh=lineHTML;
lineHTML=function(l){l=l||{name:'',qty:1,unit:'unit'};const h=_lh(l);const i=h.lastIndexOf('<button type="button" class="btn icon" aria-label="Remove item"');return h.slice(0,i)+lineX(l)+h.slice(i)};
B.lineOp=(btn,op)=>{const row=btn.closest('.lineitem'),host=row.parentElement;
 if(op==='dup'){const c=row.cloneNode(true);c.querySelectorAll('input').forEach((x,i)=>{x.value=row.querySelectorAll('input')[i].value});row.after(c);B.snap&&B.snap()}
 if(op==='up'&&row.previousElementSibling)host.insertBefore(row,row.previousElementSibling);
 if(op==='down'&&row.nextElementSibling)row.nextElementSibling.after(row);
 B.snap&&B.snap()};
const lineVals=form=>{const f=new FormData(form),n=f.getAll('item').length,g=k=>f.getAll(k);return Array.from({length:n},(_,i)=>({name:g('item')[i],qty:Number(g('qty')[i]),unit:g('unit')[i],sku:(g('sku')[i]||'').trim(),spec:(g('spec')[i]||'').trim(),ldate:g('ldate')[i]||''}))};
const fileList=(files)=>[...files].map(f=>{const ext=(f.name.split('.').pop()||'').toLowerCase(),ok=['pdf','jpg','jpeg','png','docx','xlsx','csv'].includes(ext)&&f.size<=20*1048576;return `<li>${ok?'📎':'⚠️'} ${E(f.name)} <small>${(f.size/1024).toFixed(0)} KB${ok?'':' · not accepted (PDF, image, DOCX, XLSX or CSV up to 20 MB)'}</small></li>`}).join('');
const _rf=rfqForm;
rfqForm=function(id){
 _rf(id);
 const form=document.getElementById('rfqForm');if(!form)return;
 const r=id?getRFQ(id):null;
 form.querySelector('.modalfoot').insertAdjacentHTML('beforebegin',`<div class="divider"></div><h3>Schedule and contact</h3><div class="formgrid">${textField('startDate','Publication date',r?.startDate||clockDate(),'date')}${textField('grace','Grace period after closing (hours)',r?.grace??0,'number','min="0" max="72"')}${choose('contactPolicy','Contact policy',['Messages through Forma only','Direct contact allowed after award'],r?.contactPolicy)}</div><ul id="rfqFiles" class="sub" style="margin:8px 0 0 18px">${(r?.attachments||[]).map(a=>`<li>📎 ${E(a.name)}</li>`).join('')}</ul><div id="rfqPreview"></div><p id="autosaveNote" class="sub" role="status" aria-live="polite"></p>`);
 const fin=form.querySelector('input[name=files]');if(fin)fin.addEventListener('change',()=>{document.getElementById('rfqFiles').innerHTML=fileList(fin.files)});
 form.querySelector('.modalfoot').insertAdjacentHTML('afterbegin','<button type="button" class="btn" onclick="P0B.preview()">Preview as supplier</button>');
 form.querySelector('.sectionhead')?.insertAdjacentHTML('afterend','<p class="sub">Each line can carry a SKU, a specification and its own needed-by date. Use the arrows to reorder and ⧉ to duplicate.</p>');
 if(!id){const d=S.p0b.rfqDraft;if(d&&d.f&&d.f.title&&d.f.title[0]!==undefined){
   const g=k=>d.f[k]||[];const host=document.getElementById('lineItems');
   if(g('item').length)host.innerHTML=g('item').map((n,i)=>lineHTML({name:n,qty:g('qty')[i],unit:g('unit')[i],sku:g('sku')[i],spec:g('spec')[i],ldate:g('ldate')[i]})).join('');
   Object.keys(d.f).forEach(k=>{if(['item','qty','unit','sku','spec','ldate','mode','files'].includes(k))return;const el=form.elements[k];if(el&&!(el instanceof RadioNodeList))el.value=d.f[k][0]});
   form.insertAdjacentHTML('afterbegin',`<div class="notice" id="draftBanner" role="status"><strong>Recovered an unsaved draft</strong> from ${E(new Date(d.at).toLocaleString('en-GB'))}. <button type="button" class="btn" onclick="P0B.discardDraft()">Discard draft</button></div>`);
 }}
 let tm;B.snap=()=>{const f=new FormData(form),o={};for(const [k,v] of f.entries()){if(v instanceof File)continue;(o[k]=o[k]||[]).push(v)}S.p0b.rfqDraft=id?S.p0b.rfqDraft:{at:Date.now(),f:o};if(!id)save();const n=document.getElementById('autosaveNote');if(n&&!id)n.textContent='Draft autosaved at '+fmtT(Date.now())+'. You can close this window and continue later.'};
 form.addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(B.snap,350)});
};
B.discardDraft=()=>{S.p0b.rfqDraft=null;save();closeModal();rfqForm()};
B.preview=()=>{const form=document.getElementById('rfqForm');if(!form)return;const f=new FormData(form),L=lineVals(form),el=document.getElementById('rfqPreview');
 el.innerHTML=`<div class="card" style="margin-top:12px;border:1px dashed var(--brand)"><div class="sectionhead"><h2>Supplier preview</h2><span class="pill info">Not published</span></div><p><strong>${E(f.get('title')||'(no title)')}</strong></p><p class="sub">${E(f.get('category'))} · ${E(f.get('city'))} · closes ${E(f.get('deadline'))}${+f.get('grace')?` (+${+f.get('grace')} h grace)`:''} · opens ${E(f.get('startDate'))}</p><p>${E(f.get('description')||'')}</p>${table(['#','Item','Qty','Unit','SKU','Specification','Needed by'],L.map((l,i)=>[i+1,E(l.name),l.qty,E(l.unit),E(l.sku||'-'),E(l.spec||'-'),E(l.ldate||f.get('deliveryDate')||'-')]))}<p class="sub">Terms: ${E(f.get('terms'))} · ${E(f.get('partial')==='yes'?'Partial offers allowed':'Full award only')} · ${E(f.get('contactPolicy'))}. Budget is never shown to suppliers.</p></div>`;
 el.scrollIntoView({block:'nearest',behavior:'smooth'})};

/* CSV import with row-level errors and an in-page template (RFQ-03) */
B.template='name,quantity,unit,sku,specification\nSafety helmet,120,pcs,HLM-200,"EN 397, white"\nFirst-aid kit,40,box,FAK-12,"12-person, wall mount"';
importRFQ=async function(input){const f=input.files[0];if(!f)return;const rows=(await f.text()).trim().split(/\r?\n/).slice(1);const ok=[],bad=[];
 rows.forEach((ln,i)=>{const c=ln.match(/("([^"]|"")*"|[^,]*)(,|$)/g)?.map(x=>x.replace(/,$/,'').replace(/^"|"$/g,'').replace(/""/g,'"').trim())||[];const e=[];if(!c[0])e.push('item name is missing');if(!(Number(c[1])>0&&Number.isInteger(Number(c[1]))))e.push('quantity must be a whole number above 0');if(!c[2])e.push('unit is missing');if(e.length)bad.push([i+2,E(ln.slice(0,60)),e.join('; ')]);else ok.push({name:c[0],qty:Number(c[1]),unit:c[2],sku:c[3]||'',spec:c[4]||''})});
 if(ok.length)$('#lineItems').innerHTML=ok.map(x=>lineHTML(x)).join('');
 const host=document.getElementById('rfqPreview');if(host)host.innerHTML=`<div class="card" style="margin-top:12px"><div class="sectionhead"><h2>CSV import result</h2></div><p><strong>${ok.length}</strong> lines imported, <strong>${bad.length}</strong> rows need fixing.</p>${bad.length?table(['Row','Content','Problem'],bad):''}<details><summary>Expected columns</summary><pre style="white-space:pre-wrap">${E(B.template)}</pre><p class="sub">Downloads are disabled in this viewer, so the template is shown here. Copy it into a file.</p></details></div>`;
 toast(ok.length+' lines imported'+(bad.length?', '+bad.length+' rows rejected':'')+'.');B.snap&&B.snap()};
const _srf=saveRFQ;
saveRFQ=function(e,id){const form=e.target,f=new FormData(form);const L=lineVals(form),extra={startDate:f.get('startDate'),grace:Number(f.get('grace')||0),contactPolicy:f.get('contactPolicy')};
 const startOk=!extra.startDate||extra.startDate<=f.get('deadline');
 if(!startOk){e.preventDefault();return toast('Publication date must be on or before the closing date.')}
 if(L.some(l=>l.ldate&&l.ldate>f.get('deadline')&&false))return;
 const before=S.rfqs.length;_srf(e,id);
 const r=id?getRFQ(id):S.rfqs[0];
 if(r&&r.title===f.get('title')&&(id||S.rfqs.length>before)){Object.assign(r,extra);r.items.forEach((it,i)=>{if(L[i]){it.sku=L[i].sku;it.spec=L[i].spec;it.ldate=L[i].ldate}});S.p0b.rfqDraft=null;S.p0b.views[r.id]=S.p0b.views[r.id]||0;save()}
};

/* ---------------- discovery (DISC-01, 02, 03) ---------------- */
const DS=()=>P0.tmp.disc=P0.tmp.disc||{q:'',cat:'All',city:'All',ver:'All',within:'All',sort:'closing',pg:1};
const PER=8;
B.block=r=>{if(!r)return 'This RFQ was not found.';if(S.role==='public')return 'Register or sign in as a verified supplier to quote.';if(r.status!=='Open')return 'This RFQ is '+r.status.toLowerCase()+' and no longer accepts new quotations.';if(r.deadline<clockDate())return 'The closing date has passed.';
 const c=S.companies.find(c=>c.name===S.supplierOrg);if(!c||c.status!=='Approved')return 'Your company is '+(c?c.status.toLowerCase():'not registered')+'. Only approved suppliers can quote.';
 if(r.visibility==='Invited suppliers only'&&!(r.invites||[]).includes(S.supplierOrg))return 'This RFQ is for invited suppliers only.';return ''};
const discFiltered=()=>{const d=DS();if(query&&!d.q){d.q=query;query=''}
 let rs=S.rfqs.filter(r=>r.status==='Open'&&(!r.visibility||r.visibility==='Public'||(S.role==='supplier'&&(r.invites||[]).includes(S.supplierOrg))));
 const q=(d.q||'').toLowerCase();if(q)rs=rs.filter(r=>(r.title+' '+r.id+' '+r.category+' '+r.city+' '+r.description).toLowerCase().includes(q));
 if(d.cat!=='All')rs=rs.filter(r=>r.category===d.cat);if(d.city!=='All')rs=rs.filter(r=>r.city===d.city);
 if(d.ver==='Verified buyers')rs=rs.filter(r=>S.companies.some(c=>c.name===r.owner&&c.status==='Approved'));
 if(d.within!=='All')rs=rs.filter(r=>dd(r.deadline)<=Number(d.within)&&dd(r.deadline)>=0);
 const so={closing:(a,b)=>a.deadline.localeCompare(b.deadline),newest:(a,b)=>b.id.localeCompare(a.id),items:(a,b)=>b.items.length-a.items.length,views:(a,b)=>(S.p0b.views[b.id]||0)-(S.p0b.views[a.id]||0)};
 return rs.sort(so[d.sort]||so.closing)};
const countdown=r=>{const n=dd(r.deadline);return n<0?'Closed':n===0?'Closes today':n+(n===1?' day':' days')+' left'};
const discTable=()=>{const d=DS(),all=discFiltered(),pages=Math.max(1,Math.ceil(all.length/PER));d.pg=Math.min(d.pg,pages);const rs=all.slice((d.pg-1)*PER,d.pg*PER);const sup=S.role==='supplier';
 return `<p class="sub" role="status" id="discCount">${all.length} open ${all.length===1?'opportunity':'opportunities'}${d.q?' matching "'+E(d.q)+'"':''}. Page ${d.pg} of ${pages}.</p>`+table(['Requirement','Category','Location','Buyer','Items','Closing','Views',''],rs.map(r=>{const n=dd(r.deadline),why=sup?B.block(r):'';return [`<strong>${E(r.title)}</strong><small>${r.id}${r.visibility==='Invited suppliers only'?' · Invitation only':''}</small>`,E(r.category),E(r.city),(S.companies.some(c=>c.name===r.owner&&c.status==='Approved')?'✔ ':'')+E(r.owner||'Buyer'),r.items.length,`${E(r.deadline)}<small>${n<=2?'<span style="color:var(--bad)">'+countdown(r)+'</span>':countdown(r)}</small>`,S.p0b.views[r.id]||0,`<div class="row" style="flex-wrap:wrap;gap:6px">${btn('View',`rfqDetail('${r.id}')`)}${sup?btn(S.saved.includes(r.id)?'Saved':'Save',`toggleSaved('${r.id}')`):''}${sup?(why?`<span class="sub" title="${E(why)}">Can't quote</span>`:btn('Quote',`quoteForm('${r.id}')`,'primary')):''}</div>`]}))
 +`<div class="row" style="justify-content:center;gap:8px;margin-top:12px"><button class="btn" ${d.pg<=1?'disabled':''} onclick="P0B.pg(-1)">Previous</button>${Array.from({length:pages},(_,i)=>`<button class="btn ${i+1===d.pg?'primary':''}" aria-label="Page ${i+1}" onclick="P0B.pg(0,${i+1})">${i+1}</button>`).join('')}<button class="btn" ${d.pg>=pages?'disabled':''} onclick="P0B.pg(1)">Next</button></div>`};
B.pg=(dl,to)=>{const d=DS();d.pg=to||d.pg+dl;B.refresh()};
B.set=(k,v)=>{const d=DS();d[k]=v;d.pg=1;B.refresh()};
B.refresh=()=>{const el=document.getElementById('discResults');if(el)el.innerHTML=discTable()};
B.clearF=()=>{P0.tmp.disc=null;render()};
const discPage=()=>{const d=DS(),cities=[...new Set(S.rfqs.map(r=>r.city))].sort();const tbl=discTable();
 return head(S.role==='public'?'Marketplace':'Opportunities','Search open RFQs, filter by category, city and closing date, and see what you can quote on.',S.role==='supplier'?btn('Saved searches',"go('Saved searches')"):btn('Register as a supplier',"go('Registration')",'primary'),S.role==='public'?'PUBLIC / MARKETPLACE':'SUPPLIER / OPPORTUNITIES')
 +card('Find opportunities',`<div class="toolbar" style="flex-wrap:wrap;gap:8px"><input aria-label="Search" placeholder="Search title, reference, category…" value="${E(d.q)}" oninput="P0B.set('q',this.value)" style="min-width:220px"><select aria-label="Category" onchange="P0B.set('cat',this.value)">${['All',...S.categories].map(x=>`<option ${x===d.cat?'selected':''}>${E(x)}</option>`).join('')}</select><select aria-label="City" onchange="P0B.set('city',this.value)">${['All',...cities].map(x=>`<option ${x===d.city?'selected':''}>${E(x)}</option>`).join('')}</select><select aria-label="Buyer verification" onchange="P0B.set('ver',this.value)">${['All','Verified buyers'].map(x=>`<option ${x===d.ver?'selected':''}>${x}</option>`).join('')}</select><select aria-label="Closing within" onchange="P0B.set('within',this.value)">${[['All','Any closing date'],['7','Closes within 7 days'],['14','Within 14 days'],['30','Within 30 days']].map(([v,l])=>`<option value="${v}" ${v===d.within?'selected':''}>${l}</option>`).join('')}</select><select aria-label="Sort" onchange="P0B.set('sort',this.value)">${[['closing','Closing soonest'],['newest','Newest'],['items','Most line items'],['views','Most viewed']].map(([v,l])=>`<option value="${v}" ${v===d.sort?'selected':''}>${l}</option>`).join('')}</select><button class="btn" onclick="P0B.clearF()">Clear filters</button></div><div id="discResults">${tbl}</div>`);
};
P0.page('Opportunities',['supplier'],discPage);
P0.page('Marketplace',['public'],discPage);

/* RFQ detail: tiers, eligibility message, views, extra fields, clarifications (DISC-02/03/05) */
const _det=rfqDetail;
rfqDetail=function(id){
 const r=getRFQ(id);
 if(r&&(S.role==='supplier'||S.role==='public')&&!S.p0b.seenViews[id]){S.p0b.seenViews[id]=1;S.p0b.views[id]=(S.p0b.views[id]||0)+1;save()}
 _det(id);const box=$('.modalbody');if(!box||!r)return;
 let top='';
 if(S.role==='public')top=`<div class="notice"><strong>Public preview.</strong> Line specifications, attachments and quoting are shown to verified suppliers only. ${btn('Register','closeModal();go(\'Registration\')','primary')}</div>`;
 else if(S.role==='supplier'){const why=B.block(r);if(why)top=`<div class="notice" role="alert" style="border-color:var(--bad)"><strong>You can't quote on this RFQ.</strong> ${E(why)}</div>`}
 box.insertAdjacentHTML('afterbegin',top);
 if(S.role==='public')box.querySelectorAll('.footnote').forEach(x=>{if(/Attachments/.test(x.textContent))x.remove()});
 const full=S.role!=='public';
 box.insertAdjacentHTML('beforeend',`<div class="divider"></div><div class="detailrow"><div><small>Opens</small><strong>${E(r.startDate||r.created||'-')}</strong></div><div><small>Grace period</small><strong>${r.grace?r.grace+' h':'None'}</strong></div><div><small>Views</small><strong>${S.p0b.views[id]||0}</strong></div><div><small>Closing</small><strong>${E(countdown(r))}</strong></div></div><p class="footnote">Contact policy: ${E(r.contactPolicy||'Messages through Forma only')}.${S.role==='buyer'?' No-bid responses: '+S.p0b.noBids.filter(n=>n.rfq===id).length+'.':''}</p>`
  +(full&&r.items.some(i=>i.sku||i.spec||i.ldate)?table(['Item','SKU','Specification','Needed by'],r.items.map(i=>[E(i.name),E(i.sku||'-'),E(i.spec||'-'),E(i.ldate||r.deliveryDate||'-')])):'')
  +(full?B.clarHTML(r):''));
};
B.clarHTML=r=>{const mine=S.role==='supplier',buy=S.role==='buyer'||S.role==='admin';
 const list=S.p0b.clar.filter(c=>c.rfq===r.id&&(buy||c.broadcast||(mine&&c.supplier===S.supplierOrg)));
 const rows=list.map(c=>`<div class="listitem" style="align-items:flex-start"><div style="flex:1"><small>${E(c.lineName)} · ${E(buy||c.supplier===S.supplierOrg?c.supplier:'A bidder')} · ${E(c.at)}</small><p><strong>Q:</strong> ${E(c.q)}</p>${c.a?`<p><strong>A:</strong> ${E(c.a)} ${c.broadcast?'<span class="pill info">Sent to all bidders</span>':'<span class="pill">Private reply</span>'}</p>`:'<p class="sub">Awaiting buyer response.</p>'}</div>${S.role==='buyer'&&!c.a?btn('Answer',`P0B.answerForm('${c.id}')`,'primary'):''}</div>`).join('');
 return `<div class="divider"></div><div class="sectionhead"><h3>Clarifications</h3>${mine&&r.status==='Open'?btn('Ask a question',`clarify('${r.id}')`):''}</div>${rows||'<p class="sub">No questions yet.</p>'}`};
clarify=function(id){const r=getRFQ(id);formModal('Ask the buyer a question',`P0B.ask(event,'${id}')`,`<label class="field">About<select name="line"><option value="0">General question</option>${r.items.map((l,i)=>`<option value="${i+1}">Line ${i+1}: ${E(l.name)}</option>`).join('')}</select></label>`+area('q','Your question')+'<p class="sub">The buyer may share the answer with all bidders. Your company name is not shown to other suppliers.</p>','Send question')};
B.ask=(e,id)=>{const f=fd(e),r=getRFQ(id),n=Number(f.line);const c={id:'CL-'+(S.p0b.clar.length+1),rfq:id,line:n,lineName:n?r.items[n-1].name:'General',supplier:S.supplierOrg,q:f.q,a:'',broadcast:false,status:'Open',at:new Date().toISOString().slice(0,16).replace('T',' '),ansAt:''};S.p0b.clar.push(c);
 S.negotiations.push({id:id2('NEG'),rfq:id,supplier:S.supplierOrg,subject:'Clarification',text:(n?'['+c.lineName+'] ':'')+f.q,status:'Open',date:now(),clar:c.id});mutate('Question sent to the buyer','Negotiations')};
B.answerForm=cid=>{const c=S.p0b.clar.find(x=>x.id===cid);formModal('Answer clarification',`P0B.answer(event,'${cid}')`,`<p><strong>${E(c.lineName)}</strong>: ${E(c.q)}</p>`+area('a','Answer')+`<label class="field"><span><input type="checkbox" name="broadcast" checked> Share the question and answer with every supplier on this RFQ</span></label>`,'Send answer')};
B.answer=(e,cid)=>{e.preventDefault();const f=new FormData(e.target),c=S.p0b.clar.find(x=>x.id===cid);c.a=f.get('a');c.broadcast=!!f.get('broadcast');c.status='Answered';c.ansAt=new Date().toISOString().slice(0,16).replace('T',' ');const n=S.negotiations.find(x=>x.clar===cid);if(n){n.response=c.a;n.status='Answered'}
 log('Clarification '+cid+' answered'+(c.broadcast?' and broadcast':''));save();closeModal();rfqDetail(c.rfq);toast(c.broadcast?'Answer sent to all bidders.':'Answer sent to the supplier.')};

/* ---------------- quote form (QUO-01, 02, 05) ---------------- */
const _qf=quoteForm;
quoteForm=function(id,oid=''){
 _qf(id,oid);const form=document.querySelector('#overlay form');if(!form||!form.querySelector('[name=warranty]'))return;
 const r=getRFQ(id),o=S.offers.find(x=>x.id===oid)||S.offers.find(x=>x.rfq===id&&x.supplier===S.supplierOrg&&!['Withdrawn','Rejected'].includes(x.status));
 form.querySelector('[name=warranty]').closest('.formgrid').insertAdjacentHTML('beforeend',choose('taxClass','Tax class',['Standard rate (15% VAT)','Zero-rated','Exempt'],o?.taxClass)+`<label class="field wide">Notes to buyer<textarea name="notes" maxlength="500" placeholder="Assumptions, alternatives offered, delivery conditions">${E(o?.notes||'')}</textarea></label>`);
 const row=form.querySelector('.row');row&&row.insertAdjacentHTML('afterbegin',`<button type="button" class="btn" onclick="P0B.noBid('${id}')">Decline to bid</button>`);
 form.insertAdjacentHTML('afterbegin',`<div id="qWarn" role="alert"></div>`);
 const rev=(o&&(o.rfqRevision||1)<r.revision)?`<div class="notice" style="border-color:var(--bad)"><strong>This RFQ was amended.</strong> Revision ${r.revision} changed: ${E((r.history[r.history.length-1]||{}).reason||'')} Review the changes and confirm below before you submit.</div>`:'';
 form.querySelector('.notice').insertAdjacentHTML('afterend',rev);
};
B.qWarn=(r,f)=>{const w=[],lead=Number(f.get('days')),need=r.deliveryDate?dd(r.deliveryDate):null;
 if(need!=null&&lead>need)w.push(`Lead time of ${lead} days is later than the required delivery date (${r.deliveryDate}).`);
 if(f.get('validUntil')<r.deadline)w.push('Your offer expires before the RFQ closing date, so the buyer may not be able to accept it.');
 if(!f.get('warranty')||/not specified/i.test(f.get('warranty')))w.push('No warranty is stated. Buyers often filter these offers out.');
 const q=f.getAll('q').map(Number);if(r.partial&&q.some((x,i)=>x>0&&x<r.items[i].qty))w.push('You are offering less than the requested quantity on at least one line.');
 const gv=f.getAll('q').reduce((s,x,i)=>s+Number(x)*Number(f.getAll('p')[i]),0);if(Number(f.get('discount'))>gv*.3)w.push('Discount is more than 30% of goods value. Check the figure.');
 return w};
const _sq=submitQuote;
submitQuote=function(e,id,oid){const form=e.target,r=getRFQ(id),sub=e.submitter;
 if(r&&sub&&sub.value!=='Draft'&&!form.dataset.warned){const w=B.qWarn(r,new FormData(form));if(w.length){e.preventDefault();B.sub=sub;document.getElementById('qWarn').innerHTML=`<div class="notice" style="border-color:var(--warn)"><strong>Please check before submitting</strong><ul>${w.map(x=>'<li>'+E(x)+'</li>').join('')}</ul><button type="button" class="btn gold" onclick="P0B.confirmQ()">Submit anyway</button></div>`;document.getElementById('qWarn').scrollIntoView({block:'nearest'});return}}
 const tc=form.querySelector('[name=taxClass]')?.value,notes=form.querySelector('[name=notes]')?.value;
 const had=S.offers.length,old=S.offers.find(x=>x.id===oid),v0=old?.version;
 _sq(e,id,oid);
 const o=old||S.offers[S.offers.length-1];
 if(o&&o.supplier===S.supplierOrg&&o.rfq===id&&(S.offers.length>had||o.version!==v0)&&tc){o.taxClass=tc;o.notes=notes;save()}
 if(o&&(o.rfqRevision||0)===r.revision){const n=S.p0b.notices.find(n=>n.rfq===id&&n.supplier===S.supplierOrg&&n.rev===r.revision);if(n&&!n.ack){n.ack=true;n.ackAt=new Date().toISOString().slice(0,16).replace('T',' ');save()}}
};
B.confirmQ=()=>{const form=document.querySelector('#overlay form');form.dataset.warned='1';form.requestSubmit(B.sub)};
B.noBid=id=>{formModal('Decline to bid',`P0B.doNoBid(event,'${id}')`,choose('reason','Reason',['Cannot meet the specification','No capacity in this period','Outside our service region','Price not competitive','Other'])+`<label class="field">Comment (optional)<textarea name="note"></textarea></label><p class="sub">The buyer sees that you declined and why. This does not affect your supplier standing.</p>`,'Confirm no-bid')};
B.doNoBid=(e,id)=>{const f=fd(e);S.p0b.noBids.push({rfq:id,supplier:S.supplierOrg,reason:f.reason,note:f.note,date:clockDate()});log('No-bid recorded for '+id);save();mutate('No-bid recorded','My quotations')};

/* ---------------- amendments (RFQ-05) ---------------- */
const _aa=applyAmend;
applyAmend=function(e,id){const r=getRFQ(id),rev=r.revision,old={deadline:r.deadline};_aa(e,id);const r2=getRFQ(id);
 if(r2&&r2.revision>rev){const sup=[...new Set(S.offers.filter(o=>o.rfq===id&&!['Withdrawn'].includes(o.status)).map(o=>o.supplier).concat(S.saved.includes(id)?[S.supplierOrg]:[]))];
  sup.forEach(s=>S.p0b.notices.push({id:'AMD-'+(S.p0b.notices.length+1),rfq:id,rev:r2.revision,supplier:s,at:new Date().toISOString().slice(0,16).replace('T',' '),summary:(old.deadline!==r2.deadline?'Closing date changed from '+old.deadline+' to '+r2.deadline+'. ':'')+(r2.history[r2.history.length-1]?.reason||''),ack:false,ackAt:''}));
  log('Amendment notice sent to '+sup.length+' suppliers for '+id);save()}};
P0.after('supplier:My quotations',()=>{const mine=S.p0b.notices.filter(n=>n.supplier===S.supplierOrg);const fb=S.offers.filter(o=>o.supplier===S.supplierOrg&&o.rejectReason);const nb=S.p0b.noBids.filter(n=>n.supplier===S.supplierOrg);
 return card('Amendment notices',mine.length?table(['RFQ','Revision','What changed','Sent','Status',''],mine.map(n=>{const o=S.offers.find(o=>o.rfq===n.rfq&&o.supplier===n.supplier&&!['Withdrawn'].includes(o.status));const stale=o&&(o.rfqRevision||1)<n.rev;return [E(n.rfq),n.rev,E(n.summary),E(n.at),n.ack?pill('Acknowledged')+(n.ackAt?'<small>'+E(n.ackAt)+'</small>':''):pill('Pending')+' action needed',`<div class="row" style="gap:6px">${n.ack?'':btn('Acknowledge',`P0B.ack('${n.id}')`)}${stale?btn('Requote',`quoteForm('${n.rfq}','${o.id}')`,'primary'):''}</div>`]})):'<p class="sub">No RFQ amendments need your attention.</p>')
 +(fb.length?card('Buyer feedback on your offers',table(['Quotation','RFQ','Outcome','Reason'],fb.map(o=>[E(o.id),E(o.rfq),pill('Rejected'),E(o.rejectReason)]))):'')
 +(nb.length?card('Bids you declined',table(['RFQ','Reason','Date'],nb.map(n=>[E(n.rfq),E(n.reason),E(n.date)]))):'')});
B.ack=id=>{const n=S.p0b.notices.find(x=>x.id===id);n.ack=true;n.ackAt=new Date().toISOString().slice(0,16).replace('T',' ');log('Amendment '+id+' acknowledged');save();render();toast('Acknowledged. The buyer can see this.')};
P0.after('buyer:RFQs',()=>{const ns=S.p0b.notices.filter(n=>S.rfqs.some(r=>r.id===n.rfq&&r.owner===S.buyerOrg));
 return card('Amendment acknowledgements',ns.length?table(['RFQ','Rev','Supplier','Sent','Acknowledged','Requoted'],ns.map(n=>{const o=S.offers.find(o=>o.rfq===n.rfq&&o.supplier===n.supplier&&o.status!=='Withdrawn');const rq=o&&(o.rfqRevision||1)>=n.rev;return [E(n.rfq),n.rev,E(n.supplier),E(n.at),n.ack?pill('Acknowledged'):pill('Pending'),o?(rq?pill('Approved')+' Yes':pill('Pending')+' Not yet'):'No offer']})):'<p class="sub">No amendments yet. When you amend an open RFQ, every bidder is notified and asked to acknowledge and requote.</p>')});

/* ---------------- negotiation rules (QUO-05) ---------------- */
const _ng=negotiate;
negotiate=function(oid){_ng(oid);const f=document.querySelector('#overlay form');if(f)f.querySelector('.modalfoot').insertAdjacentHTML('beforebegin','<div class="notice">If the RFQ has already closed, only this supplier may revise, and only until the deadline you set. Other bidders are not reopened. After the deadline the previous version stands.</div>')};
const ngCard=()=>{const rows=S.negotiations.filter(n=>n.deadline&&(S.role==='buyer'||n.supplier===S.supplierOrg));return card('Revision windows',table(['RFQ','Supplier','Deadline','Time left','Rule'],rows.map(n=>{const d=dd(n.deadline);return [E(n.rfq),E(n.supplier),E(n.deadline),d<0?pill('Cancelled')+' Expired':d+' days',E(d<0?'Previous version stands':'Invited supplier may revise until deadline')]})))};
P0.after('buyer:Negotiations',ngCard);P0.after('supplier:Negotiations',ngCard);

/* ---------------- evaluation workspace (EVAL-03) ---------------- */
const comp=(o,r)=>{const items=[];items.push(['Offer valid through closing date',!o.validUntil?null:o.validUntil>=r.deadline]);if(r.deliveryDate)items.push(['Lead time meets delivery date',o.days<=Math.max(0,dd(r.deliveryDate))]);items.push(['Warranty stated',!!o.warranty&&!/not specified/i.test(o.warranty)]);items.push(['Payment terms match RFQ',!o.terms||o.terms===r.terms]);return items};
B.setNote=(id,v)=>{S.p0b.notes[id]=v;save()};
B.reject=(id,v)=>{if(!v)return;const o=S.offers.find(x=>x.id===id);o.rejectReason=v;o.status='Rejected';log('Offer '+id+' rejected: '+v);save();render();toast('Offer rejected. The supplier sees the reason.')};
B.reinstate=id=>{const o=S.offers.find(x=>x.id===id);o.status='Submitted';delete o.rejectReason;save();render()};
B.togComp=()=>{S.p0b.compOnly=!S.p0b.compOnly;save();render()};
P0.after('buyer:Compare offers',()=>{const r=getRFQ(activeRFQ);if(!r)return '';let os=S.offers.filter(o=>o.rfq===r.id&&o.status!=='Draft'&&o.status!=='Payment pending'&&o.status!=='Withdrawn');
 const okAll=o=>comp(o,r).every(([,v])=>v!==false);const shown=S.p0b.compOnly?os.filter(okAll):os;
 return card('Evaluation workspace',`<div class="notice">Notes are private to your team and are never shown to suppliers. Rejection reasons are shared with the supplier.</div><div class="toolbar"><label><input type="checkbox" ${S.p0b.compOnly?'checked':''} onchange="P0B.togComp()"> Show only offers that meet every requirement</label><span class="sub">${shown.length} of ${os.length} offers</span></div>`
 +table(['Supplier','Requirement checks','Private note','Decision'],shown.map(o=>[`<strong>${E(o.supplier)}</strong><small>${E(o.id)} · v${o.version||1}</small>`,comp(o,r).map(([l,v])=>`<div>${v===null?'➖':v?'✅':'❌'} ${E(l)}</div>`).join(''),`<input aria-label="Private note for ${E(o.supplier)}" value="${E(S.p0b.notes[o.id]||'')}" placeholder="Private note" onchange="P0B.setNote('${o.id}',this.value)">`,o.status==='Rejected'?`${pill('Rejected')}<small>${E(o.rejectReason||'')}</small> ${btn('Reinstate',`P0B.reinstate('${o.id}')`)}`:['Submitted','Partially accepted'].includes(o.status)?`<select aria-label="Reject ${E(o.supplier)}" onchange="P0B.reject('${o.id}',this.value)"><option value="">Reject with reason…</option>${['Does not meet specification','Price too high','Delivery too slow','Missing documents','Warranty insufficient','Supplier not suitable'].map(x=>`<option>${x}</option>`).join('')}</select>`:pill(o.status)]))
 +(S.p0b.noBids.filter(n=>n.rfq===r.id).length?'<h3 style="margin-top:14px">Declined to bid</h3>'+table(['Supplier','Reason','Note'],S.p0b.noBids.filter(n=>n.rfq===r.id).map(n=>[E(n.supplier),E(n.reason),E(n.note||'')])):''))});

}catch(e){console.error('P0-B failed',e)}
})();
