"""Builds forma-live/index.html = forma-screens/Forma_2027_V03.html + FormaAI (data, engine, hook) inlined before </body>, then applies demo-data.js if present."""
import os
here=os.path.dirname(os.path.abspath(__file__));root=os.path.dirname(here)
s=open(os.path.join(root,'forma-screens','Forma_2027_V03.html'),encoding='utf8').read()
parts=[os.path.join(root,'forma-ai',f) for f in ['forma-ai-data.js','forma-ai.js','forma-ai-hook.js']]
extra=os.path.join(here,'demo-data.js')
if os.path.exists(extra): parts.append(extra)
for n in ['p0-a.js','p0-b.js','p0-c.js','p0-d.js','forma-sync.js']:
    f=os.path.join(here,n)
    if os.path.exists(f): parts.append(f)
blob=''.join('<script>\n'+open(p,encoding='utf8').read()+'\n</script>\n' for p in parts)
import re
s=re.sub(r'<title>.*?</title>','<title>Forma — Procurement workspace demo</title>\n<meta name="claude:search" content="A browsable demo of Forma, a B2B procurement workspace for Saudi buyers and suppliers. Move between RFQs, offer comparison, approvals, purchase orders, suppliers, spend analytics and admin pages, in English or Arabic. All companies and figures are fictional, and the AI assistant runs in a simulated rule-based mode.">',s,count=1,flags=re.S)
for a,b in [("const save=()=>{try{localStorage.setItem('forma-v2',JSON.stringify(S))}catch{}};","const save=()=>{try{localStorage.setItem('forma-v2',JSON.stringify(S))}catch{};if(window.FormaSync)FormaSync.queue()};"),
 ("{S=structuredClone(seed);save();role('buyer')}}","{if(window.FormaSync&&FormaSync.active()){FormaSync.reset();return}S=structuredClone(seed);save();role('buyer')}}"),
 ('.tablewrap{overflow:auto}','.tablewrap{overflow:auto;scrollbar-width:none}.tablewrap::-webkit-scrollbar{display:none}'),("document.title='Forma — Procurement workspace (V0.3)';","document.title='Forma — Procurement workspace demo';"),("Forma V0.2 · Demo data<br>Local sandbox / optional AI gateway","Forma · Demo data, all fictional<br>Simulated AI mode, no keys"),("if(confirm('Reset all locally saved demo records?'))","if(true)")]:
    n=s.count(a); assert n>=1,(a,n); s=s.replace(a,b)
css='<style>*{scrollbar-width:thin;scrollbar-color:rgba(128,128,128,.28) transparent}*::-webkit-scrollbar{width:6px;height:6px}*::-webkit-scrollbar-track{background:transparent}*::-webkit-scrollbar-thumb{background:rgba(128,128,128,.28);border-radius:6px}*::-webkit-scrollbar-thumb:hover{background:rgba(128,128,128,.5)}.tablewrap{scrollbar-width:none}.tablewrap::-webkit-scrollbar{display:none}</style>\n'
s=s.replace('</head>',css+'</head>',1)
i=s.rfind('</body>')
out=s[:i]+blob+s[i:]
open(os.path.join(here,'index.html'),'w',encoding='utf8').write(out);print('written',len(out))
