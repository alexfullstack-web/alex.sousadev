// Chamadas da área do cliente à API do Gestão (/api/v1/customer).
// O token de acesso fica só em memória; a sessão é renovada pelo cookie HttpOnly da API.
import { GESTAO_API_URL } from '../config.js';

const BASE = `${GESTAO_API_URL}/customer`;
let token = null;
let renovando = null;

export const temToken = () => Boolean(token);
export const limparToken = () => {
  token = null;
};

async function chamar(caminho, { metodo = 'GET', corpo, autenticado = false, tempo = 60000, cabecalhos = {} } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), tempo);
  try {
    const r = await fetch(`${BASE}${caminho}`, {
      method: metodo,
      credentials: 'include',
      signal: ctrl.signal,
      headers: {
        Accept: 'application/json',
        ...(corpo ? { 'Content-Type': 'application/json' } : {}),
        ...(autenticado && token ? { Authorization: `Bearer ${token}` } : {}),
        ...cabecalhos,
      },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    if (r.status === 204) return null;
    const dados = await r.json().catch(() => null);
    if (!r.ok) {
      const e = new Error(dados?.error?.message || 'Não foi possível concluir agora. Tente de novo em instantes.');
      e.status = r.status;
      e.codigo = dados?.error?.code;
      e.campos = Object.fromEntries((dados?.error?.details || []).filter((d) => d.field).map((d) => [d.field, d.message]));
      throw e;
    }
    return dados;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('O servidor demorou a responder. Tente de novo.');
    if (e instanceof TypeError) throw new Error('Sem conexão com o servidor agora. Confira a internet e tente de novo.');
    throw e;
  } finally {
    clearTimeout(t);
  }
}

// Uma renovação por vez (várias abas/pedidos ao mesmo tempo usam a mesma).
export function renovar() {
  renovando ??= chamar('/auth/refresh', { metodo: 'POST' })
    .then((r) => {
      token = r.accessToken;
      return r;
    })
    .finally(() => {
      renovando = null;
    });
  return renovando;
}

// Chamada autenticada: se o token venceu, renova uma vez e repete.
async function autenticada(caminho, opcoes = {}) {
  if (!token) await renovar();
  try {
    return await chamar(caminho, { ...opcoes, autenticado: true });
  } catch (e) {
    if (e.status === 401 && ['TOKEN_EXPIRED', 'TOKEN_INVALID'].includes(e.codigo)) {
      await renovar();
      return chamar(caminho, { ...opcoes, autenticado: true });
    }
    throw e;
  }
}

export async function cadastrar(dados) {
  const r = await chamar('/auth/register', { metodo: 'POST', corpo: dados });
  token = r.accessToken;
  return r.customer;
}
export async function entrar(dados) {
  const r = await chamar('/auth/login', { metodo: 'POST', corpo: dados });
  token = r.accessToken;
  return r.customer;
}
export async function sair() {
  try {
    await chamar('/auth/logout', { metodo: 'POST' });
  } finally {
    token = null;
  }
}
export const pedirRedefinicao = (email) => chamar('/auth/forgot-password', { metodo: 'POST', corpo: { email } });
export const redefinirSenha = (dados) => chamar('/auth/reset-password', { metodo: 'POST', corpo: dados });
export const meusDados = () => autenticada('/me').then((r) => r.customer);
export const atualizarDados = (dados) => autenticada('/me', { metodo: 'PUT', corpo: dados }).then((r) => r.customer);
export const trocarSenha = (dados) => autenticada('/me/password', { metodo: 'PUT', corpo: dados });

// Planos, assinaturas e plataformas (o servidor só devolve o que é do próprio cliente).
export const catalogo = () => chamar('/catalog');
export const minhasAssinaturas = () => autenticada('/subscriptions').then((r) => r.data);
export const contratar = (planId) => autenticada('/subscriptions', { metodo: 'POST', corpo: { planId } });
export const cancelarAssinatura = (id) => autenticada(`/subscriptions/${id}/cancel`, { metodo: 'POST' });
export const manterAssinatura = (id) => autenticada(`/subscriptions/${id}/resume`, { metodo: 'POST' });
export const minhasPlataformas = () => autenticada('/platforms').then((r) => r.data);

// Pagamentos. O valor sai da assinatura no servidor: o site não manda valor nem status.
export const estadoPagamento = (id) => autenticada(`/subscriptions/${id}/payment`);
// Pede ao Gestão para consultar o Mercado Pago agora (o status nunca vem do navegador).
export const atualizarPagamento = (id) => autenticada(`/subscriptions/${id}/payment/refresh`, { metodo: 'POST' });
export const gerarPix = (id) => autenticada(`/subscriptions/${id}/pix`, { metodo: 'POST' }).then((r) => r.pix);
export const pagarComCartao = (id) => autenticada(`/subscriptions/${id}/card`, { metodo: 'POST' });
export const meusPagamentos = () => autenticada('/payments').then((r) => r.data);

// Atendimento (Gestão 3.0.0): histórico de conversas e chamados da própria conta.
export const meuAtendimento = () => autenticada('/support');
export const conversaDoHistorico = (id) => autenticada(`/support/conversations/${id}`);
// Continuar uma conversa neste aparelho: o servidor devolve um código novo (o outro aparelho continua valendo).
export const continuarConversa = (id) => autenticada(`/support/conversations/${id}/resume`, { metodo: 'POST' });
export const iniciarConversaCliente = (dados) => autenticada('/support/conversations', { metodo: 'POST', corpo: dados });
// Conversa começada antes do login passa a ser da conta. O código vai no cabeçalho, nunca na URL.
export const vincularConversa = (codigo) => autenticada('/support/conversations/claim', { metodo: 'POST', cabecalhos: { 'X-Conversation-Token': codigo } });
export const abrirChamadoCliente = (dados) => autenticada('/support/tickets', { metodo: 'POST', corpo: dados });
// Central 24h — Fase 9: o cliente ativa ou desativa as mensagens de atendimento pelo WhatsApp do cadastro.
export const consentimentoWhatsapp = () => autenticada('/whatsapp-consent');
export const definirConsentimentoWhatsapp = (enabled) => autenticada('/whatsapp-consent', { metodo: 'PUT', corpo: { enabled } });

// --- V7.0.0 — Fase 4: Entrar com Google e Configurações -------------------------------------------------
// O site nunca vê o segredo do Google: a API devolve o endereço do Google e grava um cookie que liga o fluxo
// a este navegador. Depois do Google, a API volta para o site (/conta, ou a tela de conclusão).
export const provedores = () => chamar('/auth/providers', { tempo: 20000 });
async function irParaGoogle(r) {
  if (!r?.url || !/^https?:\/\//.test(r.url)) throw new Error('Não foi possível abrir o Google agora. Tente de novo.');
  window.location.assign(r.url);
  return new Promise(() => {}); // a página vai embora
}
export const entrarComGoogle = () => chamar('/auth/google/start', { metodo: 'POST' }).then(irParaGoogle);
export const conectarGoogle = () => autenticada('/me/google/start', { metodo: 'POST' }).then(irParaGoogle);
export const desconectarGoogle = () => autenticada('/me/google/unlink', { metodo: 'POST' }).then((r) => r.customer);
export const bilheteGoogle = (ticket) => chamar('/auth/google/ticket', { metodo: 'POST', corpo: { ticket } });
export async function concluirCadastroGoogle(ticket) {
  const r = await chamar('/auth/google/complete', { metodo: 'POST', corpo: { ticket, acceptTerms: true } });
  token = r.accessToken;
  return r.customer;
}
export const enviarCodigoVinculo = (ticket) => chamar('/auth/google/link/code', { metodo: 'POST', corpo: { ticket } });
export async function confirmarVinculoGoogle(dados) {
  const r = await chamar('/auth/google/link', { metodo: 'POST', corpo: dados });
  token = r.accessToken;
  return r.customer;
}
export const minhasSessoes = () => autenticada('/me/sessions').then((r) => r.sessions);
export const encerrarSessao = (id) => autenticada(`/me/sessions/${id}/revoke`, { metodo: 'POST' });
export const encerrarOutrasSessoes = () => autenticada('/me/sessions/revoke-others', { metodo: 'POST' });

// --- V7.0.0 — Fase 5: orçamentos, projetos e documentos (sempre da conta da sessão) ----------------------
export const meusOrcamentos = () => autenticada('/me/quotes');
export const orcamento = (tipo, id) => autenticada(`/me/quotes/${tipo}/${id}`).then((r) => r.quote);
export const pedirVinculoPedido = (protocol) => autenticada('/me/quotes/claim', { metodo: 'POST', corpo: { protocol } });
export const confirmarVinculoPedido = (claimToken, code) => autenticada('/me/quotes/claim/confirm', { metodo: 'POST', corpo: { claimToken, code } });
export const meusProjetos = () => autenticada('/me/projects');
export const documentoCliente = (id) => autenticada(`/me/documents/${id}`).then((r) => r.document);

// --- V7.0.0 — Fase 6: notificações da conta (guardadas no servidor) -----------------------------------
export function notificacoes({ naoLidas = false, antes, limite = 20 } = {}) {
  const q = new URLSearchParams({ limit: String(limite), ...(naoLidas ? { unread: '1' } : {}), ...(antes ? { before: antes } : {}) });
  return autenticada(`/me/notifications?${q}`);
}
export const contarNotificacoes = () => autenticada('/me/notifications/count').then((r) => r.unread);
export const marcarNotificacaoLida = (id) => autenticada(`/me/notifications/${id}/read`, { metodo: 'POST' });
export const marcarTodasLidas = () => autenticada('/me/notifications/read-all', { metodo: 'POST' });

// Tempo real (SSE lido com fetch, com o token no cabeçalho). Devolve uma função para fechar.
// aoFalhar(): a conexão caiu (quem chamou tenta de novo depois e, enquanto isso, consulta de tempos em tempos).
export function ouvirNotificacoes({ aoEvento, aoFalhar }) {
  const ctrl = new AbortController();
  let encerrado = false;
  (async () => {
    try {
      if (!token) await renovar();
      let r = await fetch(`${BASE}/me/notifications/stream`, { headers: { Accept: 'text/event-stream', Authorization: `Bearer ${token}` }, credentials: 'include', signal: ctrl.signal });
      if (r.status === 401) {
        await renovar();
        r = await fetch(`${BASE}/me/notifications/stream`, { headers: { Accept: 'text/event-stream', Authorization: `Bearer ${token}` }, credentials: 'include', signal: ctrl.signal });
      }
      if (!r.ok || !r.body) throw new Error('stream');
      const leitor = r.body.getReader();
      const dec = new TextDecoder();
      let buffer = '';
      for (;;) {
        const { value, done } = await leitor.read();
        if (done) break;
        buffer += dec.decode(value, { stream: true });
        let i;
        while ((i = buffer.indexOf('\n\n')) >= 0) {
          const bloco = buffer.slice(0, i);
          buffer = buffer.slice(i + 2);
          let evento = 'message';
          let dados = '';
          for (const linha of bloco.split('\n')) {
            if (linha.startsWith('event:')) evento = linha.slice(6).trim();
            else if (linha.startsWith('data:')) dados += linha.slice(5).trim();
          }
          if (!dados) continue;
          try {
            aoEvento(evento, JSON.parse(dados));
          } catch {
            /* evento malformado: ignora */
          }
        }
      }
      if (!encerrado) aoFalhar();
    } catch {
      if (!encerrado) aoFalhar();
    }
  })();
  return () => {
    encerrado = true;
    ctrl.abort();
  };
}

// V4 F8 — aceite das novas versões dos Termos de Uso e da Política de Privacidade.
export const situacaoLegal = () => autenticada('/legal/status').then((r) => r.status);
export const aceitarLegal = (versionIds) => autenticada('/legal/accept', { metodo: 'POST', corpo: { versionIds } }).then((r) => r.status);
