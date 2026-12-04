# Entrega final — Hortas Comunitárias Univille

Estado analisado: `main` em `c9b93a7` (04/12/2026), mais as 11 branches remotas.

> ⚠️ **Antes de entregar:** os trechos marcados com `[PREENCHER]` dependem dos cards do Notion (grupos, sprints e decisões do cliente). Eles não estão no repositório, então não foram inventados aqui.

---

## Parte 1 — O que corrigir na especificação da API (Redoc)

### 1.1 Por que o Redoc publicado está desatualizado

| Problema | Onde | Correção |
| --- | --- | --- |
| O `docs/index.html` publicado é do **Initial commit (18/09/2026)** e nunca foi regenerado | `docs/index.html` | Rodar o workflow depois das correções abaixo |
| O workflow só dispara na branch `feat-collection-org`, que **não existe** | `.github/workflows/api-doc.yml` | Trocar `branches: [feat-collection-org]` por `branches: [main]` |
| `servers` sai como `undefined://{{BASE_URL}}` (o Redoc não consegue montar a URL) | conversão `postman-to-openapi` | Passar `servers` nas opções (exemplo abaixo) |
| Nenhum esquema de autenticação: o Redoc não mostra que as rotas exigem `Authorization: Bearer <JWT>` | coleção Postman sem `auth` | Pôr `auth` do tipo bearer no nível da coleção (`{{JWT_ADM_PLT}}`) e `noauth` em `sessoes/login` e `sessoes/cadastro` |
| Badges e link do Redoc no README apontam para o fork da turma anterior (`lvcaspacifico`) | `README.md` | Apontar para `wellingtongr3in.github.io/hortas-comunitarias-univille` (conferir se o Pages está ligado em *Settings → Pages*, pasta `/docs` da `main`) |

Ajuste no passo de conversão do `api-doc.yml`:

```js
postmanToOpenApi('postman/hortas-comunitarias.postman_collection.json', 'openapi.yaml', {
  info: { title: 'Hortas Comunitárias Univille — API', version: '2.0.0' },
  servers: [
    { url: 'http://localhost:8181/api', description: 'Local (Docker)' },
    { url: 'https://hortas-comunitarias-univille-production.up.railway.app/api', description: 'Produção' }
  ]
})
```

**Observação sobre os números:** a coleção que gera o Redoc (`hortas-comunitarias`) tem **108 requests**. As **117** são da `smoke-tests`, que é só para CI. O backend expõe **152 rotas**, então faltam **44** na documentação.

### 1.2 Endpoints que faltam na coleção/Redoc (44)

**Novos desta turma (14):**

| Módulo | Método e rota |
| --- | --- |
| Itens do inventário | `GET /v1/itens-do-inventario` |
| | `GET /v1/itens-do-inventario/{uuid}` |
| | `GET /v1/itens-do-inventario/associacao/{uuid}` |
| | `GET /v1/itens-do-inventario/horta/{uuid}` |
| | `POST /v1/itens-do-inventario` |
| | `PUT /v1/itens-do-inventario/{uuid}` |
| | `DELETE /v1/itens-do-inventario/{uuid}` |
| Movimentações do inventário | `GET /v1/movimentacoes-do-inventario` |
| | `GET /v1/movimentacoes-do-inventario/{uuid}` |
| | `GET /v1/movimentacoes-do-inventario/item/{uuid}` |
| | `POST /v1/movimentacoes-do-inventario` |
| Pagamentos | `POST /v1/pagamentos/mensalidade` |
| Notificações | `POST /v1/notificacoes/marcar-todas-lidas` |
| | `POST /v1/notificacoes/{id}/marcar-lida` |

**Já existiam no backend, mas nunca entraram na coleção (30):**

