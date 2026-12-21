import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ArrowLeft, CircleCheck, CircleX, Clock, Download, FileText, IdCard, Lock, Mail, PenLine, ScrollText, ShieldCheck, UserCheck, Users } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import { useSeo } from '../hooks/useSeo.js';
import {
  abrirAssinatura,
  assinarDocumento,
  baixarComprovante,
  baixarPdfDocumento,
  confirmarCodigoAssinatura,
  enviarCodigoAssinatura,
  enviarRepresentacao,
  identificarSignatario,
  recusarDocumento,
} from '../lib/gestao.js';
import { SignaturePad } from './QuadroAssinatura.jsx';
import '../styles/assinatura.css';

// =============================================================================
// /assinar/:token — assinatura de documento (Alex Sousa Tech Gestão V4.0, Fase 7)
//
// 8 etapas: 1. identificação · 2. verificação de identidade · 3. verificação de idade
// (e responsável legal, se menor) · 4. documento · 5. termos · 6. assinatura · 7. confirmação ·
// 8. comprovante. O servidor guarda o progresso e confere cada regra (a página só orienta).
// A página não aparece em buscadores (noindex) e não envia o endereço a outros sites (no-referrer).
// =============================================================================

const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const dinheiro = (v) => (v === null || v === undefined ? '—' : BRL.format(Number(v)));
const data = (iso) => {
  if (!iso) return '—';
  const [a, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
};
const dataHora = (iso) =>
  iso ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo' }).format(new Date(iso)) : '—';

const mascaraCpf = (v) =>
  String(v)
    .replace(/\D/g, '')
    .slice(0, 11)
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2');
const mascaraCnpj = (v) =>
  String(v)
    .replace(/\D/g, '')
    .slice(0, 14)
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d{1,2})$/, '$1-$2');
const mascaraTelefone = (v) => {
  const d = String(v).replace(/\D/g, '').slice(0, 11);
  if (d.length <= 10) return d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d{1,4})$/, '$1-$2');
  return d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d{1,4})$/, '$1-$2');
};
const hojeISO = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());

function salvarArquivo(blob, nome) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const ETAPAS = ['Identificação', 'Identidade', 'Idade', 'Documento', 'Termos', 'Assinatura', 'Confirmação', 'Comprovante'];
const VINCULOS = { FATHER: 'Pai', MOTHER: 'Mãe', GUARDIAN: 'Guardião(ã) legal', TUTOR: 'Tutor(a)', CURATOR: 'Curador(a)', OTHER: 'Outro' };
const TIPOS = {
  REPRESENTATION: { titulo: 'Representação pelo responsável legal', texto: 'O responsável legal assina em nome do menor.' },
  ASSISTANCE: { titulo: 'Assinatura com o responsável legal', texto: 'Você assina e o responsável legal assina junto (assistência).' },
  EMANCIPATION: { titulo: 'Sou emancipado(a)', texto: 'Envie o documento da emancipação (escritura pública ou sentença).' },
};

