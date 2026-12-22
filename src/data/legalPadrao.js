// =============================================================================
// V4 Fase 8 — texto inicial (versão 1.0) dos Termos de Uso e da Política de Privacidade.
//
// - Entra no sistema como RASCUNHO: só vale depois que o proprietário revisar (de preferência com um
//   advogado) e PUBLICAR pelo painel. Até lá, o site mostra este mesmo texto como versão provisória.
// - Descreve somente o que existe no site e no Gestão. Integrações opcionais aparecem como
//   "quando ativado(a)". Ao mudar o tratamento de dados, publique uma nova versão.
// - Formato de cada seção (body): parágrafos separados por linha em branco; linhas começando com
//   "- " viram lista; "### " é subtítulo; **negrito**; [texto](https://… | mailto:… | /caminho).
// - O site tem uma cópia idêntica deste arquivo (src/data/legalPadrao.js) para a primeira exibição.
//   (Cópia no site: alex.sousadev/src/data/legalPadrao.js — gerada a partir do arquivo do Gestão;
//   altere os dois juntos.)
// =============================================================================

export const LEGAL_CONTACT_EMAIL = 'alexsousadev.21@gmail.com';

export const DEFAULT_TERMS = {
  version: '1.0',
  title: 'Termos de Uso',
  summary: 'Condições para usar o site da Alex Sousa Tech, a área do cliente, a assinatura eletrônica de documentos e o sistema Alex Sousa Tech Gestão.',
  sections: [
    {
      id: 'aceitacao',
      title: 'Aceitação e alcance',
      body: `Estes Termos valem para o site oficial da Alex Sousa Tech (site.alexsousatech.com.br), incluindo a área do cliente (/conta), a página de assinatura de documentos (/assinar) e o atendimento on-line, e para o sistema interno Alex Sousa Tech Gestão (gestao.alexsousatech.com.br).

Ao usar esses serviços, você concorda com estes Termos e declara ter lido a [Política de Privacidade](/politica-de-privacidade). Se não concordar, não use os serviços.

Na área do cliente e no Gestão, o aceite de cada versão fica registrado com a versão aceita, a data, o horário e a identificação de quem aceitou.`,
    },
    {
      id: 'site',
      title: 'O site',
      body: `O site apresenta a Alex Sousa Tech, seus serviços e planos, e permite pedir orçamentos. As informações são gerais e podem mudar. Preços, prazos e escopo só valem quando estiverem em uma proposta ou contrato por escrito.

Ao usar o site, você se compromete a não:

- enviar informações falsas ou de outra pessoa sem autorização;
- usar robôs, scripts ou envios em massa nos formulários e no atendimento;
- tentar acessar áreas restritas, contornar proteções ou prejudicar o funcionamento do site;
- usar o site para qualquer finalidade ilegal.`,
    },
    {
      id: 'orcamentos',
      title: 'Pedidos de orçamento',
      body: 'Enviar um pedido de orçamento não cria contrato nem obriga nenhuma das partes. A Alex Sousa Tech analisa o pedido e responde pelo canal que você escolher. A contratação só acontece com proposta e aceite formais, que definem escopo, valores, prazos e responsabilidades.',
    },
    {
      id: 'atendimento',
      title: 'Atendimento on-line',
      body: `O atendimento do site começa com assistentes virtuais da Alex Sousa Tech, identificados como tal. Eles respondem com base nas informações oficiais da Alex Sousa Tech e podem encaminhar a conversa para a equipe nos horários de atendimento.

As respostas dos assistentes virtuais são informativas: propostas, valores e prazos só valem quando confirmados pela equipe por escrito. Não escreva senhas, dados de cartão ou dados sensíveis na conversa.`,
    },
    {
      id: 'area-do-cliente',
      title: 'Área do cliente e assinaturas de planos',
      body: `- Para criar uma conta, informe dados verdadeiros e mantenha-os atualizados. É preciso aceitar estes Termos e declarar ciência da Política de Privacidade. Quando uma nova versão for publicada, pediremos um novo aceite.
- A senha é pessoal. Não a compartilhe. Se suspeitar de uso indevido, redefina a senha e fale com a Alex Sousa Tech.
- Cada conta dá acesso somente aos dados do próprio cliente.
- A Alex Sousa Tech pode bloquear uma conta em caso de uso indevido, fraude ou descumprimento destes Termos. O bloqueio não apaga os dados.
- As plataformas de um plano são liberadas depois da confirmação do pagamento. Planos com período de teste liberam o acesso durante o teste, uma única vez por cliente e plano.
- Se o pagamento não for identificado até o vencimento, o acesso continua durante o prazo de tolerância informado no plano. Depois disso, as plataformas ficam suspensas até a confirmação do pagamento. A suspensão não apaga os dados.
- Quando o pagamento on-line estiver ativado, PIX e cartão de crédito são processados pelo Mercado Pago. No cartão, as cobranças seguintes são automáticas a cada período, até o cancelamento.
- Você pode cancelar uma assinatura na área do cliente. O cancelamento interrompe as próximas cobranças. Se o período já estiver pago, o acesso continua até o fim dele.`,
    },
    {
      id: 'assinatura-eletronica',
      title: 'Assinatura eletrônica de documentos',
      body: `A Alex Sousa Tech pode enviar documentos (relatórios, propostas, documentação de projetos) para assinatura eletrônica por um link de uso único.

- É uma assinatura eletrônica com evidências de autoria, integridade e consentimento (Lei 14.063/2020 e MP 2.200-2/2001, art. 10, § 2º). **Não é uma assinatura qualificada ICP-Brasil.** A validade em cada caso depende do tipo de documento.
- Quem assina informa nome, CPF, e-mail, telefone e data de nascimento, lê o documento, aceita os termos da assinatura eletrônica e assina no quadro. Ficam registrados data, horário, endereço IP, navegador e o código de verificação (SHA-256) do documento.
- **Menores de 18 anos não assinam sozinhos.** Menores de 16 anos são representados pelo responsável legal; quem tem 16 ou 17 anos assina com o responsável (assistência) ou sozinho, se emancipado. Nesses casos é preciso enviar o documento que comprova o vínculo ou a emancipação.
- Enquanto a idade e a identidade não forem confirmadas por um serviço de verificação autorizado, cada assinatura passa por análise da Alex Sousa Tech antes de ser concluída. A Alex Sousa Tech pode recusar uma assinatura cujos dados não confiram.
- Informar dados falsos ou se passar por outra pessoa pode configurar crime (Código Penal, arts. 299 e 307).
- Depois de assinar, você pode baixar o comprovante pelo link exibido na tela, dentro do prazo informado.`,
    },
    {
      id: 'gestao',
      title: 'O sistema Alex Sousa Tech Gestão',
      body: `O Gestão é um sistema interno de uso restrito. Não há cadastro aberto: o acesso é criado por convite da Alex Sousa Tech.

- Os dados de acesso são pessoais e intransferíveis. Não compartilhe sua senha nem os códigos de verificação recebidos por e-mail.
- O login usa verificação em duas etapas por e-mail. Mantenha o e-mail da sua conta seguro.
- Os acessos e as ações importantes são registrados para segurança e auditoria, como descrito na Política de Privacidade.
- Use os dados de clientes, projetos, documentos e finanças só para as atividades autorizadas, com sigilo e respeitando a LGPD.
- A Alex Sousa Tech pode bloquear ou encerrar um acesso em caso de uso indevido, suspeita de acesso não autorizado ou fim da relação que justificava o convite.`,
    },
    {
      id: 'propriedade',
      title: 'Propriedade intelectual',
      body: 'A marca, o logotipo, os personagens, os textos, as imagens e o código do site e do sistema pertencem à Alex Sousa Tech, salvo indicação em contrário, e não podem ser copiados ou reutilizados sem autorização. Marcas e materiais de clientes pertencem aos seus titulares. Os direitos sobre projetos desenvolvidos para clientes seguem o contrato de cada projeto.',
    },
    {
      id: 'terceiros',
      title: 'Serviços e links de terceiros',
      body: 'O site tem links para serviços de terceiros, como WhatsApp, Instagram e GitHub, e os serviços usam fornecedores descritos na Política de Privacidade. Esses serviços têm termos e políticas próprios, e a Alex Sousa Tech não controla o conteúdo nem a disponibilidade deles.',
    },
    {
      id: 'responsabilidade',
      title: 'Disponibilidade e responsabilidade',
      body: 'A Alex Sousa Tech trabalha para manter o site e o sistema funcionando com segurança. Mesmo assim, pode haver interrupções por manutenção, falhas técnicas ou problemas em fornecedores. Nos limites da lei, a Alex Sousa Tech não responde por danos causados por uso indevido dos serviços, por informações falsas fornecidas pelo usuário ou por falhas de serviços de terceiros. Nada nestes Termos afasta os direitos garantidos pelo Código de Defesa do Consumidor, quando aplicável.',
    },
    {
      id: 'versoes',
      title: 'Versões e alterações',
      body: `Estes Termos podem ser atualizados. Cada versão recebe um número, uma data de início de vigência e um resumo do que mudou, e fica disponível no histórico desta página.

Quando uma nova versão for publicada, pediremos um novo aceite na área do cliente e no Gestão. Os registros dos aceites anteriores são mantidos.`,
    },
    {
      id: 'lei',
      title: 'Lei aplicável e foro',
      body: 'Estes Termos seguem as leis da República Federativa do Brasil. Para consumidores, vale o foro do domicílio do consumidor. Nos demais casos, fica eleito o foro da comarca que abrange Porto Alegre do Piauí/PI.',
    },
    {
      id: 'contato',
      title: 'Contato',
      body: `- E-mail: [${LEGAL_CONTACT_EMAIL}](mailto:${LEGAL_CONTACT_EMAIL})
- Página de contato: [site.alexsousatech.com.br/contato](/contato)`,
    },
  ],
};

