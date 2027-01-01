// Porto Sweets · Sistema interno
// MVP 1: entrar com 2FA, Hoje, Pedidos. MVP 2: Produção, Estoque, Compras (com recibo), Custos. Painel de indicadores.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SERIE, barras, horizontais, faisca, segmentos, anel, ligarDicas } from './js/graficos.js?v=2';

const SUPABASE_URL = 'https://pzxnsrcuqwqiozbgiemf.supabase.co';
const SUPABASE_KEY = 'sb_publishable_JxbiqFxubCyGBa5M6TXm2A_RGCX324V'; // chave pública: a segurança está no RLS + 2FA
const APP_URL = location.origin + location.pathname;
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });

const app = document.getElementById('app');
const FUSO = 'America/Edmonton';
const RENDE = 45; // brigadeiros por lote de recheio (2 latas)

// Cores do site (js/data.js): recheio = cor da massa; crosta = três tons do confeito
const COR = { chocolate: '#4a2618', morango: '#e2889a', pistache: '#b4bf78', 'erva-mate': '#8d9a52', bergamota: '#ee9e48', 'cha-limao': '#e9d898', 'choc-pimenta': '#55200f', coco: '#f1e9da', branquinho: '#f2e0bd', maracuja: '#eebd36' };
const CROSTA = { granulado: ['#2b150d', '#4a2615', '#3a1d10'], caju: ['#e8c48f', '#d3a66a', '#f2dcb2'], amendoim: ['#f1d9a8', '#d9b07a', '#b98a55'], pistache: ['#8fae4a', '#b9c766', '#6f8f3a'], 'noz-moscada': ['#8a5a35', '#6e4527', '#b08356'], canela: ['#c99862', '#e3c49a', '#f4e6cf'], limao: ['#f5efd9', '#f2d33c', '#ffffff'], 'coco-ralado': ['#ffffff', '#f4efe4', '#e9e1d0'], 'coco-tostado': ['#f0d9b0', '#c58c4e', '#8a5426'], lascas: ['#3b1d12', '#5c321d', '#4d2817'], colorido: ['#e94b5a', '#f6c445', '#4fb0e8', '#7ccf6a'], amendoa: ['#f1e2c4', '#e2c99c', '#c9a46e'], perolas: ['#e2554f', '#d9443f', '#f07a68'], 'acucar-rosa': ['#f39ab0', '#f7c0cf', '#ffffff'], brulee: ['#c9832f', '#e0a24c', '#7a3f12'] };

const ETAPAS = {
  aguardando_pagamento: 'Aguardando pagamento', recebido: 'Recebido', confirmado: 'Confirmado', em_producao: 'Em produção',
  pronto: 'Pronto', em_entrega: 'Em entrega', entregue: 'Entregue', cancelado: 'Cancelado', expirado: 'Pagamento não concluído',
};
const ABERTOS = ['recebido', 'confirmado', 'em_producao', 'pronto', 'em_entrega'];
function proxima(p) {
  return {
    recebido: ['confirmado', 'Confirmar pedido'],
    confirmado: ['em_producao', 'Iniciar produção'],
    em_producao: ['pronto', 'Marcar como pronto'],
    pronto: p.tipo_entrega === 'entrega' ? ['em_entrega', 'Saiu para entrega'] : ['entregue', 'Cliente retirou'],
    em_entrega: ['entregue', 'Marcar como entregue'],
  }[p.status] || null;
}

const svg = (d, extra = '') => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
const I = {
  hoje: svg('<path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/><circle cx="12" cy="12" r="4"/>'),
  pedidos: svg('<path d="M4 8h16v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M3 4h18v4H3zM12 4v17"/>'),
  producao: svg('<path d="M6 13.9V20h12v-6.1"/><path d="M12 4a4 4 0 0 0-3.9 3.1A3.5 3.5 0 1 0 6 13.9h12a3.5 3.5 0 1 0-2.1-6.8A4 4 0 0 0 12 4z"/><path d="M6 17h12"/>'),
  estoque: svg('<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8M12 13v8"/>'),
  painel: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  custos: svg('<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2"/>'),
  sair: svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'),
  voltar: svg('<path d="M15 18l-6-6 6-6"/>'),
  mais: svg('<path d="M12 5v14M5 12h14"/>', 'stroke-width="2.4"'),
  recibo: svg('<path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/>'),
  camera: svg('<path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="4"/>'),
  alerta: svg('<path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17.5v.5"/>'),
  relogio: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  carro: svg('<path d="M5 17h14M3 13l2-6h14l2 6v4H3z"/><circle cx="7.5" cy="17" r="1.5"/><circle cx="16.5" cy="17" r="1.5"/>'),
  busca: svg('<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>'),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  wa: '<svg class="i" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.8-.1 1.4z"/></svg>',
};

// ---------------------------------------------------------------- utilidades
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const din = (c) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'CAD' }).format((c || 0) / 100).replace('CA$', 'CA$ ');
const dinCurto = (c) => { const v = (c || 0) / 100; return v >= 1000 ? `CA$ ${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mil` : `CA$ ${Math.round(v)}`; };
const dol = (v, casas = 2) => `CA$ ${Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })}`;
const pct = (v) => `${Math.round((v || 0) * 100)}%`;
const n0 = (v) => Math.round(v || 0).toLocaleString('pt-BR');
const dataCurta = (d) => new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));
const diaMes = (d) => new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'numeric', timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));
const semana = (d) => new Intl.DateTimeFormat('pt-BR', { weekday: 'narrow', timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));
const horaCurta = (iso) => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: FUSO }).format(new Date(iso));
const diaCalgary = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(new Date(iso));
const hojeCalgary = () => diaCalgary(new Date());
const somaDias = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const duracao = (ms) => { const m = Math.round(ms / 60000); if (m < 60) return `${m} min`; const h = Math.floor(m / 60); if (h < 48) return `${h} h${m % 60 ? ` ${m % 60} min` : ''}`; return `${Math.round(h / 24)} dias`; };
const qtdUn = (v, u) => (u === 'un' ? `${Number(v || 0).toLocaleString('pt-BR', { maximumFractionDigits: Math.abs(v) < 10 ? 2 : 0 })} un` : Math.abs(v) >= 1000 ? `${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} ${u === 'g' ? 'kg' : 'L'}` : `${n0(v)} ${u}`);
const custoBase = (c, u) => (u === 'un' ? `${dol(c)}/un` : `${dol(c * 1000)}/${u === 'g' ? 'kg' : 'L'}`);
const chip = (s) => `<span class="chip st-${s}">${ETAPAS[s] || s}</span>`;
const primeiroNome = (s) => String(s || '').trim().split(/\s+/)[0];
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2800); }
function telWa(tel) { let d = String(tel || '').replace(/\D/g, ''); if (d.length === 10) d = '1' + d; return d; }
const admin = () => S.perfil?.papel === 'admin';

// Brigadeiro desenhado: massa com volume + confeitos da crosta
function bri(fudge, crust, tam = 34) {
  const base = COR[fudge] || '#c9b8a6', sw = CROSTA[crust];
  const g = 'b' + Math.random().toString(36).slice(2, 8);
  let pontos = '';
  if (sw) {
    let s = 0; for (const ch of String(fudge) + crust) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 26; i++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 13;
      pontos += `<ellipse cx="${(17 + Math.cos(a) * r).toFixed(1)}" cy="${(17 + Math.sin(a) * r).toFixed(1)}" rx="${(1.1 + rnd() * 0.9).toFixed(1)}" ry="${(0.7 + rnd() * 0.6).toFixed(1)}" transform="rotate(${Math.round(rnd() * 180)} ${(17 + Math.cos(a) * r).toFixed(1)} ${(17 + Math.sin(a) * r).toFixed(1)})" fill="${sw[i % sw.length]}"/>`;
    }
  }
  return `<svg class="bri" width="${tam}" height="${tam}" viewBox="0 0 34 34" aria-hidden="true"><defs><radialGradient id="${g}" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></radialGradient></defs>
    <circle cx="17" cy="17" r="15.5" fill="${base}"/>${pontos}<circle cx="17" cy="17" r="15.5" fill="url(#${g})"/></svg>`;
}

// ---------------------------------------------------------------- estado e dados
const S = { user: null, perfil: null, pedidos: [], cat: null, filtro: 'abertos', vista: null, busca: '', periodo: 30, teste: null, canal: null, aba: {} };

async function carregarCatalogo(forcar = false) {
  if (S.cat && !forcar) return S.cat;
  const q = (t, sel = '*') => sb.from(t).select(sel);
  const [r, c, ing, emb, fi, fit, cx, cfg, ag] = await Promise.all([
    q('recheios', 'id, nome_pt, ficha_id, ativo, ordem'), q('crostas', 'id, nome_pt, ficha_id, ativo, ordem'), q('ingredientes'), q('embalagens'),
    q('fichas'), q('ficha_itens'), q('caixas'), q('config'), q('agenda_dias'),
  ]);
  const ord = (a) => (a.data || []).sort((x, y) => x.ordem - y.ordem);
  S.cat = {
    recheios: ord(r), crostas: ord(c), ing: ing.data || [], emb: emb.data || [], fichas: fi.data || [], itens: fit.data || [],
    caixas: (cx.data || []).sort((a, b) => a.tamanho - b.tamanho), agenda: ag.data || [],
    cfg: Object.fromEntries((cfg.data || []).map((x) => { let v = x.valor; try { v = JSON.parse(x.valor); } catch { /* texto */ } return [x.chave, v]; })),
  };
  S.cat.r = Object.fromEntries(S.cat.recheios.map((x) => [x.id, x.nome_pt]));
  S.cat.c = Object.fromEntries(S.cat.crostas.map((x) => [x.id, x.nome_pt]));
  S.cat.ingPor = Object.fromEntries(S.cat.ing.map((x) => [x.id, x]));
  S.cat.embPor = Object.fromEntries(S.cat.emb.map((x) => [x.id, x]));
  return S.cat;
}
const combo = (f, c) => `${S.cat?.r[f] || f}${c && c !== 'sem-crosta' ? ` + ${S.cat?.c[c] || c}` : ''}`;
const itensFicha = (fid) => S.cat.itens.filter((x) => x.ficha_id === fid);
const ficha = (fid) => S.cat.fichas.find((x) => x.id === fid);
const custoFicha = (fid) => itensFicha(fid).reduce((s, x) => s + x.qtd * (S.cat.ingPor[x.ingrediente_id]?.custo_unit || 0), 0);
const custoRecheioUn = (rid) => { const r = S.cat.recheios.find((x) => x.id === rid); if (!r) return 0; const f = ficha(r.ficha_id); return custoFicha(r.ficha_id) / (f?.rendimento_un || RENDE); };
const custoCrostaUn = (cid) => { const c = S.cat.crostas.find((x) => x.id === cid); return c?.ficha_id ? custoFicha(c.ficha_id) : 0; };
const custoForminha = () => Number(S.cat.embPor.forminha?.custo_unit || 0);

async function carregarPedidos() {
  const { data, error } = await sb.from('pedidos')
    .select('id, numero, status, tipo_entrega, data_entrega, janela, unidades, subtotal_cents, desconto_cents, frete_cents, total_cents, custo_estimado_cents, stripe_taxa_cents, codigo_promo, idioma, livemode, criado_em, atualizado_em, cliente_id, cliente:clientes(nome, telefone, aceita_novidades), itens:pedido_itens(caixa_id, nome, qtd, conteudo), etapas:pedido_etapas(status, em)')
    .neq('status', 'aguardando_pagamento')
    .order('data_entrega', { ascending: true });
  if (error) throw error;
  S.pedidos = data || [];
  if (S.teste === null) S.teste = !S.pedidos.some((p) => p.livemode); // enquanto só houver testes, eles entram nos números
  return S.pedidos;
}
const desdeUltimaEtapa = (p) => { const e = (p.etapas || []).map((x) => x.em).sort().pop() || p.atualizado_em; return Date.now() - new Date(e).getTime(); };
const parado = (p) => ABERTOS.includes(p.status) && desdeUltimaEtapa(p) > 24 * 3600e3;
const valido = (p) => !['cancelado', 'expirado', 'aguardando_pagamento'].includes(p.status) && (p.livemode || S.teste);
const liquido = (p) => (p.subtotal_cents || 0) - (p.desconto_cents || 0);
const margemPedido = (p) => liquido(p) - (p.custo_estimado_cents || 0) - (p.stripe_taxa_cents || 0);

