import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowLeft, Boxes, Check, Eye, EyeOff, Repeat, ShieldCheck, UserRound } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import { EMPRESA } from '../data/empresa.js';
import { useConta } from './ContaContext.jsx';

// Peças compartilhadas da Área do Cliente (telas de entrada e painel).
// ---------------------------------------------------------------------------
// Utilidades de formulário (a validação de verdade é sempre no servidor)
// ---------------------------------------------------------------------------
export const digitos = (v) => String(v ?? '').replace(/\D/g, '');
export function mascaraTelefone(v) {
  const d = digitos(v).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
export function mascaraCPF(v) {
  const d = digitos(v).slice(0, 11);
  return d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}
export const REGRAS_SENHA = [
  { teste: (s) => s.length >= 10, texto: 'Pelo menos 10 caracteres' },
  { teste: (s) => /[a-z]/.test(s), texto: 'Uma letra minúscula' },
  { teste: (s) => /[A-Z]/.test(s), texto: 'Uma letra maiúscula' },
  { teste: (s) => /\d/.test(s), texto: 'Um número' },
];

// Campo com ícone, mensagens de erro/dica ligadas por aria-describedby e,
// para senhas, botão de mostrar/ocultar.
export function Campo({ id, rotulo, erro, dica, largo, icone: Icone, type = 'text', ...props }) {
  const [visivel, setVisivel] = useState(false);
  const senha = type === 'password';
  const ids = [erro && `${id}-erro`, dica && `${id}-dica`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`campo${largo ? ' campo--largo' : ''}`}>
      <label htmlFor={id}>{rotulo}</label>
      <div className={`campo__controle${Icone ? ' campo__controle--icone' : ''}${senha ? ' campo__controle--acao' : ''}`}>
        {Icone && <Icone size={18} className="campo__icone" aria-hidden="true" />}
        <input id={id} type={senha && visivel ? 'text' : type} aria-invalid={Boolean(erro)} aria-describedby={ids} {...props} />
        {senha && (
          <button type="button" className="campo__acao" onClick={() => setVisivel((x) => !x)} aria-label={visivel ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={visivel} aria-controls={id}>
            {visivel ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        )}
      </div>
      {dica && !erro && (
        <p className="campo__dica" id={`${id}-dica`}>
          {dica}
        </p>
      )}
      {erro && (
        <p className="campo__erro" id={`${id}-erro`}>
          {erro}
        </p>
      )}
    </div>
  );
}

// Requisitos da senha e uma barra de força que só conta esses mesmos requisitos.
export function RegrasSenha({ senha }) {
  const atendidos = REGRAS_SENHA.filter((r) => r.teste(senha)).length;
  return (
    <div className="regras-senha">
      <div className="forca" data-nivel={senha ? atendidos : 0} aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
      <ul className="regras" aria-label="Requisitos da senha">
        {REGRAS_SENHA.map((r) => (
          <li key={r.texto} className={r.teste(senha) ? 'ok' : undefined}>
            <span className="regras__marca">
              <Check size={12} strokeWidth={3} aria-hidden="true" />
            </span>
            {r.texto}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BotaoEnviar({ enviando, icone: Icone, children, textoEnviando = 'Enviando…' }) {
  return (
    <button type="submit" className="btn btn--primario btn--g btn--bloco" disabled={enviando} aria-busy={enviando}>
      {enviando ? <span className="btn__carregando" aria-hidden="true" /> : <Icone size={18} aria-hidden="true" />}
      {enviando ? textoEnviando : children}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Moldura das telas de autenticação: painel da marca + cartão do formulário
// ---------------------------------------------------------------------------
const VANTAGENS = [
  { icone: Boxes, texto: 'Acesse as plataformas liberadas para você' },
  { icone: Repeat, texto: 'Acompanhe assinaturas, pagamentos e conversas' },
  { icone: ShieldCheck, texto: 'Entre com o Google ou com e-mail e senha, com segurança' },
];

export function Moldura({ titulo, texto, icone: Icone = UserRound, children, rodape, tom }) {
  return (
    <div className="auth">
      <header className="auth__topo">
        <Logo />
        <Link to="/" className="btn btn--fantasma btn--p">
          <ArrowLeft size={16} aria-hidden="true" /> <span>Voltar ao site</span>
        </Link>
      </header>
      <div className="auth__grade">
        <aside className="auth__lado" aria-label={`Sobre a área do cliente da ${EMPRESA.nome}`}>
          <div className="auth__decoracao" aria-hidden="true">
            <span className="auth__orbita" />
            <span className="auth__orbita auth__orbita--2" />
            <span className="auth__nucleo">
              <img src="/img/site/logo-as.webp" alt="" width="480" height="240" />
            </span>
          </div>
          <span className="rotulo">Área do cliente</span>
          <p className="auth__lado-titulo">
            Tudo da sua conta <span className="texto-gradiente">em um só lugar</span>.
          </p>
          <ul className="auth__vantagens">
            {VANTAGENS.map(({ icone: I, texto: t }) => (
              <li key={t}>
                <span className="icone-caixa icone-caixa--p">
                  <I size={17} strokeWidth={1.8} aria-hidden="true" />
                </span>
                {t}
              </li>
            ))}
          </ul>
          <p className="auth__slogan">{EMPRESA.slogan}</p>
        </aside>

        <section className="auth__cartao" aria-labelledby="conta-titulo">
          <span className={`auth__icone${tom === 'ok' ? ' auth__icone--ok' : tom === 'erro' ? ' auth__icone--erro' : ''}`} aria-hidden="true">
            <Icone size={24} strokeWidth={1.8} />
          </span>
          <h1 id="conta-titulo">{titulo}</h1>
          {texto && <p className="auth__texto">{texto}</p>}
          {children}
          {rodape && <div className="auth__rodape">{rodape}</div>}
        </section>
      </div>
    </div>
  );
}

export function SoAnonimo({ children, destino = '/conta' }) {
  const { estado } = useConta();
  if (estado === 'carregando') return <Carregando />;
  if (estado === 'indisponivel') return <ContaIndisponivel />;
  if (estado === 'logado') return <Navigate to={destino} replace />;
  return children;
}

// Tela de carregamento da área do cliente (enquanto a sessão é recuperada pelo cookie).
export function Carregando() {
  return (
    <section className="conta-carregando" aria-busy="true" role="status">
      <div className="conta-carregando__marca" aria-hidden="true">
        <span className="conta-carregando__anel" />
        <img src="/img/site/logo-as.webp" alt="" width="480" height="240" />
      </div>
      <p>Carregando sua conta…</p>
      <div className="barra-carregando" aria-hidden="true" />
    </section>
  );
}


// Para onde ir depois de entrar (guardado pelo painel quando a pessoa chega sem sessão).
export const DESTINO = 'ast:conta:destino';
export function destinoDepoisDeEntrar() {
  try {
    const d = sessionStorage.getItem(DESTINO);
    sessionStorage.removeItem(DESTINO);
    return d && d.startsWith('/conta') ? d : '/conta';
  } catch {
    return '/conta';
  }
}


// V4 F10: a sessão não pôde ser conferida agora (limite de acessos, sem internet, servidor fora do ar).
// A pessoa continua logada: nada é apagado e ela tenta de novo quando quiser.
export function ContaIndisponivel() {
  const { falha, tentarDeNovo } = useConta();
  return (
    <section className="conta-carregando" role="alert">
      <div className="conta-carregando__marca" aria-hidden="true">
        <img src="/img/site/logo-as.webp" alt="" width="480" height="240" />
      </div>
      <p>{falha || 'Não foi possível carregar sua conta agora.'}</p>
      <button type="button" className="btn btn--primario btn--p" onClick={tentarDeNovo}>
        Tentar de novo
      </button>
    </section>
  );
}
