import { useState } from 'react';
import { BadgeCheck, Headset } from 'lucide-react';
import { urlDaApi } from '../lib/suporte.js';

// =============================================================================
// Chat 3.0 — foto e identificação de quem fala: a Mariana (assistente virtual oficial) ou uma pessoa
// da equipe. As duas nunca se confundem: a Mariana tem o selo de assistente oficial e a pessoa o
// selo de atendimento humano.
// =============================================================================

const iniciais = (nome = '') =>
  nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || '?';

export function Avatar({ perfil, tamanho = 36, status = null, className = '' }) {
  const [falhou, setFalhou] = useState(false);
  // V7: o contato "Equipe Alex Sousa Tech" usa o logotipo da marca.
  const equipe = perfil?.kind === 'TEAM';
  const url = equipe ? '/img/site/logo-as.webp' : urlDaApi(perfil?.avatarUrl);
  const humano = perfil?.kind === 'HUMAN' || equipe;
  return (
    <span className={`cv-avatar${humano ? ' cv-avatar--humano' : ''}${equipe ? ' cv-avatar--equipe' : ''} ${className}`} style={{ width: tamanho, height: tamanho }} aria-hidden="true">
      {url && !falhou ? (
        <img src={url} alt="" width={tamanho} height={tamanho} loading="lazy" decoding="async" onError={() => setFalhou(true)} />
      ) : (
        <span className="cv-avatar__iniciais" style={{ fontSize: Math.round(tamanho * 0.38) }}>
          {iniciais(perfil?.name)}
        </span>
      )}
      {status && <span className={`cv-avatar__status cv-avatar__status--${status}`} />}
    </span>
  );
}

// "Assistente oficial" (Mariana) ou "Atendimento humano" (equipe).
export function Selo({ perfil, compacto = false }) {
  if (!perfil) return null;
  if (perfil.kind === 'HUMAN' || perfil.kind === 'TEAM') {
    return (
      <span className="cv-selo cv-selo--humano" title="Pessoa da equipe Alex Sousa Tech">
        <Headset size={12} aria-hidden="true" /> {compacto ? 'Equipe' : 'Atendimento humano'}
      </span>
    );
  }
  return (
    <span className="cv-selo" title="Assistente virtual oficial da Alex Sousa Tech">
      <BadgeCheck size={12} aria-hidden="true" /> {compacto ? 'Oficial' : 'Assistente oficial'}
    </span>
  );
}

// Status da Mariana → ponto do avatar.
export const tomAssistente = (perfil) => (perfil?.status === 'ONLINE' ? 'on' : perfil?.status === 'PAUSED' ? 'pausa' : 'off');
