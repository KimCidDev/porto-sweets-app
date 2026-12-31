// Porto Sweets · Sistema interno (MVP 1a): entrar com 2FA, Hoje, Pedidos e detalhe do pedido
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://pzxnsrcuqwqiozbgiemf.supabase.co';
const SUPABASE_KEY = 'sb_publishable_JxbiqFxubCyGBa5M6TXm2A_RGCX324V'; // chave pública: a segurança está no RLS + 2FA
const APP_URL = location.origin + location.pathname;
const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });

const app = document.getElementById('app');
const FUSO = 'America/Edmonton';

// Cores dos recheios (as mesmas do site) para as bolinhas
const COR = { chocolate: '#4a2618', morango: '#e2889a', pistache: '#b4bf78', 'erva-mate': '#8d9a52', bergamota: '#ee9e48', 'cha-limao': '#e9d898', 'choc-pimenta': '#55200f', coco: '#f1e9da', branquinho: '#f2e0bd', maracuja: '#eebd36' };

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

const I = {
  hoje: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/><circle cx="12" cy="12" r="4"/></svg>',
  pedidos: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/></svg>',
  sair: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>',
  voltar: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  wa: '<svg class="i" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.8-.1 1.4z"/></svg>',
};

// ---------------------------------------------------------------- utilidades
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const din = (c) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'CAD' }).format((c || 0) / 100);
const dataCurta = (d) => new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(d + 'T12:00:00Z'));
const horaCurta = (iso) => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: FUSO }).format(new Date(iso));
const hojeCalgary = () => new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(new Date());
const somaDias = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const duracao = (ms) => { const m = Math.round(ms / 60000); if (m < 60) return `${m} min`; const h = Math.floor(m / 60); if (h < 48) return `${h} h ${m % 60 ? `${m % 60} min` : ''}`.trim(); return `${Math.round(h / 24)} dias`; };
const chip = (s) => `<span class="chip st-${s}">${ETAPAS[s] || s}</span>`;
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600); }
function telWa(tel) { let d = String(tel || '').replace(/\D/g, ''); if (d.length === 10) d = '1' + d; return d; }

// ---------------------------------------------------------------- estado
const S = { user: null, perfil: null, catalogo: null, pedidos: [], filtro: 'abertos', canal: null };

async function carregarCatalogo() {
  if (S.catalogo) return S.catalogo;
  const [{ data: r }, { data: c }] = await Promise.all([sb.from('recheios').select('id, nome_pt'), sb.from('crostas').select('id, nome_pt')]);
  S.catalogo = { r: Object.fromEntries((r || []).map((x) => [x.id, x.nome_pt])), c: Object.fromEntries((c || []).map((x) => [x.id, x.nome_pt])) };
  return S.catalogo;
}
const combo = (f, c) => `${S.catalogo?.r[f] || f}${c && c !== 'sem-crosta' ? ` + ${S.catalogo?.c[c] || c}` : ''}`;

async function carregarPedidos() {
  const { data, error } = await sb.from('pedidos')
    .select('id, numero, status, tipo_entrega, data_entrega, janela, unidades, total_cents, livemode, criado_em, atualizado_em, cliente:clientes(nome, telefone), itens:pedido_itens(qtd, conteudo), etapas:pedido_etapas(status, em)')
    .neq('status', 'aguardando_pagamento')
    .order('data_entrega', { ascending: true });
  if (error) throw error;
  S.pedidos = data || [];
  return S.pedidos;
}
const desdeUltimaEtapa = (p) => { const e = (p.etapas || []).map((x) => x.em).sort().pop() || p.atualizado_em; return Date.now() - new Date(e).getTime(); };
const parado = (p) => ABERTOS.includes(p.status) && desdeUltimaEtapa(p) > 24 * 3600e3;

