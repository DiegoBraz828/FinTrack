# Assistente Financeiro IA

## 1. Supabase SQL
Execute `supabase_ia_assistente.sql` no SQL Editor.

## 2. Secret da OpenAI
No Supabase, abra **Project Settings → Edge Functions → Secrets** e adicione:

- `OPENAI_API_KEY` = sua chave da API da OpenAI
- `OPENAI_MODEL` = `gpt-5.4-mini` (opcional; esse é o padrão)

Nunca coloque a chave em HTML, JS, CSS ou GitHub.

## 3. Deploy da Edge Function
Com a Supabase CLI configurada:

```bash
supabase functions deploy assistente-financeiro
```

Se preferir, crie a função no painel do Supabase e copie `supabase/functions/assistente-financeiro/index.ts`.

## 4. O que a primeira versão analisa
- transações recentes;
- receitas e despesas do mês;
- orçamentos do mês;
- investimentos cadastrados;
- metas locais do navegador, quando disponíveis.

A função usa o JWT do usuário e consultas filtradas por `user_id`, além de RLS na tabela de histórico.

## 5. Limite
A primeira versão limita cada usuário a 20 perguntas em 24 horas para evitar consumo acidental da API.

## 6. Modelo
O padrão está em `gpt-5.4-mini`. Você pode trocar pelo secret `OPENAI_MODEL` se sua chave/projeto tiver acesso a outro modelo.


## Se aparecer “A IA não conseguiu responder agora”

Depois desta versão, a mensagem mostrada no modal identifica o problema principal. Os casos mais comuns são:

- **chave inválida/não autorizada** → confira `OPENAI_API_KEY` nos Secrets da Edge Function;
- **limite de uso ou créditos** → confira Billing/Usage da API;
- **modelo indisponível** → use `gpt-5.6-luna` em `OPENAI_MODEL` ou remova o Secret para usar o padrão;
- **erro 400** → a função informa a mensagem devolvida pela API.

Depois de alterar Secrets ou o código, faça novo deploy da função `assistente-financeiro`.


## 7. Diagnóstico de erros

Se a IA falhar, o modal agora mostra o HTTP da Edge Function e, quando disponível, o HTTP/código devolvido pela OpenAI. Exemplos:

- `Erro HTTP 502 | OpenAI HTTP 401` → chave inválida/não autorizada.
- `Erro HTTP 502 | OpenAI HTTP 403` → permissão/projeto/faturamento.
- `Erro HTTP 502 | OpenAI HTTP 404` → modelo não disponível para a chave/projeto.
- `Erro HTTP 502 | OpenAI HTTP 429` → limite de uso/créditos.

Depois de alterar a função, faça obrigatoriamente um novo deploy:

```bash
supabase functions deploy assistente-financeiro
```

Se continuar aparecendo somente a mensagem antiga “A IA não conseguiu responder agora”, o navegador ainda está chamando uma versão antiga da Edge Function/JS. Faça hard refresh (Ctrl+F5) e confirme no painel do Supabase que `assistente-financeiro` foi implantada novamente.
