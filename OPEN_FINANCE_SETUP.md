# FinTrack — conexão bancária segura

Esta versão adiciona a **base de arquitetura** para conectar bancos via Open Finance sem colocar senhas bancárias ou secrets no navegador.

## O que foi adicionado

- `dashboard.html`: tela de Contas Bancárias.
- `JS/contas.js`: sessão autenticada, listagem de contas e chamada segura da Edge Function.
- `css/contas.css`: visual compatível com o FinTrack.
- `supabase_banking_security.sql`: tabelas `conexoes_bancarias`, `contas_bancarias`, `sincronizacoes_bancarias`, campos de origem em `transacoes` e RLS.
- `supabase/functions/bank-connect/index.ts`: esqueleto de Edge Function para iniciar autorização.

## O que ainda NÃO deve ser considerado pronto para produção

A integração real depende do provedor Open Finance escolhido. Cada provedor/agregador tem endpoints, scopes, OAuth/consentimento e fluxo de callback próprios. Não foi inventada uma API de banco.

Antes de liberar a conexão real:

1. Escolha um provedor Open Finance/agregador.
2. Cadastre o aplicativo no provedor.
3. Configure redirect URI oficial em HTTPS.
4. Coloque Client ID e secrets somente nos Supabase Edge Function Secrets.
5. Implemente o callback do provedor e a troca do authorization code.
6. Armazene apenas identificadores/metadados necessários no Postgres.
7. Tokens/refresh tokens devem ficar no cofre/secret store recomendado pelo provedor, nunca em HTML, JS ou tabelas públicas.
8. Faça a sincronização no backend/Edge Function e grave as transações com `user_id`.
9. Teste RLS com dois usuários diferentes antes de produção.

## Secrets da Edge Function

A função usa:

- `BANK_PROVIDER_AUTHORIZE_URL`
- `BANK_PROVIDER_CLIENT_ID`
- `BANK_PROVIDER_REDIRECT_URI`
- `BANK_PROVIDER_SCOPE`

Não coloque esses valores no frontend.

## SQL

Execute `supabase_banking_security.sql` no SQL Editor do Supabase.

## Teste de segurança mínimo

Com usuário A:

- criar uma conta/conexão de A;
- confirmar que A vê seus dados.

Com usuário B:

- tentar consultar IDs de A pelo navegador;
- confirmar que RLS retorna zero linhas/nega a operação.

## Observação regulatória

Open Finance no Brasil possui requisitos próprios de consentimento, segurança e participação. A implementação final deve seguir o contrato e os requisitos do provedor escolhido e, se o produto for colocado em operação comercial, passar por revisão jurídica/compliance adequada.

## Estado OAuth

A base também cria `bank_oauth_states`. O estado é salvo somente como hash e expira em 10 minutos. O callback usa a `service_role` **somente dentro da Edge Function**, nunca no navegador.

O `bank-callback` ainda não troca o `code` por tokens porque isso depende do contrato do provedor. Essa etapa deve ser implementada usando exclusivamente a documentação oficial do provedor escolhido.


## Pluggy Sandbox — etapa de conexão

Esta versão usa o Pluggy Connect Widget em Sandbox no Dashboard.

### Secrets

No Supabase, mantenha:

- `PLUGGY_CLIENT_ID`
- `PLUGGY_CLIENT_SECRET`

Esses valores permanecem somente na Edge Function.

### Edge Function

Foi adicionada:

- `supabase/functions/criar-connect-token/index.ts`

Ela valida a sessão do usuário, autentica no endpoint `/auth` da Pluggy e cria um Connect Token para o widget. O frontend recebe somente o `accessToken` limitado.

### Dashboard

`dashboard.html` carrega o Connect Widget da Pluggy e `JS/bancos.js` abre o widget quando o usuário clica em **Escolher meu banco**.

O modo atual usa:

```js
includeSandbox: true
```

Isso é para testes. Antes de produção, troque para `false` e habilite/configure os conectores de produção no ambiente da Pluggy.

### Persistência da conexão

O callback `onSuccess` salva o `item_id`, instituição e status em `conexoes_bancarias`.

Execute a versão atualizada de `supabase_banking_security.sql` para adicionar:

```text
conexoes_bancarias.item_id
```

Não são armazenados API Keys, Connect Tokens, senhas bancárias ou outros secrets.

### Importante

Esta etapa conecta o banco e registra o Item. Ela ainda não importa automaticamente contas e transações para `contas_bancarias`/`transacoes`. Essa será a próxima etapa, feita no backend com a API Key server-side da Pluggy.
