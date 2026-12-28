import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, CheckCheck, Clock, Copy, Headset, ImagePlus, Loader2, MessageSquarePlus, MessagesSquare, Send, Wifi, WifiOff, X, XCircle } from 'lucide-react';
import Aviso from '../components/ui/Aviso.jsx';
import { CAMINHO_PRIVACIDADE } from '../data/legal.js';
import {
  atualizarContato,
  avisarDigitando,
  confirmarEntrega,
  encerrarConversa,
  enviarImagem,
  enviarMensagem,
  infoSuporte,
  iniciarConversa,
  lerConversa,
  novoNonce,
  ouvirConversa,
  pedirAtendente,
  GERAL,
  salvarToken,
  tokenSalvo,
  urlDaApi,
} from '../lib/suporte.js';
import { useClienteSite } from './useClienteSite.js';
import { Avatar, Selo, tomAssistente } from './Perfil.jsx';
import Robo from '../components/robo/Robo.jsx';
import '../styles/suporte.css';
import '../styles/conversa.css';

// =============================================================================
// Chat 3.0 — conversa no estilo de um app de mensagens (página /suporte, botão flutuante e
// continuação pela Área do Cliente).
// - Balões: cliente à direita; Mariana e equipe à esquerda, com foto, nome e selo próprios.
// - Separação por data, horário em cada mensagem, enviada ✓ / entregue ✓✓ / lida ✓✓ (azul).
// - "Mariana está pensando… / preparando sua resposta… / digitando…" e "João está digitando…"
//   só com estados reais do servidor (ou enquanto a própria mensagem está sendo respondida).
// - Imagens (JPG, PNG, WebP, até 5 MB), copiar mensagem, estado da conexão e reconexão automática.
// - Texto sempre como texto (nunca HTML). Histórico salvo neste navegador.
// =============================================================================

const SITUACAO = { BOT: 'Com a assistente virtual', QUEUED: 'Aguardando a equipe', HUMAN: 'Em atendimento humano', CLOSED: 'Conversa encerrada' };
const TIPOS_IMAGEM = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGEM = 5 * 1024 * 1024;
const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const dia = (iso) => new Date(iso).toLocaleDateString('pt-BR');
function rotuloDia(iso) {
  const d = new Date(iso);
  const hoje = new Date();
  const ontem = new Date(hoje);
  ontem.setDate(hoje.getDate() - 1);
  if (d.toDateString() === hoje.toDateString()) return 'Hoje';
  if (d.toDateString() === ontem.toDateString()) return 'Ontem';
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: d.getFullYear() === hoje.getFullYear() ? undefined : 'numeric' });
}
const mascaraZap = (v) => {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
};

// Central 24h: além da Mariana, o João Pedro (agendamento) e a Giovana (orçamentos) podem responder.
// Mensagem do robô escrita por outro assistente traz o perfil dele em m.sender (assistantKey ≠ MARIANA).
const deOutroAssistente = (m) => m.author === 'BOT' && m.sender?.assistantKey && m.sender.assistantKey !== 'MARIANA';
// V7: perfil de quem atende a conversa (o contato escolhido; senão, a Mariana).
const perfilDe = (c) => c?.contactProfile ?? c?.assistant ?? null;
const chaveDeQuem = (m) => (m.author === 'AGENT' ? `A:${m.sender?.name}` : m.author === 'BOT' ? `B:${m.sender?.assistantKey ?? 'MARIANA'}` : m.author);
// Perfil de um assistente que está digitando ("assistant" do evento): o das mensagens dele, ou o básico.
function perfilDoAssistente(a, mensagens) {
  if (!a?.key || a.key === 'MARIANA') return null;
  const ultima = [...mensagens].reverse().find((m) => m.sender?.assistantKey === a.key);
  return ultima?.sender ?? { kind: 'ASSISTANT', assistantKey: a.key, name: a.name, official: true, avatarUrl: `/api/v1/public/assistants/${a.key.toLowerCase().replace(/_/g, '-')}/avatar` };
}

// Texto do indicador de digitação (só aparece com um estado real).
function textoDigitando(d, assistente) {
  if (!d) return null;
  if (d.who === 'AGENT') return `${d.agent?.name ?? 'Atendente'} está digitando`;
  const nome = d.assistant?.name ?? assistente?.name ?? 'Mariana';
  if (d.state === 'preparing') return `${nome} está preparando sua resposta`;
  if (d.state === 'thinking') return `${nome} está pensando`;
  return `${nome} está digitando`;
}

function Situacao({ m }) {
  if (m.status === 'enviando') return <Clock size={13} className="cv-tique" aria-label="Enviando" />;
  if (m.status === 'erro') return <span className="cv-falha">não enviada</span>;
  if (m.status === 'read') return <CheckCheck size={15} className="cv-tique cv-tique--lida" aria-label="Lida" />;
  if (m.status === 'delivered') return <CheckCheck size={15} className="cv-tique" aria-label="Entregue" />;
  return <Check size={15} className="cv-tique" aria-label="Enviada" />;
}

