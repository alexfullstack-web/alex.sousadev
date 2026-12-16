import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, KeyRound, Link2, Lock, Mail, MailCheck, ShieldCheck, UserPlus } from 'lucide-react';
import Aviso from '../components/ui/Aviso.jsx';
import { CarregandoTexto } from '../components/ui/Carregando.jsx';
import { CAMINHO_PRIVACIDADE, CAMINHO_TERMOS } from '../data/legal.js';
import { useSeo } from '../hooks/useSeo.js';
import * as api from './api.js';
import { useConta } from './ContaContext.jsx';
import { BotaoEnviar, Campo, Moldura, SoAnonimo } from './ui.jsx';

// =============================================================================
// V7.0.0 — Fase 4: Entrar com Google.
// O botão pede o início à API (que guarda o segredo e liga o fluxo a este navegador por um cookie HttpOnly)
// e segue para o Google. Na volta, a API leva para /conta, ou para uma destas telas:
//  - /conta/google/concluir: conta nova → aceitar os termos antes de criar;
//  - /conta/google/vincular: o e-mail já tem conta → confirmar com a senha ou com um código do e-mail.
// O bilhete vem depois do "#" (não vai para servidores nem logs) e sai da barra de endereço na hora.
// =============================================================================

// Disponível só quando a API tem as credenciais do Google. Lido uma vez por carregamento do site.
let provedoresCache = null;
export function useGoogleDisponivel() {
  const [estado, setEstado] = useState(() => provedoresCache ?? 'carregando');
  useEffect(() => {
    if (provedoresCache) return undefined;
    let vivo = true;
    api
      .provedores()
      .then((r) => {
        provedoresCache = r.google?.enabled ? 'sim' : 'nao';
        if (vivo) setEstado(provedoresCache);
      })
      .catch(() => vivo && setEstado('erro'));
    return () => {
      vivo = false;
    };
  }, []);
  return estado; // carregando | sim | nao | erro
}

export function MarcaGoogle() {
  return (
    <span className="btn-google__marca" aria-hidden="true">
      G
    </span>
  );
}

// Botão "Entrar com Google" (ou "Conectar"). Desativado, com aviso, enquanto o Google não estiver configurado.
export function BotaoGoogle({ acao = 'entrar', texto, aoErro }) {
  const disponivel = useGoogleDisponivel();
  const [indo, setIndo] = useState(false);
  const desligado = disponivel !== 'sim';
  async function ir() {
    setIndo(true);
    try {
      await (acao === 'conectar' ? api.conectarGoogle() : api.entrarComGoogle());
    } catch (e) {
      setIndo(false);
      aoErro?.(e.message);
    }
  }
  return (
    <div className="google-acesso">
      <button type="button" className="btn btn--google btn--g btn--bloco" onClick={ir} disabled={desligado || indo} aria-busy={indo} aria-describedby={desligado ? 'google-indisponivel' : undefined}>
        {indo ? <span className="btn__carregando" aria-hidden="true" /> : <MarcaGoogle />}
        {indo ? 'Abrindo o Google…' : (texto ?? (acao === 'conectar' ? 'Conectar conta Google' : 'Entrar com Google'))}
      </button>
      {desligado && disponivel !== 'carregando' && (
        <p className="google-acesso__aviso" id="google-indisponivel">
          {disponivel === 'erro' ? 'Não foi possível verificar o acesso com Google agora.' : 'O acesso com Google estará disponível em breve.'} {acao === 'entrar' ? 'Use o e-mail e a senha.' : ''}
        </p>
      )}
    </div>
  );
}

// Mensagens da volta do Google (?google=…).
export const AVISOS_GOOGLE = {
  cancelado: { tipo: 'alerta', texto: 'O acesso com Google foi cancelado. Você pode tentar de novo ou entrar com e-mail e senha.' },
  expirado: { tipo: 'alerta', texto: 'O acesso com Google expirou ou foi aberto em outro navegador. Clique em "Entrar com Google" de novo.' },
  erro: { tipo: 'erro', texto: 'Não foi possível confirmar o acesso com o Google. Tente de novo.' },
  bloqueada: { tipo: 'erro', texto: 'Sua conta está bloqueada. Fale com a Alex Sousa Tech para regularizar.' },
  vinculado: { tipo: 'ok', texto: 'Conta Google conectada. Agora você também pode entrar com o Google.' },
  'em-uso': { tipo: 'erro', texto: 'Esta conta Google já está conectada a outra conta da Alex Sousa Tech.' },
};

