/* Conteúdo institucional da Alex Sousa Tech.
   Regra: só fatos verdadeiros. Nada de tamanho de equipe, tempo de mercado, clientes,
   números, depoimentos ou resultados que não existam. */

export const EMPRESA = {
  nome: 'Alex Sousa Tech',
  slogan: 'Desenvolvimento • Tecnologia • Inovação',
  // V4.1 Fase 7: Alex Sousa Tech é uma MARCA de tecnologia, não uma empresa aberta. Nada de CNPJ ou registro.
  posicionamento: 'Marca de tecnologia de Alex Sousa, desenvolvedor Full Stack: sites, sistemas web e soluções digitais sob medida, com atendimento online.',
};

// V4.1 Fase 7 — apresentação oficial (texto do Alex). Usada na página /empresa, nos dados de SEO e nos perfis digitais.
// Regra: não apresentar a marca como empresa constituída, não inventar CNPJ, registro ou dados jurídicos.
export const MARCA_OFICIAL = {
  nome: 'Alex Sousa Tech',
  natureza: 'Marca de tecnologia e identidade profissional',
  responsavel: 'Alex Sousa',
  profissao: 'Desenvolvedor Full Stack',
  atendimento: 'Online',
  cidade: 'Porto Alegre do Piauí',
  uf: 'PI',
  situacao: 'Não possui empresa aberta: Alex Sousa Tech é uma marca, não uma pessoa jurídica.',
  apresentacao:
    'A Alex Sousa Tech é uma marca de tecnologia utilizada por Alex Sousa para apresentar seus trabalhos, projetos e soluções digitais na área de desenvolvimento Full Stack. A marca oferece serviços de desenvolvimento de sites, sistemas web, lojas virtuais, cardápios digitais, automações e soluções tecnológicas personalizadas. O atendimento é realizado online.',
  // Versão curta para bios (Instagram, GitHub, WhatsApp Business): até 150 caracteres.
  bio: 'Marca de tecnologia de Alex Sousa, dev Full Stack. Sites, sistemas, lojas virtuais e automações. Atendimento online.',
};

// Canais reais, os mesmos que já estavam configurados no site.
export const CONTATO = {
  email: 'alexsousadev.21@gmail.com',
  whatsapp: '5599984686139',
  whatsappRotulo: '(99) 98468-6139',
  instagram: 'https://instagram.com/alex.sousadev',
  instagramUsuario: '@alex.sousadev',
  github: 'https://github.com/alexfullstack-web',
  githubUsuario: 'alexfullstack-web',
};

export const linkWhatsapp = (mensagem = 'Olá! Vim pelo site da Alex Sousa Tech e gostaria de falar sobre um projeto.') =>
  `https://wa.me/${CONTATO.whatsapp}?text=${encodeURIComponent(mensagem)}`;

export const NAV = [
  { to: '/', rotulo: 'Início' },
  { to: '/empresa', rotulo: 'A marca' },
  { to: '/sobre-alex-sousa', rotulo: 'Sobre' },
  { to: '/servicos', rotulo: 'Serviços' },
  { to: '/planos', rotulo: 'Planos' },
  { to: '/atendimento', rotulo: 'Atendimento' },
  { to: '/contato', rotulo: 'Contato' },
];

// V7 — menu principal agrupado (o NAV acima continua para o rodapé e as páginas que listam tudo).
// "icone" é o nome do ícone Lucide usado no Header (mapeado lá).
export const MENU = [
  { to: '/', rotulo: 'Início', icone: 'inicio' },
  {
    to: '/empresa',
    rotulo: 'A marca',
    icone: 'empresa',
    filhos: [
      { to: '/empresa', rotulo: 'A marca', texto: 'O que é a Alex Sousa Tech e como trabalhamos', icone: 'empresa' },
      { to: '/sobre-alex-sousa', rotulo: 'Sobre Alex Sousa', texto: 'O desenvolvedor por trás da marca', icone: 'pessoa' },
    ],
  },
  { to: '/servicos', rotulo: 'Serviços', icone: 'servicos' },
  { to: '/planos', rotulo: 'Planos', icone: 'planos' },
  {
    to: '/atendimento',
    rotulo: 'Atendimento',
    icone: 'atendimento',
    filhos: [
      { to: '/atendimento', rotulo: 'Central de atendimento', texto: 'Agendar, consultar protocolo e falar com a equipe', icone: 'atendimento' },
      { to: '/mensagens', rotulo: 'Mensagens', texto: 'Converse com cada assistente ou com a equipe', icone: 'mensagens' },
      { to: '/suporte', rotulo: 'Suporte 24 horas', texto: 'Converse agora com a assistente virtual', icone: 'suporte' },
      { to: '/orcamento', rotulo: 'Solicitar orçamento', texto: 'Conte o que você precisa', icone: 'orcamento' },
      { to: '/contato', rotulo: 'Contato', texto: 'WhatsApp, e-mail e redes', icone: 'contato' },
    ],
  },
];

