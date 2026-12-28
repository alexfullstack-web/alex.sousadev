// Ligação do navegador com o Alex Sousa Tech Gestão.
//  - Planos e plataformas: catálogo público da área do cliente (/customer/catalog), cadastrado no painel.
//  - Orçamento: enviado direto à rota pública /public/service-requests do Gestão (sem login, com anti-spam).
import { GESTAO_API_URL } from '../config.js';

async function pedir(url, opcoes = {}, tempo = 15000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), tempo);
  try {
    const r = await fetch(url, {
      ...opcoes,
      signal: ctrl.signal,
      // FormData (envio de arquivo): o navegador define o Content-Type com o boundary.
      headers: { Accept: 'application/json', ...(opcoes.body && !(opcoes.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}) },
    });
    const corpo = await r.json().catch(() => null);
    if (!r.ok) {
      const e = new Error(corpo?.error?.message || corpo?.erro || 'Não foi possível concluir agora. Tente de novo em instantes.');
      e.status = r.status;
      e.codigo = corpo?.error?.code;
      e.detalhes = corpo?.error?.details || [];
      e.campos = Object.fromEntries((corpo?.error?.details || []).filter((d) => d.field).map((d) => [d.field, d.message]));
      throw e;
    }
    return corpo;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('O servidor demorou a responder. Tente de novo.');
    if (e instanceof TypeError) throw new Error('Sem conexão com o servidor agora. Confira a internet e tente de novo.');
    throw e;
  } finally {
    clearTimeout(t);
  }
}

// Só planos ativos e públicos, com plataformas ativas (o Gestão filtra). Tempo maior: o Render pode estar "acordando".
export const listarPlanos = () => pedir(`${GESTAO_API_URL}/customer/catalog`, {}, 60000);
// O Render gratuito pode estar "acordando": o envio tem tempo maior.
export const enviarPedido = (dados) => pedir(`${GESTAO_API_URL}/public/service-requests`, { method: 'POST', body: JSON.stringify(dados) }, 60000);

// Assinatura digital pelo celular (/assinar/:token). O token vem do QR Code/link enviado pela Alex Sousa Tech.
const assinaturaUrl = (token, rest = '') => `${GESTAO_API_URL}/public/e-signatures/${encodeURIComponent(token)}${rest}`;
export const abrirAssinatura = (token) => pedir(assinaturaUrl(token), {}, 60000);
export const enviarCodigoAssinatura = (token) => pedir(assinaturaUrl(token, '/code'), { method: 'POST', body: '{}' }, 30000);
export const confirmarCodigoAssinatura = (token, code) => pedir(assinaturaUrl(token, '/code/verify'), { method: 'POST', body: JSON.stringify({ code }) }, 30000);
export const assinarDocumento = (token, dados) => pedir(assinaturaUrl(token, '/sign'), { method: 'POST', body: JSON.stringify(dados) }, 60000);
export const recusarDocumento = (token, reason) => pedir(assinaturaUrl(token, '/refuse'), { method: 'POST', body: JSON.stringify({ reason: reason || null }) }, 30000);

// V4 Fase 7 — etapas novas da assinatura.
export const identificarSignatario = (token, dados) => pedir(assinaturaUrl(token, '/identify'), { method: 'POST', body: JSON.stringify(dados) }, 60000);
export function enviarRepresentacao(token, dados, arquivo) {
  const form = new FormData();
  form.append('data', JSON.stringify(dados));
  form.append('proof', arquivo);
  return pedir(assinaturaUrl(token, '/representation'), { method: 'POST', body: form }, 90000);
}

// Arquivos (PDF do documento e comprovante): baixados como blob, com o mesmo tratamento de erro.
async function baixar(url, tempo = 60000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), tempo);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) {
      const corpo = await r.json().catch(() => null);
      const e = new Error(corpo?.error?.message || 'Não foi possível baixar o arquivo agora.');
      e.status = r.status;
      throw e;
    }
    return await r.blob();
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('O servidor demorou a responder. Tente de novo.');
    if (e instanceof TypeError) throw new Error('Sem conexão com o servidor agora. Confira a internet e tente de novo.');
    throw e;
  } finally {
    clearTimeout(t);
  }
}
export const baixarPdfDocumento = (token) => baixar(assinaturaUrl(token, '/document.pdf'));
export const baixarComprovante = (receiptToken) => baixar(`${GESTAO_API_URL}/public/e-signatures/receipt/${encodeURIComponent(receiptToken)}`);

// V4 F8 — Termos de Uso e Política de Privacidade vigentes (texto versionado no Gestão).
// slug: 'termos-de-uso' | 'politica-de-privacidade'. Tempo maior: o Render pode estar "acordando".
export const documentoLegal = (slug) => pedir(`${GESTAO_API_URL}/public/legal/${slug}`, {}, 60000).then((r) => r.document);
export const versaoLegal = (slug, versao) => pedir(`${GESTAO_API_URL}/public/legal/${slug}/versions/${encodeURIComponent(versao)}`, {}, 60000).then((r) => r.document);
