import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  CalendarClock,
  ClipboardList,
  Info,
  Loader2,
  MessagesSquare,
  PanelRightClose,
  PanelRightOpen,
  Search,
  Ticket,
  UserRound,
} from 'lucide-react';
import ClientOnly from '../components/ClientOnly.jsx';
import { useSeo } from '../hooks/useSeo.js';
import { detalhesConversa, EVENTO_CONVERSAS, GERAL, listarContatos, resumirConversas, salvarToken, statusAtendimento, tokensSalvos } from '../lib/suporte.js';
import { Avatar, Selo, tomAssistente } from '../suporte/Perfil.jsx';
import { useClienteSite } from '../suporte/useClienteSite.js';
import '../styles/conversa.css';
import '../styles/mensagens.css';

const ChatSuporte = lazy(() => import('../suporte/ChatSuporte.jsx'));

// =============================================================================
// V7.0.0 — Fase 3: página exclusiva de mensagens (/mensagens).
// Coluna 1: contatos (assistentes e Equipe) com a última mensagem e as não lidas deste navegador.
// Coluna 2: a conversa aberta (o mesmo motor do chat: tempo real, digitando, imagens, entregue/lida).
// Coluna 3: informações do atendimento (pode ser recolhida). No celular, as colunas viram etapas.
// Cada contato tem a sua conversa (token próprio, salvo só neste navegador). Com a conta do site, as conversas
// também aparecem em outros aparelhos (continuar pela conta).
// =============================================================================

const FILTROS = [
  { valor: 'todos', rotulo: 'Todos' },
  { valor: 'nao-lidas', rotulo: 'Não lidas' },
  { valor: 'assistentes', rotulo: 'Assistentes' },
  { valor: 'equipe', rotulo: 'Equipe' },
];
const GERAL_CONTATO = {
  key: GERAL,
  kind: 'ASSISTANT',
  name: 'Atendimento geral',
  headline: 'Mariana e a equipe virtual',
  description: 'A mesma conversa do chat do site: a Mariana atende e passa para quem cuida de cada assunto.',
  role: 'Assistente virtual',
  status: 'ONLINE',
  statusLabel: 'Online 24 horas',
};
const SITUACAO = { BOT: 'Com a assistente virtual', QUEUED: 'Aguardando a equipe', HUMAN: 'Com uma pessoa da equipe', CLOSED: 'Encerrada' };
const PREF_INFO = 'ast:mensagens:info';

const hora = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const hoje = new Date();
  return d.toDateString() === hoje.toDateString()
    ? d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
};
const dataHora = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');

export default function Mensagens() {
  useSeo({
    titulo: 'Mensagens',
    descricao: 'Converse com a equipe virtual da Alex Sousa Tech (Mariana, João Pedro, Giovana e Davi) ou com uma pessoa da equipe. Cada atendimento tem a sua conversa.',
    caminho: '/mensagens',
  });
  return (
    <section className="msg-pagina" aria-labelledby="msg-titulo">
      <h1 id="msg-titulo" className="sr-only">
        Mensagens
      </h1>
      <ClientOnly
        fallback={
          <div className="msg-app msg-app--carregando" aria-hidden="true">
            <Loader2 size={22} className="girando" />
          </div>
        }
      >
        <AppMensagens />
      </ClientOnly>
    </section>
  );
}

