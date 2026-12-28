# V4.1 — Fase 7: site oficial — Relatório

Data: 23/12/2026 · Nada foi publicado e nenhuma variável de produção foi alterada.

## Resumo

| Item do pedido | Situação |
|---|---|
| 4. Visual filosófico no site (notebook, código sendo digitado, linhas, quadrados, mouse, profundidade, azul e verde) | CONCLUÍDO |
| 4. Desempenho, celular, acessibilidade, sem exagero | CONCLUÍDO (números abaixo) |
| 7. Alex Sousa Tech como **marca**, não empresa | CONCLUÍDO |
| 7. Apresentação oficial e descrição para os perfis | CONCLUÍDO (`docs/MARCA-OFICIAL.md` do site) |
| 11. Robô AST no atendimento e no chat do site | CONCLUÍDO |
| Pendência da Fase 3: mensagem excluída some do chat do site na hora | CONCLUÍDO |

## 1. Cena filosófica no topo

A ilustração antiga do topo (núcleo "AS" com órbitas) deu lugar à mesma cena do login do Gestão, que é o mesmo filósofo e as mesmas imagens. Fica à direita do título no computador e abaixo do texto no celular. A cena tem:
- **O filósofo digitando no notebook:** ele "respira", as mãos se mexem, passa um reflexo nos óculos e o logotipo do notebook brilha.
- **O painel holográfico de código** saindo do notebook: o código é digitado em tempo real, "compila" e troca de arquivo. Os trechos são exemplos dos serviços da marca (site, pedidos de cardápio, automação), sem dados reais.
- **Linhas de circuito** com pulsos de luz azul e verde, uma grade ao fundo e **quadrados geométricos** flutuando em camadas.
- **Profundidade com o mouse:** cada camada se desloca numa medida diferente e a cena inclina de leve. Isso só acontece com mouse; no toque, nada segue o dedo.
- **Tema claro:** a foto tem fundo escuro, então a cena aparece numa "tela" escura arredondada.

**Desempenho e acessibilidade**
- Nenhuma biblioteca nova. As animações usam só movimento e transparência. As imagens são WebP: 51 KB no total na página inicial (filósofo, mãos e o robô do botão do chat).
- **Fora da tela, tudo para:** as animações e a digitação. Com a aba escondida, a digitação também para.
- **"Reduzir movimento" do aparelho, ou animações desligadas no rodapé do site:** a cena fica parada, com o código inteiro e sem seguir o mouse.
- **Modo leve** em celulares e computadores modestos (até 4 núcleos, pouca memória ou economia de dados): menos coisas se mexendo ao mesmo tempo. Continuam a digitação, o painel e a profundidade.
- Uma descrição em texto da cena para leitores de tela.
- **Medição neste ambiente** (sem placa de vídeo e com o processador 4 vezes mais lento, um cenário bem pior que um aparelho real), em quadros por segundo:

| Aparelho simulado | Sem a cena | Com a cena |
|---|---|---|
| Modesto (modo leve) | 31 | 28 |
| Computador forte (cena completa) | 31 | 19 |

  Em aparelhos com placa de vídeo, essas camadas são desenhadas por ela. A maior parte dos aparelhos que acessam o site (celulares) usa o modo leve.

Também corrigi um detalhe que valia para o painel: as luzes de contorno da cena eram cortadas nas bordas e deixavam uma linha reta quase invisível. Agora terminam dentro da cena, no site e no login do Gestão.

## 2. Alex Sousa Tech como marca

**Nova página `/empresa`** (o endereço continua o mesmo para não perder o Google; no menu, agora se chama "A marca"):
- **"Uma marca, não uma empresa aberta"**, com o seu texto oficial.
- **Ficha de identificação:** nome, natureza, responsável, profissão, atendimento e cidade (Porto Alegre do Piauí - PI).
- **Aviso de situação:** "Não possui empresa aberta: Alex Sousa Tech é uma marca, não uma pessoa jurídica."

**Textos trocados no site**
- "Empresa de tecnologia" virou "Marca de tecnologia de Alex Sousa…" no rodapé e no topo das páginas.
- "Fundador" virou "criador da marca".
- "Conheça a empresa" virou "Conheça a marca".
- Na assinatura digital, "fará a assinatura da empresa" virou "também vai assinar o documento".
- Ficaram como estavam os textos sobre a empresa **do cliente**: o campo "Empresa" do orçamento e o CNPJ de quem assina.

**Dados para o Google**
- O site deixou de se declarar como "Organization" (empresa). Agora declara a **marca** (Brand) ligada a **você** (Person), com a profissão, o contato, as redes e só a cidade, sem endereço.
- Sem CNPJ, razão social, data de fundação ou registro.
- A descrição padrão das páginas também mudou.

