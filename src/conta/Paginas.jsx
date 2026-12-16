import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, Fingerprint, IdCard, KeyRound, Lock, LogIn, Mail, MailCheck, Phone, ShieldCheck, UserPlus, UserRound, X } from 'lucide-react';
import Aviso from '../components/ui/Aviso.jsx';
import { CAMINHO_PRIVACIDADE, CAMINHO_TERMOS } from '../data/legal.js';
import { useSeo } from '../hooks/useSeo.js';
import * as api from './api.js';
import { ContaProvider, useConta } from './ContaContext.jsx';
import { AVISOS_GOOGLE, BotaoGoogle } from './Google.jsx';
import { BotaoEnviar, Campo, digitos, mascaraCPF, mascaraTelefone, Moldura, REGRAS_SENHA, RegrasSenha, SoAnonimo } from './ui.jsx';
import '../styles/conta.css';

// =============================================================================
// Área do Cliente — telas de entrada (V7: Google + e-mail), cadastro e recuperação de senha.
// O painel (menu lateral e seções) fica em Painel.jsx.
// =============================================================================

function LinksLegais() {
  return (
    <p className="auth__legal">
      <Link to={CAMINHO_PRIVACIDADE}>Política de Privacidade</Link> · <Link to={CAMINHO_TERMOS}>Termos de Uso</Link>
    </p>
  );
}

// ---------------------------------------------------------------------------
// Rotas /conta: a sessão só é carregada aqui dentro
export function ContaLayout() {
  return (
    <ContaProvider>
      <Outlet />
    </ContaProvider>
  );
}

// ---------------------------------------------------------------------------
// Entrar
// ---------------------------------------------------------------------------
export function Entrar() {
  useSeo({ titulo: 'Entrar na área do cliente', caminho: '/conta/entrar', noindex: true, descricao: 'Acesse sua conta na área do cliente da Alex Sousa Tech com o Google ou com e-mail e senha.' });
  const { entrar } = useConta();
  const navigate = useNavigate();
  const volta = AVISOS_GOOGLE[new URLSearchParams(useLocation().search).get('google')];
  const [comEmail, setComEmail] = useState(false);
  const [v, setV] = useState({ email: '', password: '' });
  const [erros, setErros] = useState({});
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    const f = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) f.email = 'Informe um e-mail válido.';
    if (!v.password) f.password = 'Informe a senha.';
    setErros(f);
    setErro('');
    if (Object.keys(f).length) return;
    setEnviando(true);
    try {
      await entrar({ email: v.email.trim(), password: v.password });
      navigate('/conta', { replace: true });
    } catch (err) {
      setErro(err.message);
      setV((x) => ({ ...x, password: '' }));
    } finally {
      setEnviando(false);
    }
  }

  // Tela inicial da Área do Cliente: Google em destaque; e-mail e senha como alternativa.
  return (
    <SoAnonimo>
      <Moldura
        titulo="Bem-vindo à Área do Cliente"
        texto="Acompanhe suas plataformas, assinaturas, pagamentos e conversas com a equipe em um só lugar."
        icone={LogIn}
        rodape={
          <>
            <p>
              Ainda não tem conta? <Link to="/conta/cadastro">Criar conta</Link>
            </p>
            <LinksLegais />
          </>
        }
      >
        {volta && <Aviso tipo={volta.tipo}>{volta.texto}</Aviso>}
        <BotaoGoogle aoErro={setErro} />
        <div className="auth__divisor" role="separator">
          <span>ou</span>
        </div>
        {!comEmail && !erros.email && !erros.password ? (
          <>
            <button type="button" className="btn btn--contorno btn--g btn--bloco" onClick={() => setComEmail(true)}>
              <Mail size={18} aria-hidden="true" /> Entrar com e-mail e senha
            </button>
            <Aviso>{erro}</Aviso>
            <p className="auth__recuperar">
              <KeyRound size={15} aria-hidden="true" /> Não consegue entrar? <Link to="/conta/esqueci-senha">Recuperar acesso</Link>
            </p>
          </>
        ) : (
          <form className="form" onSubmit={enviar} noValidate>
            <fieldset disabled={enviando} className="form">
              <Campo id="entrar-email" rotulo="E-mail" icone={Mail} type="email" autoComplete="email" inputMode="email" placeholder="voce@email.com" autoFocus value={v.email} erro={erros.email} onChange={(e) => setV({ ...v, email: e.target.value })} />
              <div className="auth__senha">
                <Campo id="entrar-senha" rotulo="Senha" icone={Lock} type="password" autoComplete="current-password" value={v.password} erro={erros.password} onChange={(e) => setV({ ...v, password: e.target.value })} />
                <Link to="/conta/esqueci-senha" className="auth__esqueci">
                  Esqueci minha senha
                </Link>
              </div>
            </fieldset>
            <Aviso>{erro}</Aviso>
            <BotaoEnviar enviando={enviando} icone={LogIn} textoEnviando="Entrando…">
              Entrar
            </BotaoEnviar>
          </form>
        )}
        <p className="auth__seguranca">
          <ShieldCheck size={15} aria-hidden="true" /> Acesso protegido: o login com Google é validado no servidor e a sessão fica em um cookie seguro.
        </p>
      </Moldura>
    </SoAnonimo>
  );
}