function AppMensagens() {
  const [params, setParams] = useSearchParams();
  const [contatos, setContatos] = useState(null);
  const [erroContatos, setErroContatos] = useState('');
  const [tokens, setTokens] = useState(() => tokensSalvos());
  const [resumos, setResumos] = useState({}); // chave → resumo da conversa
  const [daConta, setDaConta] = useState({}); // chave → conversa da conta (outros aparelhos)
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState('todos');
  const [infoAberta, setInfoAberta] = useState(() => {
    try {
      return localStorage.getItem(PREF_INFO) !== 'fechada';
    } catch {
      return true;
    }
  });
  const [etapa, setEtapa] = useState(params.get('contato') ? 'conversa' : 'lista'); // celular: lista | conversa | info
  const [humano, setHumano] = useState(null);
  const [aviso, setAviso] = useState(null);
  const [continuando, setContinuando] = useState(false);
  const { cliente, api: contaApi } = useClienteSite();
  const anteriores = useRef({});

  const selecionado = params.get('contato') || null;
  const selecionar = useCallback(
    (chave) => {
      const p = new URLSearchParams(params);
      p.set('contato', chave);
      setParams(p, { replace: false });
      setEtapa('conversa');
    },
    [params, setParams],
  );

  // Contatos e status da equipe.
  useEffect(() => {
    let vivo = true;
    listarContatos()
      .then((r) => vivo && setContatos(r.contacts))
      .catch((e) => vivo && setErroContatos(e.message));
    const status = () => statusAtendimento().then((h) => vivo && setHumano(h)).catch(() => {});
    status();
    const id = setInterval(status, 60000);
    return () => {
      vivo = false;
      clearInterval(id);
    };
  }, []);

  // Tokens deste navegador: mudam quando uma conversa começa (aqui, no chat flutuante ou em outra aba).
  useEffect(() => {
    const atualizar = () => setTokens(tokensSalvos());
    window.addEventListener(EVENTO_CONVERSAS, atualizar);
    window.addEventListener('storage', atualizar);
    return () => {
      window.removeEventListener(EVENTO_CONVERSAS, atualizar);
      window.removeEventListener('storage', atualizar);
    };
  }, []);

  // Resumo de todas as conversas (última mensagem, não lidas), a cada 15 s e quando algo muda.
  const nomeDe = useCallback((chave) => (chave === GERAL ? GERAL_CONTATO.name : (contatos?.find((c) => c.key === chave)?.name ?? 'Atendimento')), [contatos]);
  const atualizarResumos = useCallback(async () => {
    const chaves = Object.keys(tokens);
    if (!chaves.length) return setResumos({});
    try {
      const r = await resumirConversas(chaves.map((k) => tokens[k]));
      const novo = {};
      r.conversations.forEach((c) => {
        const chave = chaves[c.index];
        if (c.missing) salvarToken(null, chave);
        else novo[chave] = c;
      });
      // Mensagem nova em outra conversa: aviso discreto na página.
      for (const [chave, c] of Object.entries(novo)) {
        const antes = anteriores.current[chave];
        if (antes && c.unread > (antes.unread ?? 0) && chave !== selecionado) setAviso({ chave, texto: `Nova mensagem de ${nomeDe(chave)}`, at: Date.now() });
      }
      anteriores.current = novo;
      setResumos(novo);
    } catch {
      /* sem conexão: tenta na próxima */
    }
  }, [tokens, selecionado, nomeDe]);
  useEffect(() => {
    atualizarResumos();
    const id = setInterval(() => document.visibilityState === 'visible' && atualizarResumos(), 15000);
    return () => clearInterval(id);
  }, [atualizarResumos]);

  // Cliente conectado: conversas da conta (de outros aparelhos), por contato.
  useEffect(() => {
    if (!cliente || !contaApi) return undefined;
    let vivo = true;
    contaApi
      .meuAtendimento()
      .then((r) => {
        if (!vivo) return;
        const mapa = {};
        for (const c of r.conversations ?? []) {
          const chave = c.contact ?? GERAL;
          if (!mapa[chave] || new Date(c.lastMessageAt) > new Date(mapa[chave].lastMessageAt)) mapa[chave] = c;
        }
        setDaConta(mapa);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [cliente, contaApi, tokens]);

  // Título da aba com o total de não lidas.
  const totalNaoLidas = Object.values(resumos).reduce((n, c) => n + (c.unread || 0), 0);
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\) /, '');
    document.title = totalNaoLidas ? `(${totalNaoLidas}) ${base}` : base;
  }, [totalNaoLidas]);
  useEffect(() => {
    if (!aviso) return undefined;
    const t = setTimeout(() => setAviso(null), 6000);
    return () => clearTimeout(t);
  }, [aviso]);

  const itens = useMemo(() => {
    if (!contatos) return [];
    const lista = [...contatos.map((c) => ({ ...c, available: c.available !== false })), ...(tokens[GERAL] || daConta[GERAL] ? [GERAL_CONTATO] : [])].map((c) => ({
      contato: c.key === 'EQUIPE' && humano ? { ...c, status: humano.status, statusLabel: humano.label, message: humano.message } : c,
      resumo: resumos[c.key] ?? null,
      conta: !tokens[c.key] ? (daConta[c.key] ?? null) : null,
    }));
    const termo = busca.trim().toLowerCase();
    return lista
      .filter((i) => !termo || `${i.contato.name} ${i.contato.headline ?? ''} ${i.resumo?.lastMessagePreview ?? ''} ${i.resumo?.protocol ?? ''}`.toLowerCase().includes(termo))
      .filter((i) => (filtro === 'nao-lidas' ? (i.resumo?.unread ?? i.conta?.unread ?? 0) > 0 : filtro === 'assistentes' ? i.contato.kind === 'ASSISTANT' : filtro === 'equipe' ? i.contato.kind === 'TEAM' : true))
      .sort((a, b) => {
        // Conversas recentes primeiro; depois, a ordem oficial dos contatos.
        const ta = new Date(a.resumo?.lastMessageAt ?? a.conta?.lastMessageAt ?? 0).getTime();
        const tb = new Date(b.resumo?.lastMessageAt ?? b.conta?.lastMessageAt ?? 0).getTime();
        return tb - ta;
      });
  }, [contatos, resumos, daConta, tokens, busca, filtro, humano]);

  const atual = useMemo(() => {
    if (!selecionado) return null;
    if (selecionado === GERAL) return GERAL_CONTATO;
    const c = contatos?.find((x) => x.key === selecionado);
    return c && c.key === 'EQUIPE' && humano ? { ...c, status: humano.status, statusLabel: humano.label, message: humano.message } : c;
  }, [selecionado, contatos, humano]);

  // Conversa da conta sem token neste aparelho: "continuar aqui" cria o acesso e abre.
  async function continuarDaConta(chave) {
    const c = daConta[chave];
    if (!c || !contaApi) return;
    setContinuando(true);
    try {
      const r = await contaApi.continuarConversa(c.id);
      salvarToken(r.token, chave);
    } finally {
      setContinuando(false);
    }
  }

  function alternarInfo() {
    setInfoAberta((v) => {
      try {
        localStorage.setItem(PREF_INFO, v ? 'fechada' : 'aberta');
      } catch {
        /* sem armazenamento */
      }
      return !v;
    });
  }

  const contaPendente = selecionado && !tokens[selecionado] && daConta[selecionado];

  return (
    <div className={`msg-app${infoAberta ? '' : ' msg-app--sem-info'} msg-app--etapa-${etapa}`}>
      {/* Coluna 1 — contatos */}
      <aside className="msg-lista" aria-label="Conversas">
        <header className="msg-lista__topo">
          <div>
            <h2>Mensagens</h2>
            <p>Escolha com quem conversar</p>
          </div>
          {totalNaoLidas > 0 && (
            <span className="msg-badge" aria-label={`${totalNaoLidas} mensagem(ns) não lida(s)`}>
              <Bell size={14} aria-hidden="true" /> {totalNaoLidas}
            </span>
          )}
        </header>
        <label className="msg-busca">
          <Search size={16} aria-hidden="true" />
          <span className="sr-only">Pesquisar conversas</span>
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Pesquisar contato ou mensagem" />
        </label>
        <div className="msg-filtros" role="group" aria-label="Filtrar conversas">
          {FILTROS.map((f) => (
            <button key={f.valor} type="button" className={filtro === f.valor ? 'is-ativo' : ''} aria-pressed={filtro === f.valor} onClick={() => setFiltro(f.valor)}>
              {f.rotulo}
            </button>
          ))}
        </div>
        {erroContatos ? (
          <p className="msg-vazio">{erroContatos}</p>
        ) : !contatos ? (
          <ul className="msg-contatos" aria-busy="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <li key={i} className="msg-contato msg-contato--esqueleto" />
            ))}
          </ul>
        ) : itens.length === 0 ? (
          <p className="msg-vazio">Nenhuma conversa encontrada.</p>
        ) : (
          <ul className="msg-contatos">
            {itens.map(({ contato: c, resumo: r, conta }) => {
              const naoLidas = r?.unread ?? conta?.unread ?? 0;
              const previa = r?.lastMessagePreview ?? conta?.lastMessagePreview ?? c.headline;
              const quando = r?.lastMessageAt ?? conta?.lastMessageAt;
              return (
                <li key={c.key}>
                  <button
                    type="button"
                    className={`msg-contato${selecionado === c.key ? ' is-ativo' : ''}${naoLidas ? ' tem-nova' : ''}`}
                    onClick={() => selecionar(c.key)}
                    aria-current={selecionado === c.key ? 'true' : undefined}
                    disabled={c.available === false}
                  >
                    <Avatar perfil={c} tamanho={46} status={c.kind === 'TEAM' ? (c.status === 'ONLINE' ? 'on' : 'off') : tomAssistente(c)} />
                    <span className="msg-contato__corpo">
                      <span className="msg-contato__linha">
                        <strong>{c.name}</strong>
                        {quando && <time dateTime={quando}>{hora(quando)}</time>}
                      </span>
                      <span className="msg-contato__funcao">
                        {c.kind === 'TEAM' ? 'Atendimento humano' : (c.headline ?? 'Assistente virtual')} · <em className={`msg-status msg-status--${c.status === 'ONLINE' ? 'on' : 'off'}`}>{c.statusLabel ?? (c.status === 'ONLINE' ? 'Online' : 'Offline')}</em>
                      </span>
                      <span className="msg-contato__previa">
                        {r?.lastAuthor === 'VISITOR' ? 'Você: ' : ''}
                        {previa}
                      </span>
                    </span>
                    {naoLidas > 0 && (
                      <span className="msg-contato__nao-lidas" aria-label={`${naoLidas} não lida(s)`}>
                        {naoLidas}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <p className="msg-lista__nota">
          {cliente ? (
            <>
              Conectado como <strong>{cliente.name}</strong>: as conversas ficam na sua conta.
            </>
          ) : (
            <>
              As conversas ficam salvas neste navegador. <Link to="/conta">Entre na Área do Cliente</Link> para vê-las em outros aparelhos.
            </>
          )}
        </p>
      </aside>

      {/* Coluna 2 — conversa */}
      <main className="msg-conversa" aria-label="Conversa">
        {!atual ? (
          <div className="msg-boas-vindas">
            <span className="icone-caixa">
              <MessagesSquare size={24} aria-hidden="true" />
            </span>
            <h2>Com quem você quer conversar?</h2>
            <p>Cada assistente cuida de um assunto e tem a sua conversa: a Mariana tira dúvidas, o João Pedro agenda reuniões, a Giovana acompanha orçamentos e o Davi cuida das mensagens pelo WhatsApp. Para falar com uma pessoa, escolha a Equipe.</p>
          </div>
        ) : (
          <>
            <div className="msg-conversa__barra">
              <button type="button" className="msg-voltar" onClick={() => setEtapa('lista')} aria-label="Voltar para as conversas">
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
              <span className="msg-conversa__quem">{atual.name}</span>
              <button type="button" className="msg-info-botao" onClick={() => (window.matchMedia('(max-width: 899px)').matches ? setEtapa('info') : alternarInfo())} aria-label={infoAberta ? 'Recolher informações do atendimento' : 'Mostrar informações do atendimento'} aria-expanded={infoAberta}>
                <span className="msg-info-botao__desktop">{infoAberta ? <PanelRightClose size={18} aria-hidden="true" /> : <PanelRightOpen size={18} aria-hidden="true" />}</span>
                <span className="msg-info-botao__celular">
                  <Info size={18} aria-hidden="true" />
                </span>
              </button>
            </div>
            {contaPendente ? (
              <div className="msg-boas-vindas">
                <h2>Conversa da sua conta</h2>
                <p>
                  Você já conversou com {atual.name} em outro aparelho ({daConta[selecionado].protocol}). Continue a mesma conversa aqui.
                </p>
                <button type="button" className="btn btn--primario" onClick={() => continuarDaConta(selecionado)} disabled={continuando}>
                  {continuando ? <Loader2 size={18} className="girando" aria-hidden="true" /> : <MessagesSquare size={18} aria-hidden="true" />} Continuar a conversa
                </button>
              </div>
            ) : (
              <Suspense
                fallback={
                  <div className="chat cv">
                    <p className="chat-carregando">
                      <Loader2 size={18} className="girando" aria-hidden="true" /> Abrindo a conversa…
                    </p>
                  </div>
                }
              >
                <ChatSuporte
                  key={`${selecionado}:${tokens[selecionado] ? 'c' : 'n'}`}
                  canal="SUPPORT_PAGE"
                  contato={selecionado === GERAL ? null : selecionado}
                  perfilContato={selecionado === GERAL ? null : atual}
                  humano={humano}
                  aoAbrirContato={selecionar}
                  aoNovaMensagem={() => atualizarResumos()}
                  mensagemInicial={params.get('mensagem') ?? ''}
                />
              </Suspense>
            )}
          </>
        )}
      </main>

      {/* Coluna 3 — informações do atendimento */}
      {atual && (
        <InfoAtendimento
          contato={atual}
          token={tokens[selecionado]}
          resumo={resumos[selecionado]}
          historico={itens.filter((i) => i.contato.key !== selecionado && (i.resumo || i.conta))}
          cliente={cliente}
          aoAbrir={selecionar}
          aoVoltar={() => setEtapa('conversa')}
        />
      )}

      <div className="msg-aviso" role="status" aria-live="polite">
        {aviso && (
          <button type="button" onClick={() => selecionar(aviso.chave)}>
            <Bell size={15} aria-hidden="true" /> {aviso.texto}
          </button>
        )}
      </div>
    </div>
  );
}

function InfoAtendimento({ contato, token, resumo, historico, cliente, aoAbrir, aoVoltar }) {
  const [detalhes, setDetalhes] = useState(null);
  useEffect(() => {
    if (!token) return setDetalhes(null);
    let vivo = true;
    const ler = () =>
      detalhesConversa(token)
        .then((d) => vivo && setDetalhes(d))
        .catch(() => {});
    ler();
    const id = setInterval(() => document.visibilityState === 'visible' && ler(), 30000);
    return () => {
      vivo = false;
      clearInterval(id);
    };
  }, [token]);
  const quem = resumo?.status === 'HUMAN' && resumo.attendantProfile ? resumo.attendantProfile : contato;
  return (
    <aside className="msg-info" aria-label="Informações do atendimento">
      <button type="button" className="msg-voltar msg-info__voltar" onClick={aoVoltar}>
        <ArrowLeft size={18} aria-hidden="true" /> Voltar para a conversa
      </button>
      <div className="msg-info__perfil">
        <Avatar perfil={contato} tamanho={72} status={contato.kind === 'TEAM' ? (contato.status === 'ONLINE' ? 'on' : 'off') : tomAssistente(contato)} />
        <h3>{contato.name}</h3>
        <p>{contato.kind === 'TEAM' ? 'Atendimento humano' : contato.headline}</p>
        <Selo perfil={contato} />
        {contato.description && <p className="msg-info__desc">{contato.description}</p>}
        {contato.kind === 'TEAM' && contato.message && <p className="msg-info__desc">{contato.message}</p>}
      </div>

      <section className="msg-info__bloco">
        <h4>Atendimento</h4>
        {resumo ? (
          <dl>
            <div>
              <dt>Protocolo</dt>
              <dd className="num">{resumo.protocol}</dd>
            </div>
            <div>
              <dt>Situação</dt>
              <dd>{SITUACAO[resumo.status] ?? resumo.statusLabel}</dd>
            </div>
            <div>
              <dt>Quem atende</dt>
              <dd className="msg-info__quem">
                <Avatar perfil={quem} tamanho={22} /> {quem.name}
              </dd>
            </div>
            <div>
              <dt>Início</dt>
              <dd>{dataHora(resumo.createdAt)}</dd>
            </div>
          </dl>
        ) : (
          <p className="msg-info__vazio">A conversa ainda não começou.</p>
        )}
      </section>

      {detalhes && (detalhes.requests.length > 0 || detalhes.meeting || detalhes.tickets.length > 0) && (
        <section className="msg-info__bloco">
          <h4>Relacionado a este atendimento</h4>
          <ul className="msg-info__itens">
            {detalhes.requests.map((r) => (
              <li key={r.protocol}>
                <ClipboardList size={16} aria-hidden="true" />
                <span>
                  <strong>Orçamento {r.protocol}</strong>
                  <small>
                    {r.service} · {r.status}
                  </small>
                </span>
              </li>
            ))}
            {detalhes.meeting && (
              <li>
                <CalendarClock size={16} aria-hidden="true" />
                <span>
                  <strong>Reunião {detalhes.meeting.protocol}</strong>
                  <small>
                    {detalhes.meeting.label} · {detalhes.meeting.statusLabel}
                  </small>
                </span>
              </li>
            )}
            {detalhes.tickets.map((t) => (
              <li key={t.protocol}>
                <Ticket size={16} aria-hidden="true" />
                <span>
                  <strong>Chamado {t.protocol}</strong>
                  <small>
                    {t.subject} · {t.status}
                  </small>
                </span>
              </li>
            ))}
          </ul>
          <Link to="/atendimento#consultar" className="msg-info__link">
            Consultar andamento
          </Link>
        </section>
      )}

      <section className="msg-info__bloco">
        <h4>Seus dados</h4>
        {cliente ? (
          <p className="msg-info__cliente">
            <UserRound size={15} aria-hidden="true" /> {cliente.name}
            <small>{cliente.email}</small>
          </p>
        ) : resumo?.visitorName ? (
          <p className="msg-info__cliente">
            <UserRound size={15} aria-hidden="true" /> {resumo.visitorName}
            <small>{resumo.hasContact ? 'Contato informado para retorno' : 'Sem contato para retorno'}</small>
          </p>
        ) : (
          <p className="msg-info__vazio">
            Você está conversando sem cadastro. <Link to="/conta">Entre na sua conta</Link> para ver seus dados aqui.
          </p>
        )}
      </section>

      {historico.length > 0 && (
        <section className="msg-info__bloco">
          <h4>Outros atendimentos</h4>
          <ul className="msg-info__historico">
            {historico.map(({ contato: c, resumo: r, conta }) => (
              <li key={c.key}>
                <button type="button" onClick={() => aoAbrir(c.key)}>
                  <Avatar perfil={c} tamanho={26} />
                  <span>
                    {c.name}
                    <small>
                      {(r ?? conta)?.protocol} · {hora((r ?? conta)?.lastMessageAt)}
                    </small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </aside>
  );
}
