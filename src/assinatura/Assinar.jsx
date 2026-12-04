import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CircleCheck, CircleX, Clock, FileText, Lock, Mail, PenLine, ShieldCheck } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import { useSeo } from '../hooks/useSeo.js';
import { abrirAssinatura, assinarDocumento, confirmarCodigoAssinatura, enviarCodigoAssinatura, recusarDocumento } from '../lib/gestao.js';
import { SignaturePad } from './QuadroAssinatura.jsx';
import '../styles/assinatura.css';

// =============================================================================
// /assinar/:token — assinatura de documento pelo celular (Alex Sousa Tech Gestão 3.0.0)
//
// Etapas: abrir → (código por e-mail, se exigido) → ler o documento → confirmar nome e aceite →
// assinar com o dedo → concluído. O token do link é de uso único e expira.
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

const mascaraDocumento = (v) => {
  const d = String(v).replace(/\D/g, '').slice(0, 14);
  if (d.length <= 11) return d.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2');
  return d.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d{1,2})$/, '$1-$2');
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

// ----------------------------------------------------------------------------
// Telas de estado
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

export default function Assinar() {
  const { token } = useParams();
  const [fase, setFase] = useState('carregando'); // carregando | erro | fechado | codigo | assinar | enviando | concluido | recusado
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);
  const [nome, setNome] = useState('');
  const [documento, setDocumento] = useState('');
  const [leu, setLeu] = useState(false);
  const [aceite, setAceite] = useState(false);
  const [temTinta, setTemTinta] = useState(false);
  const [campos, setCampos] = useState({});
  const [codigo, setCodigo] = useState('');
  const [codigoInfo, setCodigoInfo] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [recusando, setRecusando] = useState(false);
  const [motivo, setMotivo] = useState('');
  const quadro = useRef(null);
  const fimDoc = useRef(null);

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
        setNome(r.request.signerName ?? '');
        setFase(r.request.requireEmailCode && !r.request.emailVerified ? 'codigo' : 'assinar');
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

  // "Li o documento": libera quando o fim do documento aparece na tela.
  useEffect(() => {
    if (fase !== 'assinar' || leu || !fimDoc.current || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver((itens) => itens.some((i) => i.isIntersecting) && setLeu(true), { threshold: 0.5 });
    io.observe(fimDoc.current);
    return () => io.disconnect();
  }, [fase, leu]);

  async function pedirCodigo() {
    setOcupado(true);
    setErro(null);
    try {
      const r = await enviarCodigoAssinatura(token);
      setCodigoInfo(r.alreadyVerified ? 'verificado' : `Enviamos um código para ${r.emailMasked}.`);
      if (r.alreadyVerified) setFase('assinar');
    } catch (e) {
      setErro(e);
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
      setFase('assinar');
    } catch (e) {
      setErro(e);
    } finally {
      setOcupado(false);
    }
  }

  async function assinar(ev) {
    ev.preventDefault();
    const faltando = {};
    if (nome.trim().length < 3) faltando.signerName = 'Informe seu nome completo.';
    if (!aceite) faltando.accepted = 'Confirme que leu e aceita o documento.';
    if (!quadro.current || quadro.current.isEmpty()) faltando.signature = 'Assine no quadro com o dedo.';
    setCampos(faltando);
    if (Object.keys(faltando).length) return;
    setFase('enviando');
    setErro(null);
    try {
      await assinarDocumento(token, { accepted: true, signerName: nome.trim(), signerDocument: documento || null, signature: quadro.current.toDataURL() });
      setFase('concluido');
      window.scrollTo(0, 0);
    } catch (e) {
      setErro(e);
      setCampos(e.campos ?? {});
      setFase(e.status === 410 ? 'fechado' : 'assinar');
    }
  }

  async function recusar() {
    setOcupado(true);
    try {
      await recusarDocumento(token, motivo.trim());
      setFase('recusado');
      window.scrollTo(0, 0);
    } catch (e) {
      setErro(e);
      if (e.status === 410) setFase('fechado');
    } finally {
      setOcupado(false);
    }
  }

  const doc = dados?.document;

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
          <Estado icone={erro?.detalhes?.[0]?.status === 'AWAITING_COMPANY' || erro?.detalhes?.[0]?.status === 'COMPLETED' ? CircleCheck : Clock} tom="aviso" titulo="Este link não está mais disponível">
            <p>{erro?.message}</p>
          </Estado>
        )}

        {fase === 'concluido' && (
          <Estado icone={CircleCheck} tom="ok" titulo="Documento assinado!">
            <p>
              Sua assinatura do documento <strong>{doc?.code}</strong> foi registrada em {dataHora(new Date().toISOString())}. A Alex Sousa Tech já foi avisada e fará a
              assinatura da empresa.
            </p>
            <p className="ass-pequeno">Este link não pode ser usado de novo. Você pode fechar esta página.</p>
          </Estado>
        )}

        {fase === 'recusado' && (
          <Estado icone={CircleX} tom="aviso" titulo="Documento recusado">
            <p>Avisamos a Alex Sousa Tech. Se quiser, fale com a gente para ajustar o documento.</p>
          </Estado>
        )}

        {fase === 'codigo' && (
          <section className="ass-cartao" aria-labelledby="ass-codigo-titulo">
            <Mail size={28} aria-hidden="true" className="ass-icone" />
            <h1 id="ass-codigo-titulo">Confirme seu e-mail</h1>
            <p>
              Para assinar o documento <strong>{doc?.code}</strong>, enviaremos um código de 6 números para <strong>{dados.request.emailMasked}</strong>.
            </p>
            {codigoInfo ? <p className="ass-ok">{codigoInfo}</p> : null}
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
              {erro && <p className="ass-erro">{erro.message}</p>}
              <button type="submit" className="ass-botao" disabled={ocupado || codigo.length !== 6}>
                Confirmar
              </button>
            </form>
          </section>
        )}

        {(fase === 'assinar' || fase === 'enviando') && doc && (
          <>
            <section className="ass-intro">
              <FileText size={22} aria-hidden="true" />
              <div>
                <h1>Assinatura do documento {doc.code}</h1>
                <p>Leia o documento até o fim. Depois, confirme seus dados e assine com o dedo.</p>
                <p className="ass-pequeno">Link válido até {dataHora(dados.request.expiresAt)}.</p>
              </div>
            </section>

            <Documento doc={doc} />
            <div ref={fimDoc} className="ass-fim" aria-hidden="true" />

            <form className="ass-cartao ass-form" onSubmit={assinar} noValidate>
              <h2>
                <PenLine size={20} aria-hidden="true" /> Assinar
              </h2>
              <label htmlFor="ass-nome">Nome completo</label>
              <input id="ass-nome" className="ass-input" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" maxLength={160} aria-invalid={Boolean(campos.signerName)} />
              {campos.signerName && <p className="ass-erro">{campos.signerName}</p>}

              <label htmlFor="ass-doc">CPF ou CNPJ (opcional)</label>
              <input id="ass-doc" className="ass-input" inputMode="numeric" value={documento} onChange={(e) => setDocumento(mascaraDocumento(e.target.value))} aria-invalid={Boolean(campos.signerDocument)} />
              {campos.signerDocument && <p className="ass-erro">{campos.signerDocument}</p>}

              <label className="ass-aceite">
                <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} disabled={!leu} />
                <span>{dados.consentText}</span>
              </label>
              {!leu && <p className="ass-pequeno">Role até o fim do documento para liberar o aceite.</p>}
              {campos.accepted && <p className="ass-erro">{campos.accepted}</p>}

              <span className="ass-rotulo">Sua assinatura</span>
              <SignaturePad ref={quadro} onChange={setTemTinta} height={190} label="Quadro para a sua assinatura" />
              {campos.signature && <p className="ass-erro">{campos.signature}</p>}
              {erro && !Object.keys(campos).length && <p className="ass-erro">{erro.message}</p>}

              <button type="submit" className="ass-botao" disabled={fase === 'enviando' || !aceite || !temTinta}>
                {fase === 'enviando' ? 'Registrando assinatura…' : 'Assinar documento'}
              </button>
              <p className="ass-pequeno ass-seguranca">
                <ShieldCheck size={14} aria-hidden="true" /> Registramos data, hora, IP e navegador junto com a sua assinatura, para comprovar a autoria e a integridade do documento.
              </p>
            </form>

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
          </>
        )}
      </div>
    </div>
  );
}
