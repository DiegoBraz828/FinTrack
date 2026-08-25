import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json({ error: "Não autorizado" }, 401);

  const token = authHeader.replace("Bearer ", "");
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? "",
    { global: { headers: { Authorization: `Bearer ${token}` } } },
  );

  const { data: { user }, error: userError } = await supabase.auth.getUser(token);
  if (userError || !user) return json({ error: "Sessão inválida" }, 401);

  const body = await req.json().catch(() => ({}));
  const provider = String(body.provider || "").trim();
  const redirectUri = String(body.redirect_uri || "").trim();
  if (!provider || !redirectUri) return json({ error: "Parâmetros incompletos" }, 400);

  const authorizeUrl = Deno.env.get("BANK_PROVIDER_AUTHORIZE_URL");
  const clientId = Deno.env.get("BANK_PROVIDER_CLIENT_ID");
  const configuredRedirect = Deno.env.get("BANK_PROVIDER_REDIRECT_URI") || redirectUri;
  const scope = Deno.env.get("BANK_PROVIDER_SCOPE") || "accounts transactions";

  if (!authorizeUrl || !clientId) {
    return json({ error: "O provedor Open Finance ainda não foi configurado nos Secrets da Edge Function." }, 503);
  }

  const rawState = crypto.randomUUID() + "." + crypto.randomUUID();
  const stateHash = await sha256(rawState);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  const { error: stateError } = await supabase.from("bank_oauth_states").insert({
    user_id: user.id,
    state_hash: stateHash,
    provider,
    redirect_uri: configuredRedirect,
    expires_at: expiresAt,
  });
  if (stateError) return json({ error: "Não foi possível preparar a autorização." }, 500);

  const url = new URL(authorizeUrl);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", configuredRedirect);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", scope);
  url.searchParams.set("state", rawState);
  url.searchParams.set("provider", provider);

  return json({ authorization_url: url.toString() });
});

async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