**Para os perfis:** `docs/MARCA-OFICIAL.md` reúne o texto completo, o texto curto, uma bio de até 150 caracteres para Instagram, GitHub e WhatsApp Business, e a lista do que não usar.

Não mexi nos Termos, na Política de Privacidade (os dois vêm do Gestão), nos dados de clientes ou nos contratos. Vale você reler os Termos publicados para conferir se algum trecho ainda chama a marca de empresa.

## 3. Robô AST no atendimento e no chat

Usei a mesma imagem do Gestão (a que você enviou, só sem o fundo preto), sem outro robô nem mudança no desenho.
- **Botão flutuante do chat**, em todas as páginas: o rosto do robô com o fone de atendimento, no lugar do ícone. Ao abrir, aparece o X. O botão continua com o mesmo nome para leitores de tela.
- **"Preparando o chat…" e "Abrindo sua conversa…":** o robô flutua enquanto o chat carrega.
- **Topo da Central de Atendimento e do Suporte 24 horas:** o robô com um balão ("Escolha como quer ser atendido" e "Suporte 24 horas").
- A Mariana continua com a foto dela: o robô é o mascote da marca, não a assistente.

## 4. Exclusões em tempo real no chat do site (pendência da Fase 3)

- Quando você exclui uma mensagem no painel, ela **some na hora** do chat aberto no site (widget e página Mensagens), sem recarregar. O site recebe só o número da mensagem, nunca o texto.
- Quando você exclui uma conversa encerrada, o chat do site **esquece a conversa** e volta ao início.
- Se a internet cair e voltar, o chat relê a conversa inteira e pega também o que foi excluído nesse meio-tempo.
- Outro visitante nunca recebe nada de uma conversa que não é dele (testado).

Mudança no servidor: uma linha a mais no canal de tempo real do visitante (`routes.js` do suporte). **Sem migração** nesta fase.

## Testes executados

| Conjunto | Resultado |
|---|---|
| API completa (`npm test`) | **825/825** (3 novos: exclusão chega só com o id, conversa excluída, outro visitante não recebe) |
| Painel (vitest) e build | **341/341**, OK |
| Site: build com pré-renderização das 13 páginas | OK |
| Navegador, roteiro novo `check/v41f7.mjs`, escuro e claro | **56/56** em cada |
| Regressões: v41f3 (exclusões), v7f3 (Mensagens em 6 larguras), v7f2 (13 páginas sem rolagem lateral nem erros) | 38/38 · 46/46 · OK |
| Banco local após a limpeza | 0 registros órfãos; sequências e senha de teste restauradas |

**O que o roteiro `v41f7` confere**
- **Cena:** imagens carregadas e código sendo digitado; a profundidade segue o mouse e cada camada se move numa medida diferente; tudo pausa fora da tela.
- **Movimento e aparelhos:** reduzir movimento, animações desligadas no rodapé, modo leve.
- **Celular (390 px):** sem rolagem lateral em início, `/empresa` e atendimento.
- **Marca:** página `/empresa`, ficha e situação; nenhum "Empresa de tecnologia", "fundador" ou CNPJ da marca em 8 páginas; dados do Google (Brand + Person, sem Organization).
- **Robô:** no topo do atendimento e do suporte, no botão do chat e na espera do chat.
- **Exclusão de ponta a ponta:** você exclui pelo painel e a mensagem some do chat aberto, sem recarregar; com a conversa excluída, o chat volta ao início.
- Nenhum erro no console.

## Limites

- **A medição de desempenho foi feita sem placa de vídeo.** Vale conferir no seu celular e no PC depois de publicar, pelo PageSpeed Insights do Google.
- **Se o seu celular estiver com "reduzir movimento" ligado,** a cena aparece parada. Isso é de propósito.

## Para publicar (depende da sua autorização)

1. **API (Render):** só a mudança do canal de tempo real. Sem migração e sem variável nova.
2. **Site (Vercel):** sem variável nova.
3. **Painel (Vercel):** só o ajuste de luz da cena do login (opcional, pode ir junto na próxima publicação).
4. **Depois de publicar,** vale atualizar a bio do Instagram e do GitHub com o texto de `docs/MARCA-OFICIAL.md`.

## Próxima fase

**Fase 8: testes gerais, documentação e versão 4.1.**
- A rodada final de testes pedida na seção 10: login, notificações, responsividade, menu da Central, exclusões, permissões, integração, console, API, Android e iPhone, dados preservados.
- A documentação da versão 4.1: novidades, variáveis, migrações, instalação, compilação do app e publicação.
- O número de versão 4.1.0 e, se você quiser, o comunicado da versão para a equipe.
