import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Check, CheckCheck, Clock, Headset, Loader2, MessageSquarePlus, Send, UserRound } from 'lucide-react';
import Aviso from '../components/ui/Aviso.jsx';
import { CAMINHO_PRIVACIDADE } from '../data/legal.js';
import { atualizarContato, enviarMensagem, iniciarConversa, lerConversa, novoNonce, ouvirConversa, pedirAtendente, salvarToken, tokenSalvo } from '../lib/suporte.js';
import { useClienteSite } from './useClienteSite.js';
import '../styles/suporte.css';

// =============================================================================
// Chat do atendimento (página /suporte; na Fase 9 também o botão flutuante do site).
// - Mensagens como texto (nunca HTML).
// - Horário e situação de cada mensagem (enviando, enviada, lida).
// - Histórico salvo: a conversa continua neste navegador.
// - Tempo real; se a conexão cair, consulta de tempos em tempos.
// =============================================================================

const SITUACAO = { BOT: 'Com a assistente virtual', QUEUED: 'Aguardando a equipe', HUMAN: 'Em atendimento', CLOSED: 'Encerrada' };
const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const mascaraZap = (v) => {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};

function Mensagem({ m, assistente }) {
  if (m.author === 'SYSTEM') {
    return (
      <li className="chat-msg chat-msg--sistema">
        <span>{m.body}</span>
      </li>
    );
  }
  const minha = m.author === 'VISITOR';
  const autor = m.author === 'BOT' ? `${m.authorName || assistente} · assistente virtual` : m.author === 'AGENT' ? `${m.authorName} · Alex Sousa Tech` : null;
  return (
    <li className={`chat-msg ${minha ? 'chat-msg--minha' : `chat-msg--${m.author === 'BOT' ? 'bot' : 'equipe'}`}`}>
      <div className="chat-msg__balao">
        {autor && (
          <span className="chat-msg__autor">
            {m.author === 'BOT' ? <Bot size={13} aria-hidden="true" /> : <UserRound size={13} aria-hidden="true" />} {autor}
          </span>
        )}
        <p>{m.body}</p>
        <span className="chat-msg__meta">
          <time dateTime={m.createdAt}>{hora(m.createdAt)}</time>
          {minha &&
            (m.status === 'enviando' ? (
              <Clock size={13} aria-label="Enviando" />
            ) : m.status === 'erro' ? (
              <span className="chat-msg__falha">não enviada</span>
            ) : m.status === 'read' ? (
              <CheckCheck size={14} aria-label="Lida" className="chat-msg__lida" />
            ) : (
              <Check size={14} aria-label="Enviada" />
            ))}
        </span>
      </div>
    </li>
  );
}

