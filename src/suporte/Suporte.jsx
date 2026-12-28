import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bot, CheckCircle2, ChevronDown, Clock, FileText, Headset, Loader2, Lock, MessageCircle, Send, ShieldCheck, Ticket } from 'lucide-react';
import ClientOnly from '../components/ClientOnly.jsx';
import PaginaTopo from '../components/PaginaTopo.jsx';
import Reveal from '../components/Reveal.jsx';
import { RoboBalao } from '../components/robo/Robo.jsx';
import Aviso from '../components/ui/Aviso.jsx';
import { CAMINHO_PRIVACIDADE } from '../data/legal.js';
import { useSeo } from '../hooks/useSeo.js';
import { abrirChamado, infoSuporte } from '../lib/suporte.js';
import { entidadesTrilha } from '../seo/schema.js';
import ChatSuporte from './ChatSuporte.jsx';
import { Avatar, Selo, tomAssistente } from './Perfil.jsx';
import '../styles/suporte.css';

// Página /suporte — SUPORTE 24 HORAS — ALEX SOUSA TECH (Gestão 3.0.0, Fase 7).
// O conteúdo fixo é pré-renderizado; a conversa, as perguntas frequentes e o status vêm do Gestão no navegador.

const PODE = ['Explicar nossos serviços', 'Orientar sobre orçamentos', 'Informar os planos com preço oficial', 'Ajudar no acesso à Área do Cliente', 'Registrar sua solicitação e chamar a equipe'];
const NAO = ['Inventar preço ou prazo', 'Confirmar pagamento sem o sistema', 'Mostrar dados de outras pessoas', 'Mudar cobranças ou planos', 'Fingir que é uma pessoa'];

const CATEGORIAS = { DUVIDA: 'Dúvida', ORCAMENTO: 'Orçamento', PROJETO: 'Projeto em andamento', ACESSO: 'Acesso ao sistema', PAGAMENTO: 'Pagamento', FINANCEIRO: 'Financeiro', PROBLEMA: 'Problema técnico', OUTRO: 'Outro' };

function Perguntas({ faq, erro }) {
  if (erro) return <Aviso tipo="info">As perguntas frequentes não carregaram agora. A assistente responde as mesmas dúvidas no chat.</Aviso>;
  if (!faq) {
    return (
      <p className="sup-carregando">
        <Loader2 size={18} className="girando" aria-hidden="true" /> Carregando perguntas frequentes…
      </p>
    );
  }
  return (
    <div className="sup-faq">
      {faq.map((f) => (
        <details key={f.id} className="sup-faq__item">
          <summary>
            {f.question}
            <ChevronDown size={18} aria-hidden="true" />
          </summary>
          <p>{f.answer}</p>
        </details>
      ))}
    </div>
  );
}

const VAZIO = { nome: '', email: '', whatsapp: '', categoria: '', assunto: '', descricao: '', consentimento: false, website: '' };

