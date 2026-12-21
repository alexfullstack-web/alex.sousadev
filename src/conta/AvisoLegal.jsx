import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ScrollText } from 'lucide-react';
import Aviso from '../components/ui/Aviso.jsx';
import * as api from './api.js';

// V4 F8 — nova versão dos Termos de Uso ou da Política de Privacidade publicada depois do cadastro.
// O cliente lê e registra o aceite (Termos) e a ciência (Política). O registro guarda nome, e-mail,
// a versão, a data e o horário. Não bloqueia a conta.
export default function AvisoLegal() {
  const [situacao, setSituacao] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [feito, setFeito] = useState(false);

  useEffect(() => {
    let vivo = true;
    api
      .situacaoLegal()
      .then((s) => vivo && setSituacao(s))
      .catch(() => {}); // aviso complementar: sem falha visível
    return () => {
      vivo = false;
    };
  }, []);

  if (feito) return <Aviso tipo="ok">Obrigado! Registramos o seu aceite.</Aviso>;
  if (!situacao?.pending) return null;
  const pendentes = [
    situacao.TERMS.pending && { ...situacao.TERMS, rotulo: 'Termos de Uso', caminho: '/termos-de-uso' },
    situacao.PRIVACY.pending && { ...situacao.PRIVACY, rotulo: 'Política de Privacidade', caminho: '/politica-de-privacidade' },
  ].filter(Boolean);

  async function aceitar() {
    setEnviando(true);
    setErro('');
    try {
      const s = await api.aceitarLegal(pendentes.map((p) => p.versionId));
      setSituacao(s);
      setFeito(!s.pending);
    } catch (e) {
      setErro(e.message);
      api.situacaoLegal().then(setSituacao).catch(() => {});
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Aviso tipo="info" className="aviso-legal">
      <p>
        <strong>Atualizamos {pendentes.length > 1 ? 'nossos documentos' : pendentes[0].rotulo === 'Termos de Uso' ? 'os Termos de Uso' : 'a Política de Privacidade'}.</strong> Leia antes de continuar:
      </p>
      <ul className="aviso-legal__lista">
        {pendentes.map((p) => (
          <li key={p.caminho}>
            <Link to={p.caminho} target="_blank" rel="noopener">
              <ScrollText size={15} aria-hidden="true" /> {p.rotulo} — versão {p.version}
            </Link>
            {p.changeSummary && <span className="aviso-legal__mudou"> O que mudou: {p.changeSummary}</span>}
          </li>
        ))}
      </ul>
      <p className="aviso-legal__nota">
        Ao confirmar, você {[situacao.TERMS.pending && 'aceita os Termos de Uso', situacao.PRIVACY.pending && 'declara estar ciente da Política de Privacidade'].filter(Boolean).join(' e ')}.
      </p>
      {erro && <p className="aviso-legal__erro">{erro}</p>}
      <div>
        <button type="button" className="btn btn--primario btn--p" onClick={aceitar} disabled={enviando}>
          {enviando ? 'Registrando…' : situacao.TERMS.pending ? 'Li e aceito' : 'Estou ciente'}
        </button>
      </div>
    </Aviso>
  );
}
