import DocumentoLegal from '../components/DocumentoLegal.jsx';
import { CAMINHO_PRIVACIDADE } from '../data/legal.js';
import { useSeo } from '../hooks/useSeo.js';
import { entidadesTrilha } from '../seo/schema.js';

// V4 F8: o texto vem do Gestão (versionado, com histórico e registro de aceites).
// Editado e publicado no painel: Sistema › Política de Privacidade. Mesmo endereço e mesmo SEO de antes.
export default function PoliticaPrivacidade() {
  useSeo({
    titulo: 'Política de Privacidade',
    descricao: 'Como a Alex Sousa Tech trata dados pessoais no site e no Gestão: dados tratados, envio de e-mails, armazenamento, segurança e direitos (LGPD).',
    caminho: CAMINHO_PRIVACIDADE,
    entidades: entidadesTrilha('Política de Privacidade', CAMINHO_PRIVACIDADE),
  });
  return <DocumentoLegal slug="politica-de-privacidade" caminho={CAMINHO_PRIVACIDADE} />;
}