function BotaoCopiar({ texto }) {
  const [ok, setOk] = useState(false);
  if (!texto) return null;
  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setOk(true);
      setTimeout(() => setOk(false), 1500);
    } catch {
      /* sem permissão para a área de transferência */
    }
  }
  return (
    <button type="button" className="cv-copiar" onClick={copiar} aria-label={ok ? 'Mensagem copiada' : 'Copiar mensagem'} title={ok ? 'Copiado' : 'Copiar'}>
      {ok ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
    </button>
  );
}

function Mensagem({ m, perfil, primeira, aoAbrirImagem, atendente, aoAbrirContato }) {
  if (m.author === 'SYSTEM') {
    // "Você está conversando com …": apresentação do atendente, com a foto dele.
    if (atendente && m.body.includes('Você está conversando com')) {
      return (
        <li className="cv-sistema cv-sistema--apresentacao">
          <Avatar perfil={atendente} tamanho={28} />
          <span>{m.body}</span>
        </li>
      );
    }
    return (
      <li className="cv-sistema">
        <span>{m.body}</span>
      </li>
    );
  }
  const minha = m.author === 'VISITOR';
  const lado = minha ? 'minha' : m.author === 'BOT' ? 'bot' : 'equipe';
  const imagem = m.previa || urlDaApi(m.attachment?.url);
  const proporcao = m.attachment?.width && m.attachment?.height ? `${m.attachment.width} / ${m.attachment.height}` : undefined;
  return (
    <li className={`cv-msg cv-msg--${lado}${primeira ? ' cv-msg--primeira' : ''}`}>
      {!minha && (primeira ? <Avatar perfil={perfil} tamanho={32} /> : <span className="cv-msg__vao" aria-hidden="true" />)}
      <div className="cv-balao">
        {!minha && primeira && (
          <span className="cv-balao__autor">
            {perfil?.name}
            <Selo perfil={perfil} compacto />
            {perfil?.kind === 'HUMAN' && perfil.role && <em>{perfil.role}</em>}
          </span>
        )}
        {imagem && (
          <button type="button" className="cv-imagem" style={{ aspectRatio: proporcao }} onClick={() => aoAbrirImagem(imagem)} aria-label="Ver imagem ampliada">
            <img src={imagem} alt={m.body ? `Imagem: ${m.body}` : 'Imagem enviada na conversa'} loading="lazy" decoding="async" />
          </button>
        )}
        {m.body && <p>{m.body}</p>}
        {m.offer && <BotaoContato chave={m.offer} aoAbrir={aoAbrirContato} />}
        <span className="cv-balao__meta">
          <time dateTime={m.createdAt} title={`${dia(m.createdAt)} ${hora(m.createdAt)}`}>
            {hora(m.createdAt)}
          </time>
          {minha && <Situacao m={m} />}
        </span>
        <BotaoCopiar texto={m.body} />
      </div>
    </li>
  );
}

const NOMES_CONTATO = { MARIANA: 'a Mariana', JOAO_PEDRO: 'o João Pedro', GIOVANA: 'a Giovana', DAVI: 'o Davi', EQUIPE: 'a equipe' };
// V7: "Conversar com o João Pedro" — abre a conversa individual (em /mensagens ou já na página).
function BotaoContato({ chave, aoAbrir }) {
  const rotulo = `Conversar com ${NOMES_CONTATO[chave] ?? 'outro contato'}`;
  if (aoAbrir)
    return (
      <button type="button" className="cv-oferta" onClick={() => aoAbrir(chave)}>
        <MessagesSquare size={15} aria-hidden="true" /> {rotulo}
      </button>
    );
  return (
    <Link className="cv-oferta" to={`/mensagens?contato=${chave}`}>
      <MessagesSquare size={15} aria-hidden="true" /> {rotulo}
    </Link>
  );
}

function Digitando({ d, assistente }) {
  const texto = textoDigitando(d, assistente);
  if (!texto) return null;
  const perfil = d.who === 'AGENT' ? d.agent : assistente;
  return (
    <li className={`cv-msg cv-msg--${d.who === 'AGENT' ? 'equipe' : 'bot'} cv-msg--primeira cv-digitando`} aria-live="polite">
      <Avatar perfil={perfil} tamanho={32} />
      <div className="cv-balao">
        <span className="cv-pontos" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="cv-digitando__texto">{texto}…</span>
      </div>
    </li>
  );
}