// Lê o bilhete do "#" e o tira da barra de endereço depois de montar a tela (não fica no histórico nem é
// copiado por engano). Guardado em memória: a renderização pode recomeçar (carregamento sob demanda).
let bilheteGuardado = null;
function useBilhete() {
  const [ticket] = useState(() => {
    if (typeof window === 'undefined') return null;
    const t = new URLSearchParams(window.location.hash.slice(1)).get('ticket');
    if (t) bilheteGuardado = t;
    return t ?? bilheteGuardado;
  });
  useEffect(() => {
    if (window.location.hash.includes('ticket=')) window.history.replaceState(window.history.state, '', window.location.pathname);
  }, []);
  const [info, setInfo] = useState(null);
  const [erro, setErro] = useState(ticket ? '' : 'Este acesso com Google não é válido.');
  useEffect(() => {
    if (!ticket) return;
    api
      .bilheteGoogle(ticket)
      .then(setInfo)
      .catch((e) => setErro(e.message));
  }, [ticket]);
  return { ticket, info, erro };
}

function PerfilGoogle({ info }) {
  return (
    <div className="google-perfil">
      {info.pictureUrl ? <img src={info.pictureUrl} alt="" width="56" height="56" referrerPolicy="no-referrer" /> : <span className="avatar avatar--g">{(info.name || '?')[0]}</span>}
      <div>
        <strong>{info.name}</strong>
        <span>
          <BadgeCheck size={14} aria-hidden="true" /> {info.email}
        </span>
      </div>
    </div>
  );
}

function BilheteInvalido({ erro }) {
  return (
    <>
      <Aviso tipo="alerta">{erro}</Aviso>
      <div className="google-acoes">
        <BotaoGoogle />
        <Link to="/conta/entrar" className="btn btn--fantasma btn--bloco">
          Entrar com e-mail e senha
        </Link>
      </div>
    </>
  );
}

// --- Conta nova pelo Google ---------------------------------------------------------------------------------
export function GoogleConcluir() {
  useSeo({ titulo: 'Criar conta com Google', caminho: '/conta/google/concluir', noindex: true, descricao: 'Conclua o acesso com Google na área do cliente.' });
  const { entrarComSessao } = useConta();
  const { ticket, info, erro } = useBilhete();
  const [aceite, setAceite] = useState(false);
  const [erroForm, setErroForm] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    if (!aceite) return setErroForm('É preciso aceitar os Termos de Uso e a Política de Privacidade.');
    setEnviando(true);
    setErroForm('');
    try {
      // Com a sessão aberta, SoAnonimo leva para a conta.
      entrarComSessao(await api.concluirCadastroGoogle(ticket), { novo: true });
    } catch (err) {
      setErroForm(err.message);
      setEnviando(false);
    }
  }

  return (
    <SoAnonimo>
      <Moldura titulo="Criar sua conta com o Google" texto="Falta só um passo: confira os dados e aceite os termos para criar sua conta." icone={UserPlus}>
        {erro ? (
          <BilheteInvalido erro={erro} />
        ) : !info ? (
          <CarregandoTexto>Conferindo o acesso com Google…</CarregandoTexto>
        ) : (
          <form className="form" onSubmit={enviar} noValidate>
            <PerfilGoogle info={info} />
            <ul className="google-lista">
              <li>
                <ShieldCheck size={16} aria-hidden="true" /> O e-mail já foi confirmado pelo Google.
              </li>
              <li>
                <Lock size={16} aria-hidden="true" /> Não usamos sua senha do Google. Você pode criar uma senha da conta depois, em Configurações.
              </li>
              <li>
                <KeyRound size={16} aria-hidden="true" /> Telefone e CPF só são pedidos quando necessários (cobranças).
              </li>
            </ul>
            <label className={`check${erroForm && !aceite ? ' check--erro' : ''}`}>
              <input id="google-termos" type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} />
              <span>
                Li e aceito os{' '}
                <Link to={CAMINHO_TERMOS} target="_blank">
                  Termos de Uso
                </Link>{' '}
                e a{' '}
                <Link to={CAMINHO_PRIVACIDADE} target="_blank">
                  Política de Privacidade
                </Link>
                .
              </span>
            </label>
            <Aviso>{erroForm}</Aviso>
            <BotaoEnviar enviando={enviando} icone={UserPlus} textoEnviando="Criando…">
              Criar minha conta
            </BotaoEnviar>
            <Link to="/conta/entrar" className="btn btn--fantasma btn--bloco">
              Cancelar
            </Link>
          </form>
        )}
      </Moldura>
    </SoAnonimo>
  );
}

