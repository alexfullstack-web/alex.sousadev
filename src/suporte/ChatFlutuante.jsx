import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Maximize2, MessageCircle, X } from 'lucide-react';
import { linkWhatsapp } from '../data/empresa.js';
import { statusAtendimento } from '../lib/suporte.js';
import Robo from '../components/robo/Robo.jsx';

// =============================================================================
// Botão flutuante de atendimento (Gestão 3.0.0, Fase 9) em todas as páginas do site.
// O chat (e o módulo da área do cliente) só é baixado quando o visitante abre a janela.
// O WhatsApp continua disponível como opção dentro da janela.
// Outras partes do site abrem a janela com: window.dispatchEvent(new Event('ast:abrir-chat')).
// =============================================================================
const ChatSuporte = lazy(() => import('./ChatSuporte.jsx'));

export const abrirChat = () => window.dispatchEvent(new Event('ast:abrir-chat'));

export default function ChatFlutuante() {
  const [aberto, setAberto] = useState(false);
  const [montado, setMontado] = useState(false);
  const [versao, setVersao] = useState(0);
  const [humano, setHumano] = useState(null);
  // Chat 3.0: mensagens novas com a janela fechada (contador no botão, prévia e título da aba).
  const [naoLidas, setNaoLidas] = useState(0);
  const [previa, setPrevia] = useState(null);
  const botao = useRef(null);
  const janela = useRef(null);

  const abrir = useCallback(() => {
    setMontado(true);
    setAberto(true);
    setNaoLidas(0);
    setPrevia(null);
  }, []);
  const novaMensagem = useCallback((m) => {
    setNaoLidas((n) => n + 1);
    const quem = m.sender?.name ?? m.authorName ?? 'Atendimento';
    setPrevia({ quem, texto: m.body || 'Enviou uma imagem.' });
  }, []);
  // Título da aba com o número de mensagens novas, e a prévia some sozinha.
  useEffect(() => {
    if (!naoLidas) return undefined;
    const original = document.title.replace(/^\(\d+\) /, '');
    document.title = `(${naoLidas}) ${original}`;
    return () => {
      document.title = original;
    };
  }, [naoLidas]);
  useEffect(() => {
    if (!previa) return undefined;
    const t = setTimeout(() => setPrevia(null), 8000);
    return () => clearTimeout(t);
  }, [previa]);
  const fechar = useCallback(() => {
    setAberto(false);
    botao.current?.focus();
  }, []);

  // Status da equipe para o ponto no botão: uma consulta quando a página fica ociosa e outra ao abrir.
  useEffect(() => {
    const consultar = () => statusAtendimento().then(setHumano).catch(() => {});
    const t = setTimeout(consultar, 3500);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (aberto) statusAtendimento().then(setHumano).catch(() => {});
  }, [aberto]);

  // Aberto por outra parte do site (ex.: "Continuar conversa" na Área do Cliente): recarrega o chat.
  useEffect(() => {
    const onAbrir = () => {
      setVersao((v) => v + 1);
      abrir();
    };
    window.addEventListener('ast:abrir-chat', onAbrir);
    return () => window.removeEventListener('ast:abrir-chat', onAbrir);
  }, [abrir]);

  useEffect(() => {
    if (!aberto) return undefined;
    const onKey = (e) => e.key === 'Escape' && fechar();
    document.addEventListener('keydown', onKey);
    janela.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [aberto, fechar]);

  const tom = humano?.status === 'ONLINE' ? 'on' : humano?.status === 'OUT_OF_HOURS' ? 'fora' : 'off';
  return (
    <>
      {montado && (
        <div
          ref={janela}
          className={`chat-janela${aberto ? ' is-aberta' : ''}`}
          role="dialog"
          aria-modal="false"
          aria-label="Atendimento Alex Sousa Tech"
          aria-hidden={!aberto}
          tabIndex={-1}
          inert={!aberto}
        >
          <div className="chat-janela__barra">
            <a href={linkWhatsapp()} target="_blank" rel="noopener noreferrer" className="chat-janela__zap">
              <MessageCircle size={15} aria-hidden="true" /> Prefere WhatsApp?
            </a>
            {/* V7: a mesma conversa na página de mensagens, com os outros contatos. */}
            <Link to="/mensagens?contato=GERAL" className="chat-janela__zap chat-janela__expandir" onClick={fechar}>
              <Maximize2 size={14} aria-hidden="true" /> Abrir em Mensagens
            </Link>
            <button type="button" className="chat-janela__fechar" onClick={fechar} aria-label="Fechar atendimento">
              <X size={18} />
            </button>
          </div>
          <Suspense
            fallback={
              <div className="chat">
                <div className="chat-carregando chat-carregando--robo" role="status">
                  <Robo tamanho={72} humor="carregando" />
                  <span>
                    <Loader2 size={16} className="girando" aria-hidden="true" /> Preparando o chat…
                  </span>
                </div>
              </div>
            }
          >
            <ChatSuporte key={versao} canal="SITE_WIDGET" humano={humano} visivel={aberto} aoNovaMensagem={novaMensagem} />
          </Suspense>
        </div>
      )}
      {!aberto && previa && (
        <button type="button" className="chat-previa" onClick={abrir} aria-label={`Nova mensagem de ${previa.quem}: abrir atendimento`}>
          <strong>{previa.quem}</strong>
          <span>{previa.texto}</span>
        </button>
      )}
      <button
        ref={botao}
        type="button"
        className={`chat-botao${aberto ? ' is-aberto' : ''}`}
        onClick={() => (aberto ? fechar() : abrir())}
        aria-expanded={aberto}
        aria-label={aberto ? 'Fechar atendimento' : 'Abrir atendimento: assistente virtual 24 horas'}
        title={aberto ? 'Fechar atendimento' : `Atendimento 24 horas${humano ? ` · ${humano.label}` : ''}`}
      >
        <span className="chat-botao__pulso" aria-hidden="true" />
        {/* V4.1 Fase 7: o rosto do Robô AST (com o fone de atendimento) no botão fechado. */}
        {aberto ? (
          <X size={24} aria-hidden="true" />
        ) : (
          <span className="chat-botao__robo" aria-hidden="true">
            <img src="/img/mascote/robo-ast-160.webp" alt="" width="160" height="160" decoding="async" draggable="false" />
          </span>
        )}
        {!aberto && humano && !naoLidas && <span className={`chat-botao__ponto chat-botao__ponto--${tom}`} aria-hidden="true" />}
        {!aberto && naoLidas > 0 && (
          <span className="chat-botao__contador" aria-label={`${naoLidas} mensagem(ns) nova(s)`}>
            {naoLidas > 9 ? '9+' : naoLidas}
          </span>
        )}
      </button>
    </>
  );
}
