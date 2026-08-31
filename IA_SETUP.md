# Assistente Financeiro IA — Gemini + Supabase

## O que já está integrado
- Assistente disponível nas páginas internas do FinTrack.
- Gemini chamado somente pela Edge Function; a chave nunca fica no HTML/JS.
- Verificação do plano Pro usando `public.assinaturas`.
- Histórico persistente por usuário em `public.ai_conversas`.
- Histórico carregado novamente quando o usuário muda de página ou entra de novo.
- Botão **Limpar conversa** com confirmação; a conversa só é apagada quando o cliente confirma.
- Limite de 20 perguntas em 24 horas.

## Secrets necessários no Supabase
Em **Project Settings → Edge Functions → Secrets**, configure:

- `GEMINI_API_KEY` = sua chave do Google AI Studio.
- `GEMINI_MODEL` = opcional. O padrão é `gemini-3.7-flash`.
- `SUPABASE_SERVICE_ROLE_KEY` = secret de serviço usado pela Edge Function para autenticar o usuário, consultar a assinatura e manter o histórico com segurança.

Nunca coloque `GEMINI_API_KEY` ou `SUPABASE_SERVICE_ROLE_KEY` no frontend ou no GitHub.

## Deploy
Depois de substituir o arquivo da função:

```bash
supabase functions deploy assistente-financeiro
```

## Observação sobre modelos Gemini
O código possui fallback automático para modelos recentes caso o modelo configurado retorne 404. Em agosto de 2026, `gemini-2.0-flash` foi encerrado pela API; para novos projetos, use modelos 3.x. O padrão deste projeto é `gemini-3.7-flash`.