function Inicio({ canal, assistente, aoIniciar, cliente, contaApi }) {
  const [v, setV] = useState({ mensagem: '', nome: '', email: '', whatsapp: '', consentimento: false });
  const [erros, setErros] = useState({});
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const set = (k, valor) => setV((s) => ({ ...s, [k]: valor }));

  async function enviar(e) {
    e.preventDefault();
    const er = {};
    if (!v.mensagem.trim()) er.mensagem = 'Escreva sua mensagem.';
    if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) er.email = 'E-mail inválido.';
    const zap = v.whatsapp.replace(/\D/g, '');
    if (zap && (zap.length < 10 || zap.length > 11)) er.whatsapp = 'Use DDD + número.';
    if (!v.consentimento && !cliente) er.consentimento = 'Para conversar, aceite o uso dos dados para o atendimento.';
    setErros(er);
    if (Object.keys(er).length) return;
    setEnviando(true);
    setErro('');
    try {
      const origem = typeof window !== 'undefined' ? window.location.href.split('#')[0].slice(0, 300) : null;
      // Cliente logado: a conversa já nasce no histórico da conta (nome e contato vêm do cadastro).
      if (cliente && contaApi) {
        aoIniciar(await contaApi.iniciarConversaCliente({ message: v.mensagem.trim(), channel: canal, originUrl: origem, clientNonce: novoNonce() }));
        return;
      }
      const r = await iniciarConversa({
        message: v.mensagem.trim(),
        name: v.nome.trim() || null,
        email: v.email.trim() || null,
        phone: zap || null,
        consent: true,
        channel: canal,
        originUrl: typeof window !== 'undefined' ? window.location.href.split('#')[0].slice(0, 300) : null,
        clientNonce: novoNonce(),
      });
      aoIniciar(r);
    } catch (err) {
      setErros(err.campos || {});
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form className="chat-inicio" onSubmit={enviar} noValidate aria-busy={enviando}>
      <p className="chat-inicio__ola">
        Olá! Eu sou a <strong>{assistente}</strong>, assistente virtual da Alex Sousa Tech. Escreva sua dúvida que eu respondo agora, a qualquer hora.
      </p>
      <div className="campo">
        <label htmlFor="chat-mensagem">Sua mensagem *</label>
        <textarea id="chat-mensagem" rows={3} maxLength={2000} value={v.mensagem} onChange={(e) => set('mensagem', e.target.value)} aria-invalid={Boolean(erros.mensagem || erros.message)} placeholder="Ex.: Vocês fazem cardápio digital?" />
        {(erros.mensagem || erros.message) && <p className="campo__erro">{erros.mensagem || erros.message}</p>}
        <p className="chat-inicio__aviso">Não envie senhas, dados de cartão ou documentos pelo chat.</p>
      </div>
      {cliente ? (
        <p className="chat-inicio__conta">
          Conectado como <strong>{cliente.name}</strong>: a conversa fica no histórico da sua <Link to="/conta?aba=atendimento">Área do Cliente</Link>.
        </p>
      ) : (
      <details className="chat-inicio__contato">
        <summary>Deixar nome e contato (opcional, para a equipe retornar)</summary>
        <div className="form-grade">
          <div className="campo">
            <label htmlFor="chat-nome">Nome</label>
            <input id="chat-nome" autoComplete="name" maxLength={120} value={v.nome} onChange={(e) => set('nome', e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor="chat-whats">WhatsApp</label>
            <input id="chat-whats" type="tel" inputMode="tel" autoComplete="tel" placeholder="(00) 00000-0000" value={v.whatsapp} onChange={(e) => set('whatsapp', mascaraZap(e.target.value))} aria-invalid={Boolean(erros.whatsapp || erros.phone)} />
            {(erros.whatsapp || erros.phone) && <p className="campo__erro">{erros.whatsapp || erros.phone}</p>}
          </div>
          <div className="campo campo--largo">
            <label htmlFor="chat-email">E-mail</label>
            <input id="chat-email" type="email" inputMode="email" autoComplete="email" maxLength={254} value={v.email} onChange={(e) => set('email', e.target.value)} aria-invalid={Boolean(erros.email)} />
            {erros.email && <p className="campo__erro">{erros.email}</p>}
          </div>
        </div>
      </details>
      )}
      {!cliente && (
        <>
          <label className={`check${erros.consentimento || erros.consent ? ' check--erro' : ''}`}>
            <input type="checkbox" checked={v.consentimento} onChange={(e) => set('consentimento', e.target.checked)} />
            <span>
              Aceito que esta conversa e os contatos informados sejam guardados para o atendimento. <Link to={CAMINHO_PRIVACIDADE}>Política de Privacidade</Link>
            </span>
          </label>
          {(erros.consentimento || erros.consent) && <p className="campo__erro">{erros.consentimento || erros.consent}</p>}
        </>
      )}
      <Aviso>{erro}</Aviso>
      <button type="submit" className="btn btn--primario" disabled={enviando}>
        {enviando ? <Loader2 size={18} className="girando" aria-hidden="true" /> : <Send size={18} aria-hidden="true" />}
        {enviando ? 'Enviando…' : 'Iniciar conversa'}
      </button>
    </form>
  );
}

function Contato({ token, aoSalvar }) {
  const [v, setV] = useState({ nome: '', contato: '' });
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  async function salvar(e) {
    e.preventDefault();
    const c = v.contato.trim();
    const email = c.includes('@') ? c : null;
    const phone = email ? null : c.replace(/\D/g, '');
    if (!c || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) || (!email && (phone.length < 10 || phone.length > 11))) {
      setErro('Informe um e-mail ou um WhatsApp com DDD.');
      return;
    }
    setSalvando(true);
    setErro('');
    try {
      await atualizarContato(token, { ...(v.nome.trim() && { name: v.nome.trim() }), ...(email ? { email } : { phone }) });
      aoSalvar();
    } catch (err) {
      setErro(err.message);
    } finally {
      setSalvando(false);
    }
  }
  return (
    <form className="chat-contato" onSubmit={salvar}>
      <span>Para a equipe retornar mesmo se você sair:</span>
      <input aria-label="Seu nome" placeholder="Seu nome" maxLength={120} value={v.nome} onChange={(e) => setV({ ...v, nome: e.target.value })} />
      <input aria-label="E-mail ou WhatsApp" placeholder="E-mail ou WhatsApp" maxLength={254} value={v.contato} onChange={(e) => setV({ ...v, contato: e.target.value })} />
      <button type="submit" className="btn btn--contorno btn--p" disabled={salvando}>
        Salvar contato
      </button>
      {erro && <p className="campo__erro">{erro}</p>}
    </form>
  );
}

export default function ChatSuporte({ canal = 'SUPPORT_PAGE', assistente = 'Mariana', humano: humanoInicial = null }) {
  const [token, setToken] = useState(() => tokenSalvo());
  const [conversa, setConversa] = useState(null);
  const [mensagens, setMensagens] = useState([]);
  const [carregando, setCarregando] = useState(Boolean(token));
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const [modo, setModo] = useState('off');
  const [pedindo, setPedindo] = useState(false);
  const [humano, setHumano] = useState(humanoInicial);
  const { cliente, api: contaApi, carregando: identificando } = useClienteSite();
  const vinculando = useRef(false);
  useEffect(() => {
    if (humanoInicial) setHumano(humanoInicial);
  }, [humanoInicial]);
  const lista = useRef(null);
  const ultima = useRef(null);

  const juntar = useCallback((novas) => {
    setMensagens((atual) => {
      const mapa = new Map(atual.filter((m) => m.status !== 'enviando' || !novas.some((n) => n.author === 'VISITOR' && n.body === m.body)).map((m) => [m.id, m]));
      for (const n of novas) mapa.set(n.id, { ...mapa.get(n.id), ...n });
      const tudo = [...mapa.values()].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      const fim = tudo.filter((m) => m.status !== 'enviando').at(-1);
      if (fim) ultima.current = fim.createdAt;
      return tudo;
    });
  }, []);

  const carregar = useCallback(
    async (completo = false) => {
      if (!token) return;
      try {
        const r = await lerConversa(token, completo ? null : ultima.current);
        setConversa(r.conversation);
        if (r.human) setHumano(r.human);
        if (completo) {
          ultima.current = null;
          setMensagens([]);
        }
        juntar(r.messages);
        setErro('');
      } catch (err) {
        if (err.status === 404 || err.status === 401) {
          // Conversa não existe mais (ou token inválido): começa uma nova.
          salvarToken(null);
          setToken(null);
          setConversa(null);
          setMensagens([]);
        } else setErro(err.message);
      } finally {
        setCarregando(false);
      }
    },
    [token, juntar],
  );

  useEffect(() => {
    carregar(true);
  }, [carregar]);

  // Tempo real com plano B (consulta a cada 6 s).
  useEffect(() => {
    if (!token) return undefined;
    let poll = null;
    let retry = null;
    let fechar = () => {};
    const conectar = () => {
      fechar = ouvirConversa(token, {
        aoEvento: (nome, dados) => {
          if (nome === 'ready') {
            clearInterval(poll);
            poll = null;
            setModo('live');
          } else if (nome === 'message' && dados.message) {
            juntar([dados.message]);
            // Resposta chegou com o chat aberto: confirma a leitura (o servidor marca como lida).
            if (dados.message.author !== 'VISITOR') setTimeout(() => carregar(), 600);
          }
          else if (nome === 'status') carregar();
          else if (nome === 'read') setMensagens((ms) => ms.map((m) => (m.author === 'VISITOR' && m.status === 'sent' ? { ...m, status: 'read' } : m)));
        },
        aoFalhar: () => {
          setModo('polling');
          if (!poll) poll = setInterval(() => carregar(), 6000);
          clearTimeout(retry);
          retry = setTimeout(conectar, 30000);
        },
      });
    };
    conectar();
    return () => {
      fechar();
      clearInterval(poll);
      clearTimeout(retry);
    };
  }, [token, carregar, juntar]);

  // Cliente logado com uma conversa começada antes do login: passa para o histórico da conta.
  useEffect(() => {
    if (!cliente || !contaApi || !token || !conversa || conversa.identified || vinculando.current) return;
    vinculando.current = true;
    contaApi
      .vincularConversa(token)
      .then(() => carregar())
      .catch(() => {});
  }, [cliente, contaApi, token, conversa, carregar]);

  // Rola até a última mensagem.
  const total = mensagens.length;
  useEffect(() => {
    const el = lista.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [total]);

  function iniciou(r) {
    salvarToken(r.token);
    ultima.current = null;
    setMensagens([]);
    juntar(r.messages);
    setConversa(r.conversation);
    setToken(r.token);
  }

  async function enviar(e, sugestao) {
    e?.preventDefault();
    const body = (sugestao ?? texto).trim();
    if (!body || !token) return;
    const nonce = novoNonce();
    const temp = { id: `tmp-${nonce}`, author: 'VISITOR', body, createdAt: new Date().toISOString(), status: 'enviando' };
    setMensagens((ms) => [...ms, temp]);
    if (!sugestao) setTexto('');
    try {
      const r = await enviarMensagem(token, body, nonce);
      setMensagens((ms) => ms.filter((m) => m.id !== temp.id));
      juntar([r.message, ...(r.replies || [])]);
      setConversa(r.conversation);
      if (r.replies?.length) setTimeout(() => carregar(), 600); // confirma a leitura das respostas
    } catch (err) {
      setMensagens((ms) => ms.map((m) => (m.id === temp.id ? { ...m, status: 'erro' } : m)));
      setErro(err.message);
    }
  }

  async function atendente() {
    setPedindo(true);
    try {
      const r = await pedirAtendente(token);
      setConversa(r.conversation);
      if (r.human) setHumano(r.human);
      juntar(r.messages);
    } catch (err) {
      setErro(err.message);
    } finally {
      setPedindo(false);
    }
  }

  function novaConversa() {
    salvarToken(null);
    setToken(null);
    setConversa(null);
    setMensagens([]);
  }

  if (!token) {
    return (
      <div className="chat">
        <Cabecalho assistente={assistente} situacao="Assistente virtual · online 24 horas" humano={humano} />
        {identificando ? (
          <p className="chat-carregando">
            <Loader2 size={18} className="girando" aria-hidden="true" /> Preparando o chat…
          </p>
        ) : (
          <Inicio canal={canal} assistente={assistente} aoIniciar={iniciou} cliente={cliente} contaApi={contaApi} />
        )}
      </div>
    );
  }
  if (carregando) {
    return (
      <div className="chat">
        <Cabecalho assistente={assistente} situacao="Carregando a conversa…" />
        <p className="chat-carregando">
          <Loader2 size={18} className="girando" aria-hidden="true" /> Abrindo sua conversa…
        </p>
      </div>
    );
  }

  const fechada = conversa?.status === 'CLOSED';
  const naFila = conversa?.status === 'QUEUED';
  const situacao = `${conversa ? SITUACAO[conversa.status] : ''}${conversa?.attendant ? ` com ${conversa.attendant}` : ''}${naFila && conversa.queuePosition ? ` (${conversa.queuePosition}º na fila)` : ''}${conversa ? ` · Protocolo ${conversa.protocol}` : ''}`;
  const equipeAgora = humano?.status === 'ONLINE';
  return (
    <div className="chat">
      <Cabecalho assistente={assistente} situacao={situacao} modo={modo} humano={humano} />
      {naFila && humano && !equipeAgora && humano.message && (
        <p className="chat-faixa" role="status">
          <Clock size={14} aria-hidden="true" /> {humano.status === 'OUT_OF_HOURS' && humano.nextOpeningLabel ? `Equipe fora do horário: volta ${humano.nextOpeningLabel}. ` : 'Equipe indisponível agora. '}
          Sua mensagem fica registrada e a assistente continua ajudando.
        </p>
      )}
      <ol className="chat-lista" ref={lista} aria-label="Mensagens da conversa" aria-live="polite">
        {mensagens.map((m) => (
          <Mensagem key={m.id} m={m} assistente={assistente} />
        ))}
      </ol>
      {(() => {
        // Mariana 2.0: sugestões de resposta da última mensagem da assistente (um toque envia o texto).
        const ultima = mensagens.at(-1);
        const sugestoes = ultima?.author === 'BOT' && conversa?.status !== 'CLOSED' ? ultima.quickReplies : null;
        if (!sugestoes?.length) return null;
        return (
          <div className="chat-sugestoes" role="group" aria-label="Sugestões de resposta">
            {sugestoes.map((q) => (
              <button key={q} type="button" className="chat-sugestao" onClick={() => enviar(null, q)}>
                {q}
              </button>
            ))}
          </div>
        );
      })()}
      {conversa && !conversa.hasContact && conversa.status === 'QUEUED' && <Contato token={token} aoSalvar={() => carregar()} />}
      <Aviso>{erro}</Aviso>
      <form className="chat-envio" onSubmit={enviar}>
        <label htmlFor="chat-texto" className="sr-only">
          Escreva sua mensagem
        </label>
        <textarea
          id="chat-texto"
          rows={1}
          maxLength={2000}
          value={texto}
          placeholder={fechada ? 'Conversa encerrada. Escreva para reabrir.' : 'Escreva sua mensagem'}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) enviar(e);
          }}
        />
        <button type="submit" className="btn btn--primario chat-envio__botao" disabled={!texto.trim()} aria-label="Enviar">
          <Send size={18} aria-hidden="true" />
        </button>
      </form>
      <div className="chat-acoes">
        {conversa?.status === 'BOT' && (
          <button type="button" className="btn btn--fantasma btn--p" onClick={atendente} disabled={pedindo}>
            <Headset size={16} aria-hidden="true" /> {humano && !equipeAgora ? 'Deixar recado para a equipe' : 'Falar com a equipe'}
          </button>
        )}
        <button type="button" className="btn btn--fantasma btn--p" onClick={novaConversa}>
          <MessageSquarePlus size={16} aria-hidden="true" /> Nova conversa
        </button>
      </div>
    </div>
  );
}

const TOM = { ONLINE: 'on', OFFLINE: 'off', OUT_OF_HOURS: 'fora' };

function Cabecalho({ assistente, situacao, modo, humano }) {
  return (
    <header className="chat-topo">
      <span className="chat-topo__avatar" aria-hidden="true">
        <Bot size={20} />
      </span>
      <div>
        <strong>{assistente} — Alex Sousa Tech</strong>
        <span>{situacao}</span>
      </div>
      {humano && (
        <span className={`chat-topo__humano chat-topo__humano--${TOM[humano.status]}`} title={humano.message ?? undefined}>
          {humano.label}
        </span>
      )}
      {modo === 'live' && <span className="chat-topo__vivo" title="Atualizando em tempo real" aria-label="Tempo real" />}
    </header>
  );
}