function porRecheio(lista) {
  const out = {};
  for (const p of lista) for (const it of p.itens || []) for (const c of it.conteudo) out[c.fudge] = (out[c.fudge] || 0) + c.qty * it.qtd;
  return out;
}
function porCrosta(lista) {
  const out = {};
  for (const p of lista) for (const it of p.itens || []) for (const c of it.conteudo) if (c.crust && c.crust !== 'sem-crosta') out[c.crust] = (out[c.crust] || 0) + c.qty * it.qtd;
  return out;
}
// Quantos lotes o estoque atual permite para uma ficha
function lotesPossiveis(fid) {
  const its = itensFicha(fid).filter((x) => x.qtd > 0);
  if (!its.length) return Infinity;
  let min = Infinity, gargalo = null;
  for (const x of its) { const e = Math.max(0, Number(S.cat.ingPor[x.ingrediente_id]?.estoque || 0)); const l = e / x.qtd; if (l < min) { min = l; gargalo = x.ingrediente_id; } }
  return { lotes: Math.floor(min + 1e-9), gargalo };
}
const abaixoMinimo = () => [...S.cat.ing.filter((x) => x.ativo !== false && Number(x.estoque_minimo) > 0 && Number(x.estoque) < Number(x.estoque_minimo)).map((x) => ({ ...x, tipo: 'ing' })),
  ...S.cat.emb.filter((x) => Number(x.estoque_minimo) > 0 && Number(x.estoque) < Number(x.estoque_minimo)).map((x) => ({ ...x, tipo: 'emb', unidade: 'un' }))];

// ---------------------------------------------------------------- entrada e 2FA
function marcaAuth() { return '<img class="logo" src="assets/logo-completo.webp" alt="Porto Sweets">'; }
function telaEntrar(modo = 'entrar', msg = '') {
  const criar = modo === 'criar';
  app.innerHTML = `<div class="auth"><div class="auth-card">${marcaAuth()}
    <p class="eyebrow center">Sistema interno</p>
    <h1>${criar ? 'Criar <em>conta</em>' : 'Bem-vindo de <em>volta</em>'}</h1>
    <p class="muted">${criar ? 'Só e-mails convidados ganham acesso.' : 'Acesso restrito à equipe Porto Sweets.'}</p>
    <form id="f" novalidate>
      ${criar ? '<label class="field"><span>Nome</span><input id="nome" autocomplete="name" required></label>' : ''}
      <label class="field"><span>E-mail</span><input id="email" type="email" autocomplete="email" required></label>
      <label class="field"><span>Senha</span><input id="senha" type="password" autocomplete="${criar ? 'new-password' : 'current-password'}" minlength="10" required></label>
      <p class="err" id="err">${esc(msg)}</p>
      <button class="btn wide" id="go">${criar ? 'Criar conta' : 'Entrar'}</button>
    </form>
    <p class="auth-links">${criar ? '<button class="link" data-modo="entrar">Já tenho conta</button>' : '<button class="link" data-modo="criar">Primeiro acesso? Criar conta</button> · <button class="link" data-modo="senha">Esqueci a senha</button>'}</p>
  </div><p class="auth-foot">Porto Sweets · Calgary, AB</p></div>`;
  app.querySelectorAll('[data-modo]').forEach((b) => b.onclick = () => (b.dataset.modo === 'senha' ? telaSenha() : telaEntrar(b.dataset.modo)));
  const f = app.querySelector('#f');
  f.onsubmit = async (e) => {
    e.preventDefault();
    const email = f.email.value.trim().toLowerCase(), senha = f.senha.value, err = f.querySelector('#err'), go = f.querySelector('#go');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { err.textContent = 'E-mail inválido.'; return; }
    if (senha.length < 10) { err.textContent = 'A senha precisa de pelo menos 10 caracteres.'; return; }
    go.disabled = true; err.textContent = '';
    if (criar) {
      const { data, error } = await sb.auth.signUp({ email, password: senha, options: { data: { nome: f.nome.value.trim() }, emailRedirectTo: APP_URL } });
      go.disabled = false;
      if (error) { err.textContent = traduzir(error.message); return; }
      if (!data.session) { telaAviso('Confira seu e-mail', `Enviamos um link de confirmação para ${esc(email)}. Abra o link neste aparelho para continuar.`); return; }
      iniciar();
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password: senha });
      go.disabled = false;
      if (error) { err.textContent = traduzir(error.message); return; }
      iniciar();
    }
  };
}
function telaSenha() {
  app.innerHTML = `<div class="auth"><div class="auth-card">${marcaAuth()}
    <h1>Nova <em>senha</em></h1><p class="muted">Enviamos um link para criar uma senha nova.</p>
    <form id="f"><label class="field"><span>E-mail</span><input id="email" type="email" required></label><p class="err" id="err"></p><button class="btn wide">Enviar link</button></form>
    <p class="auth-links"><button class="link" id="v">Voltar</button></p></div></div>`;
  app.querySelector('#v').onclick = () => telaEntrar();
  app.querySelector('#f').onsubmit = async (e) => {
    e.preventDefault();
    const { error } = await sb.auth.resetPasswordForEmail(e.target.email.value.trim(), { redirectTo: APP_URL + '#/nova-senha' });
    if (error) e.target.querySelector('#err').textContent = traduzir(error.message); else telaAviso('Confira seu e-mail', 'Se o e-mail tiver conta, o link chega em instantes.');
  };
}
function telaNovaSenha() {
  app.innerHTML = `<div class="auth"><div class="auth-card">${marcaAuth()}
    <h1>Criar senha <em>nova</em></h1><form id="f"><label class="field"><span>Senha nova</span><input id="senha" type="password" minlength="10" autocomplete="new-password" required></label><p class="err" id="err"></p><button class="btn wide">Salvar</button></form></div></div>`;
  app.querySelector('#f').onsubmit = async (e) => {
    e.preventDefault();
    const s = e.target.senha.value;
    if (s.length < 10) { e.target.querySelector('#err').textContent = 'Pelo menos 10 caracteres.'; return; }
    const { error } = await sb.auth.updateUser({ password: s });
    if (error) e.target.querySelector('#err').textContent = traduzir(error.message); else { history.replaceState(null, '', '#/hoje'); iniciar(); }
  };
}
function telaAviso(titulo, texto, sair = false) {
  app.innerHTML = `<div class="auth"><div class="auth-card">${marcaAuth()}<h1>${titulo}</h1><p class="muted">${texto}</p>
    <button class="btn ghost wide" id="v">${sair ? 'Sair' : 'Voltar'}</button></div></div>`;
  app.querySelector('#v').onclick = async () => { if (sair) await sb.auth.signOut(); telaEntrar(); };
}
function traduzir(m) {
  if (/Invalid login/i.test(m)) return 'E-mail ou senha incorretos.';
  if (/Email not confirmed/i.test(m)) return 'Confirme o e-mail pelo link que enviamos antes de entrar.';
  if (/already registered/i.test(m)) return 'Este e-mail já tem conta. Use "Já tenho conta".';
  if (/Invalid TOTP|invalid.*code/i.test(m)) return 'Código incorreto. Confira o app autenticador e tente de novo.';
  if (/rate limit/i.test(m)) return 'Muitas tentativas. Espere alguns minutos.';
  return m;
}
async function garantirMfa() {
  const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel === 'aal2') return true;
  const { data: fatores } = await sb.auth.mfa.listFactors();
  const totp = (fatores?.totp || []).find((f) => f.status === 'verified');
  if (totp) { telaCodigo(totp.id); return false; }
  for (const f of fatores?.all || []) if (f.status !== 'verified') await sb.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Celular ' + new Date().toISOString().slice(0, 10) });
  if (error) { telaAviso('Erro no 2FA', esc(traduzir(error.message)), true); return false; }
  telaCodigo(data.id, data.totp);
  return false;
}
function telaCodigo(factorId, novo = null) {
  app.innerHTML = `<div class="auth"><div class="auth-card"><img class="logo-i" src="assets/logo-icone.webp" alt="">
    <h1>${novo ? 'Ative o <em>segundo fator</em>' : 'Código de <em>acesso</em>'}</h1>
    <p class="muted">${novo ? 'Abra o Google Authenticator, 1Password ou similar, toque em adicionar e leia o QR code.' : 'Digite o código de 6 dígitos do seu app autenticador.'}</p>
    ${novo ? `<div class="qr"><img src="${novo.qr_code}" alt="QR code"></div><p class="small muted" style="margin-bottom:6px">Sem câmera? Digite esta chave no app:</p><p class="secret">${esc(novo.secret)}</p>` : ''}
    <form id="f"><label class="field"><span>Código</span><input id="cod" class="code-input" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label><p class="err" id="err"></p><button class="btn wide" id="go">Confirmar</button></form>
    <p class="auth-links"><button class="link" id="sair">Sair</button></p></div></div>`;
  app.querySelector('#sair').onclick = async () => { await sb.auth.signOut(); telaEntrar(); };
  const f = app.querySelector('#f');
  f.cod.focus();
  f.onsubmit = async (e) => {
    e.preventDefault();
    const code = f.cod.value.replace(/\D/g, '');
    if (code.length !== 6) { f.querySelector('#err').textContent = 'São 6 dígitos.'; return; }
    f.querySelector('#go').disabled = true;
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId, code });
    f.querySelector('#go').disabled = false;
    if (error) { f.querySelector('#err').textContent = traduzir(error.message); return; }
    iniciar();
  };
}

// ---------------------------------------------------------------- estrutura
const NAV = () => [['hoje', 'Hoje', I.hoje], ['pedidos', 'Pedidos', I.pedidos], ['producao', 'Produção', I.producao], ['estoque', 'Estoque', I.estoque], ['painel', 'Painel', I.painel], ...(admin() ? [['custos', 'Custos', I.custos]] : [])];
function shell(ativo, conteudo) {
  const novos = S.pedidos.filter((p) => p.status === 'recebido').length;
  const baixos = S.cat ? abaixoMinimo().length : 0;
  const bdg = (k) => (k === 'pedidos' && novos ? `<span class="badge">${novos}</span>` : k === 'estoque' && baixos ? `<span class="badge gold">${baixos}</span>` : '');
  const nome = S.perfil?.nome || S.user?.email || '';
  return `<div class="shell">
    <aside class="side">
      <a class="brand" href="#/hoje"><img src="assets/logo-completo.webp" alt="Porto Sweets"></a>
      <p class="side-eyebrow">Operação</p>
      ${NAV().slice(0, 4).map(([k, t, i]) => `<a href="#/${k}" class="nav ${ativo === k ? 'on' : ''}">${i}<span>${t}</span>${bdg(k)}</a>`).join('')}
      <p class="side-eyebrow">Gestão</p>
      ${NAV().slice(4).map(([k, t, i]) => `<a href="#/${k}" class="nav ${ativo === k ? 'on' : ''}">${i}<span>${t}</span>${bdg(k)}</a>`).join('')}
      <button class="side-cta" data-mais>${I.mais} Lançar</button>
      <div class="me"><span class="av">${esc(primeiroNome(nome).slice(0, 1).toUpperCase())}</span><div><b>${esc(primeiroNome(nome))}</b><small>${admin() ? 'Admin' : 'Produção'}</small></div><button id="sair" title="Sair">${I.sair}</button></div>
    </aside>
    <main><header class="mob-top"><img src="assets/logo-completo.webp" alt="Porto Sweets"><button class="av" id="sairMob" title="Sair">${esc(primeiroNome(nome).slice(0, 1).toUpperCase())}</button></header>${conteudo}</main>
    <nav class="tabbar">${NAV().slice(0, 5).map(([k, t, i]) => `<a href="#/${k}" class="${ativo === k ? 'on' : ''}">${i}<span>${t}</span>${bdg(k)}</a>`).join('')}</nav>
    <button class="fab" data-mais aria-label="Lançar">${I.mais}</button>
  </div>`;
}
function montar(ativo, conteudo) {
  app.innerHTML = shell(ativo, conteudo);
  const sair = async (e) => { e.preventDefault(); if (e.currentTarget.id === 'sairMob' && !confirm('Sair do sistema?')) return; await sb.auth.signOut(); location.hash = ''; telaEntrar(); };
  app.querySelector('#sair')?.addEventListener('click', sair);
  app.querySelector('#sairMob')?.addEventListener('click', sair);
  app.querySelectorAll('[data-mais]').forEach((b) => b.onclick = menuMais);
  ligarDicas(app);
  window.scrollTo(0, 0);
}
const cabeca = (olho, titulo, sub = '', acoes = '') => `<div class="top"><div><p class="eyebrow">${olho}</p><h1>${titulo}</h1>${sub ? `<p class="muted sub">${sub}</p>` : ''}</div>${acoes ? `<div class="top-act">${acoes}</div>` : ''}</div>`;
const skeleton = () => `<div class="sk"><i style="height:120px"></i><div class="sk-row"><i></i><i></i><i></i><i></i></div><i style="height:220px"></i></div>`;

