// CALLBACK DE OPEN FINANCE — TEMPLATE SEGURO
// O contrato exato de troca de code/token varia conforme o provedor.
// Não invente endpoints: adapte apenas a documentação oficial do provedor escolhido.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");

  if (error) return redirect("dashboard.html?bank_error=authorization_denied");
  if (!code || !state) return redirect("dashboard.html?bank_error=invalid_callback");

  const serviceRole = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!serviceRole) return new Response("Callback não configurado", { status: 503 });

  const admin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    serviceRole,
    { auth: { persistSession: false } },
  );

  const stateHash = await sha256(state);
  const { data: stateRow, error: stateError } = await admin
    .from("bank_oauth_states")
    .select("id,user_id,provider,redirect_uri,expires_at,consumed_at")
    .eq("state_hash", stateHash)
    .maybeSingle();

  if (stateError || !stateRow || stateRow.consumed_at || new Date(stateRow.expires_at) <= new Date()) {
    return redirect("dashboard.html?bank_error=invalid_state");
  }

  // IMPORTANTE: troque esta seção pelo endpoint oficial de token do provedor.
  // Nunca registre code/token nos logs.
  // const tokenResponse = await fetch(PROVIDER_TOKEN_URL, { ... });
  // Depois, armazene somente os segredos no mecanismo recomendado pelo provedor.

  await admin.from("bank_oauth_states").update({ consumed_at: new Date().toISOString() }).eq("id", stateRow.id);

  return redirect("dashboard.html?bank_error=provider_callback_not_implemented");
});

async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function redirect(path: string) {
  const origin = Deno.env.get("APP_ORIGIN") || "";
  if (!origin) return new Response(path, { status: 400 });
  return Response.redirect(`${origin}/${path}`, 302);
}
