// Dados estruturados (JSON-LD).
// V4.1 Fase 7: Alex Sousa Tech é uma MARCA (schema.org/Brand) de Alex Sousa, não uma empresa constituída.
// Por isso não há "Organization", CNPJ, razão social, endereço comercial ou registro: a pessoa responsável
// (Alex Sousa) é quem publica o site e presta os serviços, e a marca aparece ligada a ela.
import { SITE_URL } from '../config.js';
import { CONTATO, MARCA_OFICIAL, SERVICOS } from '../data/empresa.js';
import { CAMINHO_SOBRE, DESCRICAO_PADRAO, FOTO_FUNDADOR, FUNDADOR, LOGO, MARCA, PROFISSAO, REDES_OFICIAIS, SLOGAN } from './marca.js';

export const ID_MARCA = `${SITE_URL}/#marca`;
export const ID_PESSOA = `${SITE_URL}/#alex-sousa`;
export const ID_WEBSITE = `${SITE_URL}/#website`;

const marca = () => ({
  '@type': 'Brand',
  '@id': ID_MARCA,
  name: MARCA,
  url: `${SITE_URL}/`,
  slogan: SLOGAN,
  description: DESCRICAO_PADRAO,
  logo: { '@type': 'ImageObject', url: LOGO.url, width: LOGO.largura, height: LOGO.altura },
  image: LOGO.url,
});

const pessoa = () => ({
  '@type': 'Person',
  '@id': ID_PESSOA,
  name: FUNDADOR,
  url: `${SITE_URL}${CAMINHO_SOBRE}`,
  jobTitle: PROFISSAO,
  image: FOTO_FUNDADOR,
  email: CONTATO.email,
  brand: { '@id': ID_MARCA },
  // Só a cidade informada pelo Alex (sem endereço): o atendimento é online.
  homeLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: MARCA_OFICIAL.cidade, addressRegion: MARCA_OFICIAL.uf, addressCountry: 'BR' } },
  contactPoint: [{ '@type': 'ContactPoint', contactType: 'customer support', email: CONTATO.email, telephone: `+${CONTATO.whatsapp}`, availableLanguage: 'Portuguese' }],
  sameAs: REDES_OFICIAIS,
});

export function entidadesGlobais() {
  return [
    marca(),
    pessoa(),
    {
      '@type': 'WebSite',
      '@id': ID_WEBSITE,
      name: MARCA,
      url: `${SITE_URL}/`,
      inLanguage: 'pt-BR',
      publisher: { '@id': ID_PESSOA },
      about: { '@id': ID_MARCA },
    },
  ];
}

export function entidadesSobre() {
  const url = `${SITE_URL}${CAMINHO_SOBRE}`;
  return [
    {
      '@type': 'ProfilePage',
      '@id': `${url}#pagina`,
      url,
      name: `Sobre ${FUNDADOR}, criador da marca ${MARCA}`,
      inLanguage: 'pt-BR',
      isPartOf: { '@id': ID_WEBSITE },
      mainEntity: { '@id': ID_PESSOA },
    },
  ];
}

export function entidadesServicos() {
  return [
    {
      '@type': 'ItemList',
      '@id': `${SITE_URL}/servicos#lista`,
      name: `Serviços da ${MARCA}`,
      itemListElement: SERVICOS.map((s, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: { '@type': 'Service', name: s.nome, description: s.descricao, provider: { '@id': ID_PESSOA }, brand: { '@id': ID_MARCA }, url: `${SITE_URL}/servicos#${s.id}` },
      })),
    },
  ];
}

const trilha = (itens) => ({
  '@type': 'BreadcrumbList',
  itemListElement: itens.map(([nome, caminho], i) => ({ '@type': 'ListItem', position: i + 1, name: nome, item: `${SITE_URL}${caminho}` })),
});

export const entidadesTrilha = (nome, caminho) => [trilha([['Início', '/'], [nome, caminho]])];

// Só usa o que está cadastrado no Gestão: sem clientes, notas ou resultados inventados.