// Painel lateral (sheet) genérico
function folha(titulo, corpo, aoMontar) {
  const el = document.createElement('div');
  el.className = 'sheet-wrap';
  el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="sheet-h"><h2>${titulo}</h2><button class="x" aria-label="Fechar">${I.x}</button></div><div class="sheet-b">${corpo}</div></div>`;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('on'));
  const fechar = () => { el.classList.remove('on'); setTimeout(() => el.remove(), 250); };
  el.querySelector('.x').onclick = fechar;
  el.addEventListener('click', (e) => { if (e.target === el) fechar(); });
  aoMontar?.(el, fechar);
  return fechar;
}
function menuMais() {
  folha('Lançar', `<div class="opts">
    <button data-o="recibo">${I.camera}<b>Compra com recibo</b><small>Foto do recibo, o sistema lê e você confere</small></button>
    <button data-o="compra">${I.recibo}<b>Compra manual</b><small>Digite os itens comprados</small></button>
    <button data-o="lote">${I.producao}<b>Lote de produção</b><small>Rendimento, perdas e tempo</small></button>
    <button data-o="pedido" disabled>${I.pedidos}<b>Pedido manual</b><small>WhatsApp ou Instagram · próxima etapa</small></button>
  </div>`, (el, fechar) => {
    el.querySelectorAll('[data-o]').forEach((b) => b.onclick = () => {
      fechar();
      setTimeout(() => ({ recibo: lerRecibo, compra: () => folhaCompra(), lote: () => folhaLote() })[b.dataset.o]?.(), 260);
    });
  });
}

function cartaoPedido(p, compacto = false) {
  const n = (p.itens || []).reduce((s, i) => s + i.qtd, 0);
  const mix = (p.itens || []).flatMap((it) => it.conteudo).slice(0, compacto ? 4 : 6);
  return `<a class="card order ${parado(p) ? 'stale' : ''} ${compacto ? 'compact' : ''}" href="#/pedidos/${p.numero}">
    <div class="o-h"><span class="n">${p.numero}</span><span class="tot num">${din(p.total_cents)}</span></div>
    <div class="who">${esc(p.cliente?.nome || '')}</div>
    <div class="mix">${mix.map((c) => bri(c.fudge, c.crust, 22)).join('')}<span class="small muted">${n} ${n === 1 ? 'caixa' : 'caixas'} · ${p.unidades} un</span></div>
    <div class="meta">${compacto ? '' : chip(p.status)}${p.livemode ? '' : '<span class="chip teste">Teste</span>'}<span>${I.relogio}${dataCurta(p.data_entrega)}${p.janela ? ` · ${esc(p.janela)}` : ''}</span><span>${p.tipo_entrega === 'entrega' ? I.carro + 'Entrega' : 'Retirada'}</span></div>
    ${parado(p) ? `<div class="stale-t">${I.alerta} Parado há ${duracao(desdeUltimaEtapa(p))}</div>` : ''}
  </a>`;
}

// ---------------------------------------------------------------- Hoje
function telaHoje() {
  const hoje = hojeCalgary(), amanha = somaDias(hoje, 1);
  const abertos = S.pedidos.filter((p) => ABERTOS.includes(p.status));
  const entregarHoje = abertos.filter((p) => p.data_entrega === hoje);
  const novos = abertos.filter((p) => p.status === 'recebido');
  const atrasados = abertos.filter((p) => p.data_entrega < hoje);
  const atencao = [...new Set([...abertos.filter(parado), ...atrasados])];
  const baixos = abaixoMinimo();
  const aProduzir = abertos.filter((p) => ['recebido', 'confirmado', 'em_producao'].includes(p.status) && p.data_entrega <= amanha);
  const rec = porRecheio(aProduzir);
  const unidades48 = Object.values(rec).reduce((s, v) => s + v, 0);
  const lotes48 = Object.values(rec).reduce((s, v) => s + Math.ceil(v / RENDE), 0);
  const cap = Number(S.cat.cfg.capacidade_dia_un || 200);
  const agendaPor = Object.fromEntries(S.cat.agenda.map((a) => [a.data, a]));
  const ocup = (d) => S.pedidos.filter((p) => valido(p) && p.data_entrega === d).reduce((s, p) => s + p.unidades, 0);
  const capDia = (d) => { const a = agendaPor[d]; if (a?.bloqueado) return 0; const dow = new Date(d + 'T12:00:00Z').getUTCDay(); if (!(S.cat.cfg.dias_semana_abertos || [1, 2, 3, 4, 5, 6]).includes(dow)) return 0; return a?.capacidade_un ?? cap; };

  // últimos 30 dias para os indicadores
  const ini30 = somaDias(hoje, -29);
  const dias30 = Array.from({ length: 30 }, (_, i) => somaDias(ini30, i));
  const val30 = S.pedidos.filter((p) => valido(p) && diaCalgary(p.criado_em) >= ini30);
  const receitaDia = dias30.map((d) => val30.filter((p) => diaCalgary(p.criado_em) === d).reduce((s, p) => s + p.total_cents, 0));
  const pedidosDia = dias30.map((d) => val30.filter((p) => diaCalgary(p.criado_em) === d).length);
  const receita30 = receitaDia.reduce((a, b) => a + b, 0);
  const liq30 = val30.reduce((s, p) => s + liquido(p), 0);
  const marg30 = val30.reduce((s, p) => s + margemPedido(p), 0);

  const prox14 = Array.from({ length: 14 }, (_, i) => somaDias(hoje, i));
  const graf14 = barras(prox14.map((d) => {
    const u = ocup(d), c = capDia(d);
    return { rotulo: `${semana(d)} ${diaMes(d)}`, valor: u, cor: c === 0 ? '#d9cfc3' : u >= c * 0.8 ? SERIE[2] : SERIE[0], dica: c === 0 ? `${dataCurta(d)}: fechado` : `${dataCurta(d)}: ${u} de ${c} un (${pct(u / c)})` };
  }), { linha: { valor: cap, rotulo: `capacidade ${cap} un/dia` }, altura: 210, titulo: 'Unidades agendadas nos próximos 14 dias' });

  const hora = Number(new Intl.DateTimeFormat('en-CA', { hour: 'numeric', hourCycle: 'h23', timeZone: FUSO }).format(new Date()));
  const saud = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
  const ocHoje = ocup(hoje), capHoje = capDia(hoje);

  const porJanela = {};
  for (const p of entregarHoje) (porJanela[p.janela || 'Sem janela'] ||= []).push(p);

  const html = `
    ${cabeca(new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: FUSO }).format(new Date()), `${saud}, <em>${esc(primeiroNome(S.perfil?.nome) || 'equipe')}</em>`)}
    ${!S.pedidos.some((p) => p.livemode) ? '<div class="banner">Só há pedidos de teste por enquanto. Eles entram nos números até o primeiro pedido real; depois saem sozinhos.</div>' : ''}
    <section class="hero">
      <div class="hero-main">
        <p class="eyebrow light">Produzir nas próximas 48 h</p>
        <div class="hero-n"><b class="num">${n0(unidades48)}</b><span>brigadeiros<br>${lotes48} ${lotes48 === 1 ? 'lote' : 'lotes'} de recheio</span></div>
        <div class="hero-mix">${Object.entries(rec).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([f, n]) => `<span>${bri(f, null, 26)}<b class="num">${n}</b></span>`).join('') || '<span class="muted-l">Nenhum pedido para produzir</span>'}</div>
      </div>
      <div class="hero-side">
        <div class="hs">${anel(capHoje ? ocHoje / capHoje : 0, '#e2be6a', 70)}<div><b class="num">${capHoje ? pct(ocHoje / capHoje) : '—'}</b><small>ocupação de hoje<br>${ocHoje} de ${capHoje || 0} un</small></div></div>
        <div class="hs"><span class="hs-ic">${I.carro}</span><div><b class="num">${entregarHoje.length}</b><small>${entregarHoje.length === 1 ? 'entrega ou retirada' : 'entregas e retiradas'} hoje</small></div></div>
        <div class="hs"><span class="hs-ic rasp">${I.pedidos}</span><div><b class="num">${novos.length}</b><small>${novos.length === 1 ? 'pedido novo' : 'pedidos novos'} para confirmar</small></div></div>
      </div>
    </section>

    <div class="kpis">
      <a class="card kpi" href="#/painel"><span class="k-l">Faturamento · 30 dias</span><b class="num">${din(receita30)}</b>${faisca(receitaDia, SERIE[0])}</a>
      <a class="card kpi" href="#/painel"><span class="k-l">Pedidos · 30 dias</span><b class="num">${val30.length}</b>${faisca(pedidosDia, SERIE[1])}</a>
      <a class="card kpi" href="#/painel"><span class="k-l">Ticket médio</span><b class="num">${din(val30.length ? receita30 / val30.length : 0)}</b><small class="muted">${val30.length ? `${n0(val30.reduce((s, p) => s + p.unidades, 0) / val30.length)} un por pedido` : 'sem pedidos'}</small></a>
      <a class="card kpi" href="#/painel"><span class="k-l">Margem de contribuição</span><b class="num">${liq30 ? pct(marg30 / liq30) : '—'}</b><small class="muted">depois de ingredientes, embalagem e Stripe</small></a>
    </div>

    ${atencao.length || baixos.length ? `<section class="block"><h2>${I.alerta} Precisa de atenção <span class="badge">${atencao.length + baixos.length}</span></h2>
      <div class="grid2">${atencao.map((p) => cartaoPedido(p)).join('')}
      ${baixos.map((x) => `<a class="card alertrow" href="#/estoque"><span class="ar-ic">${I.estoque}</span><div><b>${esc(x.nome)}</b><small>Estoque ${qtdUn(x.estoque, x.unidade)} · mínimo ${qtdUn(x.estoque_minimo, x.unidade)}</small></div><span class="link">Repor</span></a>`).join('')}</div></section>` : ''}

    <div class="cols">
      <section class="block card pad"><div class="bh"><h2>Agenda dos próximos 14 dias</h2><span class="legend inline"><span><b style="background:${SERIE[0]}"></b>agendado</span><span><b style="background:${SERIE[2]}"></b>acima de 80%</span><span><b style="background:#d9cfc3"></b>fechado</span></span></div>${graf14}</section>
      <section class="block card pad"><div class="bh"><h2>Produzir hoje e amanhã</h2><a class="link" href="#/producao">Abrir produção</a></div>
        ${Object.keys(rec).length ? `<div class="prodlist">${Object.entries(rec).sort((a, b) => b[1] - a[1]).map(([f, n]) => {
          const r = S.cat.recheios.find((x) => x.id === f); const lp = r ? lotesPossiveis(r.ficha_id) : { lotes: Infinity }; const need = Math.ceil(n / RENDE);
          const ok = lp.lotes === Infinity || lp.lotes >= need;
          return `<div class="pl">${bri(f, null, 36)}<div><b>${esc(S.cat.r[f] || f)}</b><small>${n} un · ${need} ${need === 1 ? 'lote' : 'lotes'}</small></div><span class="pill ${ok ? 'ok' : 'bad'}">${ok ? 'Estoque ok' : `Estoque dá ${lp.lotes}`}</span></div>`;
        }).join('')}</div>` : '<div class="empty"><p>Nada para produzir hoje e amanhã.</p><a class="link" href="#/pedidos">Ver pedidos</a></div>'}
      </section>
    </div>

    <section class="block"><h2>Entregar e retirar hoje</h2>${entregarHoje.length ? Object.entries(porJanela).map(([j, ps]) => `<div class="janela"><span class="j-h">${esc(j)}</span><div class="list">${ps.map((p) => cartaoPedido(p)).join('')}</div></div>`).join('') : '<div class="card empty"><p>Nenhuma entrega ou retirada hoje.</p></div>'}</section>
    <section class="block"><h2>Novos para confirmar</h2>${novos.length ? `<div class="grid2">${novos.map((p) => cartaoPedido(p)).join('')}</div>` : '<div class="card empty"><p>Nenhum pedido novo. Assim que alguém pagar no site, ele aparece aqui.</p></div>'}</section>`;
  montar('hoje', html);
}

// ---------------------------------------------------------------- Pedidos
function telaPedidos() {
  const grupos = { abertos: (p) => ABERTOS.includes(p.status), ...Object.fromEntries(ABERTOS.map((s) => [s, (p) => p.status === s])), entregue: (p) => p.status === 'entregue', cancelado: (p) => ['cancelado', 'expirado'].includes(p.status), todos: () => true };
  const nomes = { abertos: 'Em aberto', ...Object.fromEntries(ABERTOS.map((s) => [s, ETAPAS[s]])), entregue: 'Entregues', cancelado: 'Cancelados', todos: 'Todos' };
  if (!S.vista) S.vista = window.innerWidth > 1100 ? 'quadro' : 'lista';
  const q = S.busca.trim().toLowerCase();
  const busca = (p) => !q || `${p.numero} ${p.cliente?.nome || ''} ${p.cliente?.telefone || ''}`.toLowerCase().includes(q);
  const lista = S.pedidos.filter(grupos[S.filtro]).filter(busca);
  const quadro = S.vista === 'quadro' && S.filtro === 'abertos';
  const html = `${cabeca('Pedidos', 'Todos os <em>pedidos</em>', `${S.pedidos.filter(grupos.abertos).length} em aberto · ${S.pedidos.filter((p) => p.status === 'recebido').length} para confirmar`,
      `<label class="search">${I.busca}<input id="q" placeholder="Nome, número ou telefone" value="${esc(S.busca)}"></label>
       <div class="seg-ctl"><button data-v="quadro" class="${S.vista === 'quadro' ? 'on' : ''}">Quadro</button><button data-v="lista" class="${S.vista === 'lista' ? 'on' : ''}">Lista</button></div>`)}
    <div class="filters">${Object.keys(grupos).map((k) => `<button data-f="${k}" class="${S.filtro === k ? 'on' : ''}">${nomes[k]}<small>${S.pedidos.filter(grupos[k]).length}</small></button>`).join('')}</div>
    ${quadro ? `<div class="board">${ABERTOS.map((s) => { const ps = lista.filter((p) => p.status === s); return `<div class="col"><div class="col-h">${chip(s)}<span class="num">${ps.length}</span></div>${ps.map((p) => cartaoPedido(p, true)).join('') || '<p class="col-empty">Vazio</p>'}</div>`; }).join('')}</div>`
      : lista.length ? `<div class="grid2">${lista.map((p) => cartaoPedido(p)).join('')}</div>` : '<div class="card empty"><p>Nenhum pedido aqui.</p></div>'}`;
  montar('pedidos', html);
  app.querySelectorAll('[data-f]').forEach((b) => b.onclick = () => { S.filtro = b.dataset.f; telaPedidos(); });
  app.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => { S.vista = b.dataset.v; if (S.vista === 'quadro') S.filtro = 'abertos'; telaPedidos(); });
  const qi = app.querySelector('#q');
  qi.oninput = () => { S.busca = qi.value; clearTimeout(qi.t); qi.t = setTimeout(() => { telaPedidos(); const n = app.querySelector('#q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
}

// ---------------------------------------------------------------- Detalhe do pedido
async function telaPedido(numero) {
  montar('pedidos', skeleton());
  const { data: p, error } = await sb.from('pedidos').select('*, cliente:clientes(nome, email, telefone, aceita_novidades), itens:pedido_itens(nome, qtd, preco_unit_cents, conteudo), etapas:pedido_etapas(status, em, por, nota)').eq('numero', numero).maybeSingle();
  if (error || !p) { montar('pedidos', '<div class="card empty"><p>Pedido não encontrado.</p><a class="link" href="#/pedidos">Voltar</a></div>'); return; }
  const { data: equipe } = await sb.from('perfis').select('id, nome');
  const nomeDe = Object.fromEntries((equipe || []).map((x) => [x.id, x.nome]));
  const etapas = (p.etapas || []).sort((a, b) => a.em.localeCompare(b.em));
  const prox = proxima(p);
  const primeiro = primeiroNome(p.cliente?.nome);
  const msgWa = {
    recebido: `Oi, ${primeiro}! Aqui é da Porto Sweets. Recebemos seu pedido ${p.numero} para ${dataCurta(p.data_entrega)}${p.janela ? `, ${p.janela}` : ''}. Está tudo certo com os detalhes?`,
    confirmado: `Oi, ${primeiro}! Seu pedido ${p.numero} está confirmado para ${dataCurta(p.data_entrega)}.`,
    em_producao: `Oi, ${primeiro}! Seus brigadeiros do pedido ${p.numero} estão sendo feitos agora.`,
    pronto: p.tipo_entrega === 'retirada' ? `Oi, ${primeiro}! Seu pedido ${p.numero} está pronto para retirada.` : `Oi, ${primeiro}! Seu pedido ${p.numero} está pronto e sai para entrega em breve.`,
    em_entrega: `Oi, ${primeiro}! Seu pedido ${p.numero} saiu para entrega.`,
    entregue: `Oi, ${primeiro}! Obrigado pelo pedido ${p.numero}. Se puder, conta pra gente o que achou dos brigadeiros?`,
  }[p.status] || `Oi, ${primeiro}! Aqui é da Porto Sweets, sobre o pedido ${p.numero}.`;
  const wa = p.cliente?.telefone ? `https://wa.me/${telWa(p.cliente.telefone)}?text=${encodeURIComponent(msgWa)}` : null;
  const liq = liquido(p);
  const margem = p.custo_estimado_cents != null ? (liq - p.custo_estimado_cents - (p.stripe_taxa_cents || 0)) / Math.max(liq, 1) : null;
  const fluxo = ['recebido', 'confirmado', 'em_producao', 'pronto', ...(p.tipo_entrega === 'entrega' ? ['em_entrega'] : []), 'entregue'];
  const idx = fluxo.indexOf(p.status);

  const html = `<a class="back" href="#/pedidos">${I.voltar} Pedidos</a>
    ${cabeca(`Pedido ${p.livemode ? '' : '· teste'}`, `${p.numero} · <em>${esc(primeiro)}</em>`, `${dataCurta(p.data_entrega)}${p.janela ? ` · ${esc(p.janela)}` : ''} · ${p.tipo_entrega === 'entrega' ? 'Entrega' : 'Retirada'}`,
      wa ? `<a class="btn wa" href="${wa}" target="_blank" rel="noopener">${I.wa} WhatsApp</a>` : '')}
    ${!['cancelado', 'expirado'].includes(p.status) ? `<ol class="stepper">${fluxo.map((s, i) => `<li class="${i < idx ? 'done' : i === idx ? 'now' : ''}"><i></i><span>${ETAPAS[s]}</span></li>`).join('')}</ol>` : `<p>${chip(p.status)}</p>`}
    <div class="detail"><div>
      <div class="card box"><h3>Caixas <small class="muted">${p.unidades} brigadeiros</small></h3>
        ${(p.itens || []).map((it) => `<div class="caixa"><div class="cx-h"><b>${it.qtd}× ${esc(it.nome)}</b><span class="num muted">${din(it.preco_unit_cents * it.qtd)}</span></div><ul>${it.conteudo.map((c) => `<li>${bri(c.fudge, c.crust, 30)}<span><b class="num">${c.qty * it.qtd}×</b> ${esc(combo(c.fudge, c.crust))}</span></li>`).join('')}</ul></div>`).join('')}
      </div>
      <div class="card box"><h3>Cliente e entrega</h3><dl class="kv">
        <dt>Cliente</dt><dd>${esc(p.cliente?.nome)}</dd>
        <dt>Telefone</dt><dd>${p.cliente?.telefone ? `<a href="tel:${esc(p.cliente.telefone)}">${esc(p.cliente.telefone)}</a>` : '—'}</dd>
        <dt>E-mail</dt><dd>${p.cliente?.email ? `<a href="mailto:${esc(p.cliente.email)}">${esc(p.cliente.email)}</a>` : '—'}</dd>
        <dt>${p.tipo_entrega === 'entrega' ? 'Endereço' : 'Retirada'}</dt><dd>${p.tipo_entrega === 'entrega' ? `${esc(p.endereco)}, ${esc(p.cep)}` : 'Local combinado com o cliente'}</dd>
        ${p.observacoes ? `<dt>Observações</dt><dd>${esc(p.observacoes)}</dd>` : ''}
        <dt>Idioma</dt><dd>${p.idioma === 'en' ? 'Inglês' : 'Português'}${p.cliente?.aceita_novidades ? ' · aceita novidades' : ''}</dd>
      </dl></div>
      <div class="card box"><h3>Notas internas</h3>
        <label class="field"><textarea id="notas" rows="3" placeholder="O que foi combinado no WhatsApp, recados para a produção…">${esc(p.notas_internas || '')}</textarea></label>
        <p style="margin:10px 0 0"><button class="btn ghost sm" id="salvarNotas">Salvar nota</button></p>
      </div>
    </div>
    <div>
      <div class="card box money"><h3>Valores</h3>
        <div class="sum"><span>Subtotal</span><span class="num">${din(p.subtotal_cents)}</span></div>
        ${p.desconto_cents ? `<div class="sum"><span>Desconto <span class="chip gold">${esc(p.codigo_promo || '')}</span></span><span class="num">−${din(p.desconto_cents)}</span></div>` : ''}
        ${p.tipo_entrega === 'entrega' ? `<div class="sum"><span>Frete</span><span class="num">${p.frete_cents ? din(p.frete_cents) : 'Grátis'}</span></div>` : ''}
        <div class="sum total"><span>Total pago</span><span class="num">${din(p.total_cents)}</span></div>
        ${admin() && margem != null ? `<div class="breakdown">${segmentos([
          { rotulo: 'Ingredientes e embalagem', valor: p.custo_estimado_cents || 0, cor: SERIE[3] },
          { rotulo: 'Taxa Stripe', valor: p.stripe_taxa_cents || 0, cor: SERIE[1] },
          { rotulo: 'Margem', valor: Math.max(0, liq - (p.custo_estimado_cents || 0) - (p.stripe_taxa_cents || 0)), cor: SERIE[4] },
        ], { fmt: din })}<p class="mg"><b class="num">${pct(margem)}</b> de margem de contribuição</p></div>` : ''}
      </div>
      <div class="card box"><h3>Linha do tempo</h3><ol class="timeline">${etapas.map((e, i) => `<li><div><b>${ETAPAS[e.status] || e.status}</b><small>${horaCurta(e.em)}${e.por ? ` · ${esc(nomeDe[e.por] || '')}` : ' · automático'}${i ? ` · ${duracao(new Date(e.em) - new Date(etapas[i - 1].em))} depois` : ''}</small>${e.nota ? `<small>${esc(e.nota)}</small>` : ''}</div></li>`).join('')}</ol></div>
      ${admin() && ABERTOS.includes(p.status) ? '<button class="btn ghost wide danger" id="cancelar">Cancelar pedido</button>' : ''}
    </div></div>
    ${prox ? `<div class="sticky-action"><button class="btn wide" id="avancar">${prox[1]}</button></div>` : ''}`;
  montar('pedidos', html);

  app.querySelector('#avancar')?.addEventListener('click', async (e) => {
    e.currentTarget.disabled = true;
    const { data, error } = await sb.from('pedidos').update({ status: prox[0] }).eq('id', p.id).eq('status', p.status).select('id');
    if (error || !data?.length) toast(error ? 'Não foi possível salvar. Tente de novo.' : 'Outra pessoa já mudou este pedido. Atualizando…');
    else toast(`${p.numero}: ${ETAPAS[prox[0]]}${prox[0] === 'pronto' ? ' · embalagens baixadas do estoque' : ''}`);
    await Promise.all([carregarPedidos(), carregarCatalogo(true)]); telaPedido(numero);
  });
  app.querySelector('#salvarNotas').addEventListener('click', async () => {
    const { error } = await sb.from('pedidos').update({ notas_internas: app.querySelector('#notas').value.trim() || null }).eq('id', p.id);
    toast(error ? 'Não foi possível salvar a nota.' : 'Nota salva');
  });
  app.querySelector('#cancelar')?.addEventListener('click', async () => {
    const motivo = prompt('Motivo do cancelamento (o reembolso no Stripe é feito à parte):');
    if (!motivo) return;
    const { error } = await sb.from('pedidos').update({ status: 'cancelado', notas_internas: [p.notas_internas, `Cancelado: ${motivo}`].filter(Boolean).join('\n') }).eq('id', p.id);
    toast(error ? 'Não foi possível cancelar.' : 'Pedido cancelado. Lembre de reembolsar no Stripe.');
    await carregarPedidos(); telaPedido(numero);
  });
}

