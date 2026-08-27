import { formEncode, json, requireUser, serviceClient } from "../_shared.ts";

async function stripeRequest(path: string, method = "POST", params?: Record<string, string>) {
  const key = Deno.env.get("STRIPE_SECRET_KEY") || "";
  const headers: Record<string, string> = { Authorization: `Bearer ${key}` };
  let url = `https://api.stripe.com/v1/${path}`;
  let body: string | undefined;

  if (method === "GET") {
    if (params) url += `?${new URLSearchParams(params).toString()}`;
  } else {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    body = formEncode(params || {});
  }

  const response = await fetch(url, { method, headers, body });
  const text = await response.text();
  let data: any = {};
  try { data = text ? JSON.parse(text) : {}; } catch { data = {}; }

  return { response, data };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({ ok: true });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);

  try {
    const key = Deno.env.get("STRIPE_SECRET_KEY") || "";
    const origin = (Deno.env.get("APP_ORIGIN") || "").replace(/\/$/, "");

    if (!key || !origin) {
      return json({ error: "Configuração Stripe incompleta no Supabase." }, 500);
    }

    const user = await requireUser(req);
    const supabase = serviceClient();

    let { data: subscription, error } = await supabase
      .from("assinaturas")
      .select("stripe_customer_id, plano, status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) throw error;

    let customerId = subscription?.stripe_customer_id || "";

    // Recupera um Customer existente caso o webhook ainda não tenha salvo o ID.
    if (!customerId) {
      const search = await stripeRequest("customers/search", "GET", {
        query: `metadata['user_id']:'${user.id}'`,
        limit: "1",
      });

      if (search.response.ok && search.data?.data?.[0]?.id) {
        customerId = search.data.data[0].id;
        await supabase.from("assinaturas").upsert({
          user_id: user.id,
          stripe_customer_id: customerId,
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id" });
      }
    }

    if (!customerId) {
      return json({
        error: "Sua conta ainda não possui um cliente Stripe. Se você já pagou, aguarde a confirmação da assinatura e tente novamente."
      }, 404);
    }

    const portal = await stripeRequest("billing_portal/sessions", "POST", {
      customer: customerId,
      return_url: `${origin}/configuracoes.html`,
    });

    if (!portal.response.ok) {
      const stripeMessage = portal.data?.error?.message || "Não foi possível abrir o portal da assinatura.";
      console.error("Stripe Billing Portal error:", {
        status: portal.response.status,
        message: stripeMessage,
        customerId,
      });
      return json({
        error: `A Stripe não conseguiu abrir o gerenciamento: ${stripeMessage}`,
        provider_status: portal.response.status,
      }, 502);
    }

    if (!portal.data?.url) {
      return json({ error: "A Stripe não retornou o endereço do portal de gerenciamento." }, 502);
    }

    return json({ url: portal.data.url });
  } catch (e) {
    console.error("portal-assinatura error", e);
    const message = String(e?.message || e);
    return json({
      error: message === "UNAUTHORIZED"
        ? "Sua sessão expirou. Entre novamente."
        : "Não foi possível abrir o gerenciamento da assinatura.",
    }, message === "UNAUTHORIZED" ? 401 : 500);
  }
});
