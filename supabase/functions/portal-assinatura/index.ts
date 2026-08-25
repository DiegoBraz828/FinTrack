import { formEncode, json, requireUser, serviceClient } from "../_shared.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({ ok: true });
  try {
    const key = Deno.env.get("STRIPE_SECRET_KEY") || "";
    const origin = Deno.env.get("APP_ORIGIN") || "";
    if (!key || !origin) return json({ error: "Configuração Stripe incompleta no Supabase." }, 500);
    const user = await requireUser(req);
    const supabase = serviceClient();
    const { data, error } = await supabase.from("assinaturas").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
    if (error) throw error;
    if (!data?.stripe_customer_id) return json({ error: "Sua conta ainda não possui uma assinatura Stripe." }, 404);

    const response = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: formEncode({ customer: data.stripe_customer_id, return_url: `${origin}/planos.html` }),
    });
    const text = await response.text();
    let body: any = {}; try { body = JSON.parse(text); } catch { body = {}; }
    if (!response.ok) return json({ error: body?.error?.message || "Não foi possível abrir o portal da assinatura." }, 502);
    return json({ url: body.url });
  } catch (e) {
    const message = String(e?.message || e);
    return json({ error: message === "UNAUTHORIZED" ? "Sua sessão expirou." : "Não foi possível abrir o gerenciamento da assinatura." }, message === "UNAUTHORIZED" ? 401 : 500);
  }
});
