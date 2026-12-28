import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck2,
  CalendarDays,
  CalendarX2,
  CheckCircle2,
  Circle,
  CircleDot,
  ClipboardList,
  Headset,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  MessagesSquare,
  Phone,
  Search,
  Send,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import ClientOnly from '../components/ClientOnly.jsx';
import PaginaTopo from '../components/PaginaTopo.jsx';
import Reveal from '../components/Reveal.jsx';
import Turnstile, { precisaTurnstile } from '../components/Turnstile.jsx';
import Aviso from '../components/ui/Aviso.jsx';
import { mascaraZap } from '../components/QuoteForm.jsx';
import { CONTATO, linkWhatsapp } from '../data/empresa.js';
import { CAMINHO_PRIVACIDADE } from '../data/legal.js';
import { useSeo } from '../hooks/useSeo.js';
import { agendarReuniao, cancelarReuniaoPublica, consultarProtocolo, equipeAtendimento, horariosLivres } from '../lib/suporte.js';
import { entidadesTrilha } from '../seo/schema.js';
import { Avatar } from '../suporte/Perfil.jsx';
import { RoboBalao } from '../components/robo/Robo.jsx';
import '../styles/conversa.css';
import '../styles/atendimento.css';

// =============================================================================
// Central 24h — Fase 9: área pública de atendimento. Tudo sem cadastro:
// conversar com a Mariana, agendar, pedir orçamento, consultar o andamento pelo protocolo,
// WhatsApp e falar com uma pessoa. A consulta exige o protocolo E o contato usado no atendimento.
// =============================================================================

const MSG_HUMANO = 'Olá! Gostaria de falar com uma pessoa da equipe.';

const ACOES = [
  { icone: MessagesSquare, titulo: 'Conversar com a Mariana', texto: 'Tire dúvidas agora, a qualquer hora. A conversa recebe um protocolo.', para: '/suporte', rotulo: 'Iniciar atendimento' },
  { icone: CalendarDays, titulo: 'Agendar uma reunião', texto: 'Escolha um horário livre na agenda e receba a confirmação.', ancora: '#agendar', rotulo: 'Ver horários' },
  { icone: ClipboardList, titulo: 'Pedir um orçamento', texto: 'Conte o que você precisa. A Giovana organiza o pedido para a proposta.', para: '/orcamento', rotulo: 'Pedir orçamento' },
  { icone: Search, titulo: 'Consultar andamento', texto: 'Acompanhe sua conversa, pedido, reunião ou chamado pelo protocolo.', ancora: '#consultar', rotulo: 'Consultar protocolo' },
  { icone: MessageCircle, titulo: 'WhatsApp', texto: `Fale direto pelo WhatsApp ${CONTATO.whatsappRotulo}.`, href: linkWhatsapp(), rotulo: 'Abrir WhatsApp', verde: true },
  { icone: Headset, titulo: 'Falar com uma pessoa', texto: 'Peça atendimento humano no chat. Fora do horário, a equipe responde assim que possível.', para: `/suporte?mensagem=${encodeURIComponent(MSG_HUMANO)}`, rotulo: 'Pedir atendimento humano' },
];

