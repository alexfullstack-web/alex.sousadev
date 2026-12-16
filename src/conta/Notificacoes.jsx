import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, BellRing, Boxes, CheckCheck, ClipboardList, CreditCard, FolderKanban, Megaphone, MessagesSquare, Repeat, X } from 'lucide-react';
import Aviso from '../components/ui/Aviso.jsx';
import Cartao from '../components/ui/Cartao.jsx';
import { CarregandoTexto } from '../components/ui/Carregando.jsx';
import * as api from './api.js';

// =============================================================================
// V7.0.0 — Fase 6: notificações da Área do Cliente.
// Vêm do servidor (sempre da conta da sessão) e chegam em tempo real pelo SSE da conta. Se a conexão
// cair, o contador é consultado de tempos em tempos e a conexão é refeita com espera crescente.
// =============================================================================

const ICONE = { QUOTE: ClipboardList, PROJECT: FolderKanban, PLATFORM: Boxes, MESSAGE: MessagesSquare, SUBSCRIPTION: Repeat, PAYMENT: CreditCard, TEAM: Megaphone };
const TOM = { QUOTE: '', PROJECT: ' notif__icone--verde', PLATFORM: ' notif__icone--verde', MESSAGE: '', SUBSCRIPTION: '', PAYMENT: ' notif__icone--verde', TEAM: ' notif__icone--alerta' };

export function haQuanto(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'agora';
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  if (s < 7 * 86400) return `há ${Math.floor(s / 86400)} d`;
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

const Ctx = createContext(null);
export const useNotificacoes = () => useContext(Ctx);

export function NotificacoesProvider({ children }) {
  const [naoLidas, setNaoLidas] = useState(0);
  const [recentes, setRecentes] = useState(null); // as últimas (para o sino e a visão geral)
  const [aviso, setAviso] = useState(null); // notificação que acabou de chegar
  const [aoVivo, setAoVivo] = useState(false);
  const espera = useRef(5000);
  const aoVivoRef = useRef(false);
  aoVivoRef.current = aoVivo;

  const carregar = useCallback(async () => {
    try {
      const r = await api.notificacoes({ limite: 8 });
      setRecentes(r.notifications);
      setNaoLidas(r.unread);
    } catch {
      /* sem conexão: tenta depois */
    }
  }, []);

  useEffect(() => {
    carregar();
    let fechar = () => {};
    let timer = null;
    let consulta = null;
    let vivo = true;
    const conectar = () => {
      fechar = api.ouvirNotificacoes({
        aoEvento: (ev, d) => {
          espera.current = 5000;
          if (ev === 'ready') {
            setAoVivo(true);
            setNaoLidas(d.unread ?? 0);
          } else if (ev === 'notification') {
            setNaoLidas(d.unread);
            setRecentes((lista) => [d.notification, ...(lista ?? []).filter((n) => n.id !== d.notification.id)].slice(0, 8));
            setAviso({ ...d.notification, chegou: Date.now() });
            window.dispatchEvent(new CustomEvent('ast:notificacao', { detail: d.notification }));
          } else if (ev === 'notifications-read') {
            setNaoLidas(d.unread);
            setRecentes((lista) => (lista ?? []).map((n) => (d.all || d.ids?.includes(n.id) || (d.conversationId && n.type === 'MESSAGE') ? { ...n, read: true } : n)));
          }
        },
        aoFalhar: () => {
          setAoVivo(false);
          if (!vivo) return;
          // Reconecta com espera crescente (até 1 min); enquanto isso, consulta o contador.
          timer = setTimeout(conectar, espera.current);
          espera.current = Math.min(espera.current * 2, 60000);
        },
      });
    };
    conectar();
    consulta = setInterval(() => document.visibilityState === 'visible' && !aoVivoRef.current && carregar(), 60000);
    return () => {
      vivo = false;
      clearTimeout(timer);
      clearInterval(consulta);
      fechar();
    };
  }, [carregar]);

  useEffect(() => {
    if (!aviso) return undefined;
    const t = setTimeout(() => setAviso(null), 7000);
    return () => clearTimeout(t);
  }, [aviso]);

  // Título da aba com o total de não lidas.
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\) /, '');
    document.title = naoLidas ? `(${naoLidas}) ${base}` : base;
  }, [naoLidas]);

  const marcarLida = useCallback(async (id) => {
    setRecentes((l) => (l ?? []).map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      setNaoLidas((await api.marcarNotificacaoLida(id)).unread);
    } catch {
      carregar();
    }
  }, [carregar]);
  const marcarTodas = useCallback(async () => {
    setRecentes((l) => (l ?? []).map((n) => ({ ...n, read: true })));
    setNaoLidas(0);
    try {
      await api.marcarTodasLidas();
    } catch {
      carregar();
    }
  }, [carregar]);

  const valor = useMemo(() => ({ naoLidas, recentes, aoVivo, marcarLida, marcarTodas, recarregar: carregar, aviso, fecharAviso: () => setAviso(null) }), [naoLidas, recentes, aoVivo, marcarLida, marcarTodas, carregar, aviso]);
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

