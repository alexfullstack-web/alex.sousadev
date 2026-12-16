import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Boxes,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  Clock,
  ExternalLink,
  FileText,
  FolderKanban,
  Hourglass,
  KeyRound,
  Link2,
  MessageCircle,
  MessagesSquare,
  Printer,
  Search,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import Aviso from '../components/ui/Aviso.jsx';
import Cartao from '../components/ui/Cartao.jsx';
import { CarregandoTexto } from '../components/ui/Carregando.jsx';
import { linkWhatsapp } from '../data/empresa.js';
import { useSeo } from '../hooks/useSeo.js';
import { urlDaApi } from '../lib/suporte.js';
import * as api from './api.js';
import { useCarregar } from './Assinaturas.jsx';
import { useConta } from './ContaContext.jsx';
import { Campo } from './ui.jsx';
import '../styles/mensagens.css'; // busca e filtros com o mesmo visual da página de mensagens

// =============================================================================
// V7.0.0 — Fase 5: Meus orçamentos, Meus projetos, Minhas plataformas e o documento do cliente.
// Tudo vem da API, já filtrado pela conta da sessão. Nada de valor, status ou link inventado aqui:
// sem valor → "a definir"; sem acesso → sem endereço (o servidor nem envia).
// =============================================================================

const real = (v) => (v == null ? null : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
const dia = (iso) => (iso ? new Date(String(iso).length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—');
const quando = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');

// Cor de cada estado (o rótulo vem do servidor).
const TOM = { RECEIVED: 'info', IN_ANALYSIS: 'info', AWAITING_INFO: 'alerta', NEGOTIATING: 'info', APPROVED: 'ok', REJECTED: 'erro', IN_DEVELOPMENT: 'info', COMPLETED: 'ok', EXPIRED: 'neutro', CANCELED: 'neutro' };
const FILTROS = [
  { id: 'todos', rotulo: 'Todos', status: null },
  { id: 'andamento', rotulo: 'Em andamento', status: ['RECEIVED', 'IN_ANALYSIS', 'AWAITING_INFO', 'NEGOTIATING'] },
  { id: 'aprovados', rotulo: 'Aprovados', status: ['APPROVED', 'IN_DEVELOPMENT', 'COMPLETED'] },
  { id: 'encerrados', rotulo: 'Encerrados', status: ['REJECTED', 'EXPIRED', 'CANCELED'] },
];
const Selo = ({ tom, children }) => <span className={`selo selo--${tom}`}>{children}</span>;

function Falha({ erro, recarregar }) {
  return (
    <Aviso>
      {erro}{' '}
      <button type="button" className="link-botao" onClick={recarregar}>
        Tentar de novo
      </button>
    </Aviso>
  );
}

// Abre a conversa (Giovana para orçamentos, ou a Equipe) já com o assunto escrito.
export const linkDuvida = (contato, texto) => `/mensagens?contato=${contato}&mensagem=${encodeURIComponent(texto)}`;

// ---------------------------------------------------------------------------
// Meus orçamentos
// ---------------------------------------------------------------------------
export function MeusOrcamentos() {
  const [{ carregando, erro, dados }, recarregar] = useCarregar(api.meusOrcamentos);
  const [filtro, setFiltro] = useState('todos');
  const [busca, setBusca] = useState('');
  const lista = useMemo(() => {
    const f = FILTROS.find((x) => x.id === filtro);
    const termo = busca.trim().toLowerCase();
    return (dados?.quotes ?? []).filter((q) => (!f.status || f.status.includes(q.status)) && (!termo || `${q.code} ${q.protocol ?? ''} ${q.title} ${q.service}`.toLowerCase().includes(termo)));
  }, [dados, filtro, busca]);

  return (
    <>
      <section className="painel__secao" aria-labelledby="orc-titulo">
        <div className="painel__titulo-linha">
          <h2 id="orc-titulo" className="painel__titulo">
            Pedidos e orçamentos
          </h2>
          <Link to="/orcamento" className="btn btn--primario btn--p">
            <ClipboardList size={16} aria-hidden="true" /> Solicitar orçamento
          </Link>
        </div>
        <p className="painel__texto">Acompanhe cada pedido: valores, prazos e a situação, atualizados pela equipe.</p>
        <div className="orc-ferramentas">
          <label className="msg-busca orc-busca">
            <Search size={16} aria-hidden="true" />
            <span className="sr-only">Pesquisar orçamentos</span>
            <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Código, protocolo ou serviço" />
          </label>
          <div className="msg-filtros" role="group" aria-label="Filtrar orçamentos">
            {FILTROS.map((f) => (
              <button key={f.id} type="button" className={filtro === f.id ? 'is-ativo' : ''} aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)}>
                {f.rotulo}
              </button>
            ))}
          </div>
        </div>
        {carregando && !dados ? (
          <CarregandoTexto>Carregando seus orçamentos…</CarregandoTexto>
        ) : erro ? (
          <Falha erro={erro} recarregar={recarregar} />
        ) : !dados.quotes.length ? (
          <Cartao className="orc-vazio">
            <span className="icone-caixa">
              <ClipboardList size={22} aria-hidden="true" />
            </span>
            <h3>Nenhum orçamento por aqui ainda</h3>
            <p>Os pedidos feitos com o e-mail da sua conta (já verificado) e os orçamentos da Alex Sousa Tech para você aparecem aqui. Fez um pedido antes de criar a conta? Ligue-o abaixo.</p>
          </Cartao>
        ) : !lista.length ? (
          <p className="painel__texto">Nenhum orçamento neste filtro.</p>
        ) : (
          <ul className="orc-lista">
            {lista.map((q, i) => (
              <li key={`${q.type}-${q.id}`} style={{ '--i': i }}>
                <Link to={`/conta/orcamentos/${q.type === 'BUDGET' ? 'orcamento' : 'pedido'}/${q.id}`} className="orc-item">
                  <span className="orc-item__topo">
                    <span className="num orc-item__codigo">{q.code}</span>
                    <Selo tom={TOM[q.status] ?? 'neutro'}>{q.statusLabel}</Selo>
                  </span>
                  <strong className="orc-item__titulo">{q.title}</strong>
                  <span className="orc-item__servico">{q.service}</span>
                  <span className="orc-item__dados">
                    <span>
                      <CalendarDays size={14} aria-hidden="true" /> {dia(q.requestedAt)}
                    </span>
                    <span className="orc-item__valor">{q.amount ? real(q.amount) : 'Valor a definir'}</span>
                    {q.deadline && (
                      <span>
                        <Hourglass size={14} aria-hidden="true" /> Entrega {dia(q.deadline)}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <VincularPedido aoVincular={recarregar} />
    </>
  );
}

// Pedido antigo: o código vai para o e-mail informado NO PEDIDO (prova de que é seu).
function VincularPedido({ aoVincular }) {
  const [etapa, setEtapa] = useState('protocolo');
  const [protocolo, setProtocolo] = useState('');
  const [codigo, setCodigo] = useState('');
  const [bilhete, setBilhete] = useState(null);
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [enviando, setEnviando] = useState(false);
  async function pedir(e) {
    e.preventDefault();
    setErro('');
    setOk('');
    if (!/^\s*sol-?\s*\d{1,7}\s*$/i.test(protocolo)) return setErro('Informe o protocolo do pedido, como SOL-000123.');
    setEnviando(true);
    try {
      const r = await api.pedirVinculoPedido(protocolo.trim());
      if (r.alreadyLinked) {
        setOk(r.message);
        return;
      }
      setBilhete(r);
      setEtapa('codigo');
    } catch (err) {
      setErro(err.campos?.protocol ?? err.message);
    } finally {
      setEnviando(false);
    }
  }
  async function confirmar(e) {
    e.preventDefault();
    setErro('');
    if (!/^\d{6}$/.test(codigo)) return setErro('O código tem 6 números.');
    setEnviando(true);
    try {
      const r = await api.confirmarVinculoPedido(bilhete.claimToken, codigo);
      setOk(`Pedido ${r.quote?.protocol ?? ''} ligado à sua conta.`);
      setEtapa('protocolo');
      setProtocolo('');
      setCodigo('');
      aoVincular();
    } catch (err) {
      setErro(err.campos?.code ?? err.message);
    } finally {
      setEnviando(false);
    }
  }
  return (
    <section className="painel__secao" aria-labelledby="vinc-titulo">
      <h2 id="vinc-titulo" className="painel__titulo">
        <Link2 size={18} aria-hidden="true" /> Ligar um pedido antigo
      </h2>
      <Cartao className="painel__formulario orc-vincular">
        <p className="painel__dica">
          Fez um pedido antes de criar a conta, ou com outro e-mail? Informe o protocolo (SOL-…). Para sua segurança, enviamos um código ao e-mail informado <strong>no pedido</strong>; só com ele o pedido aparece aqui.
        </p>
        {etapa === 'protocolo' ? (
          <form className="orc-vincular__form" onSubmit={pedir} noValidate>
            <Campo id="vinc-protocolo" rotulo="Protocolo do pedido" icone={ClipboardList} placeholder="SOL-000123" value={protocolo} onChange={(e) => setProtocolo(e.target.value.toUpperCase())} maxLength={20} />
            <button type="submit" className="btn btn--contorno" disabled={enviando}>
              {enviando ? <span className="btn__carregando" aria-hidden="true" /> : <KeyRound size={16} aria-hidden="true" />} Enviar código
            </button>
          </form>
        ) : (
          <form className="orc-vincular__form" onSubmit={confirmar} noValidate>
            <Aviso tipo="info">{bilhete?.message}</Aviso>
            <Campo id="vinc-codigo-pedido" rotulo="Código recebido" icone={ShieldCheck} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} />
            <div className="orc-vincular__acoes">
              <button type="submit" className="btn btn--primario" disabled={enviando}>
                {enviando ? <span className="btn__carregando" aria-hidden="true" /> : <Link2 size={16} aria-hidden="true" />} Ligar pedido
              </button>
              <button type="button" className="btn btn--fantasma" onClick={() => (setEtapa('protocolo'), setErro(''))}>
                Outro protocolo
              </button>
            </div>
          </form>
        )}
        <Aviso>{erro}</Aviso>
        <Aviso tipo="ok">{ok}</Aviso>
      </Cartao>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Detalhe do orçamento
// ---------------------------------------------------------------------------
export function OrcamentoDetalhe({ tipo, id }) {
  const tipoApi = tipo === 'pedido' ? 'REQUEST' : 'BUDGET';
  const [{ carregando, erro, dados: q }, recarregar] = useCarregar(() => api.orcamento(tipoApi, id));
  useSeo({ titulo: q ? `${q.code} · Meus orçamentos` : 'Orçamento', caminho: '/conta/orcamentos', noindex: true, descricao: 'Detalhe do orçamento na área do cliente.' });
  if (carregando && !q) return <CarregandoTexto>Carregando o orçamento…</CarregandoTexto>;
  if (erro)
    return (
      <>
        <Link to="/conta/orcamentos" className="orc-voltar">
          <ArrowLeft size={16} aria-hidden="true" /> Meus orçamentos
        </Link>
        <Falha erro={erro} recarregar={recarregar} />
      </>
    );
  const assunto = `Tenho uma dúvida sobre o ${q.type === 'BUDGET' ? 'orçamento' : 'pedido'} ${q.code}${q.protocol && q.protocol !== q.code ? ` (${q.protocol})` : ''}: `;
  return (
    <>
      <Link to="/conta/orcamentos" className="orc-voltar">
        <ArrowLeft size={16} aria-hidden="true" /> Meus orçamentos
      </Link>
      <Cartao destaque className="orc-cabeca">
        <div className="orc-cabeca__topo">
          <span className="num orc-item__codigo">{q.code}</span>
          {q.protocol && q.protocol !== q.code && <span className="num orc-cabeca__protocolo">Pedido {q.protocol}</span>}
          <Selo tom={TOM[q.status] ?? 'neutro'}>{q.statusLabel}</Selo>
        </div>
        <h2>{q.title}</h2>
        <p className="orc-cabeca__servico">{q.service}</p>
        <div className="orc-cabeca__numeros">
          <div>
            <span>Valor</span>
            <strong className="num">{q.amount ? real(q.amount) : 'A definir'}</strong>
          </div>
          <div>
            <span>Solicitado em</span>
            <strong>{dia(q.requestedAt)}</strong>
          </div>
          {q.validUntil && (
            <div>
              <span>Proposta válida até</span>
              <strong>{dia(q.validUntil)}</strong>
            </div>
          )}
          {(q.deadline || q.desiredDeadline) && (
            <div>
              <span>{q.deadline ? 'Entrega prevista' : 'Prazo desejado'}</span>
              <strong>{q.deadline ? dia(q.deadline) : q.desiredDeadline}</strong>
            </div>
          )}
        </div>
        <div className="orc-cabeca__acoes">
          <Link to={linkDuvida('GIOVANA', assunto)} className="btn btn--primario btn--p">
            <MessagesSquare size={16} aria-hidden="true" /> Tirar dúvida com a Giovana
          </Link>
          <Link to={linkDuvida('EQUIPE', assunto)} className="btn btn--contorno btn--p">
            <UserRound size={16} aria-hidden="true" /> Falar com a equipe
          </Link>
          {q.document && (
            <Link to={`/conta/documentos/${q.document.id}`} className="btn btn--fantasma btn--p">
              <FileText size={16} aria-hidden="true" /> Ver documento
            </Link>
          )}
        </div>
      </Cartao>

      <div className="orc-grade">
        <div className="orc-grade__principal">
          {q.description && (
            <section className="painel__secao" aria-labelledby="orc-desc">
              <h3 id="orc-desc" className="painel__subtitulo">
                Descrição
              </h3>
              <Cartao>
                <p className="orc-texto">{q.description}</p>
              </Cartao>
            </section>
          )}
          {q.type === 'BUDGET' && (
            <section className="painel__secao" aria-labelledby="orc-valores">
              <h3 id="orc-valores" className="painel__subtitulo">
                Valores e pagamento
              </h3>
              <Cartao>
                <dl className="dados">
                  <div>
                    <dt>Valor dos serviços</dt>
                    <dd className="num">{real(q.grossAmount)}</dd>
                  </div>
                  {Number(q.discount) > 0 && (
                    <div>
                      <dt>Desconto</dt>
                      <dd className="num">− {real(q.discount)}</dd>
                    </div>
                  )}
                  <div className="dados__total">
                    <dt>Total</dt>
                    <dd className="num">{real(q.amount)}</dd>
                  </div>
                  {q.paymentLabel && (
                    <div>
                      <dt>Forma de pagamento</dt>
                      <dd>
                        {q.paymentLabel}
                        {q.installmentCount > 1 ? ` em ${q.installmentCount} parcelas` : ''}
                      </dd>
                    </div>
                  )}
                </dl>
                {q.installments.length > 0 && (
                  <ul className="orc-parcelas">
                    {q.installments.map((p) => (
                      <li key={p.number}>
                        <span>Parcela {p.number}</span>
                        <span className="num">{real(p.amount)}</span>
                        <span>vence {dia(p.dueDate)}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {q.notes && <p className="orc-texto orc-obs">{q.notes}</p>}
              </Cartao>
            </section>
          )}
          {q.project && (
            <section className="painel__secao" aria-labelledby="orc-projeto">
              <h3 id="orc-projeto" className="painel__subtitulo">
                Projeto
              </h3>
              <Cartao>
                <p>
                  <strong>{q.project.name}</strong> · {q.project.statusLabel}
                  {q.project.deadline ? ` · entrega prevista em ${dia(q.project.deadline)}` : ''}
                </p>
                {q.project.progress && <Progresso {...q.project.progress} />}
                <Link to="/conta/projetos" className="link-botao">
                  Ver em Meus projetos
                </Link>
              </Cartao>
            </section>
          )}
        </div>
        <section className="painel__secao" aria-labelledby="orc-hist">
          <h3 id="orc-hist" className="painel__subtitulo">
            <Clock size={17} aria-hidden="true" /> Atualizações
          </h3>
          <ol className="linha-tempo">
            {q.history.map((h, i) => (
              <li key={`${h.at}-${i}`} className={i === 0 ? 'is-atual' : ''}>
                <strong>{h.label}</strong>
                <time dateTime={h.at}>{quando(h.at)}</time>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}

function Progresso({ done, total }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="progresso" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Andamento do projeto">
      <div className="progresso__barra">
        <span style={{ '--pct': `${pct}%` }} />
      </div>
      <span className="progresso__texto">{total ? `${done} de ${total} etapas concluídas (${pct}%)` : 'Etapas ainda não cadastradas'}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Meus projetos
// ---------------------------------------------------------------------------
const TOM_PROJETO = { PLANNING: 'info', IN_DEVELOPMENT: 'info', IN_REVIEW: 'alerta', COMPLETED: 'ok', CANCELED: 'neutro' };

export function MeusProjetos() {
  const [{ carregando, erro, dados }, recarregar] = useCarregar(api.meusProjetos);
  return (
    <section className="painel__secao" aria-labelledby="proj-titulo">
      <h2 id="proj-titulo" className="painel__titulo">
        Projetos
      </h2>
      {carregando && !dados ? (
        <CarregandoTexto>Carregando seus projetos…</CarregandoTexto>
      ) : erro ? (
        <Falha erro={erro} recarregar={recarregar} />
      ) : !dados.projects.length ? (
        <Cartao className="orc-vazio">
          <span className="icone-caixa">
            <FolderKanban size={22} aria-hidden="true" />
          </span>
          <h3>Nenhum projeto ainda</h3>
          <p>{dados.linked ? 'Quando um orçamento for aprovado e o projeto começar, ele aparece aqui com o andamento.' : 'Os projetos aparecem depois que sua conta for ligada ao seu cadastro de cliente na Alex Sousa Tech (informe o CPF em Meu perfil).'}</p>
        </Cartao>
      ) : (
        <ul className="proj-lista">
          {dados.projects.map((p, i) => (
            <li key={p.id} style={{ '--i': i }}>
              <Cartao className="proj">
                <div className="proj__topo">
                  <span className="icone-caixa icone-caixa--p">
                    <FolderKanban size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <h3>{p.name}</h3>
                    <p className="painel__dica">
                      {p.service}
                      {p.budgetCode ? ` · orçamento ${p.budgetCode}` : ''}
                    </p>
                  </div>
                  <Selo tom={TOM_PROJETO[p.status] ?? 'neutro'}>{p.statusLabel}</Selo>
                </div>
                {p.description && <p className="orc-texto">{p.description}</p>}
                <Progresso {...p.progress} />
                <dl className="proj__datas">
                  <div>
                    <dt>Início</dt>
                    <dd>{dia(p.startDate)}</dd>
                  </div>
                  <div>
                    <dt>Entrega prevista</dt>
                    <dd>{dia(p.deadline)}</dd>
                  </div>
                  {p.completedAt && (
                    <div>
                      <dt>Concluído em</dt>
                      <dd>{dia(p.completedAt)}</dd>
                    </div>
                  )}
                </dl>
                <div className="proj__acoes">
                  {p.document && (
                    <Link to={`/conta/documentos/${p.document.id}`} className="btn btn--contorno btn--p">
                      <FileText size={15} aria-hidden="true" /> Relatório do projeto
                    </Link>
                  )}
                  <Link to={linkDuvida('EQUIPE', `Tenho uma dúvida sobre o projeto ${p.name}: `)} className="btn btn--fantasma btn--p">
                    <MessagesSquare size={15} aria-hidden="true" /> Falar com a equipe
                  </Link>
                </div>
              </Cartao>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Minhas plataformas (catálogo + exclusivas). O endereço só vem com acesso liberado.
// ---------------------------------------------------------------------------
const MOTIVO = {
  SUBSCRIPTION: 'Liberada pela sua assinatura',
  TRIAL: 'Liberada no período de teste',
  GRACE_PERIOD: 'Liberada, mas o pagamento venceu: regularize para não perder o acesso',
  MANUAL_GRANT: 'Liberada pela Alex Sousa Tech',
  PAYMENT_REQUIRED: 'Sem acesso: regularize o pagamento para reativar',
  SUSPENDED: 'Acesso suspenso. Fale com a gente',
  AWAITING_PAYMENT: 'Será liberada quando o pagamento for confirmado',
  ENDED: 'Sem acesso: assinatura encerrada',
  NO_SUBSCRIPTION: 'Não incluída nos seus planos',
  EXPIRED: 'Acesso vencido. Fale com a gente para renovar',
  IN_DEVELOPMENT: 'Em desenvolvimento: avisaremos quando estiver pronta',
  AWAITING_RELEASE: 'Pronta para liberação pela equipe',
  UNAVAILABLE: 'Fora do ar no momento',
  NO_ACCESS: 'Sem acesso no momento. Fale com a gente',
};
const ESTADO = {
  IN_DEVELOPMENT: { rotulo: 'Em desenvolvimento', tom: 'info' },
  SUSPENDED: { rotulo: 'Suspensa', tom: 'erro' },
  EXPIRED: { rotulo: 'Expirada', tom: 'alerta' },
  AWAITING_RELEASE: { rotulo: 'Aguardando liberação', tom: 'neutro' },
  PAYMENT_REQUIRED: { rotulo: 'Pagamento pendente', tom: 'alerta' },
  AWAITING_PAYMENT: { rotulo: 'Aguardando pagamento', tom: 'info' },
};
const TIPO_ACESSO = { DIRECT: 'Acesso direto', OWN_LOGIN: 'Login próprio da plataforma', ADMIN_PANEL: 'Painel administrativo', APP: 'Aplicativo' };
const CATEGORIA = { STORE: 'Loja virtual', ADMIN: 'Sistema administrativo', MANAGEMENT: 'Sistema de gerenciamento', MENU: 'Cardápio digital', CUSTOM: 'Plataforma personalizada', OTHER: 'Sistema' };

function LogoPlataforma({ p }) {
  const [falhou, setFalhou] = useState(false);
  if (p.logoUrl && !falhou) return <img className="plat__logo" src={urlDaApi(p.logoUrl)} alt="" width="56" height="56" loading="lazy" onError={() => setFalhou(true)} />;
  return (
    <span className="plat__logo plat__logo--vazio" aria-hidden="true">
      <Boxes size={24} />
    </span>
  );
}

export function MinhasPlataformas() {
  const { cliente } = useConta();
  const navigate = useNavigate();
  const [{ carregando, erro, dados }, recarregar] = useCarregar(api.minhasPlataformas);
  const lista = dados ?? [];
  const exclusivas = lista.filter((a) => a.platform.exclusive);
  const catalogo = lista.filter((a) => !a.platform.exclusive);
  const cartao = (a, i) => {
    const pagar = ['PAYMENT_REQUIRED', 'GRACE_PERIOD'].includes(a.reason);
    const estado = a.access ? { rotulo: 'Liberada', tom: 'ok' } : (ESTADO[a.reason] ?? { rotulo: 'Sem acesso', tom: 'neutro' });
    const p = a.platform;
    return (
      <li key={p.slug} style={{ '--i': i }}>
        <Cartao className={`plat${a.access ? ' plat--liberada' : ''}`}>
          <div className="plat__topo">
            <LogoPlataforma p={p} />
            <div className="plat__nome">
              <h3>{p.name}</h3>
              <p>{[p.exclusive ? 'Exclusiva para você' : 'Catálogo', CATEGORIA[p.kind]].filter(Boolean).join(' · ')}</p>
            </div>
            <Selo tom={estado.tom}>{estado.rotulo}</Selo>
          </div>
          {p.description && <p className="painel__dica">{p.description}</p>}
          <dl className="plat__dados">
            {p.availableAt && (
              <div>
                <dt>Disponibilizada em</dt>
                <dd>{dia(p.availableAt)}</dd>
              </div>
            )}
            {p.accessType && (
              <div>
                <dt>Tipo de acesso</dt>
                <dd>{TIPO_ACESSO[p.accessType]}</dd>
              </div>
            )}
            {a.access && a.until && (
              <div>
                <dt>Acesso até</dt>
                <dd>{dia(a.until)}</dd>
              </div>
            )}
            {a.access && p.url && (
              <div>
                <dt>Endereço</dt>
                <dd className="plat__url">{p.url.replace(/^https?:\/\//, '')}</dd>
              </div>
            )}
          </dl>
          <p className={`plataforma__motivo${pagar || a.reason === 'EXPIRED' ? ' assinatura__situacao--alerta' : ''}`}>{MOTIVO[a.reason] ?? MOTIVO.NO_ACCESS}.</p>
          <div className="plat__acoes">
            {a.access && p.url && (
              <a className="btn btn--primario btn--p" href={p.url} target="_blank" rel="noopener noreferrer">
                Acessar plataforma <ExternalLink size={15} aria-hidden="true" />
              </a>
            )}
            {pagar && (
              <a className="btn btn--contorno btn--p" href={linkWhatsapp(`Olá! Sou ${cliente.name} e quero regularizar o pagamento da plataforma ${p.name}.`)} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={16} aria-hidden="true" /> Regularizar
              </a>
            )}
            {!a.access && p.exclusive && (
              <button type="button" className="btn btn--fantasma btn--p" onClick={() => navigate(linkDuvida('EQUIPE', `Tenho uma dúvida sobre a plataforma ${p.name}: `))}>
                <MessagesSquare size={15} aria-hidden="true" /> Falar com a equipe
              </button>
            )}
          </div>
        </Cartao>
      </li>
    );
  };
  return (
    <>
      {carregando && !dados ? (
        <CarregandoTexto>Carregando plataformas…</CarregandoTexto>
      ) : erro ? (
        <Falha erro={erro} recarregar={recarregar} />
      ) : (
        <>
          <section className="painel__secao" aria-labelledby="plat-excl">
            <h2 id="plat-excl" className="painel__titulo">
              Desenvolvidas para você
            </h2>
            {exclusivas.length ? (
              <ul className="plat-lista">{exclusivas.map(cartao)}</ul>
            ) : (
              <p className="painel__texto">Quando a Alex Sousa Tech entregar uma plataforma feita para você (loja, sistema, cardápio…), ela aparece aqui.</p>
            )}
          </section>
          <section className="painel__secao" aria-labelledby="plat-cat">
            <h2 id="plat-cat" className="painel__titulo">
              Plataformas por assinatura
            </h2>
            {catalogo.length ? <ul className="plat-lista">{catalogo.map(cartao)}</ul> : <p className="painel__texto">Nenhuma plataforma no catálogo no momento.</p>}
          </section>
        </>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Documento do cliente (o mesmo relatório "do cliente" gerado no painel). Imprimir ou salvar em PDF.
// ---------------------------------------------------------------------------
export function DocumentoCliente({ id }) {
  const [{ carregando, erro, dados: d }, recarregar] = useCarregar(() => api.documentoCliente(id));
  useSeo({ titulo: d ? `${d.code} · Documento` : 'Documento', caminho: '/conta/documentos', noindex: true, descricao: 'Documento do cliente.' });
  const navigate = useNavigate();
  if (carregando && !d) return <CarregandoTexto>Abrindo o documento…</CarregandoTexto>;
  if (erro) return <Falha erro={erro} recarregar={recarregar} />;
  const s = d.snapshot ?? {};
  const v = s.values;
  return (
    <div className="doc">
      <div className="doc__barra">
        <button type="button" className="orc-voltar" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} aria-hidden="true" /> Voltar
        </button>
        <button type="button" className="btn btn--primario btn--p" onClick={() => window.print()}>
          <Printer size={16} aria-hidden="true" /> Imprimir ou salvar PDF
        </button>
      </div>
      <article className="doc__folha">
        <header className="doc__cabeca">
          <div>
            <strong className="doc__empresa">{s.company?.name ?? 'Alex Sousa Tech'}</strong>
            <span>{[s.company?.email, s.company?.phone, s.company?.website].filter(Boolean).join(' · ')}</span>
          </div>
          <div className="doc__codigo">
            <strong>{s.subject?.typeLabel ?? 'Documento'}</strong>
            <span className="num">{s.subject?.code}</span>
            <span>
              {d.code} · emitido em {dia(s.issuedAt ?? d.createdAt)}
            </span>
          </div>
        </header>
        <h1 className="doc__titulo">{s.subject?.title}</h1>
        <p className="doc__linha">
          Cliente: <strong>{s.client?.name}</strong>
          {s.subject?.serviceLabel ? ` · ${s.subject.serviceLabel}` : ''}
          {s.status?.label ? ` · Situação: ${s.status.label}` : ''}
        </p>
        {s.subject?.description && <p className="doc__texto">{s.subject.description}</p>}
        {s.dates?.length > 0 && (
          <ul className="doc__datas">
            {s.dates.map((x) => (
              <li key={x.label}>
                <span>{x.label}</span>
                <strong>{dia(x.date)}</strong>
              </li>
            ))}
          </ul>
        )}
        {s.progress && (
          <section>
            <h2>Andamento</h2>
            <p>
              {s.progress.completed} de {s.progress.total} etapas concluídas ({s.progress.percent}%)
            </p>
            {s.activities?.length > 0 && (
              <table className="doc__tabela">
                <thead>
                  <tr>
                    <th>Etapa</th>
                    <th>Situação</th>
                    <th>Prazo</th>
                  </tr>
                </thead>
                <tbody>
                  {s.activities.map((a, i) => (
                    <tr key={i}>
                      <td>{a.title}</td>
                      <td>{a.statusLabel}</td>
                      <td>{a.deadline ? dia(a.deadline) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        )}
        {v && (
          <section>
            <h2>Valores</h2>
            <table className="doc__tabela">
              <tbody>
                {v.gross && (
                  <tr>
                    <td>Valor dos serviços</td>
                    <td className="num">{real(v.gross)}</td>
                  </tr>
                )}
                {v.discount && Number(v.discount) > 0 && (
                  <tr>
                    <td>Desconto</td>
                    <td className="num">− {real(v.discount)}</td>
                  </tr>
                )}
                <tr className="doc__total">
                  <td>Total</td>
                  <td className="num">{real(v.final)}</td>
                </tr>
                {v.paymentLabel && (
                  <tr>
                    <td>Forma de pagamento</td>
                    <td>{v.paymentLabel}</td>
                  </tr>
                )}
              </tbody>
            </table>
            {v.installments?.length > 0 && (
              <table className="doc__tabela">
                <thead>
                  <tr>
                    <th>Parcela</th>
                    <th>Valor</th>
                    <th>Vencimento</th>
                  </tr>
                </thead>
                <tbody>
                  {v.installments.map((p, i) => (
                    <tr key={i}>
                      <td>{p.label ?? `Parcela ${p.number}`}</td>
                      <td className="num">{real(p.amount)}</td>
                      <td>{dia(p.dueDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        )}
        {s.clientNotes && (
          <section>
            <h2>Observações</h2>
            <p className="doc__texto">{s.clientNotes}</p>
          </section>
        )}
        <footer className="doc__rodape">
          <CalendarClock size={13} aria-hidden="true" /> Documento {d.code}. Conferência de integridade: {String(d.contentHash).slice(0, 16)}…
        </footer>
      </article>
    </div>
  );
}
