import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import TextoLegal from './TextoLegal.jsx';
import Aviso from './ui/Aviso.jsx';
import { DEFAULT_PRIVACY, DEFAULT_TERMS } from '../data/legalPadrao.js';
import { documentoLegal, versaoLegal } from '../lib/gestao.js';
import { parseBody } from '../lib/legalMarkup.js';
import { dadoInicial } from '../seo/dadosIniciais.js';

// V4 F8 — Termos de Uso e Política de Privacidade com o texto versionado no Gestão.
// 1) A pré-renderização grava a versão vigente no HTML (SEO e primeira exibição sem piscar).
// 2) No navegador, a página confere a versão vigente na API e se atualiza se houver uma mais nova.
// 3) Sem API (fora do ar ou em build sem rede), mostra o texto inicial que vem com o site.
// 4) ?versao=1.0 mostra uma versão anterior, com aviso de que não é a vigente.

const DATA_TEXTO_PADRAO = '2026-12-21';
const PADRAO = { 'termos-de-uso': DEFAULT_TERMS, 'politica-de-privacidade': DEFAULT_PRIVACY };

function textoPadrao(slug) {
  const d = PADRAO[slug];
  return { slug, provisional: true, version: d.version, title: d.title, summary: d.summary, sections: d.sections, effectiveAt: null, textDate: DATA_TEXTO_PADRAO, history: [], next: null };
}

// Datas no fuso de Brasília: o mesmo texto no build e no navegador.
const fmt = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });
const fmtHora = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
const dataLonga = (iso) => fmt.format(new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso));

function Trecho({ partes }) {
  return partes.map((p, i) => {
    if (p.t === 'strong') return <strong key={i}>{p.v}</strong>;
    if (p.t === 'link') {
      if (p.kind === 'internal') return <Link key={i} to={p.href}>{p.v}</Link>;
      if (p.kind === 'mailto') return <a key={i} href={p.href}>{p.v}</a>;
      return (
        <a key={i} href={p.href} target="_blank" rel="noopener noreferrer">
          {p.v}
        </a>
      );
    }
    return <Fragment key={i}>{p.v}</Fragment>;
  });
}

function Corpo({ texto }) {
  const blocos = useMemo(() => parseBody(texto), [texto]);
  return blocos.map((b, i) => {
    if (b.t === 'h3')
      return (
        <h3 key={i}>
          <Trecho partes={b.parts} />
        </h3>
      );
    if (b.t === 'ul')
      return (
        <ul key={i}>
          {b.items.map((it, j) => (
            <li key={j}>
              <Trecho partes={it} />
            </li>
          ))}
        </ul>
      );
    return (
      <p key={i}>
        <Trecho partes={b.parts} />
      </p>
    );
  });
}

export default function DocumentoLegal({ slug, caminho }) {
  const [params] = useSearchParams();
  const versaoPedida = params.get('versao');
  const inicial = dadoInicial('legal');
  const [doc, setDoc] = useState(() => (inicial?.slug === slug ? inicial : textoPadrao(slug)));
  const [anterior, setAnterior] = useState(null);
  const [erroVersao, setErroVersao] = useState('');

  // Confere a versão vigente (pode ter mudado depois do build).
  useEffect(() => {
    let vivo = true;
    documentoLegal(slug)
      .then((d) => {
        if (vivo && d && (d.version !== doc.version || d.contentHash !== doc.contentHash || d.provisional !== doc.provisional || (d.history?.length ?? 0) !== (doc.history?.length ?? 0) || d.next?.version !== doc.next?.version)) setDoc(d);
      })
      .catch(() => {}); // mantém o texto que já está na página
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  // Versão anterior pedida pelo endereço.
  useEffect(() => {
    setErroVersao('');
    if (!versaoPedida || versaoPedida === doc.version) return setAnterior(null);
    let vivo = true;
    versaoLegal(slug, versaoPedida)
      .then((d) => vivo && setAnterior(d))
      .catch((e) => {
        if (!vivo) return;
        setAnterior(null);
        setErroVersao(e.status === 404 || e.status === 400 ? `A versão ${versaoPedida} não foi encontrada. Abaixo está a versão vigente.` : e.message);
      });
    return () => {
      vivo = false;
    };
  }, [slug, versaoPedida, doc.version]);

  const atual = anterior ?? doc;
  const data = atual.effectiveAt ?? atual.textDate;
  const historico = doc.history ?? [];
  const secoes = atual.sections.map((s) => ({ id: s.id, titulo: s.title, conteudo: <Corpo texto={s.body} /> }));
  if (!anterior && historico.length > 0) {
    secoes.push({
      id: 'historico-de-versoes',
      titulo: 'Histórico de versões',
      conteudo: (
        <ul>
          {historico.map((h) => (
            <li key={h.version}>
              {h.version === doc.version ? (
                <strong>Versão {h.version} (vigente)</strong>
              ) : (
                <Link to={`${caminho}?versao=${encodeURIComponent(h.version)}`}>Versão {h.version}</Link>
              )}{' '}
              — em vigor a partir de {dataLonga(h.effectiveAt)}
              {h.changeSummary ? `. ${h.changeSummary}` : ''}
            </li>
          ))}
        </ul>
      ),
    });
  }

  const avisos = (
    <>
      {erroVersao && <Aviso tipo="alerta">{erroVersao}</Aviso>}
      {anterior && (
        <Aviso tipo="alerta">
          Você está vendo a versão {anterior.version}, que já foi substituída. <Link to={caminho}>Ver a versão vigente ({doc.version})</Link>
        </Aviso>
      )}
      {!anterior && doc.next && (
        <Aviso tipo="info">
          A versão {doc.next.version} entra em vigor em {fmtHora.format(new Date(doc.next.effectiveAt))}.{doc.next.changeSummary ? ` O que muda: ${doc.next.changeSummary}` : ''}
        </Aviso>
      )}
    </>
  );

  return (
    <TextoLegal
      titulo={atual.title}
      resumo={atual.summary}
      versao={`Versão ${atual.version}${atual.effectiveAt ? ' · em vigor desde' : ' · atualizada em'}`}
      atualizadoEm={{ iso: String(data).slice(0, 10), rotulo: dataLonga(data) }}
      secoes={secoes}
      avisos={avisos}
    />
  );
}