export const DEFAULT_PRIVACY = {
  version: '1.0',
  title: 'Política de Privacidade',
  summary: 'Quais dados pessoais a Alex Sousa Tech trata no site, na área do cliente, na assinatura eletrônica e no sistema Gestão, para quê, com quem compartilha, por quanto tempo guarda e como você exerce seus direitos (LGPD).',
  sections: [
    {
      id: 'controlador',
      title: 'Quem é responsável pelos dados',
      body: `A Alex Sousa Tech é a controladora dos dados pessoais tratados no site oficial (site.alexsousatech.com.br), na área do cliente, na página de assinatura de documentos e no Alex Sousa Tech Gestão (gestao.alexsousatech.com.br), o sistema interno da marca.

Esta Política segue a Lei Geral de Proteção de Dados Pessoais (Lei 13.709/2018, LGPD). Canal para o titular e para a Autoridade Nacional de Proteção de Dados (ANPD): [${LEGAL_CONTACT_EMAIL}](mailto:${LEGAL_CONTACT_EMAIL}).`,
    },
    {
      id: 'principios',
      title: 'Princípios que seguimos',
      body: `- **Finalidade:** os dados são usados só para os propósitos informados nesta Política.
- **Adequação:** o tratamento é compatível com o serviço que você pediu ou contratou.
- **Necessidade:** pedimos só o necessário. Exemplo: a data de nascimento só é pedida na assinatura eletrônica, para conferir a idade.
- **Transparência:** esta página descreve o que fazemos, e cada versão fica registrada no histórico.
- **Segurança:** usamos medidas técnicas e administrativas para proteger os dados (veja "Segurança").
- **Prevenção:** buscamos evitar danos, com limite de tentativas, verificação em duas etapas e registros de auditoria.
- **Responsabilização:** registramos aceites, acessos e ações importantes para demonstrar o cumprimento da LGPD.`,
    },
    {
      id: 'dados-cadastro',
      title: 'Dados de cadastro',
      body: `### Pedidos de orçamento (site)
Nome, e-mail, WhatsApp, empresa (opcional), a descrição do projeto, a preferência de contato e o registro da sua autorização (data e hora). Também guardamos a página de origem, o navegador e uma versão cifrada (hash) do endereço IP, para evitar abuso.

### Área do cliente
Nome, e-mail, telefone, CPF (opcional no cadastro; necessário para cobranças), senha (guardada só como hash) e o registro de aceite dos Termos e de ciência desta Política (versão, data e hora). Quando o login com Google estiver ativado e você o usar, recebemos do Google o seu nome e e-mail.

### Clientes atendidos (Gestão)
Dados de identificação e contato de clientes, endereço e documentos (CPF ou CNPJ), cadastrados pela equipe para prestar os serviços. A busca de endereço pelo CEP consulta serviços públicos de CEP (ViaCEP e BrasilAPI), enviando apenas o CEP.

### Equipe com acesso ao Gestão
Nome, e-mail, senha (só como hash), CPF e telefone (opcionais), foto de perfil (opcional) e os registros de aceite dos Termos e de ciência desta Política.`,
    },
    {
      id: 'dados-atendimento',
      title: 'Dados de atendimento',
      body: `- **Conversas no site e chamados:** as mensagens, o nome e o contato que você decidir informar, o assunto, a página de origem, o navegador e o endereço IP (para evitar abuso).
- **Agendamentos e solicitações** feitos pelo atendimento: data e horário escolhidos, assunto e contato informado.
- **Assistentes virtuais:** respondem com base nas informações oficiais da Alex Sousa Tech. Quando a inteligência artificial do Google (Gemini) está ativada para ajudar nas respostas, o texto da pergunta é enviado ao Google só para gerar a resposta, depois de removidos CPF, CNPJ, números de cartão, e-mails, telefones, CEP e valores. Seu nome e seus contatos não são enviados, e mensagens com dados de pagamento, cobranças ou documentos pessoais não passam pela inteligência artificial. No uso gratuito, o Google pode revisar o conteúdo enviado para melhorar os serviços dele: por isso, não escreva dados pessoais no chat.
- **WhatsApp:** o atendimento só gera links que abrem o WhatsApp no seu aparelho. O sistema não envia mensagens pelo WhatsApp nem lê as suas conversas.`,
    },
    {
      id: 'dados-financeiros',
      title: 'Dados financeiros',
      body: `- **No Gestão:** orçamentos, contratos, parcelas, mensalidades, contas a receber e a pagar, com valores, vencimentos, pagamentos e situação.
- **Assinaturas de planos:** os planos contratados, valores, datas, situação e o histórico de cobranças (valor, forma de pagamento, situação, datas e o número da operação no Mercado Pago).
- **Pagamento on-line (quando ativado):** para gerar um PIX, o Mercado Pago recebe seu nome, e-mail, CPF, o valor e a descrição. No cartão, você informa os dados **diretamente na página do Mercado Pago**: número, validade e código de segurança não passam pelo site nem pelo Gestão e não são guardados pela Alex Sousa Tech.`,
    },
    {
      id: 'dados-assinatura',
      title: 'Dados de assinatura eletrônica',
      body: `Quando você assina um documento enviado pela Alex Sousa Tech, tratamos:

- nome completo, CPF, e-mail, telefone e data de nascimento de quem assina;
- se houver menor de 18 anos: os mesmos dados do responsável legal, o vínculo informado e o documento que comprova a representação ou a emancipação;
- a imagem da assinatura, a data e o horário, o endereço IP, o navegador, a versão dos termos aceitos e o código de verificação (SHA-256) do documento;
- o resultado da conferência feita pela equipe (quem conferiu, quando e com base em quê).

**Finalidade:** comprovar a autoria, a integridade e o consentimento, e garantir que menores não assinem sem o responsável legal. **Base legal:** execução de contrato e exercício regular de direitos (LGPD, art. 7º, V e VI); para menores, no melhor interesse deles e com a participação do responsável (art. 14).

O CPF aparece **mascarado** nos comprovantes (ex.: ***.456.789-**). A data de nascimento e o documento comprobatório só são vistos pela pessoa da equipe que faz a conferência, e cada abertura do documento fica registrada. Hoje não usamos serviço externo de verificação de identidade: se um for contratado, esta Política será atualizada antes.`,
    },
    {
      id: 'dados-acesso',
      title: 'Dados de acesso, segurança e navegação',
      body: `- **Acessos:** data e hora, endereço IP, navegador e sistema, tentativas com senha ou código errados, sessões abertas e dispositivos marcados como confiáveis (área do cliente e Gestão).
- **Códigos de verificação e links de redefinição de senha:** guardados só como hash; deixam de valer em poucos minutos.
- **Auditoria:** ações importantes no Gestão (por exemplo, publicar uma versão destes documentos, aprovar uma assinatura, excluir um registro) ficam registradas com quem fez e quando.
- **Navegação:** o site não usa cookies de publicidade nem ferramentas de análise de audiência. Usa apenas armazenamento essencial: uma marcação temporária da animação de abertura, o código que dá acesso à sua conversa de atendimento e um cookie de sessão (inacessível a scripts) na área do cliente.
- **Localização aproximada pelo IP:** desativada por padrão. Se ativada, o IP dos acessos ao Gestão é consultado no ipinfo.io.`,
    },
    {
      id: 'finalidades',
      title: 'Para que usamos os dados e com que base legal',
      body: `- **Responder pedidos de orçamento:** procedimentos preliminares a contrato, a seu pedido, e sua autorização registrada (art. 7º, I e V).
- **Atender pelo site e pela equipe:** sua autorização registrada e, se você já é cliente, a execução do contrato.
- **Manter a área do cliente e as assinaturas de planos:** execução de contrato e legítimo interesse na segurança da conta (art. 7º, V e IX).
- **Prestar os serviços contratados e administrar clientes, projetos, documentos e finanças:** execução de contrato e cumprimento de obrigações legais e fiscais (art. 7º, II e V).
- **Assinatura eletrônica de documentos:** execução de contrato e exercício regular de direitos (art. 7º, V e VI).
- **Proteger os sistemas e prevenir fraudes:** legítimo interesse e prevenção à fraude (art. 7º, IX, e art. 11, II, "g", quando aplicável).
- **Enviar códigos, convites, avisos e comprovantes por e-mail:** execução de contrato e segurança.`,
    },
    {
      id: 'compartilhamento',
      title: 'Compartilhamento com fornecedores',
      body: `A Alex Sousa Tech **não vende** dados pessoais e não os compartilha para publicidade. Os dados passam apenas pelos fornecedores necessários ao funcionamento:

- **Supabase:** banco de dados (PostgreSQL);
- **Render:** servidor da API do Gestão;
- **Vercel:** hospedagem do site e do painel;
- **Cloudflare:** gerenciamento do domínio e proteção da API; a verificação anti-robô Turnstile, quando ativada nos formulários, pode processar dados técnicos do navegador;
- **Resend:** envio de e-mails (recebe o destinatário, o assunto e o texto de cada mensagem);
- **Google:** inteligência artificial Gemini no atendimento, quando ativada (sem nome nem contatos); login com Google na área do cliente, quando ativado;
- **Mercado Pago:** pagamentos de assinaturas, quando o pagamento on-line estiver ativado;
- **ViaCEP e BrasilAPI:** consulta de endereço (recebem só o CEP);
- **ipinfo.io:** localização aproximada de acessos, só se ativada.

Os dados também podem ser fornecidos a autoridades quando houver obrigação legal ou ordem judicial. Os botões de WhatsApp, Instagram e GitHub abrem serviços de terceiros, com políticas próprias.`,
    },
    {
      id: 'armazenamento',
      title: 'Armazenamento e transferência internacional',
      body: 'Os dados ficam nos serviços de infraestrutura listados acima. Esses fornecedores podem manter servidores fora do Brasil, inclusive nos Estados Unidos. Nesse caso há transferência internacional de dados, feita apenas para operar o site e o sistema, com fornecedores que adotam cláusulas e padrões de proteção de dados (LGPD, art. 33).',
    },
    {
      id: 'seguranca',
      title: 'Segurança',
      body: `- conexões com HTTPS;
- senhas guardadas com hash criptográfico (Argon2) e códigos de verificação guardados como hash;
- login no Gestão em duas etapas, com código por e-mail;
- limite de tentativas e bloqueio temporário após erros repetidos;
- sessões em cookie protegido (HttpOnly), que podem ser encerradas a qualquer momento;
- acesso ao Gestão só por convite, com permissões por perfil e registros de auditoria;
- chaves de fornecedores guardadas só nas configurações protegidas do servidor, nunca no site ou no painel;
- arquivos enviados conferidos pelo conteúdo e imagens regravadas sem metadados;
- documentos e assinaturas com código de verificação (SHA-256) para detectar alterações.

Nenhum sistema é totalmente imune a falhas. Se ocorrer um incidente que possa trazer risco ou dano relevante aos titulares, a Alex Sousa Tech vai comunicar os afetados e a ANPD, como determina a LGPD (art. 48).`,
    },
    {
      id: 'retencao',
      title: 'Por quanto tempo guardamos os dados',
      body: `- **Assinaturas eletrônicas** (dados de quem assinou, do responsável legal, comprovantes, imagens e evidências): enquanto durar o contrato ou a relação a que o documento se refere e por mais **5 anos** depois do fim, prazo para comprovar a assinatura em eventual discussão (Código Civil, art. 206, § 5º).
- **Documentos fiscais e financeiros:** pelo prazo exigido pela legislação fiscal e contábil (no mínimo 5 anos).
- **Registros de acesso:** pelo menos 6 meses, como exige o Marco Civil da Internet (Lei 12.965/2014, art. 15), e enquanto forem necessários à segurança.
- **Clientes, projetos e área do cliente:** enquanto houver relação com o cliente e, depois, pelo tempo necessário para cumprir obrigações legais ou defender direitos.
- **Pedidos de orçamento e conversas de atendimento:** enquanto forem necessários para a finalidade; podem ser excluídos a seu pedido.
- **Registros de aceite destes Termos e desta Política:** pelo mesmo tempo da conta ou da relação, para comprovar qual versão foi aceita.

Ao fim desses prazos, a Alex Sousa Tech exclui ou anonimiza os dados. Hoje essa exclusão é feita pela equipe, no Gestão, e não automaticamente.`,
    },
    {
      id: 'exclusao',
      title: 'Exclusão dos dados',
      body: `Você pode pedir a exclusão dos seus dados pelo e-mail do canal de contato. Para confirmar que o pedido é seu, podemos pedir uma confirmação pelo mesmo e-mail cadastrado.

Excluímos os dados que não precisamos mais guardar. Os que a lei obriga a manter (por exemplo, fiscais, registros de acesso e evidências de assinaturas dentro do prazo) ficam bloqueados para qualquer outro uso até o fim do prazo e, então, são excluídos. Respondemos informando o que foi excluído e o que precisou ser mantido, e por quê.`,
    },
    {
      id: 'direitos',
      title: 'Direitos dos titulares',
      body: `Pela LGPD (art. 18), você pode pedir a qualquer momento:

- confirmação de que tratamos seus dados e acesso a eles;
- correção de dados incompletos, inexatos ou desatualizados;
- anonimização, bloqueio ou eliminação de dados desnecessários, excessivos ou tratados em desacordo com a lei;
- portabilidade dos dados;
- eliminação dos dados tratados com o seu consentimento;
- informação sobre com quem os dados foram compartilhados;
- informação sobre a possibilidade de não consentir e suas consequências, e revogação do consentimento;
- revisão de decisões tomadas apenas com base em tratamento automatizado (art. 20).

Para exercer esses direitos, escreva para [${LEGAL_CONTACT_EMAIL}](mailto:${LEGAL_CONTACT_EMAIL}). Respondemos em até 15 dias. Você também pode apresentar reclamação à ANPD.`,
    },
    {
      id: 'menores',
      title: 'Crianças e adolescentes',
      body: 'O site e a área do cliente não são destinados a menores de 18 anos. Dados de crianças e adolescentes só são tratados na assinatura eletrônica de documentos, com a participação do responsável legal e no melhor interesse do menor (LGPD, art. 14), como descrito em "Dados de assinatura eletrônica".',
    },
    {
      id: 'versoes',
      title: 'Versões desta Política',
      body: `Esta Política pode ser atualizada quando o site, o sistema ou os fornecedores mudarem. Cada versão tem número, data de início de vigência e resumo do que mudou, e fica disponível no histórico desta página. Na área do cliente e no Gestão, pedimos que você registre a ciência de cada nova versão. Veja também os [Termos de Uso](/termos-de-uso).`,
    },
    {
      id: 'contato',
      title: 'Canal de contato',
      body: `- E-mail para assuntos de privacidade e dados pessoais: [${LEGAL_CONTACT_EMAIL}](mailto:${LEGAL_CONTACT_EMAIL})
- Página de contato: [site.alexsousatech.com.br/contato](/contato)`,
    },
  ],
};