// ---------------------------------------------------------------- entrada e 2FA
function telaEntrar(modo = 'entrar', msg = '') {
  const criar = modo === 'criar';
  app.innerHTML = `<div class="auth"><div class="auth-card">
    <img class="logo" src="assets/logo-completo.webp" alt="Porto Sweets">
    <h1>${criar ? 'Criar conta' : 'Sistema Porto Sweets'}</h1>
    <p class="muted">${criar ? 'Só e-mails convidados ganham acesso.' : 'Acesso restrito à equipe.'}</p>
    <form id="f" novalidate>
      ${criar ? '<label class="field"><span>Nome</span><input id="nome" autocomplete="name" required></label>' : ''}
      <label class="field"><span>E-mail</span><input id="email" type="email" autocomplete="email" required></label>
      <label class="field"><span>Senha</span><input id="senha" type="password" autocomplete="${criar ? 'new-password' : 'current-password'}" minlength="10" required></label>
      <p class="err" id="err">${esc(msg)}</p>
      <button class="btn wide" id="go">${criar ? 'Criar conta' : 'Entrar'}</button>
    </form>
    <p style="margin:18px 0 0">${criar ? '<button class="link" data-modo="entrar">Já tenho conta</button>' : '<button class="link" data-modo="criar">Primeiro acesso? Criar conta</button> · <button class="link" data-modo="senha">Esqueci a senha</button>'}</p>
  </div></div>`;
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
  app.innerHTML = `<div class="auth"><div class="auth-card"><img class="logo" src="assets/logo-completo.webp" alt="">
    <h1>Nova senha</h1><p class="muted">Enviamos um link para criar uma senha nova.</p>
    <form id="f"><label class="field"><span>E-mail</span><input id="email" type="email" required></label><p class="err" id="err"></p><button class="btn wide">Enviar link</button></form>
    <p style="margin:18px 0 0"><button class="link" id="v">Voltar</button></p></div></div>`;
  app.querySelector('#v').onclick = () => telaEntrar();
  app.querySelector('#f').onsubmit = async (e) => {
    e.preventDefault();
    const { error } = await sb.auth.resetPasswordForEmail(e.target.email.value.trim(), { redirectTo: APP_URL + '#/nova-senha' });
    if (error) e.target.querySelector('#err').textContent = traduzir(error.message); else telaAviso('Confira seu e-mail', 'Se o e-mail tiver conta, o link chega em instantes.');
  };
}
function telaNovaSenha() {
  app.innerHTML = `<div class="auth"><div class="auth-card"><img class="logo" src="assets/logo-completo.webp" alt="">
    <h1>Criar senha nova</h1><form id="f"><label class="field"><span>Senha nova</span><input id="senha" type="password" minlength="10" autocomplete="new-password" required></label><p class="err" id="err"></p><button class="btn wide">Salvar</button></form></div></div>`;
  app.querySelector('#f').onsubmit = async (e) => {
    e.preventDefault();
    const s = e.target.senha.value;
    if (s.length < 10) { e.target.querySelector('#err').textContent = 'Pelo menos 10 caracteres.'; return; }
    const { error } = await sb.auth.updateUser({ password: s });
    if (error) e.target.querySelector('#err').textContent = traduzir(error.message); else { history.replaceState(null, '', '#/hoje'); iniciar(); }
  };
}
function telaAviso(titulo, texto, sair = false) {
  app.innerHTML = `<div class="auth"><div class="auth-card"><img class="logo" src="assets/logo-completo.webp" alt=""><h1>${titulo}</h1><p class="muted">${texto}</p>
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
  // limpa tentativas antigas não verificadas e cadastra um novo
  for (const f of fatores?.all || []) if (f.status !== 'verified') await sb.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Celular ' + new Date().toISOString().slice(0, 10) });
  if (error) { telaAviso('Erro no 2FA', esc(traduzir(error.message)), true); return false; }
  telaCodigo(data.id, data.totp);
  return false;
}
function telaCodigo(factorId, novo = null) {
  app.innerHTML = `<div class="auth"><div class="auth-card"><img class="logo" src="assets/logo-icone.webp" alt="" style="width:64px">
    <h1>${novo ? 'Ative o segundo fator' : 'Código de acesso'}</h1>
    <p class="muted">${novo ? 'Abra o Google Authenticator, 1Password ou similar, toque em adicionar e leia o QR code.' : 'Digite o código de 6 dígitos do seu app autenticador.'}</p>
    ${novo ? `<div class="qr"><img src="${novo.qr_code}" alt="QR code"></div><p class="small muted" style="margin-bottom:6px">Sem câmera? Digite esta chave no app:</p><p class="secret">${esc(novo.secret)}</p>` : ''}
    <form id="f"><label class="field"><span>Código</span><input id="cod" class="code-input" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label><p class="err" id="err"></p><button class="btn wide" id="go">Confirmar</button></form>
    <p style="margin:18px 0 0"><button class="link" id="sair">Sair</button></p></div></div>`;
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
function shell(ativo, conteudo) {
  const novos = S.pedidos.filter((p) => p.status === 'recebido').length;
  const nav = [['hoje', 'Hoje', I.hoje], ['pedidos', 'Pedidos', I.pedidos]];
  const bdg = (k) => (k === 'pedidos' && novos ? `<span class="badge">${novos}</span>` : '');
  return `<div class="shell">
    <aside class="side"><div class="brand"><img src="assets/logo-icone.webp" alt="">Porto Sweets</div>
      ${nav.map(([k, t, i]) => `<a href="#/${k}" class="${ativo === k ? 'on' : ''}">${i}${t}${bdg(k)}</a>`).join('')}
      <div class="me">${esc(S.perfil?.nome || S.user?.email)} · ${S.perfil?.papel === 'admin' ? 'admin' : 'produção'}<br><button id="sair">Sair</button></div>
    </aside>
    <main><div class="mob-brand"><img src="assets/logo-icone.webp" alt="">Porto Sweets</div>${conteudo}</main>
    <nav class="tabbar">${nav.map(([k, t, i]) => `<a href="#/${k}" class="${ativo === k ? 'on' : ''}">${i}${t}${bdg(k)}</a>`).join('')}<a href="#/sair" id="sairMob">${I.sair}Sair</a></nav>
  </div>`;
}
function ligarShell() {
  const sair = async (e) => { e.preventDefault(); await sb.auth.signOut(); location.hash = ''; telaEntrar(); };
  app.querySelector('#sair')?.addEventListener('click', sair);
  app.querySelector('#sairMob')?.addEventListener('click', sair);
}

function cartaoPedido(p) {
  const n = (p.itens || []).reduce((s, i) => s + i.qtd, 0);
  return `<a class="card order ${parado(p) ? 'stale' : ''}" href="#/pedidos/${p.numero}">
    <div><span class="n">${p.numero}</span> · <span class="who">${esc(p.cliente?.nome || '')}</span></div>
    <div class="tot num">${din(p.total_cents)}</div>
    <div class="meta">${chip(p.status)}${p.livemode ? '' : '<span class="chip teste">TESTE</span>'}<span>${dataCurta(p.data_entrega)}${p.janela ? ` · ${esc(p.janela)}` : ''}</span><span>${p.tipo_entrega === 'entrega' ? 'Entrega' : 'Retirada'}</span><span>${n} ${n === 1 ? 'caixa' : 'caixas'} · ${p.unidades} un</span>${parado(p) ? `<span style="color:var(--rasp-deep);font-weight:700">parado há ${duracao(desdeUltimaEtapa(p))}</span>` : ''}</div>
  </a>`;
}

// ---------------------------------------------------------------- Hoje
function telaHoje() {
  const hoje = hojeCalgary(), amanha = somaDias(hoje, 1);
  const abertos = S.pedidos.filter((p) => ABERTOS.includes(p.status));
  const entregarHoje = abertos.filter((p) => p.data_entrega === hoje);
  const novos = abertos.filter((p) => p.status === 'recebido');
  const atencao = abertos.filter((p) => parado(p) || p.data_entrega < hoje);
  // produção: pedidos confirmados/recebidos para hoje e amanhã, somando unidades por recheio
  const aProduzir = abertos.filter((p) => ['recebido', 'confirmado', 'em_producao'].includes(p.status) && p.data_entrega <= amanha);
  const porRecheio = {};
  for (const p of aProduzir) for (const it of p.itens || []) for (const c of it.conteudo) porRecheio[c.fudge] = (porRecheio[c.fudge] || 0) + c.qty * it.qtd;
  const mes = hoje.slice(0, 7);
  const doMes = S.pedidos.filter((p) => p.livemode && !['cancelado', 'expirado'].includes(p.status) && p.criado_em.slice(0, 7) === mes);
  const html = `<div class="top"><div><h1>Hoje</h1><p class="muted">${new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: FUSO }).format(new Date())}</p></div></div>
    <div class="stats">
      <div class="card stat"><b class="num">${din(doMes.reduce((s, p) => s + p.total_cents, 0))}</b><span>Faturamento do mês</span></div>
      <div class="card stat"><b class="num">${abertos.length}</b><span>Pedidos em aberto</span></div>
      <div class="card stat"><b class="num">${novos.length}</b><span>Novos para confirmar</span></div>
      <div class="card stat"><b class="num">${abertos.filter((p) => p.data_entrega >= hoje && p.data_entrega <= somaDias(hoje, 6)).length}</b><span>Entregas em 7 dias</span></div>
    </div>
    ${atencao.length ? `<div class="section"><h2>Precisa de atenção <span class="badge">${atencao.length}</span></h2><div class="list">${atencao.map(cartaoPedido).join('')}</div></div>` : ''}
    <div class="section"><h2>Produzir (hoje e amanhã)</h2>${Object.keys(porRecheio).length
      ? `<div class="prod">${Object.entries(porRecheio).sort((a, b) => b[1] - a[1]).map(([f, n]) => `<div class="card"><span class="dot" style="background:${COR[f] || '#ccc'}"></span><div><b class="num">${n}</b><span class="small">${esc(S.catalogo?.r[f] || f)} · ${Math.ceil(n / 45)} ${Math.ceil(n / 45) === 1 ? 'lote' : 'lotes'}</span></div></div>`).join('')}</div>`
      : '<div class="card empty">Nada para produzir hoje e amanhã.</div>'}</div>
    <div class="section"><h2>Entregar e retirar hoje</h2>${entregarHoje.length ? `<div class="list">${entregarHoje.map(cartaoPedido).join('')}</div>` : '<div class="card empty">Nenhuma entrega ou retirada hoje.</div>'}</div>
    <div class="section"><h2>Novos para confirmar</h2>${novos.length ? `<div class="list">${novos.map(cartaoPedido).join('')}</div>` : '<div class="card empty">Nenhum pedido novo.</div>'}</div>`;
  app.innerHTML = shell('hoje', html);
  ligarShell();
}

// ---------------------------------------------------------------- Pedidos
function telaPedidos() {
  const grupos = { abertos: (p) => ABERTOS.includes(p.status), ...Object.fromEntries(ABERTOS.map((s) => [s, (p) => p.status === s])), entregue: (p) => p.status === 'entregue', cancelado: (p) => ['cancelado', 'expirado'].includes(p.status), todos: () => true };
  const nomes = { abertos: 'Em aberto', ...Object.fromEntries(ABERTOS.map((s) => [s, ETAPAS[s]])), entregue: 'Entregues', cancelado: 'Cancelados', todos: 'Todos' };
  const lista = S.pedidos.filter(grupos[S.filtro]);
  const html = `<div class="top"><div><h1>Pedidos</h1><p class="muted">${S.pedidos.filter(grupos.abertos).length} em aberto</p></div></div>
    <div class="filters">${Object.keys(grupos).map((k) => `<button data-f="${k}" class="${S.filtro === k ? 'on' : ''}">${nomes[k]}<small>${S.pedidos.filter(grupos[k]).length}</small></button>`).join('')}</div>
    ${lista.length ? `<div class="list">${lista.map(cartaoPedido).join('')}</div>` : '<div class="card empty">Nenhum pedido aqui.</div>'}`;
  app.innerHTML = shell('pedidos', html);
  ligarShell();
  app.querySelectorAll('[data-f]').forEach((b) => b.onclick = () => { S.filtro = b.dataset.f; telaPedidos(); });
}

// ---------------------------------------------------------------- Detalhe
async function telaPedido(numero) {
  app.innerHTML = shell('pedidos', '<div class="card empty">Carregando…</div>');
  ligarShell();
  const { data: p, error } = await sb.from('pedidos').select('*, cliente:clientes(nome, email, telefone, aceita_novidades), itens:pedido_itens(nome, qtd, preco_unit_cents, conteudo), etapas:pedido_etapas(status, em, por, nota)').eq('numero', numero).maybeSingle();
  if (error || !p) { app.querySelector('main').innerHTML += '<div class="card empty">Pedido não encontrado.</div>'; return; }
  const { data: equipe } = await sb.from('perfis').select('id, nome');
  const nomeDe = Object.fromEntries((equipe || []).map((x) => [x.id, x.nome]));
  const etapas = (p.etapas || []).sort((a, b) => a.em.localeCompare(b.em));
  const prox = proxima(p);
  const admin = S.perfil?.papel === 'admin';
  const primeiro = String(p.cliente?.nome || '').split(' ')[0];
  const msgWa = {
    recebido: `Oi, ${primeiro}! Aqui é da Porto Sweets. Recebemos seu pedido ${p.numero} para ${dataCurta(p.data_entrega)}${p.janela ? `, ${p.janela}` : ''}. Está tudo certo com os detalhes?`,
    confirmado: `Oi, ${primeiro}! Seu pedido ${p.numero} está confirmado para ${dataCurta(p.data_entrega)}.`,
    pronto: p.tipo_entrega === 'retirada' ? `Oi, ${primeiro}! Seu pedido ${p.numero} está pronto para retirada.` : `Oi, ${primeiro}! Seu pedido ${p.numero} está pronto e sai para entrega em breve.`,
    em_entrega: `Oi, ${primeiro}! Seu pedido ${p.numero} saiu para entrega.`,
    entregue: `Oi, ${primeiro}! Obrigado pelo pedido ${p.numero}. Se puder, conta pra gente o que achou dos brigadeiros?`,
  }[p.status] || `Oi, ${primeiro}! Aqui é da Porto Sweets, sobre o pedido ${p.numero}.`;
  const wa = p.cliente?.telefone ? `https://wa.me/${telWa(p.cliente.telefone)}?text=${encodeURIComponent(msgWa)}` : null;
  const margem = p.custo_estimado_cents != null ? (p.subtotal_cents - p.desconto_cents - p.custo_estimado_cents) / Math.max(p.subtotal_cents - p.desconto_cents, 1) : null;

  const html = `<a class="back" href="#/pedidos">${I.voltar} Pedidos</a>
    <div class="top"><div><h1>${p.numero}</h1><p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">${chip(p.status)}${p.livemode ? '' : '<span class="chip teste">TESTE</span>'}</p></div>${wa ? `<a class="btn wa" href="${wa}" target="_blank" rel="noopener">${I.wa} WhatsApp</a>` : ''}</div>
    <div class="detail"><div>
      <div class="card box"><h3>Cliente e entrega</h3><dl class="kv">
        <dt>Cliente</dt><dd>${esc(p.cliente?.nome)}</dd>
        <dt>Telefone</dt><dd>${p.cliente?.telefone ? `<a href="tel:${esc(p.cliente.telefone)}">${esc(p.cliente.telefone)}</a>` : '—'}</dd>
        <dt>E-mail</dt><dd>${p.cliente?.email ? `<a href="mailto:${esc(p.cliente.email)}">${esc(p.cliente.email)}</a>` : '—'}</dd>
        <dt>Quando</dt><dd>${dataCurta(p.data_entrega)}${p.janela ? ` · ${esc(p.janela)}` : ''}</dd>
        <dt>${p.tipo_entrega === 'entrega' ? 'Entrega' : 'Retirada'}</dt><dd>${p.tipo_entrega === 'entrega' ? `${esc(p.endereco)}, ${esc(p.cep)}` : 'Local combinado com o cliente'}</dd>
        ${p.observacoes ? `<dt>Observações</dt><dd>${esc(p.observacoes)}</dd>` : ''}
        <dt>Idioma</dt><dd>${p.idioma === 'en' ? 'Inglês' : 'Português'}</dd>
      </dl></div>
      <div class="card box"><h3>Caixas · ${p.unidades} brigadeiros</h3>
        ${(p.itens || []).map((it) => `<div class="caixa"><b>${it.qtd}× ${esc(it.nome)}</b><ul>${it.conteudo.map((c) => `<li><span class="dot" style="background:${COR[c.fudge] || '#ccc'}"></span>${c.qty * it.qtd}× ${esc(combo(c.fudge, c.crust))}</li>`).join('')}</ul></div>`).join('')}
      </div>
      <div class="card box"><h3>Valores</h3>
        <div class="sum"><span>Subtotal</span><span class="num">${din(p.subtotal_cents)}</span></div>
        ${p.desconto_cents ? `<div class="sum"><span>Desconto ${esc(p.codigo_promo || '')}</span><span class="num">−${din(p.desconto_cents)}</span></div>` : ''}
        ${p.tipo_entrega === 'entrega' ? `<div class="sum"><span>Frete</span><span class="num">${p.frete_cents ? din(p.frete_cents) : 'Grátis'}</span></div>` : ''}
        <div class="sum total"><span>Total pago</span><span class="num">${din(p.total_cents)}</span></div>
        ${admin ? `${p.stripe_taxa_cents != null ? `<div class="sum muted"><span>Taxa Stripe</span><span class="num">−${din(p.stripe_taxa_cents)}</span></div>` : ''}
          ${p.custo_estimado_cents != null ? `<div class="sum muted"><span>Custo estimado (ingredientes + embalagem)</span><span class="num">−${din(p.custo_estimado_cents)}</span></div>` : ''}
          ${margem != null ? `<div class="sum"><span>Margem de contribuição</span><span class="num">${Math.round(margem * 100)}%</span></div>` : ''}` : ''}
      </div>
      <div class="card box"><h3>Notas internas</h3>
        <label class="field"><textarea id="notas" rows="3" placeholder="O que foi combinado no WhatsApp, recados para a produção…">${esc(p.notas_internas || '')}</textarea></label>
        <p style="margin:10px 0 0"><button class="btn ghost" id="salvarNotas">Salvar nota</button></p>
      </div>
    </div>
    <div>
      <div class="card box actions">
        ${admin && ABERTOS.includes(p.status) ? '<button class="btn ghost wide" id="cancelar">Cancelar pedido</button>' : '<p class="muted small" style="margin:0">Use o botão WhatsApp no topo para falar com o cliente.</p>'}
      </div>
      <div class="card box"><h3>Linha do tempo</h3><ol class="timeline">${etapas.map((e, i) => `<li><div><b>${ETAPAS[e.status] || e.status}</b><small>${horaCurta(e.em)}${e.por ? ` · ${esc(nomeDe[e.por] || '')}` : ' · automático'}${i ? ` · ${duracao(new Date(e.em) - new Date(etapas[i - 1].em))} desde a anterior` : ''}</small>${e.nota ? `<small>${esc(e.nota)}</small>` : ''}</div></li>`).join('')}</ol></div>
    </div></div>
    ${prox ? `<div class="sticky-action"><button class="btn wide dark" id="avancar" style="min-height:58px;font-size:17px">${prox[1]}</button></div>` : ''}`;
  app.innerHTML = shell('pedidos', html);
  ligarShell();

  app.querySelector('#avancar')?.addEventListener('click', async (e) => {
    e.currentTarget.disabled = true;
    const { data, error } = await sb.from('pedidos').update({ status: prox[0] }).eq('id', p.id).eq('status', p.status).select('id');
    if (error || !data?.length) { toast(error ? 'Não foi possível salvar. Tente de novo.' : 'Outra pessoa já mudou este pedido. Atualizando…'); }
    else toast(`${p.numero}: ${ETAPAS[prox[0]]}`);
    await carregarPedidos(); telaPedido(numero);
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

// ---------------------------------------------------------------- rotas
async function rota() {
  const h = location.hash.replace(/^#\/?/, '');
  if (h.startsWith('nova-senha')) return telaNovaSenha();
  const [r, id] = h.split('/');
  if (r === 'pedidos' && id) return telaPedido(decodeURIComponent(id));
  if (r === 'pedidos') return telaPedidos();
  if (location.hash !== '#/hoje') history.replaceState(null, '', '#/hoje');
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
  try { await Promise.all([carregarCatalogo(), carregarPedidos()]); }
  catch (e) { console.error(e); return telaAviso('Não foi possível carregar', 'Confira sua conexão e tente de novo.', true); }
  if (!S.canal) {
    // atualiza sozinho quando entra ou muda um pedido
    S.canal = sb.channel('pedidos').on('postgres_changes', { event: '*', schema: 'public', table: 'pedidos' }, async (ev) => {
      const antes = S.pedidos.filter((p) => p.status === 'recebido').length;
      await carregarPedidos();
      if (S.pedidos.filter((p) => p.status === 'recebido').length > antes) toast('Pedido novo recebido!');
      if (!/pedidos\/PS-/.test(location.hash)) rota();
    }).subscribe();
  }
  rota();
}

window.addEventListener('hashchange', () => { if (S.user && S.perfil?.ativo) rota(); });
sb.auth.onAuthStateChange((ev) => { if (ev === 'PASSWORD_RECOVERY') telaNovaSenha(); if (ev === 'SIGNED_OUT') { S.user = null; S.pedidos = []; } });
iniciar();