// ---------------------------------------------------------------- Produção
async function telaProducao() {
  montar('producao', skeleton());
  const { data: lotes } = await sb.from('lotes').select('*').order('criado_em', { ascending: false }).limit(40);
  const hoje = hojeCalgary();
  const per = S.aba.prod || 2;
  const fim = somaDias(hoje, per - 1);
  const alvo = S.pedidos.filter((p) => ['recebido', 'confirmado', 'em_producao'].includes(p.status) && p.data_entrega <= fim);
  const rec = porRecheio(alvo), cro = porCrosta(alvo);
  const unid = alvo.reduce((s, p) => s + p.unidades, 0);
  // necessidade total de ingredientes (recheios por lote inteiro + crostas por unidade)
  const nec = {};
  for (const [f, n] of Object.entries(rec)) { const r = S.cat.recheios.find((x) => x.id === f); if (!r) continue; const l = Math.ceil(n / RENDE); for (const it of itensFicha(r.ficha_id)) nec[it.ingrediente_id] = (nec[it.ingrediente_id] || 0) + it.qtd * l; }
  for (const [c, n] of Object.entries(cro)) { const cr = S.cat.crostas.find((x) => x.id === c); if (!cr?.ficha_id) continue; for (const it of itensFicha(cr.ficha_id)) nec[it.ingrediente_id] = (nec[it.ingrediente_id] || 0) + it.qtd * n; }
  const falta = Object.entries(nec).map(([id, q]) => ({ ing: S.cat.ingPor[id], q, tem: Number(S.cat.ingPor[id]?.estoque || 0) })).filter((x) => x.ing).sort((a, b) => (a.tem - a.q) / (a.q || 1) - (b.tem - b.q) / (b.q || 1));
  const faltando = falta.filter((x) => x.tem < x.q);
  const l30 = (lotes || []).filter((l) => l.data >= somaDias(hoje, -29));
  const plan = l30.reduce((s, l) => s + (l.unidades_planejadas || 0), 0), real = l30.reduce((s, l) => s + (l.unidades_reais || 0), 0), perd = l30.reduce((s, l) => s + (l.perdas || 0), 0);
  const minL = l30.filter((l) => l.minutos).reduce((s, l) => s + l.minutos / l.lotes, 0) / Math.max(1, l30.filter((l) => l.minutos).length);

  const html = `${cabeca('Produção', 'O que vai para a <em>panela</em>', `${alvo.length} ${alvo.length === 1 ? 'pedido' : 'pedidos'} · ${n0(unid)} brigadeiros`,
      `<div class="seg-ctl">${[[1, 'Hoje'], [2, 'Hoje e amanhã'], [7, '7 dias']].map(([v, t]) => `<button data-p="${v}" class="${per === v ? 'on' : ''}">${t}</button>`).join('')}</div><button class="btn sm" data-lote>${I.mais} Registrar lote</button>`)}
    <div class="kpis">
      <div class="card kpi"><span class="k-l">Lotes de recheio</span><b class="num">${Object.values(rec).reduce((s, v) => s + Math.ceil(v / RENDE), 0)}</b><small class="muted">${RENDE} un por lote</small></div>
      <div class="card kpi"><span class="k-l">Ingredientes em falta</span><b class="num ${faltando.length ? 'neg' : ''}">${faltando.length}</b><small class="muted">${faltando.length ? 'veja a lista abaixo' : 'estoque cobre tudo'}</small></div>
      <div class="card kpi"><span class="k-l">Rendimento real · 30 dias</span><b class="num">${plan ? pct(real / plan) : '—'}</b><small class="muted">${plan ? `${n0(real)} de ${n0(plan)} planejados` : 'registre lotes para medir'}</small></div>
      <div class="card kpi"><span class="k-l">Perdas · minutos por lote</span><b class="num">${real + perd ? pct(perd / (real + perd)) : '—'}</b><small class="muted">${l30.some((l) => l.minutos) ? `${n0(minL)} min por lote` : 'sem tempo registrado'}</small></div>
    </div>
    <div class="cols">
      <section class="block card pad"><div class="bh"><h2>Recheios</h2><span class="muted small">arredondado para lotes inteiros</span></div>
        ${Object.keys(rec).length ? `<table class="tbl"><thead><tr><th>Recheio</th><th class="r">Unidades</th><th class="r">Lotes</th><th class="r">Estoque permite</th><th></th></tr></thead><tbody>${Object.entries(rec).sort((a, b) => b[1] - a[1]).map(([f, n]) => {
          const r = S.cat.recheios.find((x) => x.id === f); const lp = r ? lotesPossiveis(r.ficha_id) : { lotes: Infinity }; const need = Math.ceil(n / RENDE);
          return `<tr><td><span class="tc">${bri(f, null, 28)}${esc(S.cat.r[f] || f)}</span></td><td class="r num">${n}</td><td class="r num"><b>${need}</b></td><td class="r"><span class="pill ${lp.lotes >= need ? 'ok' : 'bad'}">${lp.lotes === Infinity ? '—' : `${lp.lotes} ${lp.lotes === 1 ? 'lote' : 'lotes'}`}</span>${lp.lotes < need && lp.gargalo ? `<small class="muted d-block">falta ${esc(S.cat.ingPor[lp.gargalo]?.nome)}</small>` : ''}</td><td class="r"><button class="link" data-lote="${r?.ficha_id || ''}">Registrar</button></td></tr>`;
        }).join('')}</tbody></table>` : '<div class="empty"><p>Nenhum recheio para este período.</p></div>'}
      </section>
      <section class="block card pad"><div class="bh"><h2>Crostas</h2><span class="muted small">por unidade</span></div>
        ${Object.keys(cro).length ? horizontais(Object.entries(cro).sort((a, b) => b[1] - a[1]).map(([c, n]) => ({ rotulo: S.cat.c[c] || c, valor: n, cor: SERIE[2], marcador: bri('branquinho', c, 20) })), { fmt: (v) => `${v} un` }) : '<div class="empty"><p>Nenhuma crosta para este período.</p></div>'}
      </section>
    </div>
    <section class="block card pad"><div class="bh"><h2>Ingredientes necessários × estoque</h2><a class="link" href="#/estoque">Abrir estoque</a></div>
      ${falta.length ? `<table class="tbl"><thead><tr><th>Ingrediente</th><th class="r">Precisa</th><th class="r">Em estoque</th><th>Cobertura</th></tr></thead><tbody>${falta.map((x) => { const f = x.q ? x.tem / x.q : 1; return `<tr><td>${esc(x.ing.nome)}</td><td class="r num">${qtdUn(x.q, x.ing.unidade)}</td><td class="r num">${qtdUn(x.tem, x.ing.unidade)}</td><td><span class="lvl ${f < 1 ? 'bad' : f < 1.5 ? 'warn' : ''}"><i style="width:${Math.min(100, f * 66)}%"></i></span><small class="${f < 1 ? 'neg' : 'muted'}">${f < 1 ? `faltam ${qtdUn(x.q - x.tem, x.ing.unidade)}` : `${f.toFixed(1)}×`}</small></td></tr>`; }).join('')}</tbody></table>` : '<div class="empty"><p>Sem necessidade de ingredientes no período.</p></div>'}
    </section>
    <section class="block card pad"><div class="bh"><h2>Lotes registrados</h2></div>
      ${(lotes || []).length ? `<table class="tbl"><thead><tr><th>Data</th><th>Ficha</th><th class="r">Lotes</th><th class="r">Planejado</th><th class="r">Real</th><th class="r">Perdas</th><th class="r">Min</th></tr></thead><tbody>${lotes.map((l) => `<tr><td>${dataCurta(l.data)}</td><td>${esc(ficha(l.ficha_id)?.nome || l.ficha_id)}</td><td class="r num">${l.lotes}</td><td class="r num">${l.unidades_planejadas ?? '—'}</td><td class="r num">${l.unidades_reais ?? '—'}</td><td class="r num">${l.perdas || 0}</td><td class="r num">${l.minutos ?? '—'}</td></tr>`).join('')}</tbody></table>` : '<div class="empty"><p>Nenhum lote registrado ainda. Ao registrar, os ingredientes saem do estoque e o rendimento real entra nos números.</p><button class="btn sm" data-lote>Registrar primeiro lote</button></div>'}
    </section>`;
  montar('producao', html);
  app.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => { S.aba.prod = Number(b.dataset.p); telaProducao(); });
  app.querySelectorAll('[data-lote]').forEach((b) => b.onclick = () => folhaLote(b.dataset.lote || ''));
}

