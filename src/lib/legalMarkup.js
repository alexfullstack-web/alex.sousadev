// V4 Fase 8 — formato simples dos textos legais (o mesmo no painel e no site).
// Cópia idêntica em: gestao/frontend/src/components/legal/legalMarkup.js e alex.sousadev/src/lib/legalMarkup.js — altere os dois juntos.
//
// - Parágrafos separados por linha em branco.
// - Linhas começando com "- " viram lista.
// - "### " no início da linha: subtítulo.
// - **negrito** e [texto](endereço). Endereços aceitos: https://, mailto: e caminhos do site (/contato).
//   Qualquer outro (javascript:, data:, http://) vira texto comum.
// Nada é inserido como HTML: o resultado é uma árvore que o React monta com elementos.

export function safeHref(href) {
  const h = String(href ?? '').trim();
  if (/^https:\/\/[^\s]+$/i.test(h)) return { href: h, kind: 'external' };
  if (/^mailto:[^\s@]+@[^\s@]+$/i.test(h)) return { href: h, kind: 'mailto' };
  if (/^\/(?!\/)[^\s]*$/.test(h)) return { href: h, kind: 'internal' };
  return null;
}

// Texto de uma linha → [{t:'text'|'strong'|'link', ...}]
export function parseInline(text) {
  const out = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ t: 'text', v: text.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ t: 'strong', v: m[1] });
    else {
      const link = safeHref(m[3]);
      out.push(link ? { t: 'link', v: m[2], ...link } : { t: 'text', v: m[2] });
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ t: 'text', v: text.slice(last) });
  return out;
}

// Corpo de uma seção → [{t:'p', parts}|{t:'ul', items:[parts]}|{t:'h3', parts}]
export function parseBody(body) {
  const blocks = [];
  const lines = String(body ?? '').replace(/\r\n?/g, '\n').split('\n');
  let para = [];
  let list = null;
  const flushPara = () => {
    if (para.length) blocks.push({ t: 'p', parts: parseInline(para.join(' ')) });
    para = [];
  };
  const flushList = () => {
    if (list) blocks.push({ t: 'ul', items: list.map(parseInline) });
    list = null;
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flushPara();
      flushList();
    } else if (line.startsWith('### ')) {
      flushPara();
      flushList();
      blocks.push({ t: 'h3', parts: parseInline(line.slice(4).trim()) });
    } else if (/^[-*] /.test(line)) {
      flushPara();
      (list ??= []).push(line.slice(2).trim());
    } else if (list) {
      // Continuação do último item da lista.
      list[list.length - 1] += ` ${line}`;
    } else {
      para.push(line);
    }
  }
  flushPara();
  flushList();
  return blocks;
}

// Texto corrido (busca, contagem, exportação).
export function plainText(body) {
  return parseBody(body)
    .map((b) => (b.t === 'ul' ? b.items.map((i) => `• ${i.map((p) => p.v).join('')}`).join('\n') : b.parts.map((p) => p.v).join('')))
    .join('\n\n');
}

// Exporta uma versão em Markdown (para enviar à revisão jurídica).
export function toMarkdown(doc) {
  const head = [`# ${doc.title}`, '', `Versão ${doc.version}`];
  if (doc.summary) head.push('', doc.summary);
  if (doc.changeSummary) head.push('', `**O que mudou:** ${doc.changeSummary}`);
  const body = (doc.sections ?? []).map((s, i) => `## ${i + 1}. ${s.title}\n\n${s.body.trim()}`);
  return `${head.join('\n')}\n\n${body.join('\n\n')}\n`;
}