| Módulo | Rotas |
| --- | --- |
| Canteiristas (pasta inteira, 9) | `GET /canteiristas`, `GET /canteiristas/filtro`, `GET /canteiristas/estatisticas`, `GET /canteiristas/{uuid}`, `POST /canteiristas`, `PUT /canteiristas/{uuid}`, `PATCH /canteiristas/{uuid}/ativar`, `PATCH /canteiristas/{uuid}/desativar`, `DELETE /canteiristas/{uuid}` |
| Dependentes (pasta inteira, 5) | `GET`, `GET /{uuid}`, `POST`, `PUT /{uuid}`, `DELETE /{uuid}` |
| Notificações (restante, 6) | `GET /notificacoes`, `GET /notificacoes/ativas`, `GET /notificacoes/{id}`, `POST /notificacoes`, `PUT /notificacoes/{id}`, `DELETE /notificacoes/{id}` |
| Pagamentos (restante, 5) | `GET /pagamentos`, `GET /pagamentos/{id}`, `POST /pagamentos`, `PUT /pagamentos/{id}`, `DELETE /pagamentos/{id}` |
| Canteiros (3) | `GET /canteiros/search`, `GET /canteiros/summary/admin`, `GET /canteiros/summary/meus-canteiros` |
| Fila de usuários (1) | `POST /fila-de-usuarios` |
| Planos (1) | `POST /planos` |

### 1.3 Contrato do Inventário (para escrever nas descrições e exemplos)

**Item** — `POST /v1/itens-do-inventario`

| Campo | Regra |
| --- | --- |
| `nome` | obrigatório, 1 a 100 caracteres |
| `tipo` | obrigatório: `insumo` ou `ferramenta` |
| `unidade_de_medida` | obrigatório, 1 a 20 caracteres |
| `descricao` | opcional |
| `quantidade` | opcional, ≥ 0. Se > 0, gera automaticamente uma movimentação de entrada "Saldo inicial" |
| `quantidade_minima` | opcional, ≥ 0 |
| `associacao_uuid` **ou** `horta_uuid` | exatamente um dos dois (nunca os dois, nunca nenhum) |

- `PUT`: edita só `nome`, `descricao`, `tipo`, `unidade_de_medida` e `quantidade_minima`. Mandar `quantidade`, `associacao_uuid` ou `horta_uuid` retorna **422**.
- `DELETE`: exclusão lógica (`excluido = 1`).

**Movimentação** — `POST /v1/movimentacoes-do-inventario`

| Campo | Regra |
| --- | --- |
| `item_uuid` | obrigatório |
| `tipo` | `entrada` (soma), `saida` (subtrai; 422 se for maior que o saldo) ou `ajuste` (o valor vira o novo saldo, contagem física) |
| `quantidade` | > 0 para entrada e saída; ≥ 0 para ajuste |
| `observacao` | opcional |

- Resposta traz `quantidade_anterior` e `quantidade_posterior`.
- **Não existe PUT nem DELETE**: erro se corrige com um novo `ajuste`. Vale deixar isso escrito no Redoc.

**Quem acessa:**

| Perfil | Escopo |
| --- | --- |
| Admin da plataforma | Tudo |
| Admin da associação | Itens da própria associação e das hortas dela |
| Admin da horta | Itens da própria horta; sem `GET /itens-do-inventario/associacao/{uuid}` |
| Canteirista | 403 |

**Status:** 200 (leitura/edição/exclusão), 201 (criação), 403 (fora do escopo), 422 (validação).

### 1.4 Mudanças de contrato em rotas que já estavam documentadas