function folhaLote(fichaId = '') {
  const fichasR = S.cat.fichas.filter((f) => f.tipo === 'recheio');
  folha('Registrar lote', `<form id="fl" class="form">
    <label class="field"><span>Recheio</span><select name="ficha" required>${fichasR.map((f) => `<option value="${f.id}" ${f.id === fichaId ? 'selected' : ''}>${esc(f.nome)}</option>`).join('')}</select></label>
    <div class="row2"><label class="field"><span>Lotes</span><input name="lotes" type="number" min="0.5" step="0.5" value="1" required></label>
    <label class="field"><span>Unidades boas</span><input name="un" type="number" min="0" step="1" placeholder="${RENDE}" required></label></div>
    <div class="row2"><label class="field"><span>Perdas (un)</span><input name="perdas" type="number" min="0" step="1" value="0"></label>
    <label class="field"><span>Tempo (min)</span><input name="min" type="number" min="0" step="5" placeholder="90"></label></div>
    <div class="note" id="consumo"></div>
    <p class="err" id="err"></p><button class="btn wide">Registrar e baixar do estoque</button></form>`, (el, fechar) => {
    const f = el.querySelector('#fl');
    const atual = () => {
      const fid = f.ficha.value, l = Number(f.lotes.value || 0);
      f.un.placeholder = Math.round(l * (ficha(fid)?.rendimento_un || RENDE));
      el.querySelector('#consumo').innerHTML = `<b>Sai do estoque:</b> ${itensFicha(fid).map((x) => `${esc(S.cat.ingPor[x.ingrediente_id]?.nome)} ${qtdUn(x.qtd * l, S.cat.ingPor[x.ingrediente_id]?.unidade)}`).join(' · ')}`;
    };
    f.oninput = atual; atual();
    f.onsubmit = async (e) => {
      e.preventDefault();
      const b = f.querySelector('button'); b.disabled = true;
      const { error } = await sb.rpc('registrar_lote', { p_ficha: f.ficha.value, p_lotes: Number(f.lotes.value), p_unidades: Number(f.un.value || f.un.placeholder), p_perdas: Number(f.perdas.value || 0), p_minutos: f.min.value ? Number(f.min.value) : null });
      b.disabled = false;
      if (error) { el.querySelector('#err').textContent = /function|schema cache/i.test(error.message) ? 'A função de lotes ainda não foi instalada no banco.' : error.message; return; }
      fechar(); toast('Lote registrado e estoque atualizado'); await carregarCatalogo(true); rota();
    };
  });
}