export default function Atendimento() {
  useSeo({
    titulo: 'Atendimento',
    descricao: 'Central de atendimento da Alex Sousa Tech: converse com a assistente virtual, agende uma reunião, peça um orçamento e acompanhe sua solicitação pelo protocolo, sem cadastro.',
    caminho: '/atendimento',
    entidades: entidadesTrilha('Atendimento', '/atendimento'),
  });
  return (
    <>
      <PaginaTopo
        trilha="Atendimento"
        rotulo="Central de atendimento 24h"
        titulo="Como podemos"
        destaque="ajudar?"
        texto="Converse com a nossa equipe virtual, agende uma reunião, peça um orçamento ou acompanhe uma solicitação. Sem cadastro: cada atendimento recebe um protocolo."
        visual={
          <RoboBalao titulo="Escolha como quer ser atendido" tamanho={116} carregar="eager">
            Online, a qualquer hora. Cada atendimento recebe um protocolo para você acompanhar.
          </RoboBalao>
        }
      >
        <Link to="/suporte" className="btn btn--primario">
          <MessagesSquare size={18} aria-hidden="true" /> Iniciar atendimento
        </Link>
        <a href="#consultar" className="btn btn--contorno">
          <Search size={18} aria-hidden="true" /> Consultar protocolo
        </a>
      </PaginaTopo>

      <section className="secao secao--colada" aria-labelledby="atd-acoes-titulo">
        <h2 id="atd-acoes-titulo" className="sr-only">
          O que você quer fazer?
        </h2>
        <ul className="atd-acoes">
          {ACOES.map((a, i) => (
            <Reveal as="li" key={a.titulo} style={{ '--atraso': `${i * 60}ms` }}>
              <article className="cartao cartao--interativo atd-acao">
                <span className={`icone-caixa${a.verde ? ' icone-caixa--verde' : ''}`}>
                  <a.icone size={22} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <h3>{a.titulo}</h3>
                <p>{a.texto}</p>
                <span className="atd-acao__rodape">
                  {a.rotulo} <ArrowRight size={16} aria-hidden="true" />
                </span>
                {a.para && <Link to={a.para} className="cartao__link" aria-label={a.rotulo} />}
                {a.ancora && <a href={a.ancora} className="cartao__link" aria-label={a.rotulo} />}
                {a.href && <a href={a.href} className="cartao__link" aria-label={`${a.rotulo} (abre em nova aba)`} target="_blank" rel="noopener noreferrer" />}
              </article>
            </Reveal>
          ))}
        </ul>
      </section>

      <section className="secao" aria-labelledby="atd-equipe-titulo">
        <div className="atd-cabeca">
          <span className="rotulo">Equipe virtual</span>
          <h2 id="atd-equipe-titulo">Quem atende você</h2>
          <p>Assistentes virtuais organizam o atendimento 24 horas. Decisões sobre valores, propostas e contratos são sempre da equipe.</p>
        </div>
        <ClientOnly fallback={<div className="atd-equipe atd-equipe--carregando" aria-hidden="true" />}>
          <Equipe />
        </ClientOnly>
      </section>

      <section className="secao" id="agendar" aria-labelledby="atd-agendar-titulo">
        <div className="atd-cabeca">
          <span className="rotulo">Agenda</span>
          <h2 id="atd-agendar-titulo">Agendar uma reunião</h2>
          <p>Escolha um horário livre. A reunião entra na agenda na hora e você recebe um protocolo para consultar ou cancelar.</p>
        </div>
        <ClientOnly fallback={<div className="cartao atd-painel atd-painel--carregando" aria-hidden="true" />}>
          <Agendar />
        </ClientOnly>
      </section>

      <section className="secao" id="consultar" aria-labelledby="atd-consultar-titulo">
        <div className="atd-cabeca">
          <span className="rotulo">Acompanhamento</span>
          <h2 id="atd-consultar-titulo">Consultar andamento</h2>
          <p>
            Informe o protocolo (ATD, SOL, AGD ou CHM) e o e-mail ou WhatsApp usado no atendimento. Por segurança, mostramos só a situação, nunca o conteúdo das conversas.
          </p>
        </div>
        <ClientOnly fallback={<div className="cartao atd-painel atd-painel--carregando" aria-hidden="true" />}>
          <Consultar />
        </ClientOnly>
      </section>
    </>
  );
}

