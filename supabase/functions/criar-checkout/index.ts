import { formEncode, json, requireUser, serviceClient } from "../_shared.ts";

const stripeKey = () => Deno.env.get("STRIPE_SECRET_KEY") || "";
const priceId = () => Deno.env.get("STRIPE_PRO_PRICE_ID") || "";
const origin = () => Deno.env.get("APP_ORIGIN") || "";

async function stripe(path: string, params: Record<string,string>) {
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${stripeKey()}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: formEncode(params),
  });
  const text = await response.text();
  let body: any = {};
  try { body = JSON.parse(text); } catch { body = { raw: text }; }
  if (!response.ok) throw new Error(`STRIPE_${response.status}:${body?.error?.message || "Erro da Stripe"}`);
  return body;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({ ok: true });
  try {
    if (!stripeKey() || !priceId() || !origin()) return json({ error: "Configuração Stripe incompleta no Supabase." }, 500);
    const user = await requireUser(req);
    const supabase = serviceClient();

    const { data: current, error: currentError } = await supabase.from("assinaturas").select("stripe_customer_id,plano,status").eq("user_id", user.id).maybeSingle();
    if (currentError) throw currentError;

    if (current?.plano === "pro" && ["active", "trialing"].includes(current.status)) {
      return json({ error: "Sua conta já possui o plano Pro ativo." }, 409);
    }

    let customerId = current?.stripe_customer_id || "";
    if (!customerId) {
      const customer = await stripe("customers", {
        email: user.email || "",
        name: user.user_metadata?.full_name || user.user_metadata?.name || "",
        "metadata[user_id]": user.id,
      });
      customerId = customer.id;
      await supabase.from("assinaturas").upsert({ user_id: user.id, stripe_customer_id: customerId, plano: "free", status: "active", updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    }

    const session = await stripe("checkout/sessions", {
      mode: "subscription",
      customer: customerId,
      "line_items[0][price]": priceId(),
      "line_items[0][quantity]": "1",
      success_url: `${origin()}/planos.html?checkout=success`,
      cancel_url: `${origin()}/planos.html?checkout=cancelled`,
      "allow_promotion_codes": "true",
      "subscription_data[metadata][user_id]": user.id,
      "metadata[user_id]": user.id,
    });

    return json({ url: session.url });
  } catch (e) {
    console.error(e);
    const message = String(e?.message || e);
    const code = message.startsWith("STRIPE_") ? 502 : (message === "UNAUTHORIZED" ? 401 : 500);
    return json({ error: message === "UNAUTHORIZED" ? "Sua sessão expirou." : message.replace(/^STRIPE_\d+:/, "") }, code);
  }
});