| O que mudou | Impacto na doc |
| --- | --- |
| **Formato de erro padronizado** (`FormatadorDeErrosMiddleware`): `{ "error", "status" }`; validação vem com `details`; erro 500 não expõe mais a mensagem interna e traz `erro_id` | Documentar uma resposta de erro comum: 401, 403, 404, 409, 422 e 500 |
| Erros de regra (`InvalidArgumentException`) passaram de 500 para **422** | Atualizar exemplos de erro |
| **Permissões por perfil** (`RoutePermissionMap` + `RoutePermissionMiddleware`): rota sem permissão responde `403 { "error": "Acesso negado" }` | Pôr em cada rota a permissão exigida (ex.: `itens_do_inventario_post`) |
| **Dados sensíveis** (`PoliticaDeDadosSensiveis`) em usuários, canteiristas, dependentes e canteiros: em listagens o CPF vem mascarado (`***.456.789-**`) e a data de nascimento não vem; admin da plataforma sempre vê CPF mascarado | Descrever o que cada perfil recebe nas listagens e no detalhe |
| Associações ganharam `descricao`, `telefone_de_contato`, `email`, `endereco_texto` | Atualizar corpo de POST/PUT e exemplos |
| Hortas ganharam `telefone_de_contato`, `nome_do_responsavel` | Idem |
| Pagamentos ganharam `mensalidade_uuid` e `mensalidade_tipo` (`associacao`/`plataforma`); `carteirista_uuid` agora aceita `null` | Idem |
| `POST /pagamentos/mensalidade` recebe `mensalidade_tipo`, `mensalidade_uuid`, `valor`, `forma_pagamento`, `data_pagamento` (opcional) e `observacao` (opcional); quita a mensalidade na mesma transação. Mensalidade já paga ou cancelada → 422 | Nova rota |
| `DELETE /pagamentos/{id}` virou **estorno**: exclusão lógica e a mensalidade volta para "em aberto" | Reescrever a descrição |
| Notificações agora têm `lida` por usuário (tabela `notificacoes_lidas`) | Incluir `lida` no exemplo de resposta |
| Rota `/Canteiristas` virou `/canteiristas` (minúsculo) | Usar o caminho novo |

### 1.5 Problemas encontrados que afetam a documentação

1. **"Não encontrado" responde 500, não 404.** 20 services (inclusive os dois do Inventário) lançam `new Exception('... não encontrado')`, que cai no ramo genérico do middleware. O certo é trocar por `RecursoNaoEncontradoException`. Até lá, a doc deveria avisar disso.
2. A descrição de `POST /usuarios` no Redoc fala de "vínculos entre usuário e canteiro": foi copiada de `canteiros-e-usuarios`.
3. O `RoutePermissionMap` tem `GET /mensalidades-da-plataforma/associacao/{uuid}`, mas essa rota não existe.
4. Duas migrations com o número 11 (`11_SQL_inventario.sql` e `11_SQL_pagamentos_mensalidade.sql`).
5. Nenhuma das três coleções testa Inventário, `pagamentos/mensalidade` ou `marcar-lida`.

---

## Parte 2 — Documento de entrega final

### 2.1 O que foi feito

> `[PREENCHER]` Os nomes dos grupos e a sprint de cada entrega vêm dos cards do Notion. Abaixo está o que o histórico do Git mostra, organizado por frente de trabalho.

