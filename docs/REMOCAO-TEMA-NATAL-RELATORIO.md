# Remoção completa do tema de Natal

Data: 07/12/2026. Projetos: Alex Sousa Tech Gestão (API + painel), site oficial e Central de Demonstrações.

Pedido: tirar o tema de Natal de todas as plataformas e manter a identidade profissional da Alex Sousa Tech, a troca de fundos, os temas profissionais, as animações gerais e o cursor.

## Resultado

| Item | Situação |
|---|---|
| Neve, luzes e partículas natalinas | **Removidas** do painel, do site e da Central (inclusive login, convite, carregamento, abertura e dashboard) |
| Cordão de luzes do cabeçalho, selo "Boas festas", foco dourado, fundos natalinos | **Removidos** |
| Tema "Natal" na Aparência e a opção "Seguir o tema da empresa" | **Removidos** |
| Painel "Tema de Natal da empresa" (proprietário) | **Removido** |
| Rotas `GET/PUT /company/appearance` e `GET /public/appearance` | **Removidas** (agora 404). Elas só existiam para o Natal |
| Arquivos exclusivos do Natal | **Apagados** (lista abaixo) |
| Restos no navegador de quem já visitou | <ul><li>Limpos automaticamente na próxima visita (`ast:season` no painel, `ast:natal` no site e na Central).</li><li>Preferência antiga "natal" volta para o tema padrão.</li></ul> |
| Troca de fundos | **Mantida:** Padrão Alex Sousa Tech, Tecnologia azul, Tecnologia azul e verde, Minimalista, Escuro profissional |
| Claro, escuro e automático; cor de destaque; intensidade; prévia; Restaurar padrão | **Mantidos** |
| Ativar e desativar animações gerais | **Mantido:** painel (Configurações → Aparência), site e Central (rodapé) |
| Cursor da marca | **Mantido** (não é natalino) |
| Animações profissionais | **Mantidas:** rede de partículas azul e verde, trilhas de circuito, focos de luz, transições |
| Logotipo oficial | Não alterado |
| Funcionalidades administrativas, integrações e hospedagem | Não alteradas |

Telas de login, convite, carregamento e dashboard do painel: os arquivos voltaram a ser **idênticos** aos de antes do tema (conferido arquivo a arquivo).

**Continua aparecendo de propósito**, porque não é o tema visual:
- **Feriado "Natal" nos horários de atendimento** (Central de Atendimento → horários e feriados nacionais; no site, "25/12 Natal: sem atendimento humano"). É informação de funcionamento da empresa, criada na Fase 8.
- **Linha azul e verde sob o cabeçalho do painel**, que já existia antes do tema.

## Banco de dados

**Sem mudança no banco**, como você pediu.
- A coluna `company_settings.appearance` (migração `20261207100000_appearance`) ficou **sem uso**, com padrão `{}`.
- Não apaguei a coluna nem a migração: a regra do projeto é nunca apagar migrações, e remover a coluna exigiria uma migração nova.
- Se quiser removê-la, faço uma migração própria com `down.sql`.

## Arquivos

**Apagados**
- `gestao/backend/src/modules/company/appearance.js`
- `gestao/backend/tests/45-appearance.test.js`
- `gestao/frontend/src/components/brand/FestiveBadge.jsx`
- `gestao/frontend/src/services/appearanceService.js`
- `alex.sousadev/src/lib/temporada.js`
- `ast-central-demonstracoes/src/services/season.js`

**Alterados: Gestão (API)**
- `src/modules/company/routes.js` e `src/routes/public.js`: rotas do tema removidas. Os dois ficaram iguais aos de antes da M2.
- `src/modules/users/validation.js`: sem `natal` e sem `seasonal`.
- `prisma/schema.prisma`: só o comentário da coluna sem uso.
- `tests/45-visual-preferences.test.js` (novo): confere os temas mantidos e que Natal, opção sazonal e rotas antigas não existem.

**Alterados: Gestão (painel)**
- `src/components/settings/AppearanceTab.jsx` e `.css`: sem tema Natal, sem opção sazonal, sem painel da empresa, sem neve na prévia.
- `src/contexts/PreferencesContext.jsx`: sem consulta de temporada; o tema visual é só a escolha do usuário.
- `public/boot.js`: sem a regra sazonal; apaga a chave antiga.
- `src/components/background/TechBackground.jsx`: reconstruído a partir do original, só com intensidade e paletas dos temas mantidos. `TechBackground.css`: sem o foco dourado.
- `src/styles/themes.css`: sem o bloco Natal, o cordão e o selo.
- `src/pages/LoginPage.jsx`, `InvitePage.jsx`, `DashboardPage.jsx`, `src/components/layout/SplashScreen.jsx`: selo e neve removidos (idênticos aos originais).
- `src/test/m2-appearance.test.jsx`: testes do Natal trocados por testes de ausência.
- `docs/API.md`: seção atualizada.

**Alterados: site**
- `src/efeitos/Efeitos.jsx`: ficou só com as preferências do visitante (animações e cursor) e o halo do cursor.
- `src/styles/efeitos.css`: sem neve, cordão, luz dourada e selo.
- `src/App.jsx`: sem neve.
- `src/pages/Home.jsx`: sem selo.
- `index.html`: sem neve na abertura e sem a regra sazonal.

**Alterados: Central**
- `src/effects/Effects.jsx`, `src/styles/effects.css`, `src/App.jsx`, `src/pages/Home.jsx`, `index.html`: as mesmas remoções do site.
- `tests/effects.test.jsx`: testes reescritos sem o Natal.

## Testes

**Automáticos**

| Projeto | Resultado |
|---|---|
| API | **468/468** |
| Painel | **133/133** |
| Central | **21/21** |
| Site | sem testes automatizados; conferido no navegador |

**Builds de produção:** todos aprovados.
- Painel: ok.
- Site: ok, 11 páginas pré-renderizadas.
- Central: ok.

**Varredura de código:** procurei por natal, christmas, festive, neve, snow, season, "boas festas" e afins nos três projetos.
- Sobraram só o feriado dos horários de atendimento, o nome de cliente "Doce Neve" e os testes que confirmam a ausência.
- Nos pacotes de produção (`dist`) dos três: **nenhuma ocorrência**.

**Chrome real**, com o navegador "sujo" de propósito (preferência antiga "natal" e marcas de temporada guardadas):

| Tela | O que foi conferido |
|---|---|
| Painel | <ul><li>login (computador e celular), dashboard e Aparência sem nada natalino</li><li>lista de temas = os 5 profissionais</li><li>troca aplicada e conferida: Azul e verde + escuro, Minimalista + claro, Escuro profissional (força escuro), Padrão + escuro</li><li>fundo animado funcionando</li><li>marca antiga apagada</li></ul> |
| Site | <ul><li>página inicial e /suporte (computador e celular), inclusive no primeiro instante da abertura</li><li>nenhum elemento natalino</li><li>marca antiga apagada</li></ul> |
| Central | <ul><li>página inicial (computador e celular)</li><li>nenhum elemento natalino</li><li>marca antiga apagada</li></ul> |

Nenhum erro de JavaScript.

## Configurações

Nada muda no Render, na Vercel, na Cloudflare ou no Supabase.

## Pendências

- **M4 (Assistentes → Mariana), M5, M6, M7 e Fase 10:** PENDENTE, aguardando sua autorização.
