import DocumentoLegal from '../components/DocumentoLegal.jsx';
import { CAMINHO_TERMOS } from '../data/legal.js';
import { useSeo } from '../hooks/useSeo.js';
import { entidadesTrilha } from '../seo/schema.js';

// V4 F8: o texto vem do Gestão (versionado, com histórico e registro de aceites).
// Editado e publicado no painel: Sistema › Termos de Uso. Mesmo endereço e mesmo SEO de antes.
export default function TermosUso() {
  useSeo({
    titulo: 'Termos de Uso',
    descricao: 'Regras de uso do site da Alex Sousa Tech e do Gestão: pedidos de orçamento, acesso por convite, segurança e propriedade intelectual.',
    caminho: CAMINHO_TERMOS,
    entidades: entidadesTrilha('Termos de Uso', CAMINHO_TERMOS),
  });
  return <DocumentoLegal slug="termos-de-uso" caminho={CAMINHO_TERMOS} />;
}