function FormularioChamado() {
  const [v, setV] = useState(VAZIO);
  const [erros, setErros] = useState({});
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [feito, setFeito] = useState(null);
  const set = (k, valor) => setV((s) => ({ ...s, [k]: valor }));

  async function enviar(e) {
    e.preventDefault();
    const er = {};
    if (v.nome.trim().length < 2) er.name = 'Informe seu nome.';
    const zap = v.whatsapp.replace(/\D/g, '');
    if (!v.email.trim() && !zap) er.email = 'Informe um e-mail ou um WhatsApp para a resposta.';
    if (v.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) er.email = 'E-mail inválido.';
    if (zap && (zap.length < 10 || zap.length > 11)) er.phone = 'WhatsApp com DDD.';
    if (!v.categoria) er.category = 'Escolha o assunto.';
    if (v.assunto.trim().length < 2) er.subject = 'Resuma em poucas palavras.';
    if (v.descricao.trim().length < 10) er.description = 'Descreva com pelo menos 10 caracteres.';
    if (!v.consentimento) er.consent = 'Para enviar, aceite o uso dos dados para o atendimento.';
    setErros(er);
    if (Object.keys(er).length) return;
    setEnviando(true);
    setErro('');
    try {
      const r = await abrirChamado({
        name: v.nome.trim(),
        email: v.email.trim() || null,
        phone: zap || null,
        category: v.categoria,
        subject: v.assunto.trim(),
        description: v.descricao.trim(),
        consent: true,
        ...(v.website && { website: v.website }),
      });
      setFeito(r);
      setV(VAZIO);
    } catch (err) {
      setErros(err.campos || {});
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  if (feito) {
    return (
      <div className="sup-chamado__ok" role="status">
        <CheckCircle2 size={28} aria-hidden="true" />
        <h3>Chamado registrado</h3>
        <p>
          Seu protocolo é <strong className="num">{feito.protocol}</strong>. Guarde este número: a equipe responde pelo contato que você informou.
        </p>
        <button type="button" className="btn btn--contorno btn--p" onClick={() => setFeito(null)}>
          Abrir outro chamado
        </button>
      </div>
    );
  }

  const erroDe = (...k) => k.map((x) => erros[x]).find(Boolean);
  const campo = (id, rotulo, chave, props = {}) => (
    <div className={`campo${props.largo ? ' campo--largo' : ''}`}>
      <label htmlFor={`chm-${id}`}>{rotulo}</label>
      <input id={`chm-${id}`} value={v[id]} onChange={(e) => set(id, props.mascara ? props.mascara(e.target.value) : e.target.value)} aria-invalid={Boolean(erroDe(...chave))} {...props.attrs} />
      {erroDe(...chave) && <p className="campo__erro">{erroDe(...chave)}</p>}
    </div>
  );
  return (
    <form className="sup-chamado__form" onSubmit={enviar} noValidate aria-busy={enviando}>
      <div className="form-grade">
        {campo('nome', 'Nome *', ['name'], { attrs: { autoComplete: 'name', maxLength: 120 } })}
        {campo('email', 'E-mail', ['email'], { attrs: { type: 'email', autoComplete: 'email', inputMode: 'email', maxLength: 254 } })}
        {campo('whatsapp', 'WhatsApp', ['phone'], {
          attrs: { type: 'tel', autoComplete: 'tel', inputMode: 'tel', placeholder: '(00) 00000-0000' },
          mascara: (x) => {
            const d = x.replace(/\D/g, '').slice(0, 11);
            return d.length <= 2 ? d : d.length <= 7 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
          },
        })}
        <div className="campo">
          <label htmlFor="chm-categoria">Assunto *</label>
          <select id="chm-categoria" value={v.categoria} onChange={(e) => set('categoria', e.target.value)} aria-invalid={Boolean(erros.category)}>
            <option value="">Escolha</option>
            {Object.entries(CATEGORIAS).map(([k, r]) => (
              <option key={k} value={k}>
                {r}
              </option>
            ))}
          </select>
          {erros.category && <p className="campo__erro">{erros.category}</p>}
        </div>
        {campo('assunto', 'Resumo *', ['subject'], { largo: true, attrs: { maxLength: 160, placeholder: 'Ex.: Não consigo entrar na Área do Cliente' } })}
        <div className="campo campo--largo">
          <label htmlFor="chm-descricao">Descreva a solicitação *</label>
          <textarea id="chm-descricao" rows={5} maxLength={4000} value={v.descricao} onChange={(e) => set('descricao', e.target.value)} aria-invalid={Boolean(erros.description)} />
          {erros.description && <p className="campo__erro">{erros.description}</p>}
        </div>
      </div>
      {/* Armadilha para robôs: invisível para pessoas. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="sup-armadilha" aria-hidden="true" value={v.website} onChange={(e) => set('website', e.target.value)} />
      <label className={`check${erros.consent ? ' check--erro' : ''}`}>
        <input type="checkbox" checked={v.consentimento} onChange={(e) => set('consentimento', e.target.checked)} />
        <span>
          Autorizo a Alex Sousa Tech a usar estes dados só para tratar este chamado. <Link to={CAMINHO_PRIVACIDADE}>Política de Privacidade</Link>
        </span>
      </label>
      {erros.consent && <p className="campo__erro">{erros.consent}</p>}
      <Aviso>{erro}</Aviso>
      <button type="submit" className="btn btn--primario" disabled={enviando}>
        {enviando ? <Loader2 size={18} className="girando" aria-hidden="true" /> : <Send size={18} aria-hidden="true" />}
        {enviando ? 'Enviando…' : 'Enviar chamado'}
      </button>
    </form>
  );
}

function useInfo() {
  const [info, setInfo] = useState(null);
  const [erro, setErro] = useState(false);
  useEffect(() => {
    let ativo = true;
    let carregou = false;
    const carregar = () =>
      infoSuporte()
        .then((i) => {
          if (!ativo) return;
          carregou = true;
          setInfo(i);
          setErro(false);
        })
        // Falha numa atualização não apaga o que já está na tela; só avisa se nunca carregou.
        .catch(() => ativo && !carregou && setErro(true));
    carregar();
    // C4 (Chat 3.0): o cartão da assistente acompanha o painel sem recarregar a página.
    // - Com o chat aberto, a troca de foto, nome ou status chega na hora pelo tempo real da conversa.
    // - Sem chat aberto: confere a cada minuto e quando a pessoa volta para a aba (status humano incluído).
    const aoMudarPerfil = (e) => setInfo((i) => (i ? { ...i, assistant: { ...i.assistant, profile: e.detail, name: e.detail.name ?? i.assistant.name } } : i));
    const aoVoltar = () => document.visibilityState === 'visible' && carregar();
    const id = setInterval(() => document.visibilityState === 'visible' && carregar(), 60000);
    window.addEventListener('ast:perfil-assistente', aoMudarPerfil);
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      ativo = false;
      clearInterval(id);
      window.removeEventListener('ast:perfil-assistente', aoMudarPerfil);
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, []);
  return { info, erro };
}

const TOM_HUMANO = { ONLINE: 'is-on', OFFLINE: 'is-off', OUT_OF_HOURS: 'is-fora' };

function textoHumano(h) {
  if (!h) return 'carregando…';
  if (h.status === 'ONLINE') return 'equipe disponível agora para conversar';
  if (h.status === 'OUT_OF_HOURS') return h.nextOpeningLabel ? `${h.reasonLabel ?? 'fora do expediente'} · volta ${h.nextOpeningLabel}` : (h.reasonLabel ?? 'fora do expediente');
  return h.reasonLabel ?? 'ninguém da equipe disponível agora';
}

const faixa = (d) => {
  if (!d.isOpen) return 'Fechado';
  const pausas = (d.breaks || []).map((b) => `${b.start}–${b.end}`).join(', ');
  return `${d.opensAt} às ${d.closesAt}${pausas ? ` (intervalo ${pausas})` : ''}`;
};
const dataCurta = (iso) => {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
};

function Horarios({ nome, agenda }) {
  const hoje = new Date().getDay();
  return (
    <div className="sup-horarios">
      <h3>
        <Clock size={16} aria-hidden="true" /> Horários
      </h3>
      <p>
        <strong>{nome}:</strong> 24 horas, todos os dias.
      </p>
      {!agenda?.humanEnabled && agenda ? (
        <p>
          <strong>Equipe:</strong> atendimento humano pausado no momento. As mensagens ficam registradas.
        </p>
      ) : agenda?.configured ? (
        <>
          <p>
            <strong>Equipe:</strong>
          </p>
          <ul className="sup-semana">
            {[1, 2, 3, 4, 5, 6, 0].map((w) => {
              const d = agenda.week.find((x) => x.weekday === w);
              if (!d) return null;
              return (
                <li key={w} className={w === hoje ? 'is-hoje' : ''}>
                  <span>{d.label}</span>
                  <span>{faixa(d)}</span>
                </li>
              );
            })}
          </ul>
          {agenda.upcoming.length > 0 && (
            <ul className="sup-datas" aria-label="Próximos feriados e exceções">
              {agenda.upcoming.map((c) => (
                <li key={c.date}>
                  <span className="num">{dataCurta(c.date)}</span> {c.label}: {c.isClosed ? 'sem atendimento humano' : `${c.opensAt} às ${c.closesAt}`}
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <p>
          <strong>Equipe:</strong> responde pela fila de atendimento, conforme a disponibilidade.
        </p>
      )}
    </div>
  );
}

export default function Suporte() {
  // Fase 9: a página de atendimento pode abrir o chat com uma mensagem pronta (?mensagem=…); o visitante revisa e envia.
  const [params] = useSearchParams();
  const mensagemInicial = (params.get('mensagem') || '').slice(0, 500);
  useSeo({
    titulo: 'Suporte 24 horas',
    descricao: 'Suporte 24 horas da Alex Sousa Tech: converse com a Mariana, assistente virtual, tire dúvidas, consulte as perguntas frequentes ou abra um chamado.',
    caminho: '/suporte',
    entidades: entidadesTrilha('Suporte', '/suporte'),
  });
  const { info, erro } = useInfo();
  const nome = info?.assistant?.name ?? 'Mariana';
  const titulo = info?.assistant?.title ?? 'Assistente Virtual de Atendimento';
  const ligada = info ? info.assistant.enabled : true;

  return (
    <>
      <PaginaTopo
        trilha="Suporte"
        rotulo="Atendimento"
        titulo="SUPORTE 24 HORAS —"
        destaque="ALEX SOUSA TECH"
        texto="Tire dúvidas agora com a assistente virtual, a qualquer hora. Quando precisar de uma pessoa, ela encaminha sua conversa para a equipe."
        visual={
          <RoboBalao titulo="Suporte 24 horas" tamanho={116} carregar="eager">
            A Mariana responde agora. Se precisar, ela chama uma pessoa da equipe.
          </RoboBalao>
        }
      >
        <a href="#conversa" className="btn btn--primario">
          <MessageCircle size={18} aria-hidden="true" /> Iniciar conversa
        </a>
        <a href="#chamado" className="btn btn--contorno">
          <Ticket size={18} aria-hidden="true" /> Abrir chamado
        </a>
      </PaginaTopo>

      <section className="secao secao--colada sup-grade" aria-label="Conversa com a assistente">
        <Reveal as="aside" className="sup-mariana">
          <div className="sup-mariana__id">
            {/* Chat 3.0: foto oficial da Mariana (ou o avatar padrão) e o selo de assistente oficial. */}
            {info?.assistant?.profile ? (
              <Avatar perfil={info.assistant.profile} tamanho={56} status={tomAssistente(info.assistant.profile)} />
            ) : (
              <span className="sup-mariana__avatar" aria-hidden="true">
                <Bot size={28} />
              </span>
            )}
            <div>
              <h2>{nome}</h2>
              <p>{titulo}</p>
              {info?.assistant?.profile && <Selo perfil={info.assistant.profile} />}
            </div>
          </div>
          <ul className="sup-status" aria-label="Status do atendimento">
            <li className={ligada ? 'is-on' : 'is-off'}>
              <span className="sup-status__ponto" aria-hidden="true" />
              <span>
                <strong>Assistente virtual</strong>{' '}
                {ligada ? 'online 24 horas, todos os dias' : info?.assistant?.profile?.status === 'PAUSED' ? 'pausada no momento' : 'indisponível no momento'}
              </span>
            </li>
            <li className={TOM_HUMANO[info?.human?.status] ?? 'is-off'} aria-live="polite">
              <span className="sup-status__ponto" aria-hidden="true" />
              <span>
                <strong>{info?.human?.label ?? 'Atendimento humano'}</strong> {textoHumano(info?.human)}
              </span>
            </li>
          </ul>
          <Horarios nome={nome} agenda={info?.schedule} />
          <div className="sup-regras">
            <div>
              <h3>Ela pode</h3>
              <ul>
                {PODE.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3>Ela não vai</h3>
              <ul className="sup-regras__nao">
                {NAO.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
        <div id="conversa" className="sup-chat">
          <ClientOnly
            fallback={
              <div className="chat">
                <p className="chat-carregando">
                  <Loader2 size={18} className="girando" aria-hidden="true" /> Preparando o chat…
                </p>
              </div>
            }
          >
            <ChatSuporte canal="SUPPORT_PAGE" assistente={nome} humano={info?.human ?? null} mensagemInicial={mensagemInicial} />
          </ClientOnly>
          <p className="sup-chat__nota">
            <Lock size={14} aria-hidden="true" /> A conversa fica salva só neste navegador e recebe um protocolo. Respostas automáticas são identificadas como da assistente virtual.
          </p>
        </div>
      </section>

      <section className="secao" aria-labelledby="faq-titulo">
        <div className="secao-topo">
          <span className="rotulo">Perguntas frequentes</span>
          <h2 id="faq-titulo">Dúvidas comuns</h2>
          <p className="secao-topo__texto">Respostas oficiais da Alex Sousa Tech, as mesmas que a assistente usa.</p>
        </div>
        <ClientOnly>
          <Perguntas faq={info?.faq} erro={erro} />
        </ClientOnly>
      </section>

      <section className="secao sup-chamado" id="chamado" aria-labelledby="chamado-titulo">
        <div className="secao-topo">
          <span className="rotulo">Chamado</span>
          <h2 id="chamado-titulo">Abrir um chamado</h2>
          <p className="secao-topo__texto">Para problemas ou pedidos que precisam da equipe. Você recebe um protocolo e a resposta vem pelo contato informado.</p>
        </div>
        <div className="sup-chamado__grade">
          <FormularioChamado />
          <aside className="sup-chamado__info">
            <p>
              <FileText size={18} aria-hidden="true" /> <strong>Protocolo:</strong> cada conversa recebe um número <span className="num">ATD-</span> e cada chamado um número{' '}
              <span className="num">CHM-</span>. Informe o número se falar com a equipe por outro canal.
            </p>
            <p>
              <Headset size={18} aria-hidden="true" /> <strong>Já é cliente?</strong> Na <Link to="/conta">Área do Cliente</Link> você acompanha cobranças e assinaturas. O histórico de solicitações também vai aparecer lá.
            </p>
            <p>
              <ShieldCheck size={18} aria-hidden="true" /> Não envie senhas, números de cartão ou documentos por aqui.
            </p>
          </aside>
        </div>
      </section>
    </>
  );
}
