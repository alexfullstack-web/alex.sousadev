import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  ChevronDown,
  ClipboardList,
  CreditCard,
  Headset,
  House,
  Layers,
  Mail,
  Menu,
  MessagesSquare,
  Send,
  UserRound,
  UserRoundCog,
  X,
} from 'lucide-react';
import { EMPRESA, MENU } from '../data/empresa.js';
import { BotaoAparencia, PainelAparencia } from './Aparencia.jsx';
import Logo from './Logo.jsx';

// Ícones do menu (Lucide, nada de emoji).
const ICONES = {
  inicio: House,
  empresa: Building2,
  pessoa: UserRound,
  servicos: Layers,
  planos: CreditCard,
  atendimento: Headset,
  suporte: Headset,
  mensagens: MessagesSquare,
  orcamento: ClipboardList,
  contato: Mail,
};

const ativoNoGrupo = (item, pathname) => (item.filhos ?? [item]).some((f) => (f.to === '/' ? pathname === '/' : pathname === f.to || pathname.startsWith(`${f.to}/`)));

// V7 — Cabeçalho fixo: transparente no topo, vidro ao rolar, barra de progresso de leitura.
// Desktop: grupos com submenu (abre ao passar o mouse, no clique e pelo teclado), indicador da página ativa,
// atalhos de Suporte, Aparência e Área do Cliente. Celular: painel com foco preso, Esc fecha e a página não rola.
export default function Header() {
  const [aberto, setAberto] = useState(false);
  const [grupo, setGrupo] = useState(null); // submenu aberto no desktop
  const [rolou, setRolou] = useState(false);
  const { pathname } = useLocation();
  const raiz = useRef(null);
  const painel = useRef(null);
  const botao = useRef(null);
  const fechaGrupo = useRef(0);

  useEffect(() => {
    setAberto(false);
    setGrupo(null);
  }, [pathname]);

  // Estado "rolou" + progresso real de leitura da página (uma atualização por quadro).
  useEffect(() => {
    let quadro = 0;
    const medir = () => {
      quadro = 0;
      const y = window.scrollY;
      setRolou(y > 12);
      const total = document.documentElement.scrollHeight - window.innerHeight;
      raiz.current?.style.setProperty('--progresso', total > 0 ? Math.min(1, y / total).toFixed(4) : '0');
    };
    const aoRolar = () => {
      if (!quadro) quadro = requestAnimationFrame(medir);
    };
    medir();
    window.addEventListener('scroll', aoRolar, { passive: true });
    window.addEventListener('resize', aoRolar, { passive: true });
    return () => {
      cancelAnimationFrame(quadro);
      window.removeEventListener('scroll', aoRolar);
      window.removeEventListener('resize', aoRolar);
    };
  }, [pathname]);

  // Submenu do desktop: Esc fecha e devolve o foco; clique fora fecha.
  useEffect(() => {
    if (!grupo) return undefined;
    const tecla = (e) => {
      if (e.key === 'Escape') {
        raiz.current?.querySelector(`[data-grupo="${grupo}"]`)?.focus();
        setGrupo(null);
      }
    };
    const fora = (e) => {
      if (!raiz.current?.querySelector('.topo__nav')?.contains(e.target)) setGrupo(null);
    };
    document.addEventListener('keydown', tecla);
    document.addEventListener('pointerdown', fora);
    return () => {
      document.removeEventListener('keydown', tecla);
      document.removeEventListener('pointerdown', fora);
    };
  }, [grupo]);

  useEffect(() => {
    if (!aberto) return undefined;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focaveis = () => [...(painel.current?.querySelectorAll('a, button, input') ?? [])];
    focaveis()[0]?.focus();
    const tecla = (e) => {
      if (e.key === 'Escape') {
        setAberto(false);
        botao.current?.focus();
      }
      if (e.key === 'Tab') {
        const lista = [botao.current, ...focaveis()];
        const i = lista.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) {
          e.preventDefault();
          lista[lista.length - 1].focus();
        } else if (!e.shiftKey && i === lista.length - 1) {
          e.preventDefault();
          lista[0].focus();
        }
      }
    };
    document.addEventListener('keydown', tecla);
    return () => {
      document.body.style.overflow = anterior;
      document.removeEventListener('keydown', tecla);
    };
  }, [aberto]);

  const abrirGrupo = (rotulo) => {
    clearTimeout(fechaGrupo.current);
    setGrupo(rotulo);
  };
  const fecharGrupoDepois = () => {
    clearTimeout(fechaGrupo.current);
    fechaGrupo.current = setTimeout(() => setGrupo(null), 160);
  };

  return (
    <header ref={raiz} className={`topo${rolou ? ' topo--rolou' : ''}${aberto ? ' topo--aberto' : ''}`}>
      <div className="topo__barra">
        <Logo />
        <nav className="topo__nav" aria-label="Principal">
          <ul>
            {MENU.map((item) => {
              const Icone = ICONES[item.icone] ?? ArrowRight;
              const ativo = ativoNoGrupo(item, pathname);
              if (!item.filhos) {
                return (
                  <li key={item.to}>
                    <NavLink to={item.to} end={item.to === '/'} className="topo__link">
                      <Icone size={16} strokeWidth={1.9} aria-hidden="true" />
                      <span>{item.rotulo}</span>
                    </NavLink>
                  </li>
                );
              }
              const id = `sub-${item.icone}`;
              const subAberto = grupo === item.rotulo;
              return (
                <li key={item.rotulo} className="topo__grupo" onPointerEnter={(e) => e.pointerType === 'mouse' && abrirGrupo(item.rotulo)} onPointerLeave={(e) => e.pointerType === 'mouse' && fecharGrupoDepois()}>
                  <button
                    type="button"
                    data-grupo={item.rotulo}
                    className={`topo__link topo__link--grupo${ativo ? ' active' : ''}`}
                    aria-expanded={subAberto}
                    aria-controls={id}
                    onClick={() => (subAberto ? setGrupo(null) : abrirGrupo(item.rotulo))}
                  >
                    <Icone size={16} strokeWidth={1.9} aria-hidden="true" />
                    <span>{item.rotulo}</span>
                    <ChevronDown size={14} className="topo__seta" aria-hidden="true" />
                  </button>
                  <div id={id} className={`submenu${subAberto ? ' submenu--aberto' : ''}`} hidden={!subAberto}>
                    <ul>
                      {item.filhos.map((f) => {
                        const IconeF = ICONES[f.icone] ?? ArrowRight;
                        return (
                          <li key={f.to}>
                            <NavLink to={f.to} end className="submenu__link">
                              <span className="icone-caixa icone-caixa--p">
                                <IconeF size={17} strokeWidth={1.8} aria-hidden="true" />
                              </span>
                              <span className="submenu__texto">
                                <strong>{f.rotulo}</strong>
                                <small>{f.texto}</small>
                              </span>
                            </NavLink>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="topo__acoes">
          <Link to="/mensagens" className="topo__icone" aria-label="Mensagens e suporte" title="Mensagens e suporte">
            <MessagesSquare size={18} strokeWidth={1.9} aria-hidden="true" />
          </Link>
          <BotaoAparencia className="topo__icone" />
          <Link to="/conta" className="topo__conta" aria-label="Área do cliente">
            <UserRoundCog size={18} strokeWidth={1.9} aria-hidden="true" />
            <span>Área do cliente</span>
          </Link>
          <Link to="/orcamento" className="btn btn--primario btn--p topo__cta">
            Solicitar orçamento
          </Link>
          <button
            ref={botao}
            type="button"
            className="topo__menu"
            aria-expanded={aberto}
            aria-controls="menu-movel"
            aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}
            onClick={() => setAberto((a) => !a)}
          >
            <span className="topo__menu-icone" aria-hidden="true">
              {aberto ? <X size={22} /> : <Menu size={22} />}
            </span>
          </button>
        </div>
      </div>
      <span className="topo__progresso" aria-hidden="true" />

      <div id="menu-movel" ref={painel} className="menu-movel" hidden={!aberto}>
        <nav aria-label="Menu do celular">
          {MENU.map((item, i) => (
            <div key={item.rotulo} className="menu-movel__grupo" style={{ '--i': i }}>
              {item.filhos && <p className="menu-movel__titulo">{item.rotulo}</p>}
              <ul>
                {(item.filhos ?? [item]).map((f) => {
                  const Icone = ICONES[f.icone] ?? ArrowRight;
                  return (
                    <li key={f.to}>
                      <NavLink to={f.to} end className="menu-movel__link">
                        <span className="icone-caixa icone-caixa--p">
                          <Icone size={18} strokeWidth={1.8} aria-hidden="true" />
                        </span>
                        {f.rotulo}
                        <ArrowRight size={16} className="menu-movel__seta" aria-hidden="true" />
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="menu-movel__aparencia" style={{ '--i': MENU.length }}>
          <PainelAparencia compacto />
        </div>
        <div className="menu-movel__acoes" style={{ '--i': MENU.length + 1 }}>
          <Link to="/conta" className="btn btn--contorno btn--bloco">
            <UserRoundCog size={18} aria-hidden="true" /> Área do cliente
          </Link>
          <Link to="/orcamento" className="btn btn--primario btn--bloco">
            <Send size={18} aria-hidden="true" /> Solicitar orçamento
          </Link>
        </div>
        <p className="menu-movel__slogan">{EMPRESA.slogan}</p>
      </div>
    </header>
  );
}