// --- E-mail de uma conta existente: confirmar antes de ligar o Google -------------------------------------
export function GoogleVincular() {
  useSeo({ titulo: 'Conectar Google à sua conta', caminho: '/conta/google/vincular', noindex: true, descricao: 'Confirme que a conta é sua para conectar o Google.' });
  const { entrarComSessao } = useConta();
  const { ticket, info, erro } = useBilhete();
  const [modo, setModo] = useState(null); // senha | codigo
  const [valor, setValor] = useState('');
  const [enviado, setEnviado] = useState(null);
  const [erros, setErros] = useState({});
  const [erroForm, setErroForm] = useState('');
  const [enviando, setEnviando] = useState(false);
  const modoAtual = modo ?? (info?.hasPassword ? 'senha' : 'codigo');

  async function pedirCodigo() {
    setErroForm('');
    setEnviando(true);
    try {
      setEnviado(await api.enviarCodigoVinculo(ticket));
      setModo('codigo');
    } catch (e) {
      setErroForm(e.message);
    } finally {
      setEnviando(false);
    }
  }
  async function confirmar(e) {
    e.preventDefault();
    const campo = modoAtual === 'senha' ? 'password' : 'code';
    if (!valor.trim()) return setErros({ [campo]: modoAtual === 'senha' ? 'Informe a senha da conta.' : 'Informe o código de 6 números.' });
    setEnviando(true);
    setErros({});
    setErroForm('');
    try {
      // Com a sessão aberta, SoAnonimo leva para a conta com o aviso de Google conectado.
      entrarComSessao(await api.confirmarVinculoGoogle({ ticket, [campo]: valor.trim() }));
    } catch (err) {
      setValor('');
      if (Object.keys(err.campos ?? {}).length) setErros(err.campos);
      else setErroForm(err.message);
      setEnviando(false);
    }
  }

  return (
    <SoAnonimo destino="/conta?google=vinculado">
      <Moldura titulo="Conectar o Google à sua conta" texto="Já existe uma conta com este e-mail. Para conectar o Google, confirme que ela é sua (só desta vez)." icone={Link2}>
        {erro ? (
          <BilheteInvalido erro={erro} />
        ) : !info ? (
          <CarregandoTexto>Conferindo o acesso com Google…</CarregandoTexto>
        ) : (
          <form className="form" onSubmit={confirmar} noValidate>
            <PerfilGoogle info={info} />
            {info.hasPassword && (
              <div className="segmentos-auth" role="group" aria-label="Como confirmar">
                <button type="button" className={modoAtual === 'senha' ? 'is-ativo' : ''} aria-pressed={modoAtual === 'senha'} onClick={() => (setModo('senha'), setValor(''), setErros({}))}>
                  <Lock size={15} aria-hidden="true" /> Senha da conta
                </button>
                <button type="button" className={modoAtual === 'codigo' ? 'is-ativo' : ''} aria-pressed={modoAtual === 'codigo'} onClick={() => (setModo('codigo'), setValor(''), setErros({}))}>
                  <Mail size={15} aria-hidden="true" /> Código por e-mail
                </button>
              </div>
            )}
            <fieldset disabled={enviando} className="form">
              {modoAtual === 'senha' ? (
                <>
                  <Campo id="vinc-senha" rotulo="Senha da sua conta Alex Sousa Tech" icone={Lock} type="password" autoComplete="current-password" value={valor} erro={erros.password} onChange={(e) => setValor(e.target.value)} />
                  <Link to="/conta/esqueci-senha" className="auth__esqueci">
                    Esqueci minha senha
                  </Link>
                </>
              ) : enviado || info.codeSent ? (
                <>
                  <Aviso tipo="ok">{enviado ? `Enviamos um código de 6 números para ${enviado.sentTo}. Ele vale por alguns minutos.` : 'Um código já foi enviado para o seu e-mail.'}</Aviso>
                  <Campo id="vinc-codigo" rotulo="Código recebido por e-mail" icone={MailCheck} inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" value={valor} erro={erros.code} onChange={(e) => setValor(e.target.value.replace(/\D/g, ''))} />
                  <button type="button" className="link-botao" onClick={pedirCodigo}>
                    Enviar outro código
                  </button>
                </>
              ) : (
                <button type="button" className="btn btn--contorno btn--bloco" onClick={pedirCodigo}>
                  <Mail size={18} aria-hidden="true" /> Enviar código para o meu e-mail
                </button>
              )}
            </fieldset>
            <Aviso>{erroForm}</Aviso>
            {(modoAtual === 'senha' || enviado || info.codeSent) && (
              <BotaoEnviar enviando={enviando} icone={Link2} textoEnviando="Conectando…">
                Confirmar e conectar
              </BotaoEnviar>
            )}
            <Link to="/conta/entrar" className="btn btn--fantasma btn--bloco">
              Cancelar
            </Link>
          </form>
        )}
      </Moldura>
    </SoAnonimo>
  );
}
