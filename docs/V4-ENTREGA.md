# Alex Sousa Tech Gestão V4.0 + Site V7.0.0 — documento técnico de entrega

Data: 22/12/2026.

Este documento reúne o que é preciso para publicar e manter a V4.0 do Gestão (API e painel) e a V7.0.0 do site oficial. O detalhe de cada fase está nos relatórios em `docs/` (`V4-F1` a `V4-F10`, `V7-F1` a `V7-F6`, `MARIANA2-F3`, `MARIANA2-F4`).

**Nada foi publicado.** Nenhuma variável de produção foi alterada. A publicação segue a ordem abaixo e só acontece com a autorização do Alex.

## 1. Versões

| Projeto | Antes | Agora | Onde aparece |
|---|---|---|---|
| Painel (Gestão) | 3.0.0 | **4.0.0** | login, menu lateral e abertura (`V4.0`), `frontend/package.json`, `src/config/appInfo.js` |
| API (Gestão) | 3.0.0 | **4.0.0** | `backend/package.json` |
| Site oficial | 6.0.0 | **7.0.0** | `package.json` |

## 2. Banco de dados

Nove migrations novas, todas aditivas, idempotentes, com `down.sql` e registradas em `scripts/migrate-prod.js`. Nenhuma apaga ou altera dados existentes.

| Migration | O que cria |
|---|---|
| `20261215300000_v7_direct_chat` | contato de cada conversa (mensagens individuais) |
| `20261216100000_v7_customer_google` | vínculo Google, sessões por aparelho, bilhetes do fluxo OAuth |
| `20261216200000_v7_quotes_platforms` | vínculo de pedidos à conta, plataformas exclusivas e permissões |
| `20261216300000_v7_customer_notifications` | notificações da Área do Cliente e ponto do verificador |
| `20261216400000_v4_user_password_resets` | links de recuperação de senha do painel |
| `20261217100000_v4_planning` | planejamentos, etapas, tarefas e histórico |
| `20261217200000_v4_project_docs` | documentação dos projetos, arquivos e versões |
| `20261221100000_v4_signature_identity` | verificação de idade, representante legal e análise manual |
| `20261222100000_v4_legal_documents` | versões dos Termos/Política e aceites (com gatilhos que impedem apagar aceites) |

**Verificação feita na Fase 10:**
- num banco novo, as 42 migrations foram aplicadas do zero;
- as 9 acima foram desfeitas (na ordem inversa) e aplicadas duas vezes;
- o esquema final ficou idêntico ao dos bancos de teste e de desenvolvimento;
- reaplicar todas as migrations idempotentes num banco com dados não muda nenhuma contagem (teste 74, item 12).

Não há migration nova na Mariana 2.0 nem na Fase 10.

## 3. Rotas novas da API (prefixo `/api/v1`)

**Painel (equipe, com login):**
- `/auth/password/forgot`, `/auth/password/reset/check`, `/auth/password/reset`: recuperação de senha (V4 F3).
- `/plannings`: listar, resumo (`/stats`), PDF (`/report.pdf`), criar, ver, editar, arquivar/desarquivar, excluir, etapas (criar, ordenar, editar, excluir) e tarefas (V4 F6).
- `/project-docs`: listar, ver, salvar, PDF, arquivos, logotipo, documento para assinatura e versões (V4 F6).
- `/e-signatures/:id/review`: análise manual da assinatura (V4 F7).
- `/legal`: versões, rascunhos, publicação, aceites e aceites antigos (V4 F8).
- `/customers/:id/notifications` e `/customers/:id/notices`: notificações do cliente e aviso da equipe (V7 F6).
- `/billing/platforms` e `/billing/customers/:id/permissions`: plataformas exclusivas e acessos (V7 F5).

**Área do Cliente (`/customer`, sessão do cliente):**
- Google: `/auth/providers`, `/auth/google/start`, `/auth/google/callback`, `/auth/google/ticket`, `/auth/google/complete`, `/auth/google/link/code`, `/auth/google/link`, `/me/google/start`, `/me/google/unlink`.
- Sessões: `/me/sessions`, `/me/sessions/:id/revoke`, `/me/sessions/revoke-others`.
- Orçamentos e projetos: `/me/quotes`, `/me/quotes/:tipo/:id`, `/me/quotes/claim`, `/me/quotes/claim/confirm`, `/me/projects`, `/me/documents/:id`.
- Notificações: `/me/notifications`, `/me/notifications/count`, `/me/notifications/:id/read`, `/me/notifications/read-all`, `/me/notifications/stream` (tempo real).
- Termos: `/legal/status`, `/legal/accept`.

**Públicas:**
- `/public/legal/:slug` e `/public/legal/:slug/versions/:version`: Termos e Política vigentes e versões anteriores.
- `/public/support/contacts`, `/public/support/conversations/summaries`, `/public/support/conversations/current/details`: mensagens individuais (V7 F3).
- `/public/e-signatures/:token/representation`: representante legal (V4 F7).

## 4. Variáveis de ambiente (API, Render)

