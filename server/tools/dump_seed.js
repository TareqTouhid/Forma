// Regenerates server/seed/state.json from the demo as the browser builds it (run python3 forma-live/build_live.py first).
// Per-browser view keys are removed because the server does not store them.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const out=path.join(__dirname,'..','seed','state.json'),page=path.join(__dirname,'..','..','forma-live','index.html');
(async()=>{const b=await chromium.launch(),p=await b.newPage();
await p.goto('file://'+page);await p.waitForTimeout(1500);
const s=await p.evaluate(()=>{const o=JSON.parse(JSON.stringify(S));['role','theme','locale','actor','signedIn','buyerOrg','supplierOrg'].forEach(k=>delete o[k]);return o});
fs.writeFileSync(out,JSON.stringify(s));console.log('wrote',out,Object.keys(s).length,'keys');await b.close()})();