// ---------------------------------------------------------------- Estoque
async function telaEstoque() {
  montar('estoque', skeleton());
  const [{ data: compras }, { data: movs }] = await Promise.all([
    sb.from('compras').select('id, data, total_cents, simulada, leitura_status, nota, criado_em, fornecedor:fornecedores(nome), itens:compra_itens(ingrediente_id, embalagem_id, descricao_recibo, qtd, preco_total_cents)').order('data', { ascending: false }).limit(60),
    sb.from('movimentos_estoque').select('id, ingrediente_id, embalagem_id, tipo, qtd, custo_unit, nota, criado_em').order('criado_em', { ascending: false }).limit(80),
  ]);
  const aba = S.aba.est || 'ing';
  const ing = S.cat.ing.filter((x) => x.ativo !== false);
  const valorIng = ing.reduce((s, x) => s + Math.max(0, x.estoque) * x.custo_unit, 0);
  const valorEmb = S.cat.emb.reduce((s, x) => s + Math.max(0, x.estoque) * x.custo_unit, 0);
  const baixos = abaixoMinimo();
  const hoje = hojeCalgary();
  const gasto30 = (compras || []).filter((c) => c.data >= somaDias(hoje, -29)).reduce((s, c) => s + (c.total_cents || 0), 0);
  const ult = (compras || [])[0];
  const temSim = (compras || []).some((c) => c.simulada);
  // gasto por fornecedor
  const porForn = {};
  for (const c of compras || []) porForn[c.fornecedor?.nome || 'Sem fornecedor'] = (porForn[c.fornecedor?.nome || 'Sem fornecedor'] || 0) + (c.total_cents || 0);
  // valor por categoria (onde o dinheiro está parado)
  const top = ing.map((x) => ({ rotulo: x.nome, valor: Math.max(0, x.estoque) * x.custo_unit })).filter((x) => x.valor > 0).sort((a, b) => b.valor - a.valor).slice(0, 6);

  const nivel = (x) => { const m = Number(x.estoque_minimo) || 0; const e = Number(x.estoque) || 0; const f = m ? e / (m * 3) : e > 0 ? 1 : 0; return `<span class="lvl ${m && e < m ? 'bad' : m && e < m * 1.5 ? 'warn' : ''}"><i style="width:${Math.min(100, f * 100)}%"></i>${m ? `<em style="left:33.3%"></em>` : ''}</span>`; };
  const linhasIng = ing.map((x) => `<tr class="${Number(x.estoque_minimo) && Number(x.estoque) < Number(x.estoque_minimo) ? 'row-bad' : ''}">
      <td><b>${esc(x.nome)}</b>${(x.alergenos || []).length ? `<div class="alg">${x.alergenos.map((a) => `<span>${esc(a)}</span>`).join('')}</div>` : ''}</td>
      <td class="r num">${qtdUn(x.estoque, x.unidade)}</td>
      <td>${nivel(x)}<small class="muted">mín. ${qtdUn(x.estoque_minimo, x.unidade)}</small></td>
      <td class="r num">${custoBase(x.custo_unit, x.unidade)}</td>
      <td class="r num">${dol(Math.max(0, x.estoque) * x.custo_unit)}</td>
      <td class="r"><button class="link" data-contar="${x.id}">Contar</button></td></tr>`).join('');
  const linhasEmb = S.cat.emb.map((x) => `<tr><td><b>${esc(x.nome)}</b></td><td class="r num">${n0(x.estoque)} un</td><td>${nivel(x)}<small class="muted">mín. ${n0(x.estoque_minimo)}</small></td><td class="r num">${dol(x.custo_unit)}/un</td><td class="r num">${dol(Math.max(0, x.estoque) * x.custo_unit)}</td><td></td></tr>`).join('');
  const nomeItem = (i) => S.cat.ingPor[i.ingrediente_id]?.nome || S.cat.embPor[i.embalagem_id]?.nome || i.descricao_recibo || '—';
  const unItem = (i) => S.cat.ingPor[i.ingrediente_id]?.unidade || 'un';

  const corpo = {
    ing: `<table class="tbl"><thead><tr><th>Ingrediente</th><th class="r">Saldo</th><th>Nível</th><th class="r">Custo médio</th><th class="r">Valor</th><th></th></tr></thead><tbody>${linhasIng}</tbody></table>`,
    emb: `<table class="tbl"><thead><tr><th>Embalagem</th><th class="r">Saldo</th><th>Nível</th><th class="r">Custo</th><th class="r">Valor</th><th></th></tr></thead><tbody>${linhasEmb}</tbody></table>`,
    compras: (compras || []).length ? `<div class="compras">${compras.map((c) => `<details class="compra"><summary><div><b>${esc(c.fornecedor?.nome || 'Sem fornecedor')}</b>${c.simulada ? ' <span class="chip teste">Simulada</span>' : ''}${c.leitura_status === 'confirmada' ? ' <span class="chip gold">Recibo lido</span>' : ''}<small>${dataCurta(c.data)} · ${c.itens.length} ${c.itens.length === 1 ? 'item' : 'itens'}</small></div><b class="num">${din(c.total_cents)}</b></summary>
        <table class="tbl"><tbody>${c.itens.map((i) => `<tr><td>${esc(nomeItem(i))}${i.descricao_recibo && i.descricao_recibo !== nomeItem(i) ? `<small class="muted d-block">${esc(i.descricao_recibo)}</small>` : ''}</td><td class="r num">${qtdUn(i.qtd, unItem(i))}</td><td class="r num">${din(i.preco_total_cents)}</td><td class="r num muted">${custoBase(i.preco_total_cents / 100 / i.qtd, unItem(i))}</td></tr>`).join('')}</tbody></table></details>`).join('')}</div>` : '<div class="empty"><p>Nenhuma compra lançada.</p></div>',
    movs: (movs || []).length ? `<table class="tbl"><thead><tr><th>Quando</th><th>Item</th><th>Tipo</th><th class="r">Quantidade</th><th>Nota</th></tr></thead><tbody>${movs.map((m) => `<tr><td>${horaCurta(m.criado_em)}</td><td>${esc(S.cat.ingPor[m.ingrediente_id]?.nome || S.cat.embPor[m.embalagem_id]?.nome || '')}</td><td><span class="chip mv-${m.tipo}">${({ entrada: 'Entrada', saida: 'Saída', ajuste: 'Ajuste', perda: 'Perda' })[m.tipo]}</span></td><td class="r num ${m.qtd < 0 ? 'neg' : ''}">${m.qtd > 0 ? '+' : ''}${qtdUn(m.qtd, S.cat.ingPor[m.ingrediente_id]?.unidade || 'un')}</td><td class="muted small">${esc(m.nota || '')}</td></tr>`).join('')}</tbody></table>` : '<div class="empty"><p>Nenhuma movimentação ainda.</p></div>',
  }[aba];

  const html = `${cabeca('Estoque', 'Despensa e <em>compras</em>', `${ing.length} ingredientes · ${S.cat.emb.length} embalagens`,
      `<button class="btn ghost sm" data-compra>${I.recibo} Compra manual</button><button class="btn sm" data-recibo>${I.camera} Ler recibo</button>`)}
    ${temSim ? `<div class="banner">Há compras simuladas para teste (marcadas como “Simulada”).${admin() ? ' <button class="link" id="apagarSim">Apagar simulação</button>' : ''}</div>` : ''}
    <div class="kpis">
      <div class="card kpi"><span class="k-l">Valor em estoque</span><b class="num">${dol(valorIng + valorEmb)}</b><small class="muted">${dol(valorIng)} ingredientes · ${dol(valorEmb)} embalagens</small></div>
      <div class="card kpi"><span class="k-l">Abaixo do mínimo</span><b class="num ${baixos.length ? 'neg' : ''}">${baixos.length}</b><small class="muted">${baixos.length ? esc(baixos.slice(0, 2).map((x) => x.nome).join(', ')) + (baixos.length > 2 ? '…' : '') : 'tudo em ordem'}</small></div>
      <div class="card kpi"><span class="k-l">Compras · 30 dias</span><b class="num">${din(gasto30)}</b><small class="muted">${(compras || []).filter((c) => c.data >= somaDias(hoje, -29)).length} compras</small></div>
      <div class="card kpi"><span class="k-l">Última compra</span><b class="num">${ult ? new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(ult.data + 'T12:00:00Z')) : '—'}</b><small class="muted">${ult ? esc(ult.fornecedor?.nome || '') : 'nenhuma ainda'}</small></div>
    </div>
    ${top.length || Object.keys(porForn).length ? `<div class="cols">
      <section class="block card pad"><div class="bh"><h2>Onde o dinheiro está parado</h2><span class="muted small">maiores valores em estoque</span></div>${horizontais(top, { fmt: (v) => dol(v), cor: SERIE[3] })}</section>
      <section class="block card pad"><div class="bh"><h2>Compras por fornecedor</h2></div>${horizontais(Object.entries(porForn).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ rotulo: k, valor: v })), { fmt: din, cor: SERIE[1] })}</section>
    </div>` : ''}
    <div class="tabs">${[['ing', 'Ingredientes'], ['emb', 'Embalagens'], ['compras', 'Compras'], ['movs', 'Movimentações']].map(([k, t]) => `<button data-a="${k}" class="${aba === k ? 'on' : ''}">${t}</button>`).join('')}</div>
    <section class="card pad tblwrap">${corpo}</section>`;
  montar('estoque', html);
  app.querySelectorAll('[data-a]').forEach((b) => b.onclick = () => { S.aba.est = b.dataset.a; telaEstoque(); });
  app.querySelector('[data-compra]').onclick = () => folhaCompra();
  app.querySelector('[data-recibo]').onclick = lerRecibo;
  app.querySelectorAll('[data-contar]').forEach((b) => b.onclick = () => folhaContar(S.cat.ingPor[b.dataset.contar]));
  app.querySelector('#apagarSim')?.addEventListener('click', async () => {
    if (!confirm('Apagar todas as compras simuladas e devolver o estoque ao que era antes delas?')) return;
    const { data, error } = await sb.rpc('apagar_simulacao');
    toast(error ? 'Não foi possível apagar.' : `${data} compras simuladas apagadas`);
    await carregarCatalogo(true); telaEstoque();
  });
}

function folhaContar(x) {
  folha(`Contar ${esc(x.nome)}`, `<form id="fc" class="form"><p class="muted">O sistema diz que há <b>${qtdUn(x.estoque, x.unidade)}</b>. Pese ou conte e digite o que há de verdade; a diferença vira um ajuste.</p>
    <label class="field"><span>Quantidade real (${x.unidade})</span><input name="q" type="number" step="any" min="0" value="${Math.max(0, Math.round(x.estoque))}" required></label>
    <label class="field"><span>Mínimo para alerta (${x.unidade})</span><input name="min" type="number" step="any" min="0" value="${Number(x.estoque_minimo) || 0}"></label>
    <p class="err" id="err"></p><button class="btn wide">Salvar contagem</button></form>`, (el, fechar) => {
    const f = el.querySelector('#fc');
    f.onsubmit = async (e) => {
      e.preventDefault();
      const { error } = await sb.rpc('ajustar_estoque', { p_ingrediente: x.id, p_contado: Number(f.q.value), p_nota: 'contagem' });
      if (error) { el.querySelector('#err').textContent = /function|schema cache/i.test(error.message) ? 'A função de contagem ainda não foi instalada no banco.' : error.message; return; }
      if (Number(f.min.value) !== Number(x.estoque_minimo)) await sb.from('ingredientes').update({ estoque_minimo: Number(f.min.value) }).eq('id', x.id);
      fechar(); toast('Contagem salva'); await carregarCatalogo(true); rota();
    };
  });
}

// Compra: manual ou pré-preenchida pela leitura do recibo
function folhaCompra(pre = null) {
  const opcoes = `<option value="">Escolha…</option><optgroup label="Ingredientes">${S.cat.ing.map((x) => `<option value="i:${x.id}">${esc(x.nome)} (${x.unidade})</option>`).join('')}</optgroup><optgroup label="Embalagens">${S.cat.emb.map((x) => `<option value="e:${x.id}">${esc(x.nome)} (un)</option>`).join('')}</optgroup>`;
  const linha = (it = {}) => `<div class="cl ${it.ingrediente_id || it.embalagem_id ? '' : it.descricao ? 'unmatched' : ''}">
    ${it.descricao ? `<small class="cl-d">${esc(it.descricao)}</small>` : ''}
    <select name="item">${opcoes}</select>
    <input name="qtd" type="number" step="any" min="0" placeholder="Qtd" value="${it.qtd ?? ''}">
    <input name="preco" type="number" step="0.01" min="0" placeholder="CA$" value="${it.preco_total_cents != null ? (it.preco_total_cents / 100).toFixed(2) : ''}">
    <button type="button" class="x sm" title="Remover">${I.x}</button></div>`;
  folha(pre ? 'Conferir recibo' : 'Compra manual', `<form id="fp" class="form">
    ${pre ? `<div class="note">${pre.preview ? `<img src="${pre.preview}" class="rc-prev" alt="Recibo">` : ''}Confira cada linha. O que ficou <b>destacado</b> não foi reconhecido: escolha o item ou remova a linha.</div>` : ''}
    <div class="row2"><label class="field"><span>Fornecedor</span><input name="forn" list="forns" value="${esc(pre?.fornecedor || '')}" placeholder="Costco, Bulk Barn…" required><datalist id="forns"><option>Costco</option><option>Bulk Barn</option><option>Real Canadian Superstore</option><option>Walmart</option><option>Amazon.ca</option><option>Uline</option></datalist></label>
    <label class="field"><span>Data</span><input name="data" type="date" value="${pre?.data || hojeCalgary()}" required></label></div>
    <p class="hint">Quantidade na unidade do item: gramas (g), mililitros (ml) ou unidades (un). Ex.: 8 latas de 395 g = 3160.</p>
    <div id="linhas">${(pre?.itens || [{}, {}]).map(linha).join('')}</div>
    <button type="button" class="link" id="addl">${I.mais} Adicionar linha</button>
    <div class="sum total"><span>Total</span><span class="num" id="tot">CA$ 0,00</span></div>
    <p class="err" id="err"></p><button class="btn wide">Confirmar compra</button></form>`, (el, fechar) => {
    const f = el.querySelector('#fp'), box = el.querySelector('#linhas');
    (pre?.itens || []).forEach((it, i) => { const s = box.children[i]?.querySelector('select'); if (s) s.value = it.ingrediente_id ? `i:${it.ingrediente_id}` : it.embalagem_id ? `e:${it.embalagem_id}` : ''; });
    const total = () => { el.querySelector('#tot').textContent = din([...box.querySelectorAll('[name=preco]')].reduce((s, i) => s + Math.round(Number(i.value || 0) * 100), 0)); };
    const ligar = () => box.querySelectorAll('.cl').forEach((l) => { l.querySelector('.x').onclick = () => { l.remove(); total(); }; l.querySelector('select').onchange = () => l.classList.remove('unmatched'); });
    ligar(); total();
    f.oninput = total;
    el.querySelector('#addl').onclick = () => { box.insertAdjacentHTML('beforeend', linha()); ligar(); };
    f.onsubmit = async (e) => {
      e.preventDefault();
      const err = el.querySelector('#err');
      const itens = [...box.querySelectorAll('.cl')].map((l) => {
        const v = l.querySelector('select').value, q = Number(l.querySelector('[name=qtd]').value), p = Math.round(Number(l.querySelector('[name=preco]').value) * 100);
        return { v, q, p, d: l.querySelector('.cl-d')?.textContent || null };
      }).filter((x) => x.v || x.q || x.p);
      if (!itens.length) { err.textContent = 'Adicione pelo menos um item.'; return; }
      if (itens.some((x) => !x.v || !(x.q > 0) || !(x.p >= 0))) { err.textContent = 'Cada linha precisa de item, quantidade e preço.'; return; }
      const b = f.querySelector('button[type=submit], .btn.wide'); b.disabled = true;
      const payload = { fornecedor: f.forn.value.trim(), data: f.data.value, recibo_path: pre?.path || null,
        itens: itens.map((x) => ({ [x.v[0] === 'i' ? 'ingrediente_id' : 'embalagem_id']: x.v.slice(2), qtd: x.q, preco_total_cents: x.p, descricao: x.d })) };
      if (pre?.bruta) payload.leitura_bruta = pre.bruta;
      if (pre?.total_cents) payload.total_cents = pre.total_cents;
      const { error } = await sb.rpc('lancar_compra', { p: payload });
      b.disabled = false;
      if (error) { err.textContent = /function|schema cache/i.test(error.message) ? 'A função de compras ainda não foi instalada no banco.' : error.message; return; }
      fechar(); toast('Compra lançada: estoque e custo médio atualizados'); await carregarCatalogo(true); rota();
    };
  });
}

