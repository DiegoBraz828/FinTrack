# Auditoria inicial de segurança — FinTrack

## Pontos positivos encontrados

- Supabase Auth já é usado para identificar o usuário.
- O frontend usa uma chave pública/publishable do Supabase, não foi encontrado `service_role` no código analisado.
- As consultas principais de transações/orçamentos/investimentos filtram `user_id` no frontend.
- O sistema de notificações já possui RLS próprio.
- Edge Function de cotação recebe o access token da sessão do usuário.

## Pontos que precisam de atenção

### 1. RLS é a proteção real
Filtrar `.eq("user_id", user.id)` no JavaScript não basta. Todas as tabelas com dados financeiros devem ter RLS.

O arquivo `supabase_banking_security.sql` cria RLS para a nova camada bancária e reforça o isolamento de `transacoes`.

### 2. Metas ainda usam localStorage
`JS/metas.js` usa `localStorage` para persistência. Isso não é adequado para uma conta multi-dispositivo/multiusuário.

Próxima migração recomendada: tabela `metas` com `user_id` + RLS.

### 3. Preferências usam localStorage
Preferências visuais podem permanecer no navegador, mas preferências funcionais que precisam acompanhar o usuário em outro dispositivo devem ir para o Supabase.

### 4. Edge Functions
A chamada para `buscar-ativos` usa a chave pública como Bearer em vez do access token do usuário. Se essa função não precisar ser pública, troque para o token da sessão e valide o usuário dentro da função.

### 5. Segredos
Não foi encontrado `service_role` no código analisado. Mesmo assim, Client Secrets de provedores bancários, Open Finance e Google devem ficar exclusivamente em Secrets/Edge Functions.

### 6. E-mail no Topbar
A versão analisada ainda contém `emailUsuario` em algumas páginas. A tela de Contas nova já mostra somente o nome. Para consistência, remova o `<small id="emailUsuario">` das demais páginas e a atribuição correspondente em `configuracoes.js`.

## Não faça

- Não peça senha bancária ao usuário.
- Não faça scraping de internet banking.
- Não coloque `service_role` no frontend.
- Não coloque Client Secret de Open Finance no GitHub.
- Não confie somente em filtros JS para isolamento de usuários.

## Próxima etapa técnica

Migrar `metas` para Supabase e depois implementar o callback + sincronização do provedor Open Finance escolhido.