function Item({ n, aoAbrir, compacto = false }) {
  const Icone = ICONE[n.type] ?? Bell;
  const conteudo = (
    <>
      <span className={`notif__icone${TOM[n.type] ?? ''}`} aria-hidden="true">
        <Icone size={compacto ? 16 : 18} />
      </span>
      <span className="notif__corpo">
        <span className="notif__titulo">{n.title}</span>
        {n.body && <span className="notif__texto">{n.body}</span>}
        <time className="notif__hora" dateTime={n.createdAt}>
          {haQuanto(n.createdAt)}
        </time>
      </span>
      {!n.read && <span className="notif__ponto" aria-label="não lida" />}
    </>
  );
  return (
    <button type="button" className={`notif${n.read ? '' : ' notif--nova'}${compacto ? ' notif--compacta' : ''}`} onClick={() => aoAbrir(n)}>
      {conteudo}
    </button>
  );
}

function useAbrir(fechar) {
  const navigate = useNavigate();
  const { marcarLida } = useNotificacoes();
  return (n) => {
    if (!n.read) marcarLida(n.id);
    fechar?.();
    if (n.link) navigate(n.link);
  };
}

// Sino no topo do painel: contador animado e as últimas notificações.
export function SinoNotificacoes() {
  const { naoLidas, recentes, marcarTodas } = useNotificacoes();
  const [aberto, setAberto] = useState(false);
  const caixa = useRef(null);
  const abrir = useAbrir(() => setAberto(false));
  useEffect(() => {
    if (!aberto) return undefined;
    const fora = (e) => caixa.current && !caixa.current.contains(e.target) && setAberto(false);
    const tecla = (e) => e.key === 'Escape' && setAberto(false);
    document.addEventListener('mousedown', fora);
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('keydown', tecla);
    };
  }, [aberto]);
  return (
    <div className="sino" ref={caixa}>
      <button type="button" className={`sino__botao${naoLidas ? ' sino__botao--nova' : ''}`} onClick={() => setAberto((v) => !v)} aria-expanded={aberto} aria-haspopup="dialog" aria-label={naoLidas ? `Notificações: ${naoLidas} não lida(s)` : 'Notificações'}>
        {naoLidas ? <BellRing size={18} aria-hidden="true" /> : <Bell size={18} aria-hidden="true" />}
        {naoLidas > 0 && (
          <span key={naoLidas} className="sino__contador num">
            {naoLidas > 99 ? '99+' : naoLidas}
          </span>
        )}
      </button>
      {aberto && (
        <div className="sino__painel" role="dialog" aria-label="Notificações">
          <div className="sino__topo">
            <strong>Notificações</strong>
            {naoLidas > 0 && (
              <button type="button" className="link-botao" onClick={marcarTodas}>
                <CheckCheck size={15} aria-hidden="true" /> Marcar todas como lidas
              </button>
            )}
          </div>
          {!recentes ? (
            <CarregandoTexto>Carregando…</CarregandoTexto>
          ) : !recentes.length ? (
            <p className="sino__vazio">Nada por aqui ainda. Avisaremos sobre orçamentos, plataformas, pagamentos e mensagens.</p>
          ) : (
            <ul className="sino__lista">
              {recentes.map((n) => (
                <li key={n.id}>
                  <Item n={n} aoAbrir={abrir} compacto />
                </li>
              ))}
            </ul>
          )}
          <Link to="/conta/notificacoes" className="sino__todas" onClick={() => setAberto(false)}>
            Ver todas
          </Link>
        </div>
      )}
    </div>
  );
}

// Aviso flutuante quando uma notificação chega com o painel aberto.
export function AvisoNotificacao() {
  const { aviso, fecharAviso } = useNotificacoes();
  const abrir = useAbrir(fecharAviso);
  if (!aviso) return null;
  const Icone = ICONE[aviso.type] ?? Bell;
  // Portal no <body>: um ancestral com transform/filter prenderia o position:fixed ao painel.
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="notif-aviso" role="status" aria-live="polite" key={aviso.chegou}>
      <button type="button" className="notif-aviso__corpo" onClick={() => abrir(aviso)}>
        <span className={`notif__icone${TOM[aviso.type] ?? ''}`} aria-hidden="true">
          <Icone size={18} />
        </span>
        <span>
          <strong>{aviso.title}</strong>
          {aviso.body && <span>{aviso.body}</span>}
        </span>
      </button>
      <button type="button" className="notif-aviso__fechar" onClick={fecharAviso} aria-label="Fechar aviso">
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  , document.body);
}

