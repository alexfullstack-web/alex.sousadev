import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bot, CheckCircle2, ChevronDown, Loader2, MessageCircle, MessagesSquare, Send, Ticket, UserRound } from 'lucide-react';
import Aviso from '../components/ui/Aviso.jsx';
import { CarregandoTexto } from '../components/ui/Carregando.jsx';
import { GERAL, salvarToken } from '../lib/suporte.js';
import { abrirChat } from '../suporte/ChatFlutuante.jsx';
import * as api from './api.js';
import { useCarregar } from './Assinaturas.jsx';
import { useConta } from './ContaContext.jsx';

// =============================================================================
// Área do Cliente → Minhas mensagens e Suporte (Gestão 3.0.0, Fase 9; V7 Fase 4: duas seções do menu).
// Histórico das conversas (por contato) e dos chamados, só da própria conta. O WhatsApp fica em Configurações.
// =============================================================================

const TOM_CONVERSA = { BOT: 'info', QUEUED: 'alerta', HUMAN: 'ok', CLOSED: 'neutro' };
const TOM_CHAMADO = { OPEN: 'alerta', IN_PROGRESS: 'info', RESOLVED: 'ok', CANCELED: 'neutro' };
const ROTULO_CONVERSA = { BOT: 'Com a assistente virtual', QUEUED: 'Aguardando a equipe', HUMAN: 'Em atendimento', CLOSED: 'Encerrada' };
const CATEGORIAS = { DUVIDA: 'Dúvida', ORCAMENTO: 'Orçamento', PROJETO: 'Projeto em andamento', ACESSO: 'Acesso ao sistema', PAGAMENTO: 'Pagamento', FINANCEIRO: 'Financeiro', PROBLEMA: 'Problema técnico', OUTRO: 'Outro' };
const dataHora = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const Selo = ({ tom, children }) => <span className={`selo selo--${tom}`}>{children}</span>;

function Mensagens({ id }) {
  const [{ carregando, erro, dados }] = useCarregar(() => api.conversaDoHistorico(id));
  if (carregando && !dados) return <CarregandoTexto>Carregando mensagens…</CarregandoTexto>;
  if (erro) return <Aviso>{erro}</Aviso>;
  return (
    <ol className="historico-msgs" aria-label="Mensagens">
      {dados.messages.map((m) => (
        <li key={m.id} className={`historico-msg historico-msg--${m.author.toLowerCase()}`}>
          {m.author === 'SYSTEM' ? (
            <span className="historico-msg__sistema">{m.body}</span>
          ) : (
            <>
              <span className="historico-msg__autor">
                {m.author === 'VISITOR' ? 'Você' : m.author === 'BOT' ? (
                  <>
                    <Bot size={13} aria-hidden="true" /> {m.authorName} · assistente virtual
                  </>
                ) : (
                  <>
                    <UserRound size={13} aria-hidden="true" /> {m.authorName} · Alex Sousa Tech
                  </>
                )}{' '}
                · {dataHora(m.createdAt)}
              </span>
              <p>{m.body}</p>
            </>
          )}
        </li>
      ))}
    </ol>
  );
}

function Conversa({ c }) {
  const navigate = useNavigate();
  const [aberta, setAberta] = useState(false);
  const [continuando, setContinuando] = useState(false);
  const [erro, setErro] = useState('');
  async function continuar() {
    setContinuando(true);
    setErro('');
    try {
      const r = await api.continuarConversa(c.id);
      // V7: cada contato tem a sua conversa; a geral também abre na página de mensagens.
      const contato = r.conversation?.contact ?? c.contact ?? GERAL;
      salvarToken(r.token, contato);
      navigate(`/mensagens?contato=${contato}`);
    } catch (e) {
      setErro(e.message);
    } finally {
      setContinuando(false);
    }
  }
  return (
    <li className="assinatura historico">
      <div className="assinatura__topo">
        <h3>
          <span className="num">{c.protocol}</span> {c.contactName ? `${c.contactName} · ` : ''}
          {c.subject}
        </h3>
        <Selo tom={TOM_CONVERSA[c.status]}>{ROTULO_CONVERSA[c.status]}</Selo>
      </div>
      <p className="painel__dica">
        Última mensagem em {dataHora(c.lastMessageAt)}: “{c.lastMessagePreview}”{c.unread ? ` · ${c.unread} resposta(s) nova(s)` : ''}
      </p>
      <div className="historico__acoes">
        <button type="button" className="btn btn--contorno btn--p" onClick={() => setAberta((a) => !a)} aria-expanded={aberta}>
          <ChevronDown size={16} aria-hidden="true" className={aberta ? 'gira' : ''} /> {aberta ? 'Esconder mensagens' : 'Ver mensagens'}
        </button>
        <button type="button" className="btn btn--primario btn--p" onClick={continuar} disabled={continuando}>
          {continuando ? <Loader2 size={16} className="girando" aria-hidden="true" /> : <MessageCircle size={16} aria-hidden="true" />}
          {c.status === 'CLOSED' ? 'Reabrir conversa' : 'Continuar conversa'}
        </button>
      </div>
      <Aviso>{erro}</Aviso>
      {aberta && <Mensagens id={c.id} />}
    </li>
  );
}

