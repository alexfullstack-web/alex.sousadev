# ALEX SOUSA TECH GESTÃO V4.0 — Fase 7: Assinatura digital, idade e representante legal

Data: 21/12/2026 · Situação da fase: **CONCLUÍDA**, com 1 item **PENDENTE** que depende de você (contratar o provedor de verificação)

> **Esta fase mexe em dois projetos: o Gestão (API + painel) e o site oficial (página `/assinar`).**
> Publique os dois juntos. O site antigo não funciona com a API nova, e a API antiga não entende o site novo.

## 1. Nova página de assinatura (site, `/assinar/:token`)

A página foi reformulada em **8 etapas**, com indicador de progresso. O servidor guarda o andamento: recarregar a página retoma de onde parou.

1. **Identificação:**
   - nome completo, CPF, data de nascimento, e-mail e telefone;
   - o e-mail e o telefone já vêm preenchidos quando a empresa os informou;
   - se a empresa informou o CPF de quem assina, o CPF digitado precisa ser o mesmo;
   - se informou um CNPJ, quem assina precisa digitar o mesmo CNPJ.
2. **Verificação de identidade:** código por e-mail (quando a empresa exige) ou provedor autorizado (quando contratado). Sem nenhum dos dois, os dados ficam registrados como "declarados" e a empresa confere na análise.
3. **Verificação de idade:**
   - 18 anos ou mais: segue normalmente;
   - **menos de 16 anos:** a assinatura sozinho é bloqueada; o **responsável legal assina em nome do menor** (representação);
   - **16 ou 17 anos:** assina **junto com o responsável** (assistência: os dois assinam, cada um no seu quadro) ou sozinho, se **emancipado**;
   - nos dois casos com menor, a pessoa informa os dados do responsável (precisa ter 18 anos ou mais, com CPF diferente), o **vínculo** (pai, mãe, guardião, tutor, curador ou outro, descrito) e envia o **documento que comprova**: certidão, termo de guarda/tutela ou escritura/sentença de emancipação, em PDF, JPG ou PNG, até 5 MB, conferido pelo conteúdo do arquivo; as fotos são regravadas sem metadados;
   - **só marcar a caixa não basta:** sem documento a etapa não avança, e o documento é conferido por uma pessoa da empresa antes da conclusão.
4. **Documento:**
   - o relatório: o botão só libera depois de rolar até o fim;
   - um PDF (documentação do projeto): o botão só libera depois de abrir o arquivo.
5. **Termos:**
   - os termos da assinatura eletrônica (versão `2026-12-21`), mais a declaração de leitura do documento;
   - é preciso marcar os dois aceites;
   - a versão aceita fica gravada na evidência.
6. **Assinatura:**
   - o quadro de quem assina;
   - na representação, só o do responsável, "em nome de" o menor;
   - na assistência, os dois quadros; assinaturas idênticas são recusadas.
7. **Confirmação:** resumo com o documento, o nome, o CPF mascarado, o contato, a participação e a prévia das assinaturas, antes de enviar.
8. **Comprovante:** um PDF para baixar, por um link próprio válido por 30 dias (o link de assinatura é de uso único).

## 2. Regras de idade e o que o sistema NÃO faz

- **O CPF válido não é tratado como prova de idade:** o cálculo dos dígitos só confere o formato.
- **Não há consulta governamental simulada.** Não existe consulta gratuita e legítima de data de nascimento. Sem provedor, a idade é **declarada**.
- **Sem provedor contratado** (`IDENTITY_PROVIDER=none`, o padrão):
  - toda assinatura vai para **ANÁLISE MANUAL** no painel antes da assinatura da empresa;
  - a tela de análise mostra os motivos.
- **Com provedor (estrutura pronta):**
  - quando nome, CPF e nascimento conferem, a análise é dispensada;
  - se não conferem, a etapa é recusada;
  - se o provedor estiver fora do ar, a assinatura segue, mas vai para análise;
  - isso foi testado com um provedor simulado **só nos testes automáticos**; nada simulado em produção.