| Frente | Entregas | Quem (commits) | Sprint |
| --- | --- | --- | --- |
| **Inventário** | Tabelas, API de itens e movimentações (histórico com saldo antes/depois), permissões por cargo e telas de lista/detalhe no front | Wellington Grein | `[PREENCHER]` |
| **Financeiro** | Gestão de planos e mensalidades; pagamento vinculado à mensalidade (HC-71) com estorno; correção da associação nas mensalidades | Fallenback, xltgui, Wellington Grein | `[PREENCHER]` |
| **Notificações** | Mensalidades e notificações; "marcar como lida" e "marcar todas como lidas" por usuário | xltgui, Fellipe Negherbon Prim | `[PREENCHER]` |
| **Segurança e permissões** | Permissões por perfil conforme o Manual (HC-72); menor privilégio em dados sensíveis (CPF mascarado); gestão de permissões individuais no modal de usuários (HC-3) | Wellington Grein, Lucas-Bobato, Gian Fiamoncini | `[PREENCHER]` |
| **Correções de API** | Tratamento padronizado de exceções; bugs de permissão de visualização e nomes; canteirista criado com horta e associação; campos de formulário que faltavam no banco; rota `/canteiristas` | xltgui, Wellington Grein | `[PREENCHER]` |
| **Front-end web** | Tela de cadastro (HC-54); gestão de usuários com busca e filtros; layout do protótipo com menu lateral, painel inicial e tema escuro (PR #11); ajustes de menu por permissão (admin de horta não vê Associações/Hortas) | xltgui, gianAchei, Pedro Henrique Placidina, Lucas Felipe | `[PREENCHER]` |
| **Infra e CI** | Docker do sistema completo; credenciais fora do repositório; CI com Newman (smoke tests + permissões por perfil, que bloqueia o PR) | Wellington Grein | `[PREENCHER]` |
| **Documentação** | Organização da documentação e do legado (`DOCUMENTACAO.md`, `docs/legado/`), credenciais de teste conferidas, Manual do Usuário atualizado | Pedro Henrique Placidina | `[PREENCHER]` |

### 2.2 O que ficou de fora do MVP

| Item | Situação no repositório | Motivo |
| --- | --- | --- |
| Integração com gateway de pagamentos | README marca como "NDA ❌"; pagamentos são lançados manualmente | `[PREENCHER: decisão do cliente]` |
| Envio de e-mail (aprovação de conta, lembrete de mensalidade, redefinição de senha) | Feito manualmente pelos admins, como previsto em `docs/db/README.md` | Simplificação do MVP já prevista no projeto do banco |
| Upload de arquivos | Campos `url_*` guardam só links | Evitar custo de armazenamento no MVP (`docs/db/README.md`) |
| Inventário e notificações no app mobile | O app não tem essas telas | `[PREENCHER: priorização]` |
| Revert do layout do PR #11 | Existe na branch `revert-11-lucasfelipe`, mas **não** foi mergeado: a `main` continua com o layout novo | `[PREENCHER: confirmar se o revert ainda é necessário]` |
| CRUD de usuários da branch `branch-prim` | Não foi mergeado e hoje **conflita** com a `main` | `[PREENCHER]` |
| Especificação funcional (`docs/ESPECIFICACAO_FUNCIONAL.md`) e limpeza dos documentos duplicados na raiz | Só na `pedro-branch`; o merge com a `main` é limpo | Falta abrir o PR |
| Redoc atualizado | Publicado ainda é o de 18/09 (ver Parte 1) | Workflow apontando para branch inexistente |

> `[PREENCHER]` Citar aqui as decisões do cliente e a priorização de infra que estão nos cards (por exemplo: o que o cliente pediu para cortar e por que a infra/CI veio antes de funcionalidades).

### 2.3 Próximos passos para a próxima turma

**Prioridade alta (deixar o que existe correto)**

1. Corrigir o `api-doc.yml` (branch `main`, `servers`, autenticação) e regenerar o Redoc.
2. Incluir as 44 rotas que faltam na coleção `hortas-comunitarias`, começando pelo Inventário.
3. Trocar `new Exception('... não encontrado')` por `RecursoNaoEncontradoException` nos 20 services, para devolver 404.
4. Adicionar Inventário, `pagamentos/mensalidade` e notificações às coleções `smoke-tests` e `permissoes-por-perfil`.
5. Mergear a `pedro-branch` (documentação) e decidir o destino da `branch-prim` e da `revert-11-lucasfelipe`.
6. Apagar as branches já mergeadas: `feat/HC-3`, `feat/usuarios-crud`, `feature/gestao-planos-mensalidades`, `fix/initial-bugs`, `fix/permissoes-por-perfil`, `lucasfelipe` e `wellington-permissoes-por-perfil`.

**Prioridade média (completar o MVP)**

7. Inventário e notificações no app mobile.
8. Alerta quando um item ficar abaixo da `quantidade_minima` (o campo já existe e pode virar notificação).
9. Renumerar a migration 11 duplicada e remover do `RoutePermissionMap` a rota que não existe.
10. Atualizar o README com os grupos desta turma (hoje lista os da turma anterior).

**Depois do MVP**

11. Gateway de pagamentos, se o cliente aprovar.
12. Envio de e-mails automáticos.
13. Upload de arquivos em vez de links.