function Equipe() {
  const [lista, setLista] = useState(null);
  useEffect(() => {
    let ativo = true;
    equipeAtendimento()
      .then((r) => ativo && setLista(r.assistants.filter((a) => a.key !== 'AST_BOT')))
      .catch(() => ativo && setLista([]));
    return () => {
      ativo = false;
    };
  }, []);
  if (lista === null) return <div className="atd-equipe atd-equipe--carregando" aria-hidden="true" />;
  if (!lista.length) return <p className="atd-vazio">A equipe virtual está indisponível no momento. Fale com a gente pelo WhatsApp.</p>;
  return (
    <ul className="atd-equipe">
      {lista.map((a) => (
        <li key={a.key} className="cartao atd-pessoa">
          <Avatar perfil={{ kind: 'ASSISTANT', name: a.name, avatarUrl: a.avatarUrl }} tamanho={56} />
          <div>
            <h3>{a.name}</h3>
            <p className="atd-pessoa__cargo">{a.jobTitle}</p>
            {a.description && <p className="atd-pessoa__texto">{a.description}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

const VAZIO = { nome: '', email: '', whatsapp: '', motivo: '', zap: false, consentimento: false, website: '' };

function Agendar() {
  const [agenda, setAgenda] = useState(null);
  const [erroAgenda, setErroAgenda] = useState('');
  const [dia, setDia] = useState(0);
  const [horario, setHorario] = useState('');
  const [v, setV] = useState(VAZIO);
  const [erros, setErros] = useState({});
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [feito, setFeito] = useState(null);
  const [captcha, setCaptcha] = useState('');
  const [captchaVersao, setCaptchaVersao] = useState(0);
  const inicio = useRef(Date.now());
  const onToken = useCallback((t) => setCaptcha(t), []);

  const carregar = useCallback(() => {
    setErroAgenda('');
    horariosLivres()
      .then((r) => {
        setAgenda(r);
        setDia(0);
        setHorario('');
      })
      .catch((e) => setErroAgenda(e.message));
  }, []);
  useEffect(carregar, [carregar]);

  const set = (k, valor) => {
    setV((s) => ({ ...s, [k]: valor }));
    if (erros[k]) setErros((e) => ({ ...e, [k]: undefined }));
  };

  async function enviar(e) {
    e.preventDefault();
    if (enviando) return;
    const er = {};
    if (!horario) er.horario = 'Escolha um horário.';
    if (v.nome.trim().length < 2) er.nome = 'Informe seu nome.';
    if (v.email.trim() && !/^\S+@\S+\.\S+$/.test(v.email.trim())) er.email = 'E-mail inválido.';
    const digitos = v.whatsapp.replace(/\D/g, '');
    if (digitos && (digitos.length < 10 || digitos.length > 11)) er.whatsapp = 'WhatsApp com DDD.';
    if (!v.email.trim() && !digitos) er.email = 'Informe um e-mail ou um WhatsApp para a confirmação.';
    if (v.zap && !digitos) er.whatsapp = 'Para receber pelo WhatsApp, informe o número.';
    if (!v.consentimento) er.consentimento = 'Para agendar, aceite a Política de Privacidade.';
    if (precisaTurnstile && !captcha) er.captcha = 'Confirme a verificação de segurança.';
    setErros(er);
    const primeiro = Object.keys(er)[0];
    if (primeiro) {
      document.getElementById(`agd-${primeiro}`)?.focus();
      return;
    }
    setEnviando(true);
    setErro('');
    try {
      const r = await agendarReuniao({
        start: horario,
        name: v.nome.trim(),
        ...(v.email.trim() ? { email: v.email.trim() } : {}),
        ...(digitos ? { phone: digitos } : {}),
        ...(v.motivo.trim() ? { reason: v.motivo.trim() } : {}),
        whatsapp: v.zap,
        consent: true,
        website: v.website,
        startedAt: inicio.current,
        ...(precisaTurnstile ? { captchaToken: captcha } : {}),
      });
      setFeito({ ...r, contato: v.email.trim() || v.whatsapp });
    } catch (err) {
      const mapa = { name: 'nome', phone: 'whatsapp', start: 'horario', reason: 'motivo', consent: 'consentimento' };
      const campos = Object.fromEntries(Object.entries(err.campos || {}).map(([k, m]) => [mapa[k] || k, m]));
      if (Object.keys(campos).length) setErros(campos);
      setErro(err.message);
      if (err.codigo === 'CAPTCHA_FAILED') setCaptchaVersao((n) => n + 1);
      // Horário ocupado por outra pessoa enquanto o formulário estava aberto: recarrega os horários.
      if (err.status === 409 && err.codigo !== 'ALREADY_BOOKED') carregar();
    } finally {
      setEnviando(false);
    }
  }

  if (feito) {
    return (
      <div className="cartao atd-painel atd-ok" role="status" aria-live="polite">
        <CalendarCheck2 size={40} className="atd-ok__icone" aria-hidden="true" />
        <h3>Reunião agendada</h3>
        <p>
          Sua reunião com a Alex Sousa Tech ficou para <strong>{feito.label}</strong> ({feito.durationMinutes} min).
          {feito.whatsapp ? ' A confirmação e o lembrete também vão pelo WhatsApp que você informou.' : ''}
        </p>
        <p className="atd-protocolo">
          Protocolo <strong className="num">{feito.protocol}</strong>
        </p>
        <p className="atd-nota">Guarde o protocolo. Para consultar ou cancelar, use-o com o contato que você informou.</p>
        <div className="atd-botoes">
          <a href="#consultar" className="btn btn--contorno">
            <Search size={17} aria-hidden="true" /> Consultar agora
          </a>
          <Link to="/suporte" className="btn btn--fantasma">
            <MessagesSquare size={17} aria-hidden="true" /> Falar com a Mariana
          </Link>
        </div>
      </div>
    );
  }

  if (erroAgenda) {
    return (
      <div className="cartao atd-painel">
        <Aviso>{erroAgenda}</Aviso>
        <button type="button" className="btn btn--contorno" onClick={carregar}>
          Tentar de novo
        </button>
      </div>
    );
  }
  if (!agenda) {
    return (
      <div className="cartao atd-painel atd-carregando" role="status">
        <Loader2 size={20} className="girando" aria-hidden="true" /> Carregando horários livres…
      </div>
    );
  }
  if (!agenda.configured || !agenda.days.length) {
    return (
      <div className="cartao atd-painel atd-vazio-agenda">
        <CalendarX2 size={32} aria-hidden="true" />
        <p>{agenda.message || 'Não há horários livres nos próximos dias. Fale com a gente pelo chat ou pelo WhatsApp.'}</p>
        <div className="atd-botoes">
          <Link to="/suporte" className="btn btn--primario">
            <MessagesSquare size={17} aria-hidden="true" /> Falar com a Mariana
          </Link>
          <a href={linkWhatsapp('Olá! Vim pelo site e gostaria de agendar uma reunião.')} className="btn btn--contorno" target="_blank" rel="noopener noreferrer">
            <MessageCircle size={17} aria-hidden="true" /> WhatsApp
          </a>
        </div>
      </div>
    );
  }

  const diaAtual = agenda.days[dia] ?? agenda.days[0];
  const campo = (id, rotulo, props = {}, Tag = 'input') => {
    const { icone: Icone, mascara, ...resto } = props;
    return (
      <div className="campo">
        <label htmlFor={`agd-${id}`}>{rotulo}</label>
        <div className={`campo__controle${Icone ? ' campo__controle--icone' : ''}`}>
          {Icone && <Icone size={18} className="campo__icone" aria-hidden="true" />}
          <Tag
            id={`agd-${id}`}
            value={v[id]}
            onChange={(e) => set(id, mascara ? mascara(e.target.value) : e.target.value)}
            aria-invalid={Boolean(erros[id])}
            aria-describedby={erros[id] ? `agd-${id}-erro` : undefined}
            {...resto}
          />
        </div>
        {erros[id] && (
          <p className="campo__erro" id={`agd-${id}-erro`}>
            {erros[id]}
          </p>
        )}
      </div>
    );
  };

  return (
    <form className="cartao atd-painel atd-agendar" onSubmit={enviar} noValidate aria-busy={enviando}>
      <fieldset disabled={enviando} className="atd-etapa">
        <legend>
          <span className="orc__etapa-num num">1</span> Escolha o dia e o horário
        </legend>
        <div className="atd-dias" role="tablist" aria-label="Dias com horários livres">
          {agenda.days.map((d, i) => (
            <button
              key={d.date}
              type="button"
              role="tab"
              aria-selected={i === dia}
              className={`atd-dia${i === dia ? ' atd-dia--ativo' : ''}`}
              onClick={() => {
                setDia(i);
                setHorario('');
              }}
            >
              <span className="atd-dia__nome">{d.label.split(',')[0]}</span>
              <span className="atd-dia__data num">{d.label.split(',')[1]?.trim() ?? d.label}</span>
            </button>
          ))}
        </div>
        <div className="atd-horarios" role="radiogroup" aria-label={`Horários de ${diaAtual.label}`} id="agd-horario" tabIndex={-1}>
          {diaAtual.slots.map((s) => (
            <label key={s.start} className={`atd-horario${horario === s.start ? ' atd-horario--ativo' : ''}`}>
              <input type="radio" name="horario" value={s.start} checked={horario === s.start} onChange={() => setHorario(s.start)} />
              <span className="num">{s.time}</span>
            </label>
          ))}
        </div>
        {erros.horario && <p className="campo__erro">{erros.horario}</p>}
        <p className="atd-nota">Reuniões de {agenda.durationMinutes} minutos, no horário de Brasília.</p>
      </fieldset>
      <fieldset disabled={enviando} className="atd-etapa">
        <legend>
          <span className="orc__etapa-num num">2</span> Seus dados
        </legend>
        <div className="form-grade">
          {campo('nome', 'Nome *', { autoComplete: 'name', maxLength: 120, icone: UserRound })}
          {campo('email', 'E-mail', { type: 'email', autoComplete: 'email', inputMode: 'email', maxLength: 254, icone: Mail })}
          {campo('whatsapp', 'WhatsApp', { type: 'tel', autoComplete: 'tel', inputMode: 'tel', placeholder: '(00) 00000-0000', mascara: mascaraZap, icone: Phone })}
          {campo('motivo', 'Assunto da reunião', { maxLength: 500, placeholder: 'Ex.: site para minha loja', icone: Send })}
        </div>
        <p className="atd-nota">Informe ao menos um contato: e-mail ou WhatsApp.</p>
        <div className="isca" aria-hidden="true">
          <label htmlFor="agd-website">Seu site</label>
          <input id="agd-website" tabIndex={-1} autoComplete="off" value={v.website} onChange={(e) => set('website', e.target.value)} />
        </div>
        <label className="check">
          <input id="agd-zap" type="checkbox" checked={v.zap} onChange={(e) => set('zap', e.target.checked)} />
          <span>Quero receber a confirmação e o lembrete também pelo WhatsApp informado. Posso cancelar quando quiser respondendo "parar".</span>
        </label>
        <label className={`check${erros.consentimento ? ' check--erro' : ''}`}>
          <input id="agd-consentimento" type="checkbox" checked={v.consentimento} onChange={(e) => set('consentimento', e.target.checked)} aria-describedby={erros.consentimento ? 'agd-consentimento-erro' : undefined} />
          <span>
            Autorizo a Alex Sousa Tech a usar estes dados só para esta reunião. <Link to={CAMINHO_PRIVACIDADE}>Política de privacidade</Link>
          </span>
        </label>
        {erros.consentimento && (
          <p className="campo__erro" id="agd-consentimento-erro">
            {erros.consentimento}
          </p>
        )}
        <Turnstile onToken={onToken} chave={captchaVersao} />
        {erros.captcha && <p className="campo__erro">{erros.captcha}</p>}
      </fieldset>
      <Aviso>{erro}</Aviso>
      <div className="atd-botoes">
        <button type="submit" className="btn btn--primario btn--g" disabled={enviando}>
          {enviando ? <Loader2 size={18} className="girando" aria-hidden="true" /> : <CalendarCheck2 size={18} aria-hidden="true" />}
          {enviando ? 'Agendando…' : horario ? `Agendar ${diaAtual.label} às ${diaAtual.slots.find((s) => s.start === horario)?.time ?? ''}` : 'Agendar reunião'}
        </button>
      </div>
    </form>
  );
}

function Consultar() {
  const [protocolo, setProtocolo] = useState('');
  const [contato, setContato] = useState('');
  const [resultado, setResultado] = useState(null);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [cancelando, setCancelando] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [aviso, setAviso] = useState('');

  async function consultar(e) {
    e?.preventDefault();
    if (enviando) return;
    if (!protocolo.trim() || contato.trim().length < 5) {
      setErro('Informe o protocolo e o e-mail ou WhatsApp usado no atendimento.');
      return;
    }
    setEnviando(true);
    setErro('');
    setAviso('');
    setCancelando(false);
    try {
      setResultado(await consultarProtocolo(protocolo.trim(), contato.trim()));
    } catch (err) {
      setResultado(null);
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  async function cancelar() {
    if (enviando) return;
    setEnviando(true);
    setErro('');
    try {
      await cancelarReuniaoPublica(resultado.protocol, contato.trim(), motivo.trim() || undefined);
      setResultado(await consultarProtocolo(resultado.protocol, contato.trim()));
      setCancelando(false);
      setMotivo('');
      setAviso('Reunião cancelada. A equipe foi avisada.');
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  const reuniao = resultado?.meeting;
  return (
    <div className="atd-consulta">
      <form className="cartao atd-painel" onSubmit={consultar} noValidate aria-busy={enviando}>
        <div className="form-grade">
          <div className="campo">
            <label htmlFor="cst-protocolo">Protocolo *</label>
            <input id="cst-protocolo" value={protocolo} onChange={(e) => setProtocolo(e.target.value.toUpperCase())} maxLength={20} placeholder="Ex.: ATD-000123" autoComplete="off" spellCheck={false} />
          </div>
          <div className="campo">
            <label htmlFor="cst-contato">E-mail ou WhatsApp *</label>
            <input id="cst-contato" value={contato} onChange={(e) => setContato(e.target.value)} maxLength={254} placeholder="O mesmo usado no atendimento" autoComplete="email" />
          </div>
        </div>
        <Aviso>{erro}</Aviso>
        <div className="atd-botoes">
          <button type="submit" className="btn btn--primario" disabled={enviando}>
            {enviando ? <Loader2 size={18} className="girando" aria-hidden="true" /> : <Search size={18} aria-hidden="true" />} Consultar
          </button>
          <p className="atd-nota">
            <Lock size={14} aria-hidden="true" /> Sem o contato certo, nada é mostrado.
          </p>
        </div>
      </form>

      {resultado && (
        <article className="cartao atd-painel atd-resultado" aria-live="polite">
          <header className="atd-resultado__topo">
            <div>
              <span className="atd-resultado__tipo">{resultado.kindLabel}</span>
              <h3 className="num">{resultado.protocol}</h3>
            </div>
            <span className="atd-status">{resultado.status}</span>
          </header>
          {resultado.subject && <p className="atd-resultado__assunto">{resultado.subject}</p>}
          <p>{resultado.description}</p>
          {resultado.assistant && (
            <p className="atd-nota">
              Com {resultado.assistant.name}, {resultado.assistant.jobTitle.toLowerCase()}.
            </p>
          )}
          {resultado.steps && <Etapas etapas={resultado.steps} />}
          {resultado.request && (
            <div className="atd-bloco">
              <h4>
                Pedido de orçamento <span className="num">{resultado.request.protocol}</span>
              </h4>
              <p>
                <strong>{resultado.request.status}.</strong> {resultado.request.description}
              </p>
              <Etapas etapas={resultado.request.steps} />
            </div>
          )}
          {reuniao && (
            <div className="atd-bloco">
              <h4>
                Reunião <span className="num">{reuniao.protocol}</span>
              </h4>
              <p>
                {reuniao.label} · <strong>{reuniao.statusLabel}</strong>
              </p>
              {reuniao.canCancel && !cancelando && (
                <button type="button" className="btn btn--contorno btn--p" onClick={() => setCancelando(true)}>
                  <CalendarX2 size={16} aria-hidden="true" /> Cancelar reunião
                </button>
              )}
              {cancelando && (
                <div className="atd-cancelar">
                  <label htmlFor="cst-motivo">Quer contar o motivo? (opcional)</label>
                  <input id="cst-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={200} />
                  <div className="atd-botoes">
                    <button type="button" className="btn btn--perigo btn--p" onClick={cancelar} disabled={enviando}>
                      {enviando ? <Loader2 size={16} className="girando" aria-hidden="true" /> : <CalendarX2 size={16} aria-hidden="true" />} Confirmar cancelamento
                    </button>
                    <button type="button" className="btn btn--fantasma btn--p" onClick={() => setCancelando(false)} disabled={enviando}>
                      Manter reunião
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
          {aviso && (
            <p className="atd-sucesso" role="status">
              <CheckCircle2 size={16} aria-hidden="true" /> {aviso}
            </p>
          )}
          <footer className="atd-botoes">
            {resultado.kind === 'ATD' && (
              <Link to="/suporte" className="btn btn--fantasma btn--p">
                <MessagesSquare size={16} aria-hidden="true" /> Abrir o chat
              </Link>
            )}
            <a href={linkWhatsapp(`Olá! Quero falar sobre o atendimento ${resultado.protocol}.`)} className="btn btn--fantasma btn--p" target="_blank" rel="noopener noreferrer">
              <MessageCircle size={16} aria-hidden="true" /> Falar pelo WhatsApp
            </a>
          </footer>
        </article>
      )}
      <p className="atd-privacidade">
        <ShieldCheck size={16} aria-hidden="true" />
        <span>
          Por segurança, a consulta mostra só a situação e as datas. As mensagens da conversa abrem apenas no navegador em que ela começou ou na sua{' '}
          <Link to="/conta">área do cliente</Link>.
        </span>
      </p>
    </div>
  );
}

function Etapas({ etapas }) {
  return (
    <ol className="atd-etapas">
      {etapas.map((e) => (
        <li key={e.label} className={`atd-etapas__item${e.done ? ' is-feito' : ''}${e.current ? ' is-atual' : ''}`} aria-current={e.current ? 'step' : undefined}>
          {e.done ? <CheckCircle2 size={16} aria-hidden="true" /> : e.current ? <CircleDot size={16} aria-hidden="true" /> : <Circle size={16} aria-hidden="true" />}
          {e.label}
        </li>
      ))}
    </ol>
  );
}