// ---------------------------------------------------------------------------
// Cadastro
// ---------------------------------------------------------------------------
export function Cadastro() {
  useSeo({ titulo: 'Criar conta', caminho: '/conta/cadastro', noindex: true, descricao: 'Crie sua conta na área do cliente da Alex Sousa Tech.' });
  const { cadastrar } = useConta();
  const [v, setV] = useState({ name: '', email: '', phone: '', cpf: '', password: '', confirmPassword: '', acceptTerms: false });
  const [erros, setErros] = useState({});
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const muda = (campo, fn = (x) => x) => (e) => {
    const valor = fn(e.target.type === 'checkbox' ? e.target.checked : e.target.value);
    setV((x) => ({ ...x, [campo]: valor }));
    setErros((x) => ({ ...x, [campo]: undefined }));
  };

  async function enviar(e) {
    e.preventDefault();
    const f = {};
    if (!/\S+\s+\S+/.test(v.name.trim())) f.name = 'Informe nome e sobrenome.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) f.email = 'Informe um e-mail válido.';
    if (!/^[1-9]{2}\d{8,9}$/.test(digitos(v.phone))) f.phone = 'Telefone com DDD.';
    if (v.cpf && digitos(v.cpf).length !== 11) f.cpf = 'CPF com 11 dígitos.';
    if (!REGRAS_SENHA.every((r) => r.teste(v.password))) f.password = 'A senha não atende aos requisitos.';
    if (v.password !== v.confirmPassword) f.confirmPassword = 'A confirmação não confere com a senha.';
    if (!v.acceptTerms) f.acceptTerms = 'É preciso aceitar os Termos de Uso e a Política de Privacidade.';
    setErros(f);
    setErro('');
    if (Object.keys(f).length) return;
    setEnviando(true);
    try {
      // Com a sessão aberta, SoAnonimo leva para /conta.
      await cadastrar({ ...v, name: v.name.trim(), email: v.email.trim(), cpf: v.cpf || undefined });
    } catch (err) {
      if (Object.keys(err.campos ?? {}).length) setErros(err.campos);
      else setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <SoAnonimo>
      <Moldura
        titulo="Criar conta"
        texto="Com a conta você acompanha seus dados e, quando estiverem disponíveis, suas assinaturas e pagamentos."
        icone={UserPlus}
        rodape={
          <>
            <p>
              Já tem conta? <Link to="/conta/entrar">Entrar</Link>
            </p>
            <LinksLegais />
          </>
        }
      >
        <BotaoGoogle texto="Criar conta com Google" aoErro={setErro} />
        <div className="auth__divisor" role="separator">
          <span>ou preencha os dados</span>
        </div>
        <form className="form" onSubmit={enviar} noValidate>
          <fieldset disabled={enviando} className="form-grade">
            <Campo id="cad-nome" rotulo="Nome completo *" icone={UserRound} largo autoComplete="name" maxLength={120} value={v.name} erro={erros.name} onChange={muda('name')} />
            <Campo id="cad-email" rotulo="E-mail *" icone={Mail} type="email" autoComplete="email" inputMode="email" maxLength={160} value={v.email} erro={erros.email} onChange={muda('email')} />
            <Campo id="cad-telefone" rotulo="Telefone *" icone={Phone} type="tel" autoComplete="tel" inputMode="tel" placeholder="(00) 00000-0000" value={v.phone} erro={erros.phone} onChange={muda('phone', mascaraTelefone)} />
            <Campo id="cad-cpf" rotulo="CPF" icone={IdCard} largo inputMode="numeric" placeholder="000.000.000-00" value={v.cpf} erro={erros.cpf} dica="Opcional agora. Será pedido para gerar cobranças." onChange={muda('cpf', mascaraCPF)} />
            <Campo id="cad-senha" rotulo="Senha *" icone={Lock} type="password" autoComplete="new-password" value={v.password} erro={erros.password} onChange={muda('password')} />
            <Campo id="cad-confirmar" rotulo="Confirme a senha *" icone={Lock} type="password" autoComplete="new-password" value={v.confirmPassword} erro={erros.confirmPassword} onChange={muda('confirmPassword')} />
            <div className="campo--largo">
              <RegrasSenha senha={v.password} />
            </div>
            <div className="campo--largo">
              <label className={`check${erros.acceptTerms ? ' check--erro' : ''}`}>
                <input id="cad-termos" type="checkbox" checked={v.acceptTerms} onChange={muda('acceptTerms')} aria-describedby={erros.acceptTerms ? 'cad-termos-erro' : undefined} />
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
              {erros.acceptTerms && (
                <p className="campo__erro" id="cad-termos-erro">
                  {erros.acceptTerms}
                </p>
              )}
            </div>
          </fieldset>
          <Aviso>{erro}</Aviso>
          <BotaoEnviar enviando={enviando} icone={UserPlus} textoEnviando="Criando…">
            Criar conta
          </BotaoEnviar>
        </form>
      </Moldura>
    </SoAnonimo>
  );
}

// ---------------------------------------------------------------------------
// Esqueci a senha / Redefinir
// ---------------------------------------------------------------------------
export function EsqueciSenha() {
  useSeo({ titulo: 'Recuperar senha', caminho: '/conta/esqueci-senha', noindex: true, descricao: 'Receba um link para criar uma nova senha.' });
  const [email, setEmail] = useState('');
  const [erroCampo, setErroCampo] = useState('');
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setErro('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return setErroCampo('Informe um e-mail válido.');
    setErroCampo('');
    setEnviando(true);
    try {
      const r = await api.pedirRedefinicao(email.trim());
      setOk(r.message);
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  const voltar = (
    <Link to="/conta/entrar" className="auth__voltar">
      <ArrowLeft size={16} aria-hidden="true" /> Voltar para entrar
    </Link>
  );

  if (ok) {
    return (
      <Moldura titulo="Confira seu e-mail" icone={MailCheck} tom="ok" rodape={voltar}>
        <Aviso tipo="ok">
          <p>{ok}</p>
          <p>O link vale por 30 minutos. Confira também a caixa de spam.</p>
        </Aviso>
      </Moldura>
    );
  }

  return (
    <Moldura titulo="Recuperar senha" texto="Informe o e-mail da sua conta. Enviaremos um link para você criar uma nova senha." icone={KeyRound} rodape={voltar}>
      <form className="form" onSubmit={enviar} noValidate>
        <fieldset disabled={enviando} className="form">
          <Campo id="esqueci-email" rotulo="E-mail" icone={Mail} type="email" autoComplete="email" inputMode="email" placeholder="voce@email.com" value={email} erro={erroCampo} onChange={(e) => setEmail(e.target.value)} />
        </fieldset>
        <Aviso>{erro}</Aviso>
        <BotaoEnviar enviando={enviando} icone={Mail}>
          Enviar link
        </BotaoEnviar>
      </form>
    </Moldura>
  );
}

export function RedefinirSenha() {
  useSeo({ titulo: 'Nova senha', caminho: '/conta/redefinir-senha', noindex: true, descricao: 'Crie uma nova senha para sua conta.' });
  const { hash } = useLocation();
  // O token vem depois do "#" (não chega a servidores nem a outros sites); sai da barra de endereço logo ao abrir.
  const [tokenLink] = useState(() => new URLSearchParams(hash.slice(1)).get('token') || '');
  useEffect(() => {
    if (hash) window.history.replaceState(null, '', window.location.pathname);
  }, [hash]);
  const [v, setV] = useState({ password: '', confirmPassword: '' });
  const [erros, setErros] = useState({});
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    const f = {};
    if (!REGRAS_SENHA.every((r) => r.teste(v.password))) f.password = 'A senha não atende aos requisitos.';
    if (v.password !== v.confirmPassword) f.confirmPassword = 'A confirmação não confere com a senha.';
    setErros(f);
    setErro('');
    if (Object.keys(f).length) return;
    setEnviando(true);
    try {
      await api.redefinirSenha({ token: tokenLink, ...v });
      setOk(true);
    } catch (err) {
      if (Object.keys(err.campos ?? {}).length) setErros(err.campos);
      else setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  const voltar = (
    <Link to="/conta/entrar" className="auth__voltar">
      <ArrowLeft size={16} aria-hidden="true" /> Voltar para entrar
    </Link>
  );

  if (!tokenLink) {
    return (
      <Moldura titulo="Link inválido" texto="Este link de redefinição está incompleto. Peça um novo link." icone={X} tom="erro" rodape={voltar}>
        <Link to="/conta/esqueci-senha" className="btn btn--primario btn--g btn--bloco">
          <KeyRound size={18} aria-hidden="true" /> Pedir novo link
        </Link>
      </Moldura>
    );
  }
  if (ok) {
    return (
      <Moldura titulo="Senha redefinida" texto="Sua nova senha já vale. Por segurança, as sessões abertas em outros aparelhos foram encerradas." icone={BadgeCheck} tom="ok">
        <Link to="/conta/entrar" className="btn btn--primario btn--g btn--bloco">
          <LogIn size={18} aria-hidden="true" /> Entrar
        </Link>
      </Moldura>
    );
  }
  return (
    <Moldura titulo="Criar nova senha" texto="Escolha uma senha forte que você ainda não usou nesta conta." icone={Fingerprint} rodape={voltar}>
      <form className="form" onSubmit={enviar} noValidate>
        <fieldset disabled={enviando} className="form">
          <Campo id="nova-senha" rotulo="Nova senha" icone={Lock} type="password" autoComplete="new-password" value={v.password} erro={erros.password} onChange={(e) => setV({ ...v, password: e.target.value })} />
          <Campo id="nova-confirmar" rotulo="Confirme a nova senha" icone={Lock} type="password" autoComplete="new-password" value={v.confirmPassword} erro={erros.confirmPassword} onChange={(e) => setV({ ...v, confirmPassword: e.target.value })} />
          <RegrasSenha senha={v.password} />
        </fieldset>
        <Aviso>
          {erro}
          {erro && (
            <>
              {' '}
              <Link to="/conta/esqueci-senha">Pedir novo link</Link>
            </>
          )}
        </Aviso>
        <BotaoEnviar enviando={enviando} icone={KeyRound} textoEnviando="Salvando…">
          Salvar nova senha
        </BotaoEnviar>
      </form>
    </Moldura>
  );
}

