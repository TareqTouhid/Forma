/* Wires FormaAI into the Forma V02 single-file prototype. Replaces callModel() with a simulated engine unless
   FormaAI.live.enabled is true (then the original local-gateway call is used). Labels output as simulated. */
(function () {
  if (typeof callModel !== 'function' || !window.FormaAI) return;
  const original = callModel, A = window.FormaAI;
  const sar = n => 'SAR ' + Math.round(n).toLocaleString('en-US');
  function fmtExtract(r) {
    const L = ['[Simulated mode — rule-based extraction, no model call]', ''];
    r.items.forEach((i, k) => L.push(`${k + 1}. ${i.name} — qty ${i.qty} ${i.unit}` + (i.unitPrice != null ? `, ${sar(i.unitPrice)} each` : ', unit price: NOT STATED') + ` (confidence ${Math.round(i.confidence * 100)}%)` + (i.normalization ? `\n   ↳ ${i.normalization}` : '')));
    if (!r.items.length) L.push('No line items found.');
    L.push('', `Category: ${r.category || 'unknown'} · City: ${r.meta.city || 'NOT STATED'}`);
    if (r.missing.length) L.push('Missing — ask the requester: ' + r.missing.join(', '));
    L.push('', r.note); return L.join('\n');
  }
  function fmtCompare(c) {
    const L = ['[Simulated mode — rule-based comparison, no model call]', '', ...c.summary, ''];
    c.rows.forEach(r => L.push(`• ${r.supplier}: goods ${sar(r.goods)}, landed est. ${sar(r.landed)}, ${r.days ?? '?'} days, score ${r.weighted}` + (r.flags.length ? '\n   ⚠ ' + r.flags.map(f => f.text).join('; ') : '')));
    L.push('', 'Suggested split: ' + c.split.allocation.map(a => `${a.item}: ` + a.parts.map(p => `${p.qty}×${p.supplier}`).join(' + ')).join(' | ') + ` = ${sar(c.split.total)}`, '', c.note); return L.join('\n');
  }
  window.callModel = async function (input) {
    if (A.live.enabled) return original(input);
    const t0 = performance.now();
    if (/^Compare only these offers/.test(input)) {
      let ctx; try { ctx = JSON.parse(input.slice(input.indexOf('{'))); } catch { throw new Error('Could not read comparison context.'); }
      const rfq = { city: 'Riyadh', items: (ctx.rfq || []).map(l => ({ name: l.name, qty: l.qty })) };
      return { output: fmtCompare(A.compareQuotes(rfq, ctx.offers || [])), mode: 'simulated', latency: Math.round(performance.now() - t0) };
    }
    const doc = input.replace(/^Extract RFQ lines[^.]*\.[^.]*\.\s*/, '');
    return { output: fmtExtract(A.extractRFQ(doc)), mode: 'simulated', latency: Math.round(performance.now() - t0) };
  };
  const oldAssist = window.aiAssist;
  if (typeof oldAssist === 'function') window.aiAssist = function (kind) {
    oldAssist(kind); const n = document.querySelector('#overlay .notice');
    if (n && !A.live.enabled) n.textContent = 'Simulated mode: results come from Forma’s built-in rule engine on fictional data. Nothing is sent to any provider. Suggestions never issue orders or change procurement data.';
  };
  window.FormaAIHooked = true;
})();