- **O CPF não sai completo** em nenhuma tela pública, comprovante ou documento (`***.982.247-**`). No banco ele fica guardado completo, na evidência.
- **Validade jurídica:** os textos falam em "assinatura eletrônica com evidências" (Lei 14.063/2020 e MP 2.200-2/2001, art. 10, § 2º) e dizem que **não é ICP-Brasil**. Nada promete validade automática para a assinatura desenhada.
- **Revisão jurídica:** as regras de capacidade (CC arts. 3º, 4º, 5º, 1.634, 1.690 e 1.747) estão escritas no código e no termo para **revisão de um advogado**.

## 3. Painel

**Nova situação "Em análise":**
- tem um passo próprio no andamento;
- o formulário de assinatura da empresa **só aparece depois da análise aprovada**.

**Painel "Identificação, idade e representação":**
- mostra signatário/menor e responsável, com CPF mascarado;
- mostra a data de nascimento (só no painel, para conferir com o documento), a idade, o método de idade e de identidade e o protocolo do provedor;
- mostra a declaração e o documento, com SHA-256 e o botão **Abrir documento**.

**Análise:**
- **Aprovar** exige escolher como a conferência foi feita.
- Com representante ou emancipação, aprovar também exige:
  - **ter aberto o documento** (cada abertura fica no histórico, com quem e quando);
  - **descrever o que foi conferido**.
- **Recusar** exige o motivo e encerra a solicitação ("Recusado na análise").

**Comprovante e trilha de auditoria (PDF):**
- documento e hash, partes e verificações, cada assinatura (imagem, data/hora, IP, navegador, termos, hash da evidência, declaração aceita);
- a análise, a conferência de integridade e o histórico completo de eventos.

**Cadeia de evidências:** cliente → responsável → empresa. O "Validar documento" confere cada elo e o hash final. As assinaturas antigas continuam conferindo igual.

**Outras mudanças no painel:**
- **Solicitar assinatura:** novo campo de telefone (opcional) e explicação do fluxo de idade.
- **Assinatura digital da documentação do projeto** (pendência da Fase 6, agora **concluída**):
  - o botão **Enviar para assinatura** congela a versão salva em PDF, como um documento novo;
  - o hash do arquivo entra no hash do documento;
  - a solicitação usa o mesmo fluxo de 8 etapas;
  - na Central de Impressão, esse documento aparece com o hash e os botões "Abrir em nova aba" e "Baixar PDF".
  - Para um PDF adulterado, a conferência acusa e o link não entrega o arquivo.

**Correções de acessibilidade encontradas nos testes:**
- janelas e confirmações agora têm id de título único (antes, duas na mesma página repetiam o id);
- o Esc fecha o menu do usuário mesmo se o foco ainda não chegou ao menu.

## 4. Banco de dados

Uma migration, `20261221100000_v4_signature_identity`: idempotente, com `down.sql`, registrada no `migrate-prod.js`.

- **Novos valores de tipo:** `UNDER_REVIEW` e `REVIEW_REJECTED` (situação) e `REPRESENTATIVE` (papel). Seguem o mesmo padrão já usado em migrations anteriores.
- **Colunas opcionais novas:**
  - evidência: `terms_version` e `verification`;
  - solicitação: `signer_phone`;
  - sessão: `receipt_token_hash` e `receipt_expires_at` (só o hash do link do comprovante).
- **Tabelas novas:** `signature_identity_checks`, `signature_representations` e `signature_reviews`.
- **O `down.sql` recusa desfazer se houver assinaturas** em análise, recusadas na análise ou com representante, para não perder evidências.
- **Testes da migration:** a sequência aplicar → desfazer → aplicar → aplicar foi testada nos bancos de desenvolvimento e de teste, e também numa cópia rodando tudo dentro de uma única transação (como o Prisma faz).

**Antes de publicar, faça backup:**

```
pg_dump "<URL do session pooler>" -Fc -f backup-antes-v4-f7.dump
```

