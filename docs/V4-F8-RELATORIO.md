# Alex Sousa Tech Gestão V4.0 — Fase 8: Termos de Uso e Política de Privacidade

Data: 21/12/2026 · Entregas: `alex-sousa-tech-gestao-v4-f8.zip` (API + painel), `alex-sousadev-site-v4-f8.zip` (site), `v4-f8-capturas.zip`.

## Resumo

Os Termos de Uso e a Política de Privacidade agora são **um texto só, versionado no banco**. O mesmo texto aparece no painel e no site. O proprietário edita um rascunho, publica com data de vigência e acompanha o histórico e os aceites. Cada aceite guarda quem aceitou, qual versão, a data, o horário, o IP e o navegador. Esses registros **não podem ser apagados**: a API bloqueia, e um gatilho no banco bloqueia também.

O texto inicial (versão 1.0) foi reescrito para descrever só o que existe hoje. Ele está **preparado para revisão jurídica** e ainda não foi publicado. Enquanto nada for publicado, o site mostra esse texto como versão provisória, nos mesmos endereços e com o mesmo SEO.

## Situação

| Item | Situação |
|---|---|
| Migration `20261222100000_v4_legal_documents` (aditiva, com `down.sql`, registrada) | CONCLUÍDO |
| Versões: rascunho → publicação com vigência (agora ou agendada) → histórico; publicada é imutável | CONCLUÍDO |
| Registro de aceite (Termos) e de ciência (Política): pessoa, e-mail, versão, data/hora, IP, navegador, origem | CONCLUÍDO |
| Aceites antigos (`customer_accounts.terms_version/terms_accepted_at`) preservados e listados no painel | CONCLUÍDO |
| Painel: páginas Termos de Uso e Política de Privacidade no grupo **Sistema** (ver, editar, publicar, histórico, aceites) | CONCLUÍDO |
| Painel: faixa de pendência quando há versão nova sem aceite (não bloqueia o uso) | CONCLUÍDO |
| Site: páginas leem a versão vigente; build grava o texto no HTML; reserva com o texto do site | CONCLUÍDO |
| Site: histórico de versões e consulta de versão anterior (`?versao=1.0`) com aviso | CONCLUÍDO |
| Área do cliente: aceite gravado no cadastro (senha e Google) + aviso para aceitar versões novas | CONCLUÍDO |
| Conteúdo da Política com todos os tópicos pedidos e os princípios da LGPD | CONCLUÍDO |
| Revisão jurídica do texto | PENDENTE (sua decisão: ver abaixo) |
| Publicação da versão 1.0 | PENDENTE (você publica pelo painel depois da revisão) |

## Como funciona

**Painel (Sistema › Termos de Uso / Política de Privacidade)**

- **Versão vigente:** texto com sumário, data de vigência, quem publicou e o código de verificação (SHA-256). Botão "Baixar (.md)" para mandar ao advogado.
- **Rascunho** (só o proprietário):
  - campos: número da versão, título, resumo e "o que mudou";
  - seções editáveis, que podem ser reordenadas;
  - pré-visualização;
  - marcação "revisado por profissional jurídico", com observação.
- **Publicar:** a vigência começa agora ou numa data agendada (até 1 ano). A publicação exige confirmação e avisa quando a revisão jurídica não foi marcada. Também não é possível:
  - vigência retroativa;
  - publicar uma versão nova sem o "o que mudou";
  - ter mais de um rascunho por documento.
- **Histórico:** todas as versões, com situação (vigente, agendada, publicada, rascunho), vigência, publicação, número de aceites e o texto de cada uma.
- **Aceites / Ciências** (só o proprietário):
  - registros por versão, filtráveis entre equipe e clientes;
  - quadro separado com os "Registros anteriores" das contas criadas antes desta fase.
- **Pedido de aceite:** quem ainda não aceitou a versão vigente vê o botão "Li e aceito" (Termos) ou "Estou ciente" (Política). Uma faixa discreta aparece no topo das outras páginas até o aceite.

**Site**

- `/termos-de-uso` e `/politica-de-privacidade`: mesmos endereços, títulos, descrições e canonical.
- Fonte do texto:
  - **no build**, a pré-renderização busca a versão vigente no Gestão; se a API não responder, usa o texto que vem com o site;
  - **no navegador**, a página confere a versão vigente e se atualiza na hora.
- Com versões publicadas, a página ganha a seção "Histórico de versões", com links para as anteriores. Quando há uma versão agendada, aparece um aviso.

**Área do cliente**

- O cadastro (com senha ou Google) grava o aceite das versões vigentes. O campo antigo continua sendo preenchido.
- Quando sai uma versão nova, a visão geral mostra o aviso com o link do texto e o resumo do que mudou. O botão registra o aceite e a ciência.

## Conteúdo (versão 1.0, para revisão)

- **Termos:**
  - site, orçamentos e atendimento (assistentes virtuais);
  - área do cliente e planos (tolerância, suspensão, cancelamento, Mercado Pago quando ativado);
  - assinatura eletrônica: não é ICP-Brasil; menores; análise manual; crimes de falsidade;
  - Gestão: acesso por convite e 2 etapas;
  - propriedade intelectual, terceiros, responsabilidade (CDC preservado), versões, lei e foro.
