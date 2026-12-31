// Gráficos em SVG puro, na paleta da marca (validada para daltonismo sobre o papel #fffdf9)
export const SERIE = ['#e23a55', '#3f86c2', '#b8862e', '#8a4022', '#7f9435']; // framboesa, céu, dourado, chocolate ao leite, pistache

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let uid = 0;

function escala(max) {
  if (max <= 0) return { top: 1, ticks: [0, 1] };
  const p = Math.pow(10, Math.floor(Math.log10(max)));
  const passo = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => max / s <= 4) || 10 * p;
  const top = Math.ceil(max / passo) * passo;
  const ticks = []; for (let v = 0; v <= top + 1e-9; v += passo) ticks.push(v);
  return { top, ticks };
}

// Barras verticais. dados: [{rotulo, valor, dica, cor?}], opções: {fmt, linha:{valor, rotulo}, altura, destaque}
export function barras(dados, o = {}) {
  const id = 'g' + (++uid);
  const W = o.largura || 640, H = o.altura || 220, pl = 44, pr = 8, pt = 14, pb = 28;
  const max = Math.max(...dados.map((d) => d.valor), o.linha?.valor || 0, 0);
  const { top, ticks } = escala(max);
  const iw = W - pl - pr, ih = H - pt - pb, n = dados.length || 1;
  const bw = Math.max(3, Math.min(36, iw / n - 2));
  const y = (v) => pt + ih - (v / top) * ih;
  const fmt = o.fmt || ((v) => v);
  const passoRot = Math.ceil(n / 10);
  let s = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="${esc(o.titulo || 'gráfico de barras')}" data-id="${id}">`;
  for (const t of ticks) s += `<line x1="${pl}" x2="${W - pr}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${pl - 8}" y="${y(t) + 4}" class="ax" text-anchor="end">${esc(o.fmtEixo ? o.fmtEixo(t) : fmt(t))}</text>`;
  dados.forEach((d, i) => {
    const cx = pl + (iw / n) * (i + 0.5), h = Math.max(d.valor > 0 ? 2 : 0, ih * (d.valor / top));
    const x = cx - bw / 2, yy = pt + ih - h, r = Math.min(4, bw / 2, h);
    const cor = d.cor || o.cor || SERIE[0];
    if (h > 0) s += `<path d="M${x},${pt + ih} V${yy + r} Q${x},${yy} ${x + r},${yy} H${x + bw - r} Q${x + bw},${yy} ${x + bw},${yy + r} V${pt + ih} Z" fill="${cor}" class="mark"/>`;
    s += `<rect x="${cx - iw / n / 2}" y="${pt}" width="${iw / n}" height="${ih}" fill="transparent" class="hit" data-tip="${esc(d.dica || `${d.rotulo}: ${fmt(d.valor)}`)}"/>`;
    if (i % passoRot === 0) s += `<text x="${cx}" y="${H - 8}" class="ax" text-anchor="middle">${esc(d.rotulo)}</text>`;
  });
  s += `<line x1="${pl}" x2="${W - pr}" y1="${pt + ih}" y2="${pt + ih}" class="base"/>`;
  if (o.linha) s += `<line x1="${pl}" x2="${W - pr}" y1="${y(o.linha.valor)}" y2="${y(o.linha.valor)}" class="ref"/><text x="${W - pr}" y="${y(o.linha.valor) - 6}" class="ax ref-t" text-anchor="end">${esc(o.linha.rotulo)}</text>`;
  return s + '</svg>';
}

// Barras horizontais com rótulo direto: [{rotulo, valor, cor?, extra?, marcador?}]
export function horizontais(dados, o = {}) {
  const max = Math.max(...dados.map((d) => d.valor), 0) || 1;
  const fmt = o.fmt || ((v) => v);
  return `<div class="hbars">${dados.map((d) => `<div class="hb" data-tip="${esc(d.dica || `${d.rotulo}: ${fmt(d.valor)}`)}">
    <span class="hb-l">${d.marcador || ''}${esc(d.rotulo)}</span>
    <span class="hb-t"><i style="width:${Math.max(1.5, (d.valor / max) * 100)}%;background:${d.cor || o.cor || SERIE[0]}"></i></span>
    <span class="hb-v num">${esc(fmt(d.valor))}${d.extra ? `<small>${esc(d.extra)}</small>` : ''}</span></div>`).join('')}</div>`;
}

// Mini linha de tendência (sem eixo) para os cartões de indicador
export function faisca(vals, cor = SERIE[0]) {
  if (!vals.length) return '';
  const W = 120, H = 34, max = Math.max(...vals, 1);
  const pts = vals.map((v, i) => `${(i / Math.max(vals.length - 1, 1)) * W},${H - 3 - (v / max) * (H - 6)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" class="spark" aria-hidden="true" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="${cor}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
}

// Barra segmentada (composição de um total): [{rotulo, valor, cor}]
export function segmentos(dados, o = {}) {
  const tot = dados.reduce((s, d) => s + d.valor, 0) || 1;
  const fmt = o.fmt || ((v) => v);
  return `<div class="seg">${dados.filter((d) => d.valor > 0).map((d) => `<i style="flex:${d.valor};background:${d.cor}" data-tip="${esc(`${d.rotulo}: ${fmt(d.valor)} (${Math.round((d.valor / tot) * 100)}%)`)}"></i>`).join('')}</div>
    <div class="legend">${dados.map((d) => `<span><b style="background:${d.cor}"></b>${esc(d.rotulo)} <em class="num">${esc(fmt(d.valor))}</em></span>`).join('')}</div>`;
}

// Anel de progresso (0–1)
export function anel(frac, cor = SERIE[0], tam = 64) {
  const r = 26, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, frac));
  return `<svg viewBox="0 0 64 64" width="${tam}" height="${tam}" class="ring" aria-hidden="true"><circle cx="32" cy="32" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".14" stroke-width="7"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="${cor}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 32 32)"/></svg>`;
}

// Dica flutuante única para todos os gráficos
export function ligarDicas(raiz) {
  let tip = document.getElementById('tip');
  if (!tip) { tip = document.createElement('div'); tip.id = 'tip'; document.body.appendChild(tip); }
  raiz.querySelectorAll('[data-tip]').forEach((el) => {
    const mostrar = (e) => {
      tip.textContent = el.dataset.tip; tip.classList.add('on');
      const p = e.touches ? e.touches[0] : e;
      const x = Math.min(window.innerWidth - tip.offsetWidth - 8, Math.max(8, p.clientX - tip.offsetWidth / 2));
      tip.style.transform = `translate(${x}px, ${p.clientY - tip.offsetHeight - 14}px)`;
      el.classList.add('hov');
    };
    const esconder = () => { tip.classList.remove('on'); el.classList.remove('hov'); };
    el.addEventListener('mousemove', mostrar); el.addEventListener('mouseleave', esconder);
    el.addEventListener('touchstart', mostrar, { passive: true }); el.addEventListener('touchend', () => setTimeout(esconder, 1200));
  });
}