// Visão geral: as mais recentes.
export function NotificacoesRecentes() {
  const { recentes, naoLidas } = useNotificacoes();
  const abrir = useAbrir();
  return (
    <section className="painel__secao" aria-labelledby="notif-recentes">
      <div className="painel__titulo-linha">
        <h2 id="notif-recentes" className="painel__titulo">
          Notificações {naoLidas > 0 && <span className="selo selo--info">{naoLidas} nova{naoLidas > 1 ? 's' : ''}</span>}
        </h2>
        <Link to="/conta/notificacoes" className="link-botao">
          Ver todas
        </Link>
      </div>
      {!recentes ? (
        <CarregandoTexto>Carregando…</CarregandoTexto>
      ) : !recentes.length ? (
        <Cartao className="visao-vazio">
          <p>Nenhuma notificação ainda. Avisaremos sobre orçamentos, plataformas, pagamentos e mensagens.</p>
        </Cartao>
      ) : (
        <ul className="notif-lista">
          {recentes.slice(0, 4).map((n) => (
            <li key={n.id}>
              <Item n={n} aoAbrir={abrir} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Página /conta/notificacoes: todas, com filtro e "carregar mais".
export function TodasNotificacoes() {
  const { marcarTodas, naoLidas, recentes } = useNotificacoes();
  const [filtro, setFiltro] = useState('todas');
  const [lista, setLista] = useState(null);
  const [mais, setMais] = useState(false);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);
  const abrir = useAbrir();

  const buscar = useCallback(
    async (antes) => {
      setCarregando(true);
      setErro('');
      try {
        const r = await api.notificacoes({ naoLidas: filtro === 'nao-lidas', antes, limite: 20 });
        setLista((l) => (antes ? [...(l ?? []), ...r.notifications] : r.notifications));
        setMais(r.hasMore);
      } catch (e) {
        setErro(e.message);
      } finally {
        setCarregando(false);
      }
    },
    [filtro],
  );
  useEffect(() => {
    buscar();
  }, [buscar]);
  // Chegou uma nova (tempo real) ou alguma foi lida: reflete na lista.
  useEffect(() => {
    if (!recentes) return;
    setLista((l) => {
      if (!l) return l;
      const porId = new Map(recentes.map((n) => [n.id, n]));
      const novas = recentes.filter((n) => !l.some((x) => x.id === n.id) && (filtro === 'todas' || !n.read));
      return [...novas, ...l.map((x) => (porId.has(x.id) ? { ...x, read: porId.get(x.id).read } : x))];
    });
  }, [recentes, filtro]);

  return (
    <section className="painel__secao" aria-labelledby="notif-titulo">
      <div className="painel__titulo-linha">
        <h2 id="notif-titulo" className="painel__titulo">
          Todas as notificações
        </h2>
        {naoLidas > 0 && (
          <button type="button" className="btn btn--contorno btn--p" onClick={() => (marcarTodas(), setLista((l) => (l ?? []).map((n) => ({ ...n, read: true }))))}>
            <CheckCheck size={16} aria-hidden="true" /> Marcar todas como lidas
          </button>
        )}
      </div>
      <div className="msg-filtros" role="group" aria-label="Filtrar notificações">
        {[
          ['todas', 'Todas'],
          ['nao-lidas', 'Não lidas'],
        ].map(([id, rotulo]) => (
          <button key={id} type="button" className={filtro === id ? 'is-ativo' : ''} aria-pressed={filtro === id} onClick={() => setFiltro(id)}>
            {rotulo}
          </button>
        ))}
      </div>
      {erro && <Aviso>{erro}</Aviso>}
      {!lista ? (
        <CarregandoTexto>Carregando notificações…</CarregandoTexto>
      ) : !lista.length ? (
        <Cartao className="visao-vazio">
          <p>{filtro === 'nao-lidas' ? 'Tudo lido por aqui.' : 'Nenhuma notificação ainda.'}</p>
        </Cartao>
      ) : (
        <ul className="notif-lista">
          {lista.map((n) => (
            <li key={n.id}>
              <Item n={n} aoAbrir={abrir} />
            </li>
          ))}
        </ul>
      )}
      {mais && (
        <button type="button" className="btn btn--fantasma notif-mais" onClick={() => buscar(lista[lista.length - 1]?.createdAt)} disabled={carregando}>
          {carregando ? 'Carregando…' : 'Carregar mais'}
        </button>
      )}
    </section>
  );
}