- **Política:**
  - controlador, princípios da LGPD (finalidade, adequação, necessidade, transparência, segurança, prevenção, responsabilização);
  - dados: de cadastro, de atendimento, financeiros, de assinatura (inclusive de menores, art. 14), de acesso e navegação;
  - finalidades com base legal;
  - fornecedores reais:
    - Supabase, Render, Vercel, Cloudflare (DNS/proteção e Turnstile quando ativado), Resend;
    - Google (Gemini e login, quando ativados), Mercado Pago (quando ativado);
    - ViaCEP e BrasilAPI (só o CEP), ipinfo.io (só se ativado);
  - transferência internacional, segurança, retenção, exclusão, direitos dos titulares (art. 18 e 20), menores, versões, canal de contato.
- **Retenção da assinatura eletrônica:** duração do contrato **+ 5 anos**. É o padrão que sugeri, e você autorizou a fase sem pedir outro prazo. O prazo está no texto e pode ser mudado numa nova versão.
- **Correções em relação ao texto antigo do site:**
  - o envio de e-mails é descrito como Resend, sem o Gmail antigo;
  - entraram assinatura eletrônica, login com Google, consulta de CEP e Cloudflare.
- **Não incluídos de propósito**, porque o sistema não usa:
  - serviço de verificação de identidade (ex.: Serpro);
  - envio por WhatsApp/SMS (o atendimento só gera links);
  - cookies de publicidade ou análise de audiência.
- **Foro:** Imperatriz/MA para quem não é consumidor. **Confira com o advogado.**

## Segurança e preservação

- Migration só aditiva. O `down.sql` recusa desfazer se já houver versão publicada ou aceite.
- Gatilhos no banco: aceite não é apagado nem alterado. Quando uma conta é removida, o vínculo vira vazio, mas nome e e-mail ficam no registro. Versão publicada não muda nem é apagada.
- Editar, publicar e ver aceites: só o proprietário. Ler e aceitar: toda a equipe.
- Aceite do cliente: exige a origem do site (proteção CSRF) e só vale para a versão vigente. Nunca é duplicado.
- Links do texto: só `https://`, `mailto:` e caminhos do site. O texto nunca é inserido como HTML.
- A rota pública só entrega versões publicadas e já vigentes. Rascunhos e agendadas não saem.
- Auditoria: `LEGAL_DRAFT_CREATED`, `LEGAL_DRAFT_UPDATED`, `LEGAL_DRAFT_DISCARDED`, `LEGAL_VERSION_PUBLISHED`, `LEGAL_ACCEPTED`.
- Nenhuma variável nova é obrigatória. `TERMS_VERSION` continua valendo enquanto nada for publicado.

## Testes (executados)

- **API: 727/727.** Inclui o novo `tests/70-v4-f8-termos-privacidade.test.js` (7 cenários: provisório, permissões, validação, publicação imutável com hash, aceite da equipe, agendamento/vigência/histórico, cadastro e aceite do cliente, conta removida). Depois do último ajuste de cabeçalho, os arquivos 70 e 28 foram rodados de novo: 17/17.
- **Painel: 266/266.** Inclui o novo `test/v4-f8-termos.test.jsx` (5). O teste do menu foi atualizado para os dois itens novos do grupo Sistema, na ordem do documento V4.0.
- **Builds:** painel OK. Site OK, com pré-renderização das 13 páginas: sem API usa o texto do site; com a API local, grava a versão publicada.
- **Navegador (`check/v4f8.mjs`): 48/48.** Cobre:
  - site provisório;
  - fluxo completo do painel (editar, salvar, pré-visualizar, publicar com confirmação, faixa, aceite, aceites, histórico);
  - site publicado;
  - cadastro de cliente e aviso de nova versão com ciência;
  - versão anterior no site;
  - celular (390 px) sem rolagem lateral;
  - console sem erros.
- **Migration:** ida → volta → ida → ida nos dois bancos.
- O banco de desenvolvimento foi limpo depois da verificação: sem versões, sem aceites e sem o cliente de teste.

## Para publicar (quando você autorizar)

1. Faça backup do banco e rode a migration (`npm run migrate:prod` ou o processo de sempre). Publique a API e o site juntos.
2. No painel, abra Sistema › Termos de Uso. Baixe o rascunho (.md), revise com um advogado, ajuste, marque a revisão e publique. Faça o mesmo com a Política.
3. Depois de publicar, um novo deploy do site grava a versão publicada no HTML. Até lá, o navegador já mostra a versão nova.

## Decisões pendentes com você

- Revisão jurídica do texto e confirmação do foro (Imperatriz/MA).
- Prazo de retenção: contrato + 5 anos foi aplicado. Mude numa nova versão se o advogado indicar outro.
- Pendências anteriores continuam abertas: logotipo oficial, local do personagem no site e contrato de provedor de identidade.

## Próxima fase

Fase 9: redesign das páginas restantes. Aguardo sua autorização.