// icone = nome do ícone (ver components/IconeServico.jsx)
export const SERVICOS = [
  {
    id: 'sites',
    icone: 'globe',
    nome: 'Desenvolvimento de sites',
    descricao: 'Sites institucionais rápidos, responsivos e preparados para aparecer no Google.',
    beneficio: 'Sua empresa apresentada com credibilidade, em qualquer tela.',
  },
  {
    id: 'sistemas',
    icone: 'layout-dashboard',
    nome: 'Sistemas web personalizados',
    descricao: 'Sistemas de gestão feitos para a rotina do seu negócio: cadastros, controles, relatórios e permissões.',
    beneficio: 'Processos organizados em um só lugar, do jeito que você trabalha.',
  },
  {
    id: 'lojas',
    icone: 'shopping-bag',
    nome: 'Lojas virtuais',
    descricao: 'Lojas com catálogo, carrinho e pedidos, prontas para vender pela internet.',
    beneficio: 'Um canal de vendas aberto todos os dias.',
  },
  {
    id: 'cardapios',
    icone: 'utensils',
    nome: 'Cardápios digitais',
    descricao: 'Cardápios online com fotos, categorias e pedido direto pelo WhatsApp.',
    beneficio: 'Pedidos mais claros e atualização de preços sem reimprimir nada.',
  },
  {
    id: 'landing-pages',
    icone: 'rocket',
    nome: 'Landing pages',
    descricao: 'Páginas focadas em uma oferta ou campanha, com um objetivo claro de conversão.',
    beneficio: 'Mais contatos a partir dos anúncios e divulgações.',
  },
  {
    id: 'aplicacoes',
    icone: 'app-window',
    nome: 'Aplicações web',
    descricao: 'Ferramentas que rodam no navegador, com login, painel e integração com outros serviços.',
    beneficio: 'Sua ideia funcionando no computador e no celular, sem instalar nada.',
  },
  {
    id: 'automacao',
    icone: 'workflow',
    nome: 'Automação de processos',
    descricao: 'Integrações e rotinas automáticas para tarefas que hoje são feitas à mão.',
    beneficio: 'Menos retrabalho e menos erros no dia a dia.',
  },
  {
    id: 'ia',
    icone: 'sparkles',
    nome: 'Soluções com inteligência artificial',
    descricao: 'Assistentes e recursos de IA integrados ao seu site ou sistema, com uso responsável dos dados.',
    beneficio: 'Atendimento e organização de informações com mais agilidade.',
  },
  {
    id: 'manutencao',
    icone: 'wrench',
    nome: 'Manutenção e melhorias',
    descricao: 'Correções, novas funcionalidades e atualizações em sites e sistemas já existentes.',
    beneficio: 'Seu projeto seguro, atualizado e evoluindo com o negócio.',
  },
];

export const PROCESSO = [
  { titulo: 'Entendimento', descricao: 'Conversamos sobre a ideia, o público e o problema que o projeto precisa resolver.' },
  { titulo: 'Planejamento', descricao: 'Definimos funcionalidades, telas, tecnologias e prazos antes de escrever qualquer código.' },
  { titulo: 'Desenvolvimento', descricao: 'Construímos a solução em etapas, mostrando o andamento para você acompanhar.' },
  { titulo: 'Testes e ajustes', descricao: 'Testamos em computador e celular e ajustamos os detalhes com o seu retorno.' },
  { titulo: 'Entrega e acompanhamento', descricao: 'Publicamos o projeto e seguimos com suporte e manutenção conforme o contratado.' },
];