// ----------------------------------------------------------------------------
// Documento (relatório do cliente). Só exibe o que o servidor enviou.
// ----------------------------------------------------------------------------
function Documento({ doc }) {
  const s = doc.snapshot;
  const v = s.values;
  const orcamento = s.subject.type === 'BUDGET';
  return (
    <article className="ass-doc" aria-label={`Documento ${doc.code}`}>
      <header className="ass-doc__topo">
        <div>
          <strong>{s.company.name}</strong>
          <span>{[s.company.email, s.company.phone].filter(Boolean).join(' · ')}</span>
        </div>
        <div className="ass-doc__codigo">
          <span>{s.kindLabel}</span>
          <strong>{doc.code}</strong>
          <span>Emitido em {dataHora(s.issuedAt)}</span>
        </div>
      </header>
      <h2 className="ass-doc__titulo">{s.subject.title}</h2>

      <section className="ass-doc__secao">
        <h3>Identificação</h3>
        <dl>
          <div>
            <dt>Cliente</dt>
            <dd>{s.client.name}</dd>
          </div>
          <div>
            <dt>{s.subject.typeLabel}</dt>
            <dd>{s.subject.code ?? s.subject.title}</dd>
          </div>
          <div>
            <dt>Serviço</dt>
            <dd>{s.subject.serviceLabel}</dd>
          </div>
          <div>
            <dt>Situação</dt>
            <dd>{s.status?.label}</dd>
          </div>
          {s.progress && (
            <div>
              <dt>Andamento</dt>
              <dd>{s.progress.percent}% concluído</dd>
            </div>
          )}
        </dl>
      </section>

      {s.dates?.length > 0 && (
        <section className="ass-doc__secao">
          <h3>Datas</h3>
          <dl>
            {s.dates.map((d) => (
              <div key={d.label}>
                <dt>{d.label}</dt>
                <dd>{data(d.date)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {s.subject.description && (
        <section className="ass-doc__secao">
          <h3>Descrição do serviço</h3>
          <p>{s.subject.description}</p>
        </section>
      )}

      {s.activities?.length > 0 && (
        <section className="ass-doc__secao">
          <h3>Atividades</h3>
          <ul className="ass-doc__lista">
            {s.activities.map((a, i) => (
              // eslint-disable-next-line react/no-array-index-key
              <li key={i} className={a.done ? 'feito' : ''}>
                <span>{a.title}</span>
                <small>
                  {a.statusLabel}
                  {a.completedAt ? ` · ${data(a.completedAt)}` : a.deadline ? ` · prazo ${data(a.deadline)}` : ''}
                </small>
              </li>
            ))}
          </ul>
        </section>
      )}

      {v && (
        <section className="ass-doc__secao">
          <h3>Valores</h3>
          <dl>
            {orcamento && (
              <div>
                <dt>Valor bruto</dt>
                <dd>{dinheiro(v.gross)}</dd>
              </div>
            )}
            {orcamento && Number(v.discount) > 0 && (
              <div>
                <dt>Desconto</dt>
                <dd>{dinheiro(v.discount)}</dd>
              </div>
            )}
            <div className="destaque">
              <dt>{orcamento ? 'Valor final' : 'Valor do contrato'}</dt>
              <dd>{dinheiro(v.final)}</dd>
            </div>
            {v.paymentLabel && (
              <div>
                <dt>Pagamento</dt>
                <dd>{v.paymentLabel}</dd>
              </div>
            )}
          </dl>
          {v.installments?.length > 0 && (
            <ul className="ass-doc__lista">
              {v.installments.map((p, i) => (
                // eslint-disable-next-line react/no-array-index-key
                <li key={i}>
                  <span>{p.label ?? `Parcela ${p.number}/${v.installmentCount}`}</span>
                  <small>
                    {dinheiro(p.amount)} · vence {data(p.dueDate)}
                  </small>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {s.clientNotes && (
        <section className="ass-doc__secao">
          <h3>Observações</h3>
          <p>{s.clientNotes}</p>
        </section>
      )}

      <footer className="ass-doc__rodape">Código de verificação: {doc.contentHash.slice(0, 16).toUpperCase()}</footer>
    </article>
  );
}

// PDF congelado (ex.: documentação do projeto): abre num leitor à parte; abrir libera o aceite.
function DocumentoPdf({ doc, token, onAberto }) {
  const s = doc.snapshot;
  const [abrindo, setAbrindo] = useState(false);
  const [erro, setErro] = useState(null);
  const [aberto, setAberto] = useState(false);
  async function abrir() {
    setAbrindo(true);
    setErro(null);
    try {
      const blob = await baixarPdfDocumento(token);
      const url = URL.createObjectURL(blob);
      // Aba nova com o leitor de PDF do navegador; se o navegador bloquear, o arquivo é baixado.
      const janela = window.open(url, '_blank');
      if (janela) janela.opener = null;
      else salvarArquivo(blob, s.pdf?.filename ?? 'documento.pdf');
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setAberto(true);
      onAberto();
    } catch (e) {
      setErro(e.message);
    } finally {
      setAbrindo(false);
    }
  }
  return (
    <article className="ass-doc" aria-label={`Documento ${doc.code}`}>
      <header className="ass-doc__topo">
        <div>
          <strong>{s.company.name}</strong>
          <span>{[s.company.email, s.company.phone].filter(Boolean).join(' · ')}</span>
        </div>
        <div className="ass-doc__codigo">
          <span>{s.kindLabel}</span>
          <strong>{doc.code}</strong>
          <span>Emitido em {dataHora(s.issuedAt)}</span>
        </div>
      </header>
      <h2 className="ass-doc__titulo">{s.subject.title}</h2>
      <section className="ass-doc__secao">
        <dl>
          <div>
            <dt>Cliente</dt>
            <dd>{s.client.name}</dd>
          </div>
          <div>
            <dt>{s.subject.typeLabel}</dt>
            <dd>{s.subject.code}</dd>
          </div>
          <div>
            <dt>Arquivo</dt>
            <dd>PDF · {Math.max(1, Math.round((s.pdf?.size ?? 0) / 1024))} KB</dd>
          </div>
        </dl>
        <p>Este documento é um PDF. Abra e leia o arquivo completo antes de continuar.</p>
        <button type="button" className="ass-botao ass-botao--sec" onClick={abrir} disabled={abrindo}>
          <FileText size={18} aria-hidden="true" /> {abrindo ? 'Abrindo…' : aberto ? 'Abrir o PDF de novo' : 'Abrir o PDF'}
        </button>
        {erro && <p className="ass-erro">{erro}</p>}
      </section>
      <footer className="ass-doc__rodape">Código de verificação: {doc.contentHash.slice(0, 16).toUpperCase()}</footer>
    </article>
  );
}

// ----------------------------------------------------------------------------
// Peças da tela
// ----------------------------------------------------------------------------
function Estado({ icone: Icone, tom = 'info', titulo, children }) {
  return (
    <div className={`ass-estado ass-estado--${tom}`} role={tom === 'erro' ? 'alert' : 'status'}>
      <Icone size={42} aria-hidden="true" />
      <h1>{titulo}</h1>
      {children}
    </div>
  );
}

function Etapas({ atual }) {
  return (
    <nav className="ass-etapas" aria-label="Etapas da assinatura">
      <p className="ass-etapas__texto">
        Etapa {atual} de {ETAPAS.length}: <strong>{ETAPAS[atual - 1]}</strong>
      </p>
      <ol>
        {ETAPAS.map((nome, i) => (
          <li key={nome} className={i + 1 < atual ? 'feita' : i + 1 === atual ? 'atual' : ''} aria-current={i + 1 === atual ? 'step' : undefined}>
            <span className="ass-etapas__num">{i + 1 < atual ? '✓' : i + 1}</span>
            <span className="ass-etapas__nome">{nome}</span>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function Campo({ id, rotulo, erro, children, dica }) {
  return (
    <div className="ass-campo">
      <label htmlFor={id}>{rotulo}</label>
      {children}
      {dica && !erro && <p className="ass-pequeno">{dica}</p>}
      {erro && (
        <p className="ass-erro" id={`${id}-erro`}>
          {erro}
        </p>
      )}
    </div>
  );
}

function DadosPessoa({ prefixo, valores, set, erros, base = '' }) {
  const e = (k) => erros[`${base}${k}`];
  return (
    <div className="ass-grade">
      <Campo id={`${prefixo}-nome`} rotulo="Nome completo" erro={e('fullName')}>
        <input id={`${prefixo}-nome`} className="ass-input" value={valores.fullName} onChange={(ev) => set('fullName', ev.target.value)} autoComplete={prefixo === 'sig' ? 'name' : 'off'} maxLength={160} aria-invalid={Boolean(e('fullName'))} />
      </Campo>
      <Campo id={`${prefixo}-cpf`} rotulo="CPF" erro={e('cpf')}>
        <input id={`${prefixo}-cpf`} className="ass-input" inputMode="numeric" value={valores.cpf} onChange={(ev) => set('cpf', mascaraCpf(ev.target.value))} placeholder="000.000.000-00" aria-invalid={Boolean(e('cpf'))} />
      </Campo>
      <Campo id={`${prefixo}-nasc`} rotulo="Data de nascimento" erro={e('birthDate')}>
        <input id={`${prefixo}-nasc`} className="ass-input" type="date" max={hojeISO()} value={valores.birthDate} onChange={(ev) => set('birthDate', ev.target.value)} aria-invalid={Boolean(e('birthDate'))} />
      </Campo>
      <Campo id={`${prefixo}-email`} rotulo="E-mail" erro={e('email')}>
        <input id={`${prefixo}-email`} className="ass-input" type="email" inputMode="email" value={valores.email} onChange={(ev) => set('email', ev.target.value)} autoComplete={prefixo === 'sig' ? 'email' : 'off'} maxLength={254} aria-invalid={Boolean(e('email'))} />
      </Campo>
      <Campo id={`${prefixo}-tel`} rotulo="Telefone (com DDD)" erro={e('phone')}>
        <input id={`${prefixo}-tel`} className="ass-input" type="tel" inputMode="tel" value={valores.phone} onChange={(ev) => set('phone', mascaraTelefone(ev.target.value))} autoComplete={prefixo === 'sig' ? 'tel' : 'off'} placeholder="(00) 00000-0000" aria-invalid={Boolean(e('phone'))} />
      </Campo>
    </div>
  );
}

const pessoaVazia = { fullName: '', cpf: '', birthDate: '', email: '', phone: '' };

function validarPessoa(p, base = '') {
  const f = {};
  if (!/\S+\s+\S+/.test(p.fullName.trim())) f[`${base}fullName`] = 'Informe nome e sobrenome.';
  if (p.cpf.replace(/\D/g, '').length !== 11) f[`${base}cpf`] = 'Informe os 11 números do CPF.';
  if (!p.birthDate) f[`${base}birthDate`] = 'Informe a data de nascimento.';
  else if (p.birthDate > hojeISO()) f[`${base}birthDate`] = 'Data de nascimento inválida.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim())) f[`${base}email`] = 'E-mail inválido.';
  if (p.phone.replace(/\D/g, '').length < 10) f[`${base}phone`] = 'Informe o telefone com DDD.';
  return f;
}

// ----------------------------------------------------------------------------
// Página
// ----------------------------------------------------------------------------
export default function Assinar() {
  const { token } = useParams();
  const [fase, setFase] = useState('carregando'); // carregando | erro | fechado | fluxo | recusado
  const [etapa, setEtapa] = useState(1);
  const [dados, setDados] = useState(null);
  const [estado, setEstado] = useState(null); // progresso guardado no servidor
  const [erro, setErro] = useState(null);
  const [campos, setCampos] = useState({});
  const [ocupado, setOcupado] = useState(false);
  // Etapa 1
  const [pessoa, setPessoa] = useState(pessoaVazia);
  const [cnpj, setCnpj] = useState('');
  // Etapa 2
  const [codigo, setCodigo] = useState('');
  const [codigoInfo, setCodigoInfo] = useState(null);
  // Etapa 3 (menor)
  const [tipo, setTipo] = useState('');
  const [resp, setResp] = useState(pessoaVazia);
  const [vinculo, setVinculo] = useState('');
  const [vinculoOutro, setVinculoOutro] = useState('');
  const [arquivo, setArquivo] = useState(null);
  const [declaro, setDeclaro] = useState(false);
  // Etapas 4 a 7
  const [leu, setLeu] = useState(false);
  const [aceiteTermos, setAceiteTermos] = useState(false);
  const [aceiteDoc, setAceiteDoc] = useState(false);
  const [tintaSig, setTintaSig] = useState(false);
  const [tintaResp, setTintaResp] = useState(false);
  const [imagens, setImagens] = useState({ signature: null, representativeSignature: null });
  const [resultado, setResultado] = useState(null);
  const [recusando, setRecusando] = useState(false);
  const [motivo, setMotivo] = useState('');
  const quadroSig = useRef(null);
  const quadroResp = useRef(null);
  const fimDoc = useRef(null);
  const topo = useRef(null);

  useSeo({ titulo: 'Assinatura de documento', caminho: null, noindex: true, descricao: 'Assinatura digital de documento da Alex Sousa Tech.' });

  // Sem referrer: o token está no endereço e não pode ir para outros sites.
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'referrer';
    meta.content = 'no-referrer';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  useEffect(() => {
    let ativo = true;
    abrirAssinatura(token)
      .then((r) => {
        if (!ativo) return;
        setDados(r);
        setEstado(r.state);
        // Nome não é pré-preenchido: o cadastro pode ser de uma empresa, e quem assina é sempre uma pessoa.
        setPessoa((p) => ({ ...p, email: r.request.signerEmail ?? '', phone: r.request.signerPhone ? mascaraTelefone(r.request.signerPhone) : '' }));
        // Retoma: já identificado → segue para a verificação.
        if (r.state?.signer) setEtapa(2);
        setFase('fluxo');
      })
      .catch((e) => {
        if (!ativo) return;
        setErro(e);
        setFase(e.status === 410 ? 'fechado' : 'erro');
      });
    return () => {
      ativo = false;
    };
  }, [token]);

  const irPara = (n) => {
    setErro(null);
    setCampos({});
    setEtapa(n);
    requestAnimationFrame(() => topo.current?.focus?.());
    window.scrollTo(0, 0);
  };

  // "Li o documento" (relatório): libera quando o fim aparece na tela.
  useEffect(() => {
    // PDF: só vale abrir o arquivo (rolar a página não prova a leitura do PDF).
    if (etapa !== 4 || leu || dados?.document?.snapshot?.format === 'PDF' || !fimDoc.current || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver((itens) => itens.some((i) => i.isIntersecting) && setLeu(true), { threshold: 0.5 });
    io.observe(fimDoc.current);
    return () => io.disconnect();
  }, [etapa, leu, dados]);

  const req = dados?.request;
  const doc = dados?.document;
  const pdf = doc?.snapshot?.format === 'PDF';
  const rep = estado?.representation;
  const tipoAtual = rep?.kind ?? null;
  const assinaMenor = tipoAtual !== 'REPRESENTATION';
  const assinaResp = tipoAtual === 'REPRESENTATION' || tipoAtual === 'ASSISTANCE';

  function falhou(e) {
    setErro(e);
    setCampos(e.campos ?? {});
    if (e.status === 410) setFase('fechado');
  }

  // 1 — Identificação
  async function identificar(ev) {
    ev.preventDefault();
    const f = validarPessoa(pessoa);
    if (req.companyDocumentRequired && cnpj.replace(/\D/g, '').length !== 14) f.companyDocument = 'Informe o CNPJ da empresa.';
    setCampos(f);
    if (Object.keys(f).length) return;
    setOcupado(true);
    setErro(null);
    try {
      const r = await identificarSignatario(token, { ...pessoa, fullName: pessoa.fullName.trim(), companyDocument: req.companyDocumentRequired ? cnpj : null });
      setEstado(r.state);
      irPara(2);
    } catch (e) {
      falhou(e);
    } finally {
      setOcupado(false);
    }
  }

  // 2 — Código por e-mail (quando a empresa exigiu)
  async function pedirCodigo() {
    setOcupado(true);
    setErro(null);
    try {
      const r = await enviarCodigoAssinatura(token);
      if (r.alreadyVerified) setDados((d) => ({ ...d, request: { ...d.request, emailVerified: true } }));
      else setCodigoInfo(`Enviamos um código para ${r.emailMasked}.`);
    } catch (e) {
      falhou(e);
    } finally {
      setOcupado(false);
    }
  }
  async function confirmarCodigo(ev) {
    ev.preventDefault();
    setOcupado(true);
    setErro(null);
    try {
      await confirmarCodigoAssinatura(token, codigo.trim());
      setDados((d) => ({ ...d, request: { ...d.request, emailVerified: true } }));
    } catch (e) {
      falhou(e);
    } finally {
      setOcupado(false);
    }
  }

  // 3 — Responsável legal / emancipação
  async function enviarResponsavel(ev) {
    ev.preventDefault();
    const f = {};
    if (!tipo) f.kind = 'Escolha uma opção.';
    if (tipo && tipo !== 'EMANCIPATION') {
      Object.assign(f, validarPessoa(resp, 'representative.'));
      if (!vinculo) f.relationship = 'Escolha o vínculo com o menor.';
      if (vinculo === 'OTHER' && vinculoOutro.trim().length < 3) f.relationshipDetail = 'Descreva o vínculo.';
    }
    if (!arquivo) f.proof = 'Envie o documento que comprova (PDF, JPG ou PNG, até 5 MB).';
    else if (arquivo.size > 5 * 1024 * 1024) f.proof = 'O documento pode ter até 5 MB.';
    if (!declaro) f.declarationAccepted = 'Confirme a declaração.';
    setCampos(f);
    if (Object.keys(f).length) return;
    setOcupado(true);
    setErro(null);
    try {
      const corpo = { kind: tipo, declarationAccepted: true };
      if (tipo !== 'EMANCIPATION') Object.assign(corpo, { representative: { ...resp, fullName: resp.fullName.trim() }, relationship: vinculo, relationshipDetail: vinculo === 'OTHER' ? vinculoOutro.trim() : null });
      const r = await enviarRepresentacao(token, corpo, arquivo);
      setEstado(r.state);
      irPara(4);
    } catch (e) {
      falhou(e);
    } finally {
      setOcupado(false);
    }
  }

  // 6 → 7 — guarda as assinaturas desenhadas
  function revisarAssinaturas() {
    const f = {};
    if (assinaMenor && (!quadroSig.current || quadroSig.current.isEmpty())) f.signature = 'Assine no quadro.';
    if (assinaResp && (!quadroResp.current || quadroResp.current.isEmpty())) f.representativeSignature = 'O responsável legal precisa assinar no quadro dele.';
    setCampos(f);
    if (Object.keys(f).length) return;
    setImagens({ signature: assinaMenor ? quadroSig.current.toDataURL() : null, representativeSignature: assinaResp ? quadroResp.current.toDataURL() : null });
    irPara(7);
  }

  // 7 — Assinar
  async function assinar() {
    setOcupado(true);
    setErro(null);
    try {
      const r = await assinarDocumento(token, { accepted: true, termsAccepted: true, termsVersion: dados.terms.version, ...imagens });
      setResultado(r);
      irPara(8);
    } catch (e) {
      falhou(e);
      if (e.campos?.signature || e.campos?.representativeSignature) setEtapa(6);
      if (e.codigo === 'IDENTIFICATION_REQUIRED') setEtapa(1);
      if (e.codigo === 'REPRESENTATION_REQUIRED') setEtapa(3);
      if (e.codigo === 'EMAIL_CODE_REQUIRED') setEtapa(2);
    } finally {
      setOcupado(false);
    }
  }

  async function comprovante() {
    setOcupado(true);
    setErro(null);
    try {
      salvarArquivo(await baixarComprovante(resultado.receipt.token), `comprovante-${resultado.code.toLowerCase()}.pdf`);
    } catch (e) {
      setErro(e);
    } finally {
      setOcupado(false);
    }
  }

  async function recusar() {
    setOcupado(true);
    try {
      await recusarDocumento(token, motivo.trim());
      setFase('recusado');
      window.scrollTo(0, 0);
    } catch (e) {
      falhou(e);
    } finally {
      setOcupado(false);
    }
  }

  // Corrigiu o campo: o aviso dele some na hora.
  const limpar = (...chaves) =>
    setCampos((c) => {
      if (!chaves.some((k) => k in c)) return c;
      const n = { ...c };
      for (const k of chaves) delete n[k];
      return n;
    });
  const precisaCodigo = req?.requireEmailCode && !req?.emailVerified;
  const resumo = useMemo(() => estado?.signer, [estado]);
  const erroGeral = erro && !Object.keys(campos).length ? <p className="ass-erro" role="alert">{erro.message}</p> : null;
  const voltar = (n) => (
    <button type="button" className="ass-botao ass-botao--sec" onClick={() => irPara(n)} disabled={ocupado}>
      <ArrowLeft size={16} aria-hidden="true" /> Voltar
    </button>
  );

  return (
    <div className="ass-pagina">
      <header className="ass-topo">
        <Logo />
        <span className="ass-seguro">
          <Lock size={14} aria-hidden="true" /> Conexão segura
        </span>
      </header>

      <div className="ass-conteudo">
        {fase === 'carregando' && (
          <div className="ass-estado" role="status" aria-busy="true">
            <span className="ass-girando" aria-hidden="true" />
            <p>Abrindo o documento…</p>
          </div>
        )}

        {fase === 'erro' && (
          <Estado icone={CircleX} tom="erro" titulo={erro?.status === 404 ? 'Link inválido' : 'Não foi possível abrir'}>
            <p>{erro?.status === 404 ? 'Confira se o endereço está completo ou peça um novo link à Alex Sousa Tech.' : erro?.message}</p>
          </Estado>
        )}

        {fase === 'fechado' && (
          <Estado icone={['AWAITING_COMPANY', 'COMPLETED', 'UNDER_REVIEW'].includes(erro?.detalhes?.[0]?.status) ? CircleCheck : Clock} tom="aviso" titulo="Este link não está mais disponível">
            <p>{erro?.message}</p>
          </Estado>
        )}

        {fase === 'recusado' && (
          <Estado icone={CircleX} tom="aviso" titulo="Documento recusado">
            <p>Avisamos a Alex Sousa Tech. Se quiser, fale com a gente para ajustar o documento.</p>
          </Estado>
        )}

        {fase === 'fluxo' && doc && (
          <>
            <section className="ass-intro">
              <FileText size={22} aria-hidden="true" />
              <div>
                <h1 ref={topo} tabIndex={-1}>
                  Assinatura do documento {doc.code}
                </h1>
                <p>{doc.title}</p>
                {etapa < 8 && <p className="ass-pequeno">Link válido até {dataHora(req.expiresAt)}.</p>}
              </div>
            </section>
            <Etapas atual={etapa} />

            {etapa === 1 && (
              <form className="ass-cartao ass-form" onSubmit={identificar} noValidate>
                <h2>
                  <IdCard size={20} aria-hidden="true" /> Quem vai assinar
                </h2>
                <p>Informe os dados de quem assina, como estão no documento de identidade. Se você é menor de 18 anos, informe os seus dados: na etapa 3 pedimos os do responsável legal.</p>
                <DadosPessoa
                  prefixo="sig"
                  valores={pessoa}
                  set={(k, v) => {
                    setPessoa((p) => ({ ...p, [k]: v }));
                    limpar(k);
                  }}
                  erros={campos}
                />
                {req.companyDocumentRequired && (
                  <Campo id="sig-cnpj" rotulo="CNPJ da empresa que você representa" erro={campos.companyDocument}>
                    <input id="sig-cnpj" className="ass-input" inputMode="numeric" value={cnpj} onChange={(e) => {
                        setCnpj(mascaraCnpj(e.target.value));
                        limpar('companyDocument');
                      }} placeholder="00.000.000/0000-00" aria-invalid={Boolean(campos.companyDocument)} />
                  </Campo>
                )}
                {erroGeral}
                <button type="submit" className="ass-botao" disabled={ocupado}>
                  {ocupado ? 'Conferindo…' : 'Continuar'}
                </button>
                <p className="ass-pequeno ass-seguranca">
                  <ShieldCheck size={14} aria-hidden="true" /> O CPF válido não comprova a idade: ela é conferida pela data de nascimento{dados.providerConfigured ? ' no serviço de verificação' : ' e, depois, pela Alex Sousa Tech'}.
                </p>
              </form>
            )}

            {etapa === 2 && resumo && (
              <section className="ass-cartao ass-form" aria-labelledby="ass-id-titulo">
                <h2 id="ass-id-titulo">
                  <UserCheck size={20} aria-hidden="true" /> Verificação de identidade
                </h2>
                <dl className="ass-resumo">
                  <div>
                    <dt>Nome</dt>
                    <dd>{resumo.fullName}</dd>
                  </div>
                  <div>
                    <dt>CPF</dt>
                    <dd>{resumo.cpfMasked}</dd>
                  </div>
                  {resumo.companyDocument && (
                    <div>
                      <dt>Empresa</dt>
                      <dd>{resumo.companyDocument}</dd>
                    </div>
                  )}
                </dl>
                {precisaCodigo ? (
                  <>
                    <p>
                      <Mail size={16} aria-hidden="true" /> Para confirmar que é você, enviamos um código de 6 números para <strong>{req.emailMasked}</strong> (e-mail cadastrado pela empresa).
                    </p>
                    {codigoInfo && <p className="ass-ok">{codigoInfo}</p>}
                    <button type="button" className="ass-botao ass-botao--sec" onClick={pedirCodigo} disabled={ocupado}>
                      {codigoInfo ? 'Enviar outro código' : 'Enviar código'}
                    </button>
                    <form onSubmit={confirmarCodigo} className="ass-form">
                      <label htmlFor="ass-codigo">Código recebido</label>
                      <input
                        id="ass-codigo"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        value={codigo}
                        onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
                        className="ass-input ass-input--codigo"
                      />
                      {erroGeral}
                      <button type="submit" className="ass-botao" disabled={ocupado || codigo.length !== 6}>
                        Confirmar código
                      </button>
                    </form>
                  </>
                ) : (
                  <>
                    <p className="ass-ok">
                      {req.requireEmailCode
                        ? 'E-mail confirmado pelo código.'
                        : resumo.ageMethod === 'PROVIDER'
                          ? 'Dados confirmados pelo serviço de verificação de identidade.'
                          : 'Dados registrados. A Alex Sousa Tech confere a sua identificação antes de concluir a assinatura.'}
                    </p>
                    <div className="ass-linha">
                      {voltar(1)}
                      <button type="button" className="ass-botao" onClick={() => irPara(3)}>
                        Continuar
                      </button>
                    </div>
                  </>
                )}
              </section>
            )}

            {etapa === 3 && resumo && (
              <section className="ass-cartao ass-form" aria-labelledby="ass-idade-titulo">
                <h2 id="ass-idade-titulo">
                  <Users size={20} aria-hidden="true" /> Verificação de idade
                </h2>
                {!estado.needsRepresentation ? (
                  <>
                    <p className="ass-ok">
                      {resumo.ageLabel} · {resumo.ageMethodLabel.toLowerCase()}.
                    </p>
                    {resumo.ageMethod !== 'PROVIDER' && <p className="ass-pequeno">A data de nascimento informada é conferida pela Alex Sousa Tech antes da conclusão.</p>}
                    <div className="ass-linha">
                      {voltar(2)}
                      <button type="button" className="ass-botao" onClick={() => irPara(4)}>
                        Continuar
                      </button>
                    </div>
                  </>
                ) : rep ? (
                  <>
                    <p className="ass-ok">
                      {rep.kindLabel}
                      {rep.representative ? `: ${rep.representative.fullName} (${rep.relationshipLabel})` : ''}. Documento enviado: {rep.proofName}.
                    </p>
                    <p className="ass-pequeno">A Alex Sousa Tech confere o documento antes de concluir a assinatura.</p>
                    <div className="ass-linha">
                      <button type="button" className="ass-botao ass-botao--sec" onClick={() => setEstado((s) => ({ ...s, representation: null }))}>
                        Corrigir
                      </button>
                      <button type="button" className="ass-botao" onClick={() => irPara(4)}>
                        Continuar
                      </button>
                    </div>
                  </>
                ) : (
                  <form onSubmit={enviarResponsavel} className="ass-form" noValidate>
                    <div className="ass-aviso" role="alert">
                      <strong>Menores de 18 anos não podem assinar sozinhos.</strong>
                      <p>
                        Pela data de nascimento informada, você tem {resumo.ageLabel.toLowerCase()}. É necessária a participação do responsável legal
                        {estado.allowedKinds.includes('EMANCIPATION') ? ', a não ser que você seja emancipado(a)' : ''}.
                      </p>
                    </div>
                    <fieldset className="ass-opcoes">
                      <legend>Como será a assinatura?</legend>
                      {estado.allowedKinds.map((k) => (
                        <label key={k} className={`ass-opcao ${tipo === k ? 'ativa' : ''}`}>
                          <input
                            type="radio"
                            name="tipo"
                            value={k}
                            checked={tipo === k}
                            onChange={() => {
                              setTipo(k);
                              limpar('kind');
                            }}
                          />
                          <span>
                            <strong>{TIPOS[k].titulo}</strong>
                            <small>{TIPOS[k].texto}</small>
                          </span>
                        </label>
                      ))}
                      {campos.kind && <p className="ass-erro">{campos.kind}</p>}
                    </fieldset>

                    {tipo && tipo !== 'EMANCIPATION' && (
                      <>
                        <h3>Dados do responsável legal</h3>
                        <DadosPessoa
                          prefixo="resp"
                          valores={resp}
                          set={(k, v) => {
                            setResp((p) => ({ ...p, [k]: v }));
                            limpar(`representative.${k}`);
                          }}
                          erros={campos}
                          base="representative."
                        />
                        <Campo id="resp-vinculo" rotulo="Vínculo com o menor" erro={campos.relationship}>
                          <select id="resp-vinculo" className="ass-input" value={vinculo} onChange={(e) => {
                              setVinculo(e.target.value);
                              limpar('relationship');
                            }} aria-invalid={Boolean(campos.relationship)}>
                            <option value="">Escolha</option>
                            {Object.entries(VINCULOS).map(([v, l]) => (
                              <option key={v} value={v}>
                                {l}
                              </option>
                            ))}
                          </select>
                        </Campo>
                        {vinculo === 'OTHER' && (
                          <Campo id="resp-outro" rotulo="Qual é o vínculo?" erro={campos.relationshipDetail}>
                            <input id="resp-outro" className="ass-input" maxLength={120} value={vinculoOutro} onChange={(e) => {
                              setVinculoOutro(e.target.value);
                              limpar('relationshipDetail');
                            }} />
                          </Campo>
                        )}
                      </>
                    )}

                    {tipo && (
                      <>
                        <Campo
                          id="resp-doc"
                          rotulo={tipo === 'EMANCIPATION' ? 'Documento da emancipação' : 'Documento que comprova o vínculo'}
                          erro={campos.proof}
                          dica={tipo === 'EMANCIPATION' ? 'Escritura pública ou sentença de emancipação. PDF, JPG ou PNG, até 5 MB.' : 'Certidão de nascimento do menor, termo de guarda, tutela ou curatela. PDF, JPG ou PNG, até 5 MB.'}
                        >
                          <input id="resp-doc" className="ass-input" type="file" accept="application/pdf,image/jpeg,image/png" onChange={(e) => {
                            setArquivo(e.target.files?.[0] ?? null);
                            limpar('proof');
                          }} />
                        </Campo>
                        <label className="ass-aceite">
                          <input
                            type="checkbox"
                            checked={declaro}
                            onChange={(e) => {
                              setDeclaro(e.target.checked);
                              limpar('declarationAccepted');
                            }}
                          />
                          <span>
                            {tipo === 'EMANCIPATION'
                              ? 'Declaro, sob as penas da lei, que sou emancipado(a) e que o documento enviado é verdadeiro.'
                              : 'Declaro, sob as penas da lei, que sou o responsável legal pelo menor, com poderes para este ato, e que o documento enviado é verdadeiro.'}
                          </span>
                        </label>
                        {campos.declarationAccepted && <p className="ass-erro">{campos.declarationAccepted}</p>}
                        <p className="ass-pequeno">A declaração sozinha não basta: o documento é conferido por uma pessoa da Alex Sousa Tech antes da conclusão.</p>
                      </>
                    )}
                    {erroGeral}
                    <div className="ass-linha">
                      {voltar(2)}
                      <button type="submit" className="ass-botao" disabled={ocupado || !tipo}>
                        {ocupado ? 'Enviando…' : 'Enviar e continuar'}
                      </button>
                    </div>
                  </form>
                )}
              </section>
            )}

            {etapa === 4 && (
              <>
                {pdf ? <DocumentoPdf doc={doc} token={token} onAberto={() => setLeu(true)} /> : <Documento doc={doc} />}
                <div ref={fimDoc} className="ass-fim" aria-hidden="true" />
                <div className="ass-cartao ass-form">
                  {!leu && <p className="ass-pequeno">{pdf ? 'Abra o PDF para continuar.' : 'Role até o fim do documento para continuar.'}</p>}
                  <div className="ass-linha">
                    {voltar(3)}
                    <button type="button" className="ass-botao" onClick={() => irPara(5)} disabled={!leu}>
                      Li o documento
                    </button>
                  </div>
                </div>
              </>
            )}

            {etapa === 5 && (
              <section className="ass-cartao ass-form" aria-labelledby="ass-termos-titulo">
                <h2 id="ass-termos-titulo">
                  <ScrollText size={20} aria-hidden="true" /> Termos da assinatura eletrônica
                </h2>
                <ul className="ass-termos">
                  {dados.terms.items.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <p className="ass-pequeno">Versão dos termos: {dados.terms.version}.</p>
                <label className="ass-aceite">
                  <input type="checkbox" checked={aceiteTermos} onChange={(e) => setAceiteTermos(e.target.checked)} />
                  <span>Li e aceito os termos da assinatura eletrônica.</span>
                </label>
                <label className="ass-aceite">
                  <input type="checkbox" checked={aceiteDoc} onChange={(e) => setAceiteDoc(e.target.checked)} />
                  <span>{dados.consentText}</span>
                </label>
                <div className="ass-linha">
                  {voltar(4)}
                  <button type="button" className="ass-botao" onClick={() => irPara(6)} disabled={!aceiteTermos || !aceiteDoc}>
                    Continuar
                  </button>
                </div>
              </section>
            )}

            {etapa === 6 && (
              <section className="ass-cartao ass-form" aria-labelledby="ass-assinar-titulo">
                <h2 id="ass-assinar-titulo">
                  <PenLine size={20} aria-hidden="true" /> Assinatura
                </h2>
                {assinaMenor && (
                  <>
                    <span className="ass-rotulo">Assinatura de {resumo?.fullName}</span>
                    <SignaturePad ref={quadroSig} onChange={setTintaSig} height={190} label={`Quadro para a assinatura de ${resumo?.fullName}`} />
                    {campos.signature && <p className="ass-erro">{campos.signature}</p>}
                  </>
                )}
                {assinaResp && (
                  <>
                    <span className="ass-rotulo">
                      Assinatura do responsável legal: {rep?.representative?.fullName}
                      {tipoAtual === 'REPRESENTATION' ? ` (em nome de ${resumo?.fullName})` : ''}
                    </span>
                    <SignaturePad ref={quadroResp} onChange={setTintaResp} height={190} label={`Quadro para a assinatura de ${rep?.representative?.fullName}`} />
                    {campos.representativeSignature && <p className="ass-erro">{campos.representativeSignature}</p>}
                  </>
                )}
                <div className="ass-linha">
                  {voltar(5)}
                  <button type="button" className="ass-botao" onClick={revisarAssinaturas} disabled={(assinaMenor && !tintaSig) || (assinaResp && !tintaResp)}>
                    Revisar e confirmar
                  </button>
                </div>
              </section>
            )}

            {etapa === 7 && (
              <section className="ass-cartao ass-form" aria-labelledby="ass-conf-titulo">
                <h2 id="ass-conf-titulo">
                  <CircleCheck size={20} aria-hidden="true" /> Confirme antes de assinar
                </h2>
                <dl className="ass-resumo">
                  <div>
                    <dt>Documento</dt>
                    <dd>
                      {doc.code} · {doc.title}
                    </dd>
                  </div>
                  <div>
                    <dt>Signatário</dt>
                    <dd>
                      {resumo.fullName} · CPF {resumo.cpfMasked}
                    </dd>
                  </div>
                  <div>
                    <dt>Contato</dt>
                    <dd>
                      {resumo.email} · {mascaraTelefone(resumo.phone ?? '')}
                    </dd>
                  </div>
                  {rep && (
                    <div>
                      <dt>Participação</dt>
                      <dd>
                        {rep.kindLabel}
                        {rep.representative ? ` · ${rep.representative.fullName} (${rep.relationshipLabel}), CPF ${rep.representative.cpfMasked}` : ''}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt>Data e hora</dt>
                    <dd>{dataHora(new Date().toISOString())} (registradas pelo servidor ao assinar)</dd>
                  </div>
                </dl>
                <div className="ass-previas">
                  {imagens.signature && <img src={imagens.signature} alt={`Assinatura de ${resumo.fullName}`} />}
                  {imagens.representativeSignature && <img src={imagens.representativeSignature} alt={`Assinatura de ${rep?.representative?.fullName}`} />}
                </div>
                {erroGeral}
                <div className="ass-linha">
                  {voltar(6)}
                  <button type="button" className="ass-botao" onClick={assinar} disabled={ocupado}>
                    {ocupado ? 'Registrando assinatura…' : 'Assinar documento'}
                  </button>
                </div>
                <p className="ass-pequeno ass-seguranca">
                  <ShieldCheck size={14} aria-hidden="true" /> Registramos data, hora, IP e navegador junto com a assinatura, para comprovar a autoria e a integridade do documento.
                </p>
              </section>
            )}

            {etapa === 8 && resultado && (
              <Estado icone={CircleCheck} tom="ok" titulo="Assinatura registrada!">
                <p>
                  Sua assinatura do documento <strong>{doc.code}</strong> foi registrada em {dataHora(resultado.signedAt)} (protocolo {resultado.code}).
                </p>
                <p>
                  {resultado.review
                    ? 'Agora a Alex Sousa Tech confere os dados informados e, em seguida, faz a assinatura da empresa.'
                    : 'A Alex Sousa Tech já foi avisada e fará a assinatura da empresa.'}
                </p>
                <button type="button" className="ass-botao" onClick={comprovante} disabled={ocupado}>
                  <Download size={18} aria-hidden="true" /> {ocupado ? 'Gerando…' : 'Baixar comprovante (PDF)'}
                </button>
                {erro && <p className="ass-erro">{erro.message}</p>}
                <p className="ass-pequeno">O comprovante pode ser baixado por {Math.round((new Date(resultado.receipt.expiresAt) - Date.now()) / 86400000)} dias. O CPF aparece mascarado.</p>
              </Estado>
            )}

            {etapa >= 4 && etapa <= 7 && (
              <div className="ass-recusa">
                {recusando ? (
                  <div className="ass-cartao ass-form">
                    <label htmlFor="ass-motivo">Por que você não vai assinar? (opcional)</label>
                    <textarea id="ass-motivo" className="ass-input" rows={3} maxLength={500} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
                    <div className="ass-linha">
                      <button type="button" className="ass-botao ass-botao--sec" onClick={() => setRecusando(false)}>
                        Voltar
                      </button>
                      <button type="button" className="ass-botao ass-botao--perigo" onClick={recusar} disabled={ocupado}>
                        Recusar documento
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="ass-link" onClick={() => setRecusando(true)}>
                    Não concordo com o documento
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
