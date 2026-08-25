import { corsHeaders, json, serviceClient } from "../_shared.ts";

function hex(buffer: ArrayBuffer) {
  return [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function sign(secret: string, payload: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)));
}

function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return result === 0;
}

async function validSignature(raw: string, header: string, secret: string) {
  const parts = Object.fromEntries(header.split(",").map(part => part.split("=", 2)));
  const timestamp = parts.t;
  const signature = parts.v1;
  if (!timestamp || !signature) return false;
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!Number.isFinite(age) || age > 300) return false;
  const expected = await sign(secret, `${timestamp}.${raw}`);
  return timingSafeEqual(expected, signature);
}

function iso(seconds?: number | null) {
  return seconds ? new Date(seconds * 1000).toISOString() : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders() });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);

  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET") || "";
  const signature = req.headers.get("Stripe-Signature") || "";
  const raw = await req.text();
  if (!secret || !(await validSignature(raw, signature, secret))) return json({ error: "Assinatura Stripe inválida." }, 400);

  let event: any;
  try { event = JSON.parse(raw); } catch { return json({ error: "JSON inválido." }, 400); }

  const supabase = serviceClient();
  const obj = event.data?.object || {};
  const metadataUserId = obj.metadata?.user_id || obj.subscription_data?.metadata?.user_id || "";

  try {
    if (event.type === "checkout.session.completed") {
      const userId = metadataUserId;
      const subscriptionId = obj.subscription || "";
      if (userId) {
        await supabase.from("assinaturas").upsert({
          user_id: userId,
          stripe_customer_id: obj.customer || null,
          stripe_subscription_id: subscriptionId || null,
          plano: "pro",
          status: "active",
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id" });
      }
    }

    if (["customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted"].includes(event.type)) {
      const subscriptionId = obj.id;
      const customerId = obj.customer;
      const userId = metadataUserId;
      let query = supabase.from("assinaturas").select("user_id").eq("stripe_subscription_id", subscriptionId).maybeSingle();
      let { data: existing } = await query;
      const resolvedUserId = userId || existing?.user_id;
      if (resolvedUserId) {
        const isActive = ["active", "trialing"].includes(obj.status) && event.type !== "customer.subscription.deleted";
        await supabase.from("assinaturas").upsert({
          user_id: resolvedUserId,
          stripe_customer_id: customerId || null,
          stripe_subscription_id: subscriptionId || null,
          stripe_price_id: obj.items?.data?.[0]?.price?.id || null,
          plano: isActive ? "pro" : "free",
          status: obj.status || (event.type === "customer.subscription.deleted" ? "canceled" : "unknown"),
          current_period_start: iso(obj.current_period_start),
          current_period_end: iso(obj.current_period_end),
          cancel_at_period_end: Boolean(obj.cancel_at_period_end),
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id" });
      }
    }

    if (event.type === "invoice.payment_failed") {
      const customerId = obj.customer;
      if (customerId) {
        await supabase.from("assinaturas").update({ status: "past_due", updated_at: new Date().toISOString() }).eq("stripe_customer_id", customerId);
      }
    }

    return json({ received: true });
  } catch (e) {
    console.error("Stripe webhook processing error", e);
    return json({ error: "Evento recebido, mas não foi possível atualizar a assinatura." }, 500);
  }
});
