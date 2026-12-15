// Central de Atendimento (Gestão 3.0.0): conversa com a Mariana e com a equipe, e chamados.
// A conversa é identificada por um token aleatório que fica SÓ neste navegador (localStorage) e vai
// no cabeçalho X-Conversation-Token (nunca na URL). Sem token, ninguém lê a conversa.
import { GESTAO_API_URL } from '../config.js';

const BASE = `${GESTAO_API_URL}/public/support`;
const CHAVE = 'ast_suporte_conversa_v1';

export function tokenSalvo() {
  try {
    return localStorage.getItem(CHAVE);
  } catch {
    return null;
  }
}
export function salvarToken(t) {
  try {
    if (t) localStorage.setItem(CHAVE, t);
    else localStorage.removeItem(CHAVE);
  } catch {
    /* navegador sem armazenamento: a conversa vale só enquanto a página estiver aberta */
  }
}

async function pedir(caminho, { metodo = 'GET', corpo, formulario, token, tempo = 60000 } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), tempo);
  try {
    const r = await fetch(`${BASE}${caminho}`, {
      method: metodo,
      signal: ctrl.signal,
      headers: {
        Accept: 'application/json',
        ...(corpo ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { 'X-Conversation-Token': token } : {}),
      },
      body: formulario ?? (corpo ? JSON.stringify(corpo) : undefined),
    });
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

export const infoSuporte = () => pedir('/info');
export const statusAtendimento = () => pedir('/status', { tempo: 15000 });
export const iniciarConversa = (dados) => pedir('/conversations', { metodo: 'POST', corpo: dados });
export const lerConversa = (token, depois) => pedir(`/conversations/current${depois ? `?after=${encodeURIComponent(depois)}` : ''}`, { token, tempo: 30000 });
export const enviarMensagem = (token, body, clientNonce) => pedir('/conversations/current/messages', { metodo: 'POST', corpo: { body, clientNonce }, token });
export const pedirAtendente = (token) => pedir('/conversations/current/human', { metodo: 'POST', token });
export const atualizarContato = (token, dados) => pedir('/conversations/current/contact', { metodo: 'PATCH', corpo: dados, token });
export const abrirChamado = (dados) => pedir('/tickets', { metodo: 'POST', corpo: dados });

// Chat 3.0
export const avisarDigitando = (token, state) => pedir('/conversations/current/typing', { metodo: 'POST', corpo: { state }, token, tempo: 8000 });
export const confirmarEntrega = (token) => pedir('/conversations/current/delivered', { metodo: 'POST', token, tempo: 10000 });
export const encerrarConversa = (token) => pedir('/conversations/current/close', { metodo: 'POST', token });
export function enviarImagem(token, arquivo, { legenda, clientNonce }) {
  const f = new FormData();
  if (legenda) f.append('caption', legenda);
  if (clientNonce) f.append('clientNonce', clientNonce);
  f.append('file', arquivo);
  return pedir('/conversations/current/attachments', { metodo: 'POST', formulario: f, token, tempo: 90000 });
}

// Fotos e imagens vêm da API: endereço completo ou relativo (/api/v1/...), completado com a origem da API.
const ORIGEM_API = (() => {
  try {
    return new URL(GESTAO_API_URL).origin;
  } catch {
    return '';
  }
})();
export const urlDaApi = (u) => (!u ? null : /^https?:\/\//.test(u) ? u : `${ORIGEM_API}${u}`);

export const novoNonce = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

// Tempo real: Server-Sent Events lidos com fetch (o EventSource não envia o cabeçalho do token).
// Retorna uma função para fechar. aoFalhar() é chamado se a conexão cair (o chat passa a consultar de tempos em tempos).
export function ouvirConversa(token, { aoEvento, aoFalhar }) {
  const ctrl = new AbortController();
  let encerrado = false;
  (async () => {
    try {
      const r = await fetch(`${BASE}/conversations/current/stream`, { headers: { Accept: 'text/event-stream', 'X-Conversation-Token': token }, signal: ctrl.signal });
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

// Central 24h — Fase 9: área pública de atendimento (sem cadastro).
export const equipeAtendimento = () => pedir('/team', { tempo: 20000 });
export const horariosLivres = () => pedir('/booking/slots', { tempo: 20000 });
export const agendarReuniao = (dados) => pedir('/booking', { metodo: 'POST', corpo: dados });
// A consulta exige o protocolo E o e-mail ou o WhatsApp usado no atendimento (resposta igual para qualquer divergência).
export const consultarProtocolo = (protocol, contact) => pedir('/lookup', { metodo: 'POST', corpo: { protocol, contact }, tempo: 20000 });
export const cancelarReuniaoPublica = (protocol, contact, reason) => pedir('/lookup/cancel-meeting', { metodo: 'POST', corpo: { protocol, contact, ...(reason ? { reason } : {}) } });