export const DIFERENCIAIS = [
  { icone: 'puzzle', titulo: 'Desenvolvimento personalizado', texto: 'Cada projeto é construído para o seu caso, sem modelos prontos adaptados às pressas.' },
  { icone: 'target', titulo: 'Soluções pensadas para cada negócio', texto: 'Entendemos a rotina e os objetivos antes de definir a melhor solução.' },
  { icone: 'smartphone', titulo: 'Design moderno e responsivo', texto: 'Interfaces atuais que funcionam bem no celular, no tablet e no computador.' },
  { icone: 'code', titulo: 'Código organizado', texto: 'Código limpo e estruturado, mais fácil de manter e de evoluir.' },
  { icone: 'mouse-pointer', titulo: 'Atenção à experiência do usuário', texto: 'Caminhos claros, textos objetivos e telas que qualquer pessoa entende.' },
  { icone: 'life-buoy', titulo: 'Suporte e manutenção', texto: 'Acompanhamento depois da entrega, conforme o que for contratado.' },
];

export const SOBRE_EMPRESA = {
  proposta:
    'Com a Alex Sousa Tech, Alex Sousa desenvolve soluções digitais personalizadas: sites, sistemas, lojas virtuais e ferramentas sob medida. Antes de propor qualquer solução, buscamos entender a necessidade de cada cliente, para que o projeto resolva o problema certo.',
  missao: 'Ajudar empresas e empreendedores a crescer no digital com tecnologia bem feita, acessível e pensada para a realidade de cada negócio.',
  comoTrabalha:
    'Trabalhamos com conversa clara do início ao fim: entendimento da ideia, planejamento, desenvolvimento em etapas, testes e entrega com acompanhamento. Você sabe o que está sendo feito e por quê.',
};

// Apresentação pessoal: só na página Sobre.
export const ALEX = {
  nome: 'Alex Sousa',
  cargo: 'Desenvolvedor Full Stack e criador da marca Alex Sousa Tech',
  apresentacao:
    'Sou desenvolvedor Full Stack e atuo na criação de soluções digitais, unindo desenvolvimento, tecnologia e design para transformar ideias em projetos funcionais.',
  areas: [
    { icone: 'layers', titulo: 'Desenvolvimento Full Stack' },
    { icone: 'monitor', titulo: 'Desenvolvimento de interfaces web' },
    { icone: 'layout-dashboard', titulo: 'Criação de sistemas personalizados' },
    { icone: 'server', titulo: 'Desenvolvimento de APIs e aplicações backend' },
    { icone: 'database', titulo: 'Banco de dados e integração de sistemas' },
    { icone: 'pen-tool', titulo: 'Design digital' },
    { icone: 'cpu', titulo: 'Eletrônica' },
    { icone: 'smartphone', titulo: 'Assistência técnica de celulares' },
    { icone: 'audio', titulo: 'Conhecimentos técnicos em áudio e sonorização' },
  ],
  tecnologias: ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'Express', 'Prisma', 'Bancos de dados', 'APIs REST'],
};

// Opções do formulário de orçamento (escolhas do visitante, não promessas da marca).
export const OPCOES_ORCAMENTO = {
  tipos: [...SERVICOS.map((s) => s.nome), 'Outro tipo de projeto'],
  faixas: ['Até R$ 1.000', 'De R$ 1.000 a R$ 3.000', 'De R$ 3.000 a R$ 7.000', 'Acima de R$ 7.000', 'Ainda não sei'],
  prazos: ['Sem pressa', 'Em até 1 mês', 'Em até 2 meses', 'Em até 3 meses', 'Tenho uma data definida'],
  preferencias: [
    { valor: 'WHATSAPP', rotulo: 'WhatsApp' },
    { valor: 'EMAIL', rotulo: 'E-mail' },
    { valor: 'PHONE', rotulo: 'Ligação' },
  ],
};