**Novas variáveis no `.env.example`** (opcionais; os padrões já funcionam):
- `IDENTITY_PROVIDER=none`;
- `SIGNATURE_RECEIPT_TTL_DAYS=30`.

## 5. Dados pessoais (LGPD)

**Coletado e por quê:**
- nome, CPF, e-mail, telefone e data de nascimento de quem assina e do responsável: necessários para identificar, conferir a idade e provar a autoria;
- o documento comprobatório, só nos casos com menor;
- IP e navegador.

**Proteção:**
- O CPF aparece mascarado em toda tela pública e no comprovante.
- A data de nascimento só aparece para quem analisa no painel.
- O documento comprobatório só abre no painel, com registro de quem abriu.
- Se a pessoa reenviar o documento antes de assinar, o anterior é **apagado**.

**Retenção:** os dados ficam guardados pelo tempo necessário para provar a assinatura. **A Política de Privacidade da Fase 8 vai descrever isso**, e o prazo de guarda precisa da sua decisão (ver seção 8).

## 6. Testes (executados de verdade)

| Verificação | Resultado |
|---|---|
| API: suíte completa | **720/720** (710 + 10 novos) |
| Teste da 3.0.0 de assinaturas | atualizado para o fluxo novo (identificação antes e análise antes da empresa); os mesmos cenários continuam passando: uso único, corrida, recusa, código por e-mail, adulteração, tempo real |
| Painel: Vitest | **261/261** (255 + 6 novos) |
| Builds | painel ok · site ok (com prerender das 13 páginas) |
| Navegador (Playwright, `check/v4f7.mjs`) | **44/44**. Cobre: adulto no celular, com as 8 etapas e o comprovante; análise e assinatura da empresa no painel, com o comprovante completo; menor de 16 com responsável, onde "checkbox não basta" e aprovar sem abrir o documento é recusado; 17 anos com dois quadros; documentação do projeto em PDF até o site; 360 e 390 px sem rolagem lateral; console limpo |

Os dados de teste foram criados só no banco de **desenvolvimento** e já foram apagados. Os contadores de documento e de assinatura voltaram ao ponto anterior. Nada foi gravado em produção.

## 7. Situação

- **CONCLUÍDO:**
  - as 8 etapas;
  - idade com bloqueio de menor;
  - representação, assistência e emancipação, com documento e análise;
  - trilha de auditoria;
  - comprovantes;
  - assinatura da documentação do projeto;
  - testes.
- **PARCIAL:** nada nesta fase.
- **PENDENTE (depende de você):**
  1. **Provedor de verificação de identidade/idade.**
     - A estrutura está pronta, mas o adaptador só é escrito com o contrato e o ambiente de teste do provedor, para não fingir uma integração.
     - O que vou precisar quando você contratar (ex.: Serpro Datavalid): o contrato/termo de uso, o **Consumer Key e o Consumer Secret** da API (ficam só no Render), o endereço do ambiente de testes e de produção, e o tipo de consulta contratado (validação de dados da pessoa física com data de nascimento).
     - Alternativas pagas: unico ou idwall.
  2. **Publicação (sem deploy feito):**
     - backup;
     - migration;
     - **API e site publicados juntos**;
     - sem mudança de variáveis obrigatória.
  3. **Revisão jurídica** dos termos da assinatura e das regras de capacidade (recomendado antes de usar com menores).
  4. **Em aberto de fases anteriores:** o logotipo oficial (S verde × prata/azul) e onde colocar o personagem no site.

## 8. Decisão para a Fase 8

O **prazo de guarda** dos dados de assinatura vai constar na Política de Privacidade. O mais comum é manter enquanto durar o contrato e mais 5 anos (prazo geral de prescrição de cobranças, CC art. 206, § 5º). Confirme ou indique outro prazo ao autorizar a Fase 8.

## 9. Próxima fase

**Fase 8:** Termos de Uso e Política de Privacidade versionados (painel e site), com registro de ciência. Aguardo sua autorização.