// Recibo: foto → armazenamento privado → função de leitura → conferência
function lerRecibo() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = 'image/*,application/pdf'; inp.capture = 'environment';
  inp.onchange = async () => {
    const arq = inp.files?.[0]; if (!arq) return;
    if (arq.size > 10 * 1024 * 1024) { toast('Arquivo maior que 10 MB.'); return; }
    const preview = arq.type.startsWith('image/') ? URL.createObjectURL(arq) : null;
    const fechar = folha('Lendo recibo', `<div class="reading">${preview ? `<img src="${preview}" alt="">` : ''}<div class="dots"><i></i><i></i><i></i></div><p class="muted">Lendo os itens e ligando cada um a um ingrediente…</p></div>`);
    const ext = (arq.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${hojeCalgary().slice(0, 7)}/${crypto.randomUUID()}.${ext}`;
    const up = await sb.storage.from('recibos').upload(path, arq, { contentType: arq.type, upsert: false });
    if (up.error) { fechar(); toast('Não foi possível enviar a foto. Lance a compra manualmente.'); setTimeout(() => folhaCompra(), 300); return; }
    const { data, error } = await sb.functions.invoke('ler-recibo', { body: { path } });
    fechar();
    if (error || !data?.itens) { toast('A leitura automática não está disponível. Confira e digite os itens.'); setTimeout(() => folhaCompra({ path, preview, itens: [{}, {}] }), 300); return; }
    setTimeout(() => folhaCompra({ ...data, path, preview, bruta: data }), 300);
  };
  inp.click();
}

// ---------------------------------------------------------------- Custos e preços (admin)
function telaCustos() {
  if (!admin()) { location.hash = '#/hoje'; return; }
  const forminha = custoForminha(), etiqueta = Number(S.cat.embPor.etiqueta?.custo_unit || 0);
  const recs = S.cat.recheios.filter((r) => r.ativo).map((r) => ({ ...r, un: custoRecheioUn(r.id), lote: custoFicha(r.ficha_id) })).sort((a, b) => b.un - a.un);
  const cros = S.cat.crostas.filter((c) => c.ativo).map((c) => ({ ...c, un: custoCrostaUn(c.id) })).sort((a, b) => b.un - a.un);
  const minR = Math.min(...recs.map((r) => r.un)), maxR = Math.max(...recs.map((r) => r.un));
  const minC = Math.min(...cros.map((c) => c.un)), maxC = Math.max(...cros.map((c) => c.un));
  const medR = recs.reduce((s, r) => s + r.un, 0) / recs.length, medC = cros.reduce((s, c) => s + c.un, 0) / cros.length;
  const desc = S.aba.desc ?? 0;
  const piso = 0.4;
  const caixas = S.cat.caixas.filter((c) => c.ativo).map((c) => {
    const emb = Number(S.cat.embPor[c.embalagem_id]?.custo_unit || 0) + etiqueta;
    const custo = (u) => c.tamanho * (u + forminha) + emb;
    const preco = c.preco_cents / 100 * (1 - desc / 100);
    const cMed = custo(medR + medC), cMax = custo(maxR + maxC), cMin = custo(minR + minC);
    return { ...c, emb, cMed, cMax, cMin, preco, mMed: (preco - cMed) / preco, mPior: (preco - cMax) / preco, porUn: preco / c.tamanho };
  });
  const html = `${cabeca('Custos e preços', 'Quanto custa cada <em>brigadeiro</em>', 'Custos médios ponderados pelas compras lançadas; as fichas técnicas são estimativas até o Gabriel validar nas levas de teste.')}
    <div class="kpis">
      <div class="card kpi"><span class="k-l">Custo médio por brigadeiro</span><b class="num">${dol(medR + medC + forminha)}</b><small class="muted">recheio ${dol(medR)} · crosta ${dol(medC)} · forminha ${dol(forminha)}</small></div>
      <div class="card kpi"><span class="k-l">Mais caro possível</span><b class="num">${dol(maxR + maxC + forminha)}</b><small class="muted">${esc(recs[0]?.nome_pt)} + ${esc(cros[0]?.nome_pt)}</small></div>
      <div class="card kpi"><span class="k-l">Margem média das caixas</span><b class="num">${pct(caixas.reduce((s, c) => s + c.mMed, 0) / caixas.length)}</b><small class="muted">${desc ? `com ${desc}% de desconto` : 'sem desconto'}, antes da taxa Stripe</small></div>
      <div class="card kpi"><span class="k-l">Preço por unidade</span><b class="num">${dol(Math.min(...caixas.map((c) => c.porUn)))}–${dol(Math.max(...caixas.map((c) => c.porUn)))}</b><small class="muted">da caixa maior para a menor</small></div>
    </div>
    <section class="block card pad"><div class="bh"><h2>Margem por caixa</h2><label class="sim">Simular desconto <input type="range" id="desc" min="0" max="40" step="5" value="${desc}"><b class="num">${desc}%</b></label></div>
      <table class="tbl"><thead><tr><th>Caixa</th><th class="r">Preço${desc ? ' com desconto' : ''}</th><th class="r">Custo médio</th><th class="r">Pior combinação</th><th>Margem média</th><th class="r">Pior margem</th></tr></thead><tbody>${caixas.map((c) => `<tr><td><b>${c.tamanho} brigadeiros</b></td><td class="r num">${dol(c.preco)}</td><td class="r num">${dol(c.cMed)}</td><td class="r num">${dol(c.cMax)}</td><td><span class="lvl ${c.mMed < piso ? 'bad' : ''}"><i style="width:${Math.max(0, c.mMed) * 100}%"></i><em style="left:${piso * 100}%"></em></span><b class="num">${pct(c.mMed)}</b></td><td class="r num ${c.mPior < piso ? 'neg' : ''}">${pct(c.mPior)}</td></tr>`).join('')}</tbody></table>
      <p class="hint">A marca na barra é o piso de 40% usado nos códigos promocionais. Com taxa Stripe (~2,9% + CA$ 0,30) a margem real fica uns 3 pontos abaixo.</p>
    </section>
    <div class="cols">
      <section class="block card pad"><div class="bh"><h2>Recheios · custo por unidade</h2><span class="muted small">lote de ${RENDE} un</span></div>
        ${horizontais(recs.map((r) => ({ rotulo: r.nome_pt, valor: r.un, marcador: bri(r.id, null, 22), cor: SERIE[3], extra: ` · lote ${dol(r.lote)}`, dica: `${r.nome_pt}: ${dol(r.un, 3)}/un · lote ${dol(r.lote)}` })), { fmt: (v) => dol(v, 3) })}</section>
      <section class="block card pad"><div class="bh"><h2>Crostas · custo por unidade</h2></div>
        ${horizontais(cros.map((c) => ({ rotulo: c.nome_pt, valor: c.un, marcador: c.ficha_id ? bri('branquinho', c.id, 22) : '', cor: SERIE[2] })), { fmt: (v) => dol(v, 3) })}</section>
    </div>
    <section class="block card pad"><div class="bh"><h2>Fichas técnicas dos recheios</h2><span class="muted small">gramas por lote</span></div>
      <div class="fichas">${recs.map((r) => `<details class="fc"><summary>${bri(r.id, null, 30)}<b>${esc(r.nome_pt)}</b><span class="num muted">${dol(r.lote)} / lote</span></summary><table class="tbl"><tbody>${itensFicha(r.ficha_id).map((x) => { const g = S.cat.ingPor[x.ingrediente_id]; return `<tr><td>${esc(g?.nome)}</td><td class="r num">${qtdUn(x.qtd, g?.unidade)}</td><td class="r num">${dol(x.qtd * (g?.custo_unit || 0))}</td></tr>`; }).join('')}</tbody></table></details>`).join('')}</div>
    </section>`;
  montar('custos', html);
  const r = app.querySelector('#desc');
  r.oninput = () => { S.aba.desc = Number(r.value); clearTimeout(r.t); r.t = setTimeout(() => { const y = window.scrollY; telaCustos(); window.scrollTo(0, y); app.querySelector('#desc').focus(); }, 120); };
}

// ---------------------------------------------------------------- Painel
async function telaPainel() {
  montar('painel', skeleton());
  const [{ data: clientes }, { data: compras }] = await Promise.all([
    sb.from('clientes').select('id, aceita_novidades, criado_em'),
    sb.from('compras').select('data, total_cents'),
  ]);
  const hoje = hojeCalgary();
  const per = S.periodo;
  const ini = per ? somaDias(hoje, -(per - 1)) : (S.pedidos.map((p) => diaCalgary(p.criado_em)).sort()[0] || hoje);
  const nDias = Math.max(1, Math.round((new Date(hoje) - new Date(ini)) / 864e5) + 1);
  const dias = Array.from({ length: Math.min(nDias, 120) }, (_, i) => somaDias(ini, i + Math.max(0, nDias - 120)));
  const V = S.pedidos.filter((p) => valido(p) && diaCalgary(p.criado_em) >= ini);
  const ant = per ? S.pedidos.filter((p) => valido(p) && diaCalgary(p.criado_em) >= somaDias(ini, -per) && diaCalgary(p.criado_em) < ini) : [];
  const soma = (l, f) => l.reduce((s, p) => s + f(p), 0);
  const receita = soma(V, (p) => p.total_cents), receitaAnt = soma(ant, (p) => p.total_cents);
  const liq = soma(V, liquido), marg = soma(V, margemPedido);
  const unid = soma(V, (p) => p.unidades);
  const delta = (a, b) => (!per || !b ? '' : `<span class="delta ${a >= b ? 'up' : 'down'}">${a >= b ? '▲' : '▼'} ${pct(Math.abs(a - b) / b)} vs período anterior</span>`);

  const rec = porRecheio(V), cro = porCrosta(V);
  const porCaixa = {}; for (const p of V) for (const it of p.itens || []) porCaixa[it.caixa_id] = (porCaixa[it.caixa_id] || 0) + it.qtd;
  const tamCx = Object.fromEntries(S.cat.caixas.map((c) => [c.id, c.tamanho]));
  // tempos médios entre etapas
  const pares = [['recebido', 'confirmado', 'Recebido → confirmado'], ['confirmado', 'em_producao', 'Confirmado → produção'], ['em_producao', 'pronto', 'Produção → pronto'], ['pronto', 'entregue', 'Pronto → entregue (retirada)'], ['em_entrega', 'entregue', 'Em entrega → entregue']];
  const tempos = pares.map(([a, b, rot]) => {
    const ds = V.map((p) => { const ea = (p.etapas || []).find((e) => e.status === a), eb = (p.etapas || []).find((e) => e.status === b); return ea && eb ? new Date(eb.em) - new Date(ea.em) : null; }).filter((x) => x != null && x >= 0);
    return { rotulo: rot, valor: ds.length ? ds.reduce((s, x) => s + x, 0) / ds.length / 60000 : 0, n: ds.length };
  }).filter((t) => t.n);
  const antecedencia = V.map((p) => (new Date(p.data_entrega) - new Date(diaCalgary(p.criado_em))) / 864e5);
  const janelas = {}; for (const p of V) janelas[p.janela || 'Sem janela'] = (janelas[p.janela || 'Sem janela'] || 0) + 1;
  // clientes
  const pedidosPorCliente = {}; for (const p of S.pedidos.filter(valido)) pedidosPorCliente[p.cliente_id] = (pedidosPorCliente[p.cliente_id] || 0) + 1;
  const nCli = Object.keys(pedidosPorCliente).length, recorrentes = Object.values(pedidosPorCliente).filter((n) => n > 1).length;
  const idiomaEn = V.filter((p) => p.idioma === 'en').length;
  const optin = V.filter((p) => p.cliente?.aceita_novidades).length;
  const cupons = {}; for (const p of V.filter((x) => x.codigo_promo)) { cupons[p.codigo_promo] ||= { n: 0, d: 0 }; cupons[p.codigo_promo].n++; cupons[p.codigo_promo].d += p.desconto_cents || 0; }
  const gastoCompras = (compras || []).filter((c) => c.data >= ini).reduce((s, c) => s + (c.total_cents || 0), 0);
  const aba = S.aba.painel || 'vendas';
  const vazio = '<div class="empty"><p>Sem pedidos no período.</p></div>';
  const custo = soma(V, (p) => p.custo_estimado_cents || 0), taxa = soma(V, (p) => p.stripe_taxa_cents || 0), desc = soma(V, (p) => p.desconto_cents || 0), frete = soma(V, (p) => p.frete_cents || 0);

  const abas = {
    vendas: `<div class="cols">
      <section class="block card pad wide2"><div class="bh"><h2>Faturamento por dia</h2><span class="muted small">pela data do pagamento</span></div>${V.length ? barras(dias.map((d) => { const ps = V.filter((p) => diaCalgary(p.criado_em) === d); const v = soma(ps, (p) => p.total_cents); return { rotulo: diaMes(d), valor: v, dica: `${dataCurta(d)}: ${din(v)} · ${ps.length} ${ps.length === 1 ? 'pedido' : 'pedidos'}` }; }), { fmt: din, fmtEixo: dinCurto, titulo: 'Faturamento por dia', largura: 1100, altura: 280 }) : vazio}</section>
      <section class="block card pad"><div class="bh"><h2>Sabores mais vendidos</h2><span class="muted small">unidades</span></div>${Object.keys(rec).length ? horizontais(Object.entries(rec).sort((a, b) => b[1] - a[1]).map(([f, n]) => ({ rotulo: S.cat.r[f] || f, valor: n, marcador: bri(f, null, 22), extra: ` · ${pct(n / unid)}` }))) : vazio}</section>
      <section class="block card pad"><div class="bh"><h2>Crostas mais pedidas</h2><span class="muted small">unidades</span></div>${Object.keys(cro).length ? horizontais(Object.entries(cro).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([c, n]) => ({ rotulo: S.cat.c[c] || c, valor: n, marcador: bri('branquinho', c, 22), cor: SERIE[2] }))) : vazio}</section>
      <section class="block card pad"><div class="bh"><h2>Caixas vendidas</h2></div>${Object.keys(porCaixa).length ? horizontais(Object.entries(porCaixa).sort((a, b) => tamCx[a[0]] - tamCx[b[0]]).map(([c, n]) => ({ rotulo: `Caixa de ${tamCx[c] || c}`, valor: n, cor: SERIE[1] })), { fmt: (v) => `${v} un` }) : vazio}</section>
      <section class="block card pad"><div class="bh"><h2>Entrega × retirada</h2></div>${V.length ? segmentos([{ rotulo: 'Retirada', valor: V.filter((p) => p.tipo_entrega !== 'entrega').length, cor: SERIE[1] }, { rotulo: 'Entrega', valor: V.filter((p) => p.tipo_entrega === 'entrega').length, cor: SERIE[0] }], { fmt: (v) => `${v} pedidos` }) : vazio}
        <h3 class="mini-h">Códigos promocionais</h3>${Object.keys(cupons).length ? Object.entries(cupons).map(([k, v]) => `<div class="sum"><span><span class="chip gold">${esc(k)}</span> ${v.n} ${v.n === 1 ? 'uso' : 'usos'}</span><span class="num">−${din(v.d)}</span></div>`).join('') : '<p class="muted small">Nenhum código usado no período.</p>'}</section>
    </div>`,
    rentab: `<div class="cols">
      <section class="block card pad wide2"><div class="bh"><h2>Para onde vai cada dólar</h2><span class="muted small">soma do período</span></div>${V.length ? segmentos([
        { rotulo: 'Ingredientes e embalagem', valor: custo, cor: SERIE[3] }, { rotulo: 'Taxa Stripe', valor: taxa, cor: SERIE[1] }, { rotulo: 'Frete cobrado', valor: frete, cor: SERIE[2] }, { rotulo: 'Margem de contribuição', valor: Math.max(0, marg), cor: SERIE[4] },
      ], { fmt: din }) : vazio}
        <div class="facts"><div><b class="num">${din(desc)}</b><small>dados em desconto</small></div><div><b class="num">${din(gastoCompras)}</b><small>gasto em compras no período</small></div><div><b class="num">${unid ? dol(custo / 100 / unid) : '—'}</b><small>custo estimado por brigadeiro vendido</small></div></div></section>
      <section class="block card pad"><div class="bh"><h2>Margem por pedido</h2></div>${V.length ? horizontais(V.slice(-10).reverse().map((p) => ({ rotulo: p.numero, valor: Math.max(0, liquido(p) ? margemPedido(p) / liquido(p) : 0), cor: SERIE[4], dica: `${p.numero}: ${din(margemPedido(p))} de ${din(liquido(p))}` })), { fmt: pct }) : vazio}</section>
      <section class="block card pad"><div class="bh"><h2>Fluxo de caixa simplificado</h2></div>
        <div class="sum"><span>Entrou (Stripe, líquido de taxa)</span><span class="num">${din(receita - taxa)}</span></div>
        <div class="sum"><span>Saiu em compras</span><span class="num">−${din(gastoCompras)}</span></div>
        <div class="sum total"><span>Saldo do período</span><span class="num ${receita - taxa - gastoCompras < 0 ? 'neg' : ''}">${din(receita - taxa - gastoCompras)}</span></div>
        <p class="hint">Compras viram estoque: um saldo negativo no começo é normal enquanto a despensa enche.</p></section>
    </div>`,
    oper: `<div class="cols">
      <section class="block card pad"><div class="bh"><h2>Tempo médio entre etapas</h2></div>${tempos.length ? horizontais(tempos.map((t) => ({ rotulo: t.rotulo, valor: t.valor, cor: SERIE[1], extra: ` · ${t.n}`, dica: `${t.rotulo}: ${duracao(t.valor * 60000)} em média (${t.n} pedidos)` })), { fmt: (v) => duracao(v * 60000) }) : '<div class="empty"><p>Os tempos aparecem quando os pedidos avançarem de etapa.</p></div>'}</section>
      <section class="block card pad"><div class="bh"><h2>Janelas mais pedidas</h2></div>${Object.keys(janelas).length ? horizontais(Object.entries(janelas).sort((a, b) => b[1] - a[1]).map(([j, n]) => ({ rotulo: j, valor: n, cor: SERIE[0] })), { fmt: (v) => `${v} pedidos` }) : vazio}
        <div class="facts"><div><b class="num">${antecedencia.length ? (antecedencia.reduce((s, x) => s + x, 0) / antecedencia.length).toFixed(1) : '—'}</b><small>dias de antecedência média</small></div><div><b class="num">${V.length ? n0(unid / V.length) : '—'}</b><small>brigadeiros por pedido</small></div><div><b class="num">${S.pedidos.filter(parado).length}</b><small>pedidos parados há mais de 24 h</small></div></div></section>
    </div>`,
    clientes: `<div class="cols">
      <section class="block card pad"><div class="bh"><h2>Base de clientes</h2></div><div class="facts big"><div><b class="num">${nCli}</b><small>clientes com pedido</small></div><div><b class="num">${nCli ? pct(recorrentes / nCli) : '—'}</b><small>voltaram a comprar</small></div><div><b class="num">${(clientes || []).length}</b><small>cadastros no total</small></div></div></section>
      <section class="block card pad"><div class="bh"><h2>Idioma e novidades</h2></div>${V.length ? `${segmentos([{ rotulo: 'Português', valor: V.length - idiomaEn, cor: SERIE[4] }, { rotulo: 'Inglês', valor: idiomaEn, cor: SERIE[1] }], { fmt: (v) => `${v} pedidos` })}<h3 class="mini-h">Aceitam receber novidades</h3>${segmentos([{ rotulo: 'Sim', valor: optin, cor: SERIE[0] }, { rotulo: 'Não', valor: V.length - optin, cor: '#d9cfc3' }], { fmt: (v) => `${v} pedidos` })}` : vazio}</section>
    </div>`,
  };

  const html = `${cabeca('Painel', 'Como vai a <em>Porto Sweets</em>', `${per ? `Últimos ${per} dias` : 'Desde o primeiro pedido'} · ${S.teste ? 'incluindo pedidos de teste' : 'só pedidos reais'}`,
      `<div class="seg-ctl">${[[7, '7 d'], [30, '30 d'], [90, '90 d'], [0, 'Tudo']].map(([v, t]) => `<button data-per="${v}" class="${per === v ? 'on' : ''}">${t}</button>`).join('')}</div>
       <label class="toggle"><input type="checkbox" id="teste" ${S.teste ? 'checked' : ''}><span></span>Testes</label>`)}
    <div class="kpis">
      <div class="card kpi"><span class="k-l">Faturamento</span><b class="num">${din(receita)}</b>${delta(receita, receitaAnt)}</div>
      <div class="card kpi"><span class="k-l">Pedidos · brigadeiros</span><b class="num">${V.length} · ${n0(unid)}</b>${delta(V.length, ant.length)}</div>
      <div class="card kpi"><span class="k-l">Ticket médio</span><b class="num">${din(V.length ? receita / V.length : 0)}</b><small class="muted">${V.length ? `${dol(receita / 100 / Math.max(unid, 1))} por brigadeiro` : ''}</small></div>
      <div class="card kpi accent"><span class="k-l">Margem de contribuição</span><b class="num">${liq ? pct(marg / liq) : '—'}</b><small>${din(marg)} no período</small></div>
    </div>
    <div class="tabs">${[['vendas', 'Vendas'], ['rentab', 'Rentabilidade'], ['oper', 'Operação'], ['clientes', 'Clientes']].map(([k, t]) => `<button data-a="${k}" class="${aba === k ? 'on' : ''}">${t}</button>`).join('')}</div>
    ${abas[aba]}`;
  montar('painel', html);
  app.querySelectorAll('[data-per]').forEach((b) => b.onclick = () => { S.periodo = Number(b.dataset.per); telaPainel(); });
  app.querySelectorAll('[data-a]').forEach((b) => b.onclick = () => { S.aba.painel = b.dataset.a; telaPainel(); });
  app.querySelector('#teste').onchange = (e) => { S.teste = e.target.checked; telaPainel(); };
}

// ---------------------------------------------------------------- rotas
async function rota() {
  const h = location.hash.replace(/^#\/?/, '');
  if (h.startsWith('nova-senha')) return telaNovaSenha();
  const [r, id] = h.split('/');
  if (r === 'pedidos' && id) return telaPedido(decodeURIComponent(id));
  const telas = { pedidos: telaPedidos, producao: telaProducao, estoque: telaEstoque, painel: telaPainel, custos: telaCustos, hoje: telaHoje };
  if (telas[r]) return telas[r]();
  history.replaceState(null, '', '#/hoje');
  return telaHoje();
}

async function iniciar() {
  const { data: { session } } = await sb.auth.getSession();
  if (location.hash.includes('type=recovery')) return telaNovaSenha();
  if (!session) return telaEntrar();
  S.user = session.user;
  const { data: perfil } = await sb.from('perfis').select('nome, papel, ativo').eq('id', S.user.id).maybeSingle();
  S.perfil = perfil;
  if (!perfil?.ativo) return telaAviso('Conta aguardando liberação', 'Sua conta foi criada, mas ainda não tem acesso. Peça ao Kim para liberar.', true);
  if (!(await garantirMfa())) return;
  try { await Promise.all([carregarCatalogo(true), carregarPedidos()]); }
  catch (e) { console.error(e); return telaAviso('Não foi possível carregar', 'Confira sua conexão e tente de novo.', true); }
  if (!S.canal) {
    S.canal = sb.channel('pedidos').on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos' }, async () => {
      const antes = S.pedidos.filter((p) => p.status === 'recebido').length;
      await carregarPedidos();
      if (S.pedidos.filter((p) => p.status === 'recebido').length > antes) toast('Pedido novo recebido!');
      if (/^#\/(hoje|pedidos)?$/.test(location.hash) || location.hash === '#/pedidos') rota();
    }).subscribe();
  }
  rota();
}

window.addEventListener('hashchange', () => { if (S.user && S.perfil?.ativo) rota(); });
sb.auth.onAuthStateChange((ev) => { if (ev === 'PASSWORD_RECOVERY') telaNovaSenha(); if (ev === 'SIGNED_OUT') { S.user = null; S.pedidos = []; S.cat = null; } });
iniciar();