function NovoChamado({ aoCriar }) {
  const [v, setV] = useState({ categoria: '', assunto: '', descricao: '' });
  const [erros, setErros] = useState({});
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [feito, setFeito] = useState(null);
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));

  async function enviar(e) {
    e.preventDefault();
    const er = {};
    if (!v.categoria) er.category = 'Escolha o assunto.';
    if (v.assunto.trim().length < 2) er.subject = 'Resuma em poucas palavras.';
    if (v.descricao.trim().length < 10) er.description = 'Descreva com pelo menos 10 caracteres.';
    setErros(er);
    if (Object.keys(er).length) return;
    setEnviando(true);
    setErro('');
    try {
      const r = await api.abrirChamadoCliente({ category: v.categoria, subject: v.assunto.trim(), description: v.descricao.trim() });
      setFeito(r);
      setV({ categoria: '', assunto: '', descricao: '' });
      aoCriar();
    } catch (err) {
      setErros(err.campos || {});
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  if (feito) {
    return (
      <div className="sup-chamado__ok historico-ok" role="status">
        <CheckCircle2 size={24} aria-hidden="true" />
        <p>
          Chamado <strong className="num">{feito.protocol}</strong> registrado. A equipe responde pelo seu e-mail ou telefone cadastrado.
        </p>
        <button type="button" className="btn btn--contorno btn--p" onClick={() => setFeito(null)}>
          Abrir outro
        </button>
      </div>
    );
  }
  return (
    <form className="form-grade historico-form" onSubmit={enviar} noValidate>
      <div className="campo">
        <label htmlFor="cc-categoria">Assunto *</label>
        <select id="cc-categoria" value={v.categoria} onChange={set('categoria')} aria-invalid={Boolean(erros.category)}>
          <option value="">Escolha</option>
          {Object.entries(CATEGORIAS).map(([k, r]) => (
            <option key={k} value={k}>
              {r}
            </option>
          ))}
        </select>
        {erros.category && <p className="campo__erro">{erros.category}</p>}
      </div>
      <div className="campo">
        <label htmlFor="cc-assunto">Resumo *</label>
        <input id="cc-assunto" maxLength={160} value={v.assunto} onChange={set('assunto')} aria-invalid={Boolean(erros.subject)} />
        {erros.subject && <p className="campo__erro">{erros.subject}</p>}
      </div>
      <div className="campo campo--largo">
        <label htmlFor="cc-descricao">Descreva *</label>
        <textarea id="cc-descricao" rows={4} maxLength={4000} value={v.descricao} onChange={set('descricao')} aria-invalid={Boolean(erros.description)} />
        {erros.description && <p className="campo__erro">{erros.description}</p>}
      </div>
      <div className="campo campo--largo">
        <Aviso>{erro}</Aviso>
        <button type="submit" className="btn btn--primario" disabled={enviando}>
          {enviando ? <Loader2 size={18} className="girando" aria-hidden="true" /> : <Send size={18} aria-hidden="true" />} Enviar chamado
        </button>
      </div>
    </form>
  );
}

// Fase 9: autorização para mensagens de atendimento pelo WhatsApp (confirmação, lembrete e retorno).
export function MensagensWhatsapp() {
  const [{ carregando, erro, dados }, recarregar] = useCarregar(api.consentimentoWhatsapp);
  const [salvando, setSalvando] = useState(false);
  const [falha, setFalha] = useState('');
  const [atual, setAtual] = useState(null);
  const estado = atual ?? dados;
  async function alternar() {
    setSalvando(true);
    setFalha('');
    try {
      setAtual(await api.definirConsentimentoWhatsapp(!estado.enabled));
    } catch (e) {
      setFalha(e.message);
    } finally {
      setSalvando(false);
    }
  }
  if (carregando && !estado) return null;
  if (erro && !estado)
    return (
      <Aviso>
        {erro}{' '}
        <button type="button" className="link-botao" onClick={recarregar}>
          Tentar de novo
        </button>
      </Aviso>
    );
  return (
    <div className="assinatura historico conta-zap">
      <div className="assinatura__topo">
        <h3>
          <MessageCircle size={18} aria-hidden="true" /> Mensagens pelo WhatsApp
        </h3>
        <Selo tom={estado.enabled ? 'ok' : 'neutro'}>{estado.enabled ? 'Ativadas' : 'Desativadas'}</Selo>
      </div>
      {estado.hasPhone ? (
        <p className="painel__dica">
          {estado.enabled
            ? `A equipe pode enviar confirmações, lembretes e retornos do atendimento para ${estado.phone}. Você pode desativar quando quiser.`
            : `Ative para receber confirmações, lembretes e retornos do atendimento no WhatsApp ${estado.phone}. Nada de propaganda.`}
        </p>
      ) : (
        <p className="painel__dica">
          Cadastre um WhatsApp com DDD em <Link to="/conta/perfil">Meu perfil</Link> para receber mensagens do atendimento por lá.
        </p>
      )}
      <Aviso>{falha}</Aviso>
      {estado.hasPhone && (
        <button type="button" className={`btn ${estado.enabled ? 'btn--contorno' : 'btn--primario'} btn--p`} onClick={alternar} disabled={salvando} aria-pressed={estado.enabled}>
          {salvando && <Loader2 size={16} className="girando" aria-hidden="true" />}
          {estado.enabled ? 'Desativar mensagens pelo WhatsApp' : 'Ativar mensagens pelo WhatsApp'}
        </button>
      )}
    </div>
  );
}

// Minhas mensagens: as conversas da conta, por contato. Continuar abre a mesma conversa em /mensagens.
export function MinhasMensagens() {
  const { cliente } = useConta();
  const [{ carregando, erro, dados }, recarregar] = useCarregar(api.meuAtendimento);
  return (
    <section className="painel__secao" aria-labelledby="mensagens-titulo">
      <h2 id="mensagens-titulo" className="painel__titulo">
        Minhas mensagens
      </h2>
      <p className="painel__texto">
        Suas conversas com a Mariana, o João Pedro, a Giovana, o Davi e a equipe. Tudo o que você começar conectado, {cliente.name.split(' ')[0]}, fica guardado aqui e aparece em qualquer aparelho.
      </p>
      <div className="historico__acoes">
        <Link to="/mensagens" className="btn btn--primario">
          <MessagesSquare size={18} aria-hidden="true" /> Abrir Mensagens
        </Link>
        <button type="button" className="btn btn--contorno" onClick={abrirChat}>
          <MessageCircle size={18} aria-hidden="true" /> Chat rápido
        </button>
      </div>
      {carregando && !dados ? (
        <CarregandoTexto>Carregando suas conversas…</CarregandoTexto>
      ) : erro ? (
        <Aviso>
          {erro}{' '}
          <button type="button" className="link-botao" onClick={recarregar}>
            Tentar de novo
          </button>
        </Aviso>
      ) : dados.conversations.length === 0 ? (
        <p className="painel__texto">Nenhuma conversa ainda. Use “Abrir Mensagens” para escolher com quem falar, 24 horas.</p>
      ) : (
        <ul className="assinaturas" aria-label="Conversas">
          {dados.conversations.map((c) => (
            <Conversa key={c.id} c={c} />
          ))}
        </ul>
      )}
    </section>
  );
}

// Suporte: chamados (com protocolo e solução) e atalhos do atendimento.
export function Suporte() {
  const [{ carregando, erro, dados }, recarregar] = useCarregar(api.meuAtendimento);
  return (
    <section className="painel__secao" aria-labelledby="suporte-titulo">
      <h2 id="suporte-titulo" className="painel__titulo">
        Suporte
      </h2>
      <p className="painel__texto">Abra um chamado, acompanhe a solução ou fale com a equipe pelo canal que preferir.</p>
      <div className="historico__acoes">
        <Link to="/mensagens?contato=EQUIPE" className="btn btn--primario">
          <UserRound size={18} aria-hidden="true" /> Falar com a equipe
        </Link>
        <Link to="/atendimento#agendar" className="btn btn--contorno">
          Agendar reunião
        </Link>
        <Link to="/atendimento#consultar" className="btn btn--contorno">
          Consultar protocolo
        </Link>
      </div>
      {carregando && !dados ? (
        <CarregandoTexto>Carregando seus chamados…</CarregandoTexto>
      ) : erro ? (
        <Aviso>
          {erro}{' '}
          <button type="button" className="link-botao" onClick={recarregar}>
            Tentar de novo
          </button>
        </Aviso>
      ) : (
        <>
          <h3 className="historico__titulo">
            <Ticket size={18} aria-hidden="true" /> Meus chamados
          </h3>
          {dados.tickets.length === 0 ? (
            <p className="painel__texto">Nenhum chamado aberto.</p>
          ) : (
            <ul className="assinaturas" aria-label="Chamados">
              {dados.tickets.map((t) => (
                <li key={t.id} className="assinatura historico">
                  <div className="assinatura__topo">
                    <h3>
                      <span className="num">{t.protocol}</span> {t.subject}
                    </h3>
                    <Selo tom={TOM_CHAMADO[t.status]}>{t.statusLabel}</Selo>
                  </div>
                  <p className="painel__dica">
                    {t.categoryLabel} · aberto em {dataHora(t.createdAt)}
                    {t.resolvedAt ? ` · resolvido em ${dataHora(t.resolvedAt)}` : ''}
                  </p>
                  {t.resolution && (
                    <p className="historico__solucao">
                      <strong>Solução:</strong> {t.resolution}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
          <h3 className="historico__titulo">Abrir chamado</h3>
          <NovoChamado aoCriar={recarregar} />
        </>
      )}
    </section>
  );
}
