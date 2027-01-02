const { chromium } = require('playwright-core');
const axeSource = require('axe-core').source;
const BASE = 'http://127.0.0.1:4147', API = 'http://127.0.0.1:54447';
const TELAS = (process.argv[2] || 'dashboard,calls,reports,hold-metrics,recordings,call-flow-designer,coaching,dialer,virtual-fax,settings,call-queues,contacts,notifications,alerts,routing-rules,geo-blocking,voice-security,sessions,roles,ring-groups,dialer/predictive,admin/voip-trunks,admin/security-alerts').split(',');
const compor = () => {
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const over = (t, b) => ({ r: t.r * t.a + b.r * (1 - t.a), g: t.g * t.a + b.g * (1 - t.a), b: t.b * t.a + b.b * (1 - t.a), a: 1 });
  const L = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  window.__razao = (el) => {
    const cadeia = []; for (let p = el; p; p = p.parentElement) cadeia.unshift(p);
    let fundos = [{ r: 255, g: 255, b: 255, a: 1 }];
    for (const p of cadeia) {
      const s = getComputedStyle(p); const bg = parse(s.backgroundColor);
      if (bg && bg.a > 0) fundos = fundos.map((f) => over(bg, f));
      if (s.backgroundImage.includes('gradient')) { const paradas = (s.backgroundImage.match(/rgba?\([^)]+\)/g) || []).map(parse).filter((c) => c.a > 0); if (paradas.length) fundos = fundos.flatMap((f) => paradas.map((c) => over(c, f))).slice(0, 24); }
    }
    const cs = getComputedStyle(el); let cor = parse(cs.color); if (!cor) return null;
    let cores = [cor];
    // texto pintado por degrade (background-clip:text): as cores da letra sao as paradas do degrade, sobre o fundo dos ancestrais
    if (cor.a === 0 && cs.backgroundImage.includes('gradient')) {
      cores = (cs.backgroundImage.match(/rgba?\([^)]+\)/g) || []).map(parse).filter((c) => c.a > 0);
      let base = [{ r: 255, g: 255, b: 255, a: 1 }];
      for (const p of cadeia.slice(0, -1)) { const s = getComputedStyle(p); const bg = parse(s.backgroundColor); if (bg && bg.a > 0) base = base.map((f) => over(bg, f)); }
      fundos = base;
    }
    return Math.min(...fundos.flatMap((f) => cores.map((k) => { const c = over(k, f); const a = L(c), b = L(f); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); })));
  };
};
(async () => {
  const b = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const sess = await (await fetch(API + '/auth/v1/token?grant_type=password', { method: 'POST', body: '{}' })).text();
  const total = { violacoes: 0, inconclusivos: 0, abaixo: [], rolagem: [], cortados: [] };
  for (const [largura, altura] of [[1280, 900], [390, 844]]) {
    const ctx = await b.newContext({ viewport: { width: largura, height: altura }, reducedMotion: 'reduce' });
    await ctx.addInitScript((s) => localStorage.setItem('sb-127-auth-token', s), sess);
    for (const tela of TELAS) {
      const page = await ctx.newPage();
      await page.goto(`${BASE}/${tela}`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('h1, h2, main button', { timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(2500);
      await page.addScriptTag({ content: axeSource }); await page.evaluate(compor);
      const r = await page.evaluate(async () => {
        const res = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
        const inc = res.incomplete.filter((v) => v.id === 'color-contrast').flatMap((v) => v.nodes);
        const medidos = inc.map((n) => { const el = document.querySelector(n.target[0]); if (!el) return null; const s = getComputedStyle(el); const px = parseFloat(s.fontSize); const grande = px >= 24 || (px >= 18.66 && Number(s.fontWeight) >= 700); const razao = window.__razao(el); return { alvo: n.target[0].slice(0, 70), texto: (el.textContent || '').trim().slice(0, 30), razao: razao && Number(razao.toFixed(2)), min: grande ? 3 : 4.5 }; }).filter(Boolean);
        const larg = document.documentElement.clientWidth; const fora = [];
        for (const e of document.querySelectorAll('button,a[href],[role=button]')) {
          const q = e.getBoundingClientRect(); if (!(q.width > 0 && q.height > 0)) continue;
          if (q.right <= larg + 2 || q.left >= larg + 2 && e.closest('[aria-hidden=true]')) continue;
          let p = e.parentElement, rola = false; while (p && p !== document.body) { if (/(auto|scroll)/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth) { rola = true; break; } p = p.parentElement; }
          if (!rola) fora.push((e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30) + ` @${Math.round(q.right)}`);
        }
        const alerta = [...document.querySelectorAll('button')].find((e) => /Verificar Alertas/.test(e.textContent || ''));
        return {
          url: location.pathname, titulo: (document.querySelector('h1,h2')?.textContent || '').slice(0, 40),
          violacoes: res.violations.map((v) => `${v.id} x${v.nodes.length} ${v.nodes[0].target[0]}`.slice(0, 160)),
          medidos, rolagemX: document.documentElement.scrollWidth - larg, fora: fora.slice(0, 5),
          alerta: alerta ? Number(window.__razao(alerta).toFixed(2)) : null,
        };
      });
      const ruins = r.medidos.filter((m) => m.razao !== null && m.razao < m.min);
      total.violacoes += r.violacoes.length; total.inconclusivos += r.medidos.length;
      total.abaixo.push(...ruins.map((m) => ({ tela, largura, ...m })));
      if (r.rolagemX > 0) total.rolagem.push(`${tela}@${largura}:${r.rolagemX}`);
      if (largura === 390 && r.fora.length) total.cortados.push(`${tela}: ${r.fora.join(' | ')}`);
      console.log(`${largura} /${tela} -> ${r.url} "${r.titulo}" axe=${r.violacoes.length} inconclusivos=${r.medidos.length} abaixo=${ruins.length} rolagemX=${r.rolagemX}${largura === 390 ? ' fora=' + r.fora.length : ''}${r.alerta !== null ? ' contraste_Verificar_Alertas=' + r.alerta : ''}`);
      r.violacoes.forEach((v) => console.log('    VIOLACAO', v));
      await page.close();
    }
    await ctx.close();
  }
  console.log('TOTAL', JSON.stringify({ violacoes: total.violacoes, inconclusivos: total.inconclusivos, abaixo: total.abaixo.length, rolagem: total.rolagem, cortados: total.cortados }));
  const u = new Map(); for (const m of total.abaixo) { const k = m.texto.slice(0, 24) + ' | ' + m.razao + '<' + m.min; u.set(k, (u.get(k) || new Set()).add(m.tela + '@' + m.largura)); } for (const [k, v] of u) if (u.size < 60) console.log('  ABAIXO', k, 'x' + v.size, [...v][0]);
  await b.close();
})();