function Ampliada({ url, aoFechar }) {
  const fechar = useRef(null);
  useEffect(() => {
    if (!url) return undefined;
    fechar.current?.focus();
    const onKey = (e) => e.key === 'Escape' && aoFechar();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [url, aoFechar]);
  if (!url) return null;
  return (
    <div className="cv-ampliada" role="dialog" aria-modal="true" aria-label="Imagem ampliada" onClick={aoFechar}>
      <img src={url} alt="Imagem da conversa ampliada" onClick={(e) => e.stopPropagation()} />
      <button ref={fechar} type="button" className="cv-ampliada__fechar" onClick={aoFechar} aria-label="Fechar imagem">
        <X size={22} />
      </button>
    </div>
  );
}

const ARTIGO = { MARIANA: 'a', GIOVANA: 'a', JOAO_PEDRO: 'o', DAVI: 'o' };
function BoasVindas({ perfil, assistente, contato = null }) {
  if (perfil?.kind === 'TEAM') {
    return (
      <div className="cv-boasvindas">
        <Avatar perfil={perfil} tamanho={40} />
        <div className="cv-balao">
          <span className="cv-balao__autor">
            {perfil.name}
            <Selo perfil={perfil} compacto />
          </span>
          <p>Aqui você fala direto com uma pessoa da equipe. {perfil.message || 'Escreva sua mensagem: quem estiver disponível responde por aqui.'}</p>
        </div>
      </div>
    );
  }
  if (contato && contato !== 'MARIANA') {
    return (
      <div className="cv-boasvindas">
        <Avatar perfil={perfil} tamanho={40} status={tomAssistente(perfil)} />
        <div className="cv-balao">
          <span className="cv-balao__autor">
            {perfil?.name ?? assistente}
            <Selo perfil={perfil ?? { kind: 'ASSISTANT' }} compacto />
          </span>
          <p>
            Olá! Eu sou {ARTIGO[contato] ?? 'o'} <strong>{perfil?.name ?? assistente}</strong>, {(perfil?.headline ?? 'assistente virtual').toLowerCase()} da Alex Sousa Tech. Escreva sua mensagem que eu respondo agora.
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="cv-boasvindas">
      <Avatar perfil={perfil} tamanho={40} status={tomAssistente(perfil)} />
      <div className="cv-balao">
        <span className="cv-balao__autor">
          {perfil?.name ?? assistente}
          <Selo perfil={perfil ?? { kind: 'ASSISTANT' }} compacto />
        </span>
        <p>
          Olá! Eu sou a <strong>{perfil?.name ?? assistente}</strong>, assistente virtual da Alex Sousa Tech. Escreva sua dúvida que eu respondo agora, a qualquer hora.
        </p>
      </div>
    </div>
  );
}


function Inicio({ canal, assistente, perfil, aoIniciar, cliente, contaApi, mensagemInicial = '', contato = null }) {
  const [v, setV] = useState({ mensagem: String(mensagemInicial || '').slice(0, 2000), nome: '', email: '', whatsapp: '', consentimento: false });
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
        aoIniciar(await contaApi.iniciarConversaCliente({ message: v.mensagem.trim(), channel: canal, originUrl: origem, clientNonce: novoNonce(), ...(contato && { contact: contato }) }));
        return;
      }
      const r = await iniciarConversa({
        message: v.mensagem.trim(),
        name: v.nome.trim() || null,
        email: v.email.trim() || null,
        phone: zap || null,
        consent: true,
        channel: canal,
        ...(contato && { contact: contato }),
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
      <BoasVindas perfil={perfil} assistente={assistente} contato={contato} />
      <div className="campo">
        <label htmlFor="chat-mensagem">Sua mensagem *</label>
        <textarea id="chat-mensagem" rows={3} maxLength={2000} value={v.mensagem} onChange={(e) => set('mensagem', e.target.value)} aria-invalid={Boolean(erros.mensagem || erros.message)} placeholder="Ex.: Vocês fazem cardápio digital?" />
        {(erros.mensagem || erros.message) && <p className="campo__erro">{erros.mensagem || erros.message}</p>}
        <p className="chat-inicio__aviso">Não envie senhas, dados de cartão ou documentos pelo chat.</p>
      </div>
      {cliente ? (
        <p className="chat-inicio__conta">
          Conectado como <strong>{cliente.name}</strong>: a conversa fica no histórico da sua <Link to="/conta/mensagens">Área do Cliente</Link>.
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


// V7: "contato" = conversa individual escolhida em /mensagens (null = atendimento geral). "perfilContato" vem da
// lista de contatos; "aoAbrirContato" abre a conversa com outro contato (botão das ofertas).
export default function ChatSuporte({ canal = 'SUPPORT_PAGE', assistente: assistenteNome = 'Mariana', humano: humanoInicial = null, visivel = true, aoNovaMensagem = null, mensagemInicial = '', contato = null, perfilContato = null, aoAbrirContato = null }) {
  const chave = contato || GERAL;
  const direto = Boolean(contato);
  const assistente = perfilContato?.name ?? assistenteNome;
  const [token, setToken] = useState(() => tokenSalvo(chave));
  const [conversa, setConversa] = useState(null);
  const [mensagens, setMensagens] = useState([]);
  const [carregando, setCarregando] = useState(Boolean(token));
  // V7: assunto vindo de um link (ex.: dúvida sobre um orçamento) já aparece escrito na conversa aberta.
  const [texto, setTexto] = useState(() => String(mensagemInicial || '').slice(0, 2000));
  const [erro, setErro] = useState('');
  const [conexao, setConexao] = useState('conectando'); // conectando | live | reconectando | offline
  const [pedindo, setPedindo] = useState(false);
  const [humano, setHumano] = useState(humanoInicial);
  const [perfil, setPerfil] = useState(perfilContato); // perfil atual de quem atende (Mariana ou o contato escolhido)
  const [digitando, setDigitando] = useState(null); // { who, state, agent, at } vindo do servidor
  const [respondendo, setRespondendo] = useState(false); // a mensagem do cliente está sendo respondida
  const [imagem, setImagem] = useState(null); // { arquivo, previa }
  const [ampliada, setAmpliada] = useState(null);
  const [confirmaEncerrar, setConfirmaEncerrar] = useState(false);
  const [paginaVisivel, setPaginaVisivel] = useState(() => typeof document === 'undefined' || document.visibilityState === 'visible');
  const { cliente, api: contaApi, carregando: identificando } = useClienteSite();
  const vinculando = useRef(false);
  const lista = useRef(null);
  const ultima = useRef(null);
  const campo = useRef(null);
  const arquivoRef = useRef(null);
  const avisoDigitacao = useRef({ at: 0, timer: null });
  const visto = visivel && paginaVisivel;
  const vistoRef = useRef(visto);
  vistoRef.current = visto;
  const avisoRef = useRef(aoNovaMensagem);
  avisoRef.current = aoNovaMensagem;

  useEffect(() => {
    if (humanoInicial) setHumano(humanoInicial);
  }, [humanoInicial]);
  useEffect(() => {
    const onVis = () => setPaginaVisivel(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const juntar = useCallback((novas) => {
    setMensagens((atual) => {
      const mapa = new Map(atual.filter((m) => m.status !== 'enviando' || !novas.some((n) => n.author === 'VISITOR' && ((n.clientNonce && n.clientNonce === m.clientNonce) || n.body === m.body))).map((m) => [m.id, m]));
      for (const n of novas) mapa.set(n.id, { ...mapa.get(n.id), ...n });
      const tudo = [...mapa.values()].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      const fim = tudo.filter((m) => m.status !== 'enviando' && m.status !== 'erro').at(-1);
      if (fim) ultima.current = fim.createdAt;
      return tudo;
    });
  }, []);

  // Ler a conversa. Com o chat à vista, o servidor marca como lidas as mensagens da equipe e da Mariana.
  const carregar = useCallback(
    async (completo = false) => {
      if (!token) return;
      try {
        const r = await lerConversa(token, completo ? null : ultima.current);
        setConversa(r.conversation);
        const p = perfilDe(r.conversation);
        if (p) setPerfil(p);
        if (r.human) setHumano(r.human);
        if (completo) {
          ultima.current = null;
          setMensagens((ms) => ms.filter((m) => m.status === 'enviando' || m.status === 'erro'));
        }
        juntar(r.messages);
        setErro('');
      } catch (err) {
        if (err.status === 404 || err.status === 401) {
          salvarToken(null, chave);
          setToken(null);
          setConversa(null);
          setMensagens([]);
        } else if (err.status !== 429) setErro(err.message);
      } finally {
        setCarregando(false);
      }
    },
    [token, juntar],
  );
  const carregarRef = useRef(carregar);
  carregarRef.current = carregar;

  useEffect(() => {
    carregar(true);
  }, [carregar]);

  // Antes da primeira mensagem: foto e status atuais da Mariana para a tela de boas-vindas.
  useEffect(() => {
    if (token || perfil || (direto && contato !== 'MARIANA')) return undefined;
    let ok = true;
    infoSuporte()
      .then((i) => ok && i?.assistant?.profile && setPerfil(i.assistant.profile))
      .catch(() => {});
    return () => {
      ok = false;
    };
  }, [token, perfil]);

  // Voltou a ficar à vista (janela aberta / aba ativa): lê o que chegou (e marca como lido).
  useEffect(() => {
    if (visto && token) carregarRef.current();
  }, [visto, token]);

  // Tempo real com reconexão automática (2 s, 5 s, 10 s, depois a cada 30 s) e plano B (consulta a cada 6 s).
  useEffect(() => {
    if (!token) return undefined;
    let fechar = () => {};
    let timer = null;
    let poll = null;
    let tentativas = 0;
    let caiu = false;
    let ativo = true;
    let entrega = null;
    const confirmar = () => {
      clearTimeout(entrega);
      entrega = setTimeout(() => confirmarEntrega(token).catch(() => {}), 300);
    };
    const aoEvento = (nome, d) => {
      if (nome === 'ready') {
        // V4.1 Fase 7: depois de uma queda, relê a conversa inteira (pega também o que a equipe excluiu enquanto estava fora).
        const voltou = caiu;
        caiu = false;
        tentativas = 0;
        clearInterval(poll);
        poll = null;
        setConexao('live');
        carregarRef.current(voltou);
      } else if (nome === 'message-deleted' && typeof d.messageId === 'string') {
        // V4.1 Fase 7: a equipe excluiu a mensagem; ela some desta tela na hora.
        setMensagens((ms) => ms.filter((m) => m.id !== d.messageId));
      } else if (nome === 'conversation-deleted') {
        // A conversa foi excluída: a leitura completa recebe "não encontrada" e o chat volta ao início.
        carregarRef.current(true);
      } else if (nome === 'message' && d.message) {
        const m = d.message;
        juntar([m]);
        if (m.author !== 'VISITOR') {
          setDigitando((t) => (t && (t.who === m.author || (t.who === 'BOT' && m.author === 'BOT')) ? null : t));
          if (m.author !== 'SYSTEM') {
            confirmar(); // entregue: esta tela recebeu
            if (vistoRef.current) setTimeout(() => carregarRef.current(), 500); // lida: está à vista
            else avisoRef.current?.(m);
          }
        }
      } else if (nome === 'status') carregarRef.current();
      else if (nome === 'read') setMensagens((ms) => ms.map((m) => (m.author === 'VISITOR' && (m.status === 'sent' || m.status === 'delivered') ? { ...m, status: 'read' } : m)));
      else if (nome === 'delivered') setMensagens((ms) => ms.map((m) => (m.author === 'VISITOR' && m.status === 'sent' ? { ...m, status: 'delivered' } : m)));
      else if (nome === 'typing') setDigitando(d.state === 'idle' ? (t) => (t?.who === d.who ? null : t) : { who: d.who, state: d.state, agent: d.agent ?? null, assistant: d.assistant ?? null, at: Date.now() });
      else if (nome === 'profile' && d.assistant) {
        if (!direto || contato === 'MARIANA') setPerfil(d.assistant);
        // C4: avisa o resto da página (cartão da assistente em /suporte) que o perfil mudou.
        window.dispatchEvent(new CustomEvent('ast:perfil-assistente', { detail: d.assistant }));
      }
      else if (nome === 'agents') carregarRef.current(true);
    };
    const conectar = () => {
      if (!ativo) return;
      fechar = ouvirConversa(token, {
        aoEvento,
        aoFalhar: () => {
          if (!ativo) return;
          caiu = true;
          setConexao(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'reconectando');
          setDigitando(null);
          if (!poll) poll = setInterval(() => carregarRef.current(), 6000);
          clearTimeout(timer);
          timer = setTimeout(conectar, [2000, 5000, 10000, 30000][Math.min(tentativas, 3)]);
          tentativas += 1;
        },
      });
    };
    const voltouInternet = () => {
      caiu = true;
      clearTimeout(timer);
      fechar();
      setConexao('reconectando');
      conectar();
    };
    const caiuInternet = () => setConexao('offline');
    window.addEventListener('online', voltouInternet);
    window.addEventListener('offline', caiuInternet);
    conectar();
    return () => {
      ativo = false;
      fechar();
      clearInterval(poll);
      clearTimeout(timer);
      clearTimeout(entrega);
      window.removeEventListener('online', voltouInternet);
      window.removeEventListener('offline', caiuInternet);
    };
  }, [token, juntar]);

  // O indicador nunca fica travado: some se o servidor parar de confirmar.
  useEffect(() => {
    if (!digitando) return undefined;
    const limite = digitando.who === 'AGENT' || digitando.state === 'typing' ? 7000 : 25000;
    const t = setTimeout(() => setDigitando((d) => (d === digitando ? null : d)), limite);
    return () => clearTimeout(t);
  }, [digitando]);

  // Cliente logado com uma conversa começada antes do login: passa para o histórico da conta.
  useEffect(() => {
    if (!cliente || !contaApi || !token || !conversa || conversa.identified || vinculando.current) return;
    vinculando.current = true;
    contaApi
      .vincularConversa(token)
      .then(() => carregar())
      .catch(() => {});
  }, [cliente, contaApi, token, conversa, carregar]);

  // Rola até a última mensagem (e até o indicador de digitação).
  const total = mensagens.length;
  const temDigitando = Boolean(digitando || respondendo);
  useEffect(() => {
    const el = lista.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: total > 1 ? 'smooth' : 'auto' });
  }, [total, temDigitando]);

  // Campo de texto cresce com o conteúdo (até ~6 linhas).
  useEffect(() => {
    const el = campo.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`;
  }, [texto]);

  // Só avisa "digitando" quando há alguém da equipe acompanhando (fila ou atendimento humano).
  const avisaDigitacao = conversa?.status === 'HUMAN' || conversa?.status === 'QUEUED';
  function aoDigitar(valor) {
    setTexto(valor);
    if (!avisaDigitacao || !token) return;
    const a = avisoDigitacao.current;
    const agora = Date.now();
    if (valor.trim() && agora - a.at > 3000) {
      a.at = agora;
      avisarDigitando(token, 'typing').catch(() => {});
    }
    clearTimeout(a.timer);
    a.timer = setTimeout(() => {
      if (a.at) avisarDigitando(token, 'idle').catch(() => {});
      a.at = 0;
    }, 4000);
  }
  function pararDigitacao() {
    const a = avisoDigitacao.current;
    clearTimeout(a.timer);
    if (a.at && token) avisarDigitando(token, 'idle').catch(() => {});
    a.at = 0;
  }

  function iniciou(r) {
    salvarToken(r.token, chave);
    ultima.current = null;
    setMensagens([]);
    juntar(r.messages);
    setConversa(r.conversation);
    const p = perfilDe(r.conversation);
    if (p) setPerfil(p);
    setToken(r.token);
  }

  function escolherImagem(e) {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    if (!TIPOS_IMAGEM.includes(arquivo.type)) return setErro('Envie uma imagem JPG, PNG ou WebP.');
    if (arquivo.size > MAX_IMAGEM) return setErro('Imagem grande demais (máximo de 5 MB).');
    setErro('');
    setImagem((atual) => {
      if (atual?.previa) URL.revokeObjectURL(atual.previa);
      return { arquivo, previa: URL.createObjectURL(arquivo) };
    });
    campo.current?.focus();
  }
  function tirarImagem() {
    setImagem((atual) => {
      if (atual?.previa) URL.revokeObjectURL(atual.previa);
      return null;
    });
  }

  async function enviar(e, sugestao) {
    e?.preventDefault();
    const body = (sugestao ?? texto).trim();
    const anexo = sugestao ? null : imagem;
    if ((!body && !anexo) || !token) return;
    pararDigitacao();
    const nonce = novoNonce();
    const temp = { id: `tmp-${nonce}`, clientNonce: nonce, author: 'VISITOR', body, createdAt: new Date().toISOString(), status: 'enviando', ...(anexo && { previa: anexo.previa }) };
    setMensagens((ms) => [...ms, temp]);
    if (!sugestao) setTexto('');
    if (anexo) setImagem(null);
    // A Mariana responde na hora quando está atendendo: "pensando" enquanto a resposta não chega.
    const mariana = conversa?.status === 'BOT' && perfil?.status !== 'UNAVAILABLE' && perfil?.status !== 'PAUSED';
    if (mariana) setRespondendo(true);
    try {
      const r = anexo ? await enviarImagem(token, anexo.arquivo, { legenda: body, clientNonce: nonce }) : await enviarMensagem(token, body, nonce);
      setMensagens((ms) => ms.filter((m) => m.id !== temp.id));
      juntar([{ ...r.message, clientNonce: nonce }, ...(r.replies || [])]);
      setConversa(r.conversation);
      const p = perfilDe(r.conversation);
      if (p) setPerfil(p);
      if (r.replies?.length && vistoRef.current) setTimeout(() => carregarRef.current(), 600); // lida
      if (anexo) URL.revokeObjectURL(anexo.previa);
    } catch (err) {
      setMensagens((ms) => ms.map((m) => (m.id === temp.id ? { ...m, status: 'erro' } : m)));
      setErro(err.message);
    } finally {
      setRespondendo(false);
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

  async function encerrar() {
    setConfirmaEncerrar(false);
    try {
      const r = await encerrarConversa(token);
      setConversa(r.conversation);
      juntar(r.messages);
    } catch (err) {
      setErro(err.message);
    }
  }

  function novaConversa() {
    salvarToken(null, chave);
    setToken(null);
    setConversa(null);
    setMensagens([]);
    setDigitando(null);
  }

  // Itens da lista: separador de data + mensagens agrupadas por quem fala (até 5 min entre elas).
  const atendenteAtual = conversa?.attendantProfile ?? null;
  const itens = useMemo(() => {
    const out = [];
    let anterior = null;
    for (const m of mensagens) {
      const d = dia(m.createdAt);
      if (!anterior || dia(anterior.createdAt) !== d) out.push({ tipo: 'dia', id: `dia-${d}`, rotulo: rotuloDia(m.createdAt) });
      const quem = chaveDeQuem(m);
      const quemAntes = anterior ? chaveDeQuem(anterior) : null;
      const primeira = !anterior || quem !== quemAntes || new Date(m.createdAt) - new Date(anterior.createdAt) > 5 * 60000 || dia(anterior.createdAt) !== d;
      out.push({ tipo: 'msg', id: m.id, m, primeira });
      anterior = m;
    }
    return out;
  }, [mensagens]);

  const fechada = conversa?.status === 'CLOSED';
  const naFila = conversa?.status === 'QUEUED';
  const comPessoa = conversa?.status === 'HUMAN' && atendenteAtual;
  // Quem está com a conversa agora: pessoa da equipe, ou o assistente que respondeu por último.
  const ultimaDoRobo = [...mensagens].reverse().find((m) => m.author === 'BOT');
  const especialista = conversa?.status === 'BOT' && ultimaDoRobo && deOutroAssistente(ultimaDoRobo) ? ultimaDoRobo.sender : null;
  const quemAtende = comPessoa ? atendenteAtual : (especialista ?? perfil ?? { kind: 'ASSISTANT', name: assistente });
  const equipeAgora = humano?.status === 'ONLINE';
  const indicador = digitando ?? (respondendo ? { who: 'BOT', state: 'thinking' } : null);
  const textoIndicador = textoDigitando(indicador, perfil ?? { name: assistente });
  const perfilDigitando = perfilDoAssistente(indicador?.assistant, mensagens) ?? perfil ?? { kind: 'ASSISTANT', name: assistente };

  const cabecalho = (
    <Cabecalho
      perfil={quemAtende}
      linha={
        textoIndicador && (indicador.who === 'BOT' ? !comPessoa : comPessoa)
          ? `${textoIndicador}…`
          : comPessoa
            ? `${atendenteAtual.role} · Alex Sousa Tech`
            : !conversa
              ? `Assistente virtual · ${perfil?.statusLabel ?? 'Online'}`
              : especialista
                ? (especialista.headline ?? 'Assistente virtual') // Central 24h: "Com a assistente virtual" não serve para o João Pedro
                : `${SITUACAO[conversa.status]}${naFila && conversa.queuePosition ? ` · ${conversa.queuePosition}º na fila` : ''}`
      }
      protocolo={conversa?.protocol}
      conexao={token ? conexao : null}
      humano={humano}
      status={comPessoa ? 'on' : tomAssistente(perfil)}
    />
  );

  if (!token) {
    return (
      <div className="chat cv">
        {cabecalho}
        {identificando ? (
          <div className="chat-carregando chat-carregando--robo" role="status">
            <Robo tamanho={72} humor="carregando" />
            <span>
              <Loader2 size={16} className="girando" aria-hidden="true" /> Preparando o chat…
            </span>
          </div>
        ) : (
          <Inicio canal={canal} assistente={assistente} perfil={perfil} aoIniciar={iniciou} cliente={cliente} contaApi={contaApi} mensagemInicial={mensagemInicial} contato={contato} />
        )}
      </div>
    );
  }
  if (carregando) {
    return (
      <div className="chat cv">
        {cabecalho}
        <div className="chat-carregando chat-carregando--robo" role="status">
          <Robo tamanho={72} humor="carregando" />
          <span>
            <Loader2 size={16} className="girando" aria-hidden="true" /> Abrindo sua conversa…
          </span>
        </div>
      </div>
    );
  }

  const ultimaMsg = mensagens.at(-1);
  const sugestoes = ultimaMsg?.author === 'BOT' && !fechada && !indicador ? ultimaMsg.quickReplies : null;
  return (
    <div className="chat cv">
      {cabecalho}
      {naFila && humano && !equipeAgora && humano.message && (
        <p className="chat-faixa" role="status">
          <Clock size={14} aria-hidden="true" /> {humano.status === 'OUT_OF_HOURS' && humano.nextOpeningLabel ? `Equipe fora do horário: volta ${humano.nextOpeningLabel}. ` : 'Equipe indisponível agora. '}
          {contato === 'EQUIPE' ? 'Sua mensagem fica registrada e a equipe responde aqui assim que voltar.' : 'Sua mensagem fica registrada e a assistente continua ajudando.'}
        </p>
      )}
      <ol className="cv-lista" ref={lista} aria-label="Mensagens da conversa" aria-live="polite" aria-relevant="additions">
        {itens.map((it) =>
          it.tipo === 'dia' ? (
            <li key={it.id} className="cv-dia" aria-label={`Mensagens de ${it.rotulo}`}>
              <span>{it.rotulo}</span>
            </li>
          ) : (
            <Mensagem
              key={it.id}
              m={it.m}
              primeira={it.primeira}
              // A Mariana aparece sempre com o perfil atual (foto nova vale para as mensagens antigas também);
              // João Pedro, Giovana etc. com o perfil de quem escreveu.
              perfil={it.m.author === 'BOT' && !deOutroAssistente(it.m) ? (perfil ?? it.m.sender) : it.m.sender}
              atendente={atendenteAtual}
              aoAbrirImagem={setAmpliada}
              aoAbrirContato={aoAbrirContato}
            />
          ),
        )}
        {indicador && <Digitando d={indicador} assistente={perfilDigitando} />}
      </ol>
      {sugestoes?.length > 0 && (
        <div className="chat-sugestoes" role="group" aria-label="Sugestões de resposta">
          {sugestoes.map((q) => (
            <button key={q} type="button" className="chat-sugestao" onClick={() => enviar(null, q)}>
              {q}
            </button>
          ))}
        </div>
      )}
      {conversa && !conversa.hasContact && naFila && <Contato token={token} aoSalvar={() => carregar()} />}
      <Aviso>{erro}</Aviso>
      {imagem && (
        <div className="cv-anexo">
          <img src={imagem.previa} alt="" />
          <span>
            {imagem.arquivo.name}
            <small>Escreva uma legenda (opcional) e envie.</small>
          </span>
          <button type="button" onClick={tirarImagem} aria-label="Remover imagem">
            <X size={16} />
          </button>
        </div>
      )}
      <form className="cv-envio" onSubmit={enviar}>
        <input ref={arquivoRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={escolherImagem} />
        <button type="button" className="cv-envio__anexar" onClick={() => arquivoRef.current?.click()} aria-label="Enviar imagem" title="Enviar imagem (JPG, PNG ou WebP, até 5 MB)">
          <ImagePlus size={20} aria-hidden="true" />
        </button>
        <label htmlFor="chat-texto" className="sr-only">
          Escreva sua mensagem
        </label>
        <textarea
          ref={campo}
          id="chat-texto"
          rows={1}
          maxLength={2000}
          value={texto}
          placeholder={fechada ? 'Conversa encerrada. Escreva para reabrir.' : imagem ? 'Legenda (opcional)' : 'Escreva sua mensagem'}
          onChange={(e) => aoDigitar(e.target.value)}
          onBlur={pararDigitacao}
          onKeyDown={(e) => {
            // Enter envia; Shift + Enter quebra a linha.
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) enviar(e);
          }}
        />
        <button type="submit" className="cv-envio__botao" disabled={!texto.trim() && !imagem} aria-label="Enviar">
          <Send size={18} aria-hidden="true" />
        </button>
      </form>
      <div className="cv-acoes">
        {conversa?.status === 'BOT' && (
          <button type="button" className="cv-acao" onClick={atendente} disabled={pedindo}>
            <Headset size={15} aria-hidden="true" /> {humano && !equipeAgora ? 'Deixar recado para a equipe' : 'Falar com uma pessoa'}
          </button>
        )}
        {!fechada &&
          (confirmaEncerrar ? (
            <span className="cv-confirma" role="group" aria-label="Confirmar encerramento">
              Encerrar a conversa?
              <button type="button" className="cv-acao cv-acao--perigo" onClick={encerrar}>
                Encerrar
              </button>
              <button type="button" className="cv-acao" onClick={() => setConfirmaEncerrar(false)}>
                Cancelar
              </button>
            </span>
          ) : (
            <button type="button" className="cv-acao" onClick={() => setConfirmaEncerrar(true)}>
              <XCircle size={15} aria-hidden="true" /> Encerrar conversa
            </button>
          ))}
        <button type="button" className="cv-acao" onClick={novaConversa}>
          <MessageSquarePlus size={15} aria-hidden="true" /> Nova conversa
        </button>
      </div>
      <Ampliada url={ampliada} aoFechar={() => setAmpliada(null)} />
    </div>
  );
}

const TOM = { ONLINE: 'on', OFFLINE: 'off', OUT_OF_HOURS: 'fora' };
const CONEXAO = {
  conectando: { rotulo: 'Conectando…', icone: Loader2 },
  live: { rotulo: 'Ao vivo', icone: Wifi },
  reconectando: { rotulo: 'Reconectando…', icone: Loader2 },
  offline: { rotulo: 'Sem internet', icone: WifiOff },
};

function Cabecalho({ perfil, linha, protocolo, conexao, humano, status }) {
  const c = conexao ? CONEXAO[conexao] : null;
  const Icone = c?.icone;
  return (
    <header className="cv-topo">
      <Avatar perfil={perfil} tamanho={42} status={status} />
      <div className="cv-topo__id">
        <strong>
          {perfil?.name}
          <Selo perfil={perfil} />
        </strong>
        <span aria-live="polite">{linha}</span>
        {protocolo && <small>Protocolo {protocolo}</small>}
      </div>
      <div className="cv-topo__lado">
        {c && (
          <span className={`cv-conexao cv-conexao--${conexao}`} role="status" title={c.rotulo}>
            <Icone size={13} className={conexao === 'conectando' || conexao === 'reconectando' ? 'girando' : ''} aria-hidden="true" />
            <span>{c.rotulo}</span>
          </span>
        )}
        {humano && (
          <span className={`chat-topo__humano chat-topo__humano--${TOM[humano.status]}`} title={humano.message ?? undefined}>
            {humano.label}
          </span>
        )}
      </div>
    </header>
  );
}