Todas são opcionais e têm padrão seguro. Sem nenhuma delas, o sistema sobe como hoje. Valores de exemplo em `backend/.env.example`.

| Variável | Padrão | Para quê |
|---|---|---|
| `CUSTOMER_ACCOUNT_RATE_PER_15MIN` | 600 | **novo na F10.** Requisições da Área do Cliente por conta a cada 15 min |
| `CUSTOMER_GOOGLE_CLIENT_ID` / `CUSTOMER_GOOGLE_CLIENT_SECRET` | vazio | liga o "Entrar com Google". O secret fica **só no Render** |
| `API_PUBLIC_URL` | `https://api.alexsousatech.com.br` | endereço de retorno do Google |
| `CUSTOMER_NOTIFY_INTERVAL_SECONDS` | 10 | verificador de notificações (0 desliga) |
| `PASSWORD_RESET_TTL_MINUTES` / `PASSWORD_RESETS_PER_HOUR` | 15 / 3 | recuperação de senha do painel |
| `IDENTITY_PROVIDER` | `none` | sem provedor, toda assinatura passa por análise manual |
| `SIGNATURE_RECEIPT_TTL_DAYS` | 30 | prazo do comprovante do signatário |
| `SIGNATURE_SITE_URL` | `SITE_URL` | onde fica `/assinar/:token` |
| `MARIANA_AI_RPM_LIMIT` / `MARIANA_AI_DAILY_LIMIT` | 8 / 200 | cota da IA da Mariana (sem mudança; veja `MARIANA2-TESTE-REAL.md`) |

**Atenção ao limite geral por IP:** `API_RATE_LIMIT_PER_15MIN` (padrão 600) vale para toda a API, por IP. Clientes atrás do mesmo IP (escritório, operadora móvel) somam no mesmo limite. Não alterei. Recomendo conferir o valor no Render; para muitos clientes simultâneos, 1500–3000 é mais folgado.

Painel e site (Vercel): nenhuma variável nova.

## 5. Login com Google (OAuth)

Só ligar quando você quiser e com as credenciais criadas por você.

1. No Google Cloud, em APIs e serviços → Credenciais, crie um **ID do cliente OAuth** do tipo "Aplicativo da Web":
   - origem JavaScript autorizada: `https://site.alexsousatech.com.br`;
   - URI de redirecionamento: `https://api.alexsousatech.com.br/api/v1/customer/auth/google/callback`.
2. Na tela de consentimento, informe o nome Alex Sousa Tech, o e-mail de suporte e os links da Política e dos Termos. Escopos: `openid`, `email`, `profile`.
3. No Render, preencha `CUSTOMER_GOOGLE_CLIENT_ID` e `CUSTOMER_GOOGLE_CLIENT_SECRET`. O secret nunca vai para o site ou o painel.
4. Sem as duas variáveis, o botão aparece desativado e o login por e-mail continua normal.

Proteções já testadas: PKCE, `state` de uso único com cookie HttpOnly, `nonce`, validação da assinatura, do emissor, do público e da validade do ID token, e e-mail verificado. Uma conta existente só é ligada com a senha ou com um código enviado por e-mail.

## 6. Ordem de publicação

1. **Backup** do banco (Supabase → Database → Backups, ou `pg_dump`).
2. **API (Render):** publicar o código. O comando de início (`npm run start:prod`) roda `scripts/migrate-prod.js` antes de subir e aplica as 9 migrations novas. Conferir no log: `[migrations] … ok`.
3. **Painel (Vercel):** publicar `frontend`. Deve mostrar "V4.0" no login.
4. **Site (Vercel):** publicar `alex.sousadev`. A pré-renderização busca na API os Termos e a Política vigentes; se a API não responder, usa o texto que vem com o site.
5. **Depois de publicar:**
   - publicar no painel (Sistema → Termos de Uso) a versão 1.0 dos Termos e da Política, depois da revisão jurídica;
   - rodar o roteiro da Mariana com o Gemini real (`MARIANA2-TESTE-REAL.md`);
   - conferir o horário humano (08:30–16:30).

**Render, plano gratuito:** quando o servidor dorme, o verificador de notificações e o tempo real param junto. Ao acordar, ele recupera o que mudou, então nada se perde, só atrasa.

**Primeira execução do verificador:** só grava o ponto de partida. Eventos antigos não viram notificação em massa.

**Para desfazer:** cada migration tem `down.sql`. As dos Termos recusam desfazer se já houver versão publicada ou aceite, para proteger os registros.

## 7. Pendências que dependem de você

- Autorizar a publicação.
- Revisão jurídica dos Termos e da Política antes de publicar a versão 1.0.
- Credenciais do Google (seção 5), se quiser ligar o login com Google.
- Contrato com um provedor de verificação de identidade (ex.: Serpro Datavalid), se quiser validação automática de idade. Até lá, a análise é manual.
- Logotipo oficial e posição do personagem no site (decisões de identidade visual em aberto).
- Teste da Mariana com o Gemini real, depois de publicar.
