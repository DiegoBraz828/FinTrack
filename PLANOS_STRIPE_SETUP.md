# FinTrack — Planos Free/Pro + Stripe

Esta alteração adiciona somente o módulo de planos/assinatura ao ZIP da IA. Os demais módulos foram preservados.

## 1. Supabase SQL

No SQL Editor, execute `supabase_assinaturas.sql`.

## 2. Secrets das Edge Functions

Configure:

- `STRIPE_SECRET_KEY`
- `STRIPE_PRO_PRICE_ID`
- `STRIPE_WEBHOOK_SECRET`
- `APP_ORIGIN` (ex.: `https://seu-dominio.com`)
- `SUPABASE_SERVICE_ROLE_KEY` (já é disponibilizada pelo Supabase nas Edge Functions)

A chave da Stripe nunca vai para o frontend.

## 3. Stripe

Crie um produto `FinTrack Pro` e um preço recorrente mensal de R$ 19,90. Copie o `price_...` para `STRIPE_PRO_PRICE_ID`.

Crie um endpoint webhook apontando para:

`https://SEU-PROJETO.supabase.co/functions/v1/stripe-webhook`

Eventos recomendados:

- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.payment_failed`

Copie o segredo `whsec_...` para `STRIPE_WEBHOOK_SECRET`.

## 4. Deploy

```bash
supabase functions deploy assinatura
supabase functions deploy criar-checkout
supabase functions deploy portal-assinatura
supabase functions deploy stripe-webhook --no-verify-jwt
supabase functions deploy assistente-financeiro
```

## 5. APP_ORIGIN

Use a origem real do site, sem barra no final. Exemplo:

`https://fintrack.com.br`

## 6. Fluxo

Free → Planos → Assinar Pro → Stripe Checkout → webhook → Supabase → Pro.

O Assistente de IA continua no projeto, mas agora a Edge Function `assistente-financeiro` também verifica a assinatura. Usuário Free recebe `403 PRO_REQUIRED`; usuário Pro ativo/trialing pode usar a IA.

## 7. Teste

Comece com as chaves e preços de teste da Stripe. Só depois troque para produção.
