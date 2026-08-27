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
  try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
  return { response, data };
}

function stripeError(data: any) {
  return data?.error?.message || data?.message || "Erro desconhecido da Stripe.";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({ ok: true });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);

  try {
    const key = Deno.env.get("STRIPE_SECRET_KEY") || "";
    const origin = (Deno.env.get("APP_ORIGIN") || "").replace(/\/$/, "");
    const configuration = Deno.env.get("STRIPE_PORTAL_CONFIGURATION_ID") || "";

    if (!key) return json({ error: "STRIPE_SECRET_KEY não configurada no Supabase." }, 500);
    if (!origin) return json({ error: "APP_ORIGIN não configurada no Supabase." }, 500);

    const user = await requireUser(req);
    const supabase = serviceClient();

    const { data: subscription, error } = await supabase
      .from("assinaturas")
      .select("stripe_customer_id, plano, status")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) throw error;

    let customerId = subscription?.stripe_customer_id || "";

    // 1) Primeiro tenta o Customer salvo no Supabase.
    // 2) Se não existir, procura pelo metadata[user_id] criado pelo checkout.
    if (!customerId) {
      const search = await stripeRequest("customers/search", "GET", {
        query: `metadata['user_id']:'${user.id}'`,
        limit: "10",
      });

      if (!search.response.ok) {
        console.error("Stripe customer search error", search.data);
      } else if (search.data?.data?.length === 1) {
        customerId = search.data.data[0].id;
      }

      // Fallback seguro: somente usa e-mail quando houver exatamente um Customer.
      if (!customerId && user.email) {
        const byEmail = await stripeRequest("customers/search", "GET", {
          query: `email:'${user.email}'`,
          limit: "10",
        });
        if (byEmail.response.ok && byEmail.data?.data?.length === 1) {
          customerId = byEmail.data.data[0].id;
        }
      }

      if (customerId) {
        const { error: saveError } = await supabase.from("assinaturas").upsert({
          user_id: user.id,
          stripe_customer_id: customerId,
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id" });
        if (saveError) console.error("Erro ao salvar stripe_customer_id", saveError);
      }
    }

    if (!customerId) {
      return json({
        error: "Não encontrei o cliente Stripe desta conta. Faça o pagamento pelo FinTrack e, depois que a Stripe confirmar, tente novamente.",
        code: "STRIPE_CUSTOMER_NOT_FOUND",
      }, 404);
    }

    // Confirma que o Customer ainda existe na mesma conta/modo da STRIPE_SECRET_KEY.
    const customer = await stripeRequest(`customers/${encodeURIComponent(customerId)}`, "GET");
    if (!customer.response.ok) {
      console.error("Stripe customer invalid", {
        status: customer.response.status,
        message: stripeError(customer.data),
        customerId,
      });
      return json({
        error: `O cliente Stripe salvo não está disponível para esta chave. Verifique se STRIPE_SECRET_KEY está no mesmo modo (Test/Live) usado no checkout. Detalhe: ${stripeError(customer.data)}`,
        code: customer.data?.error?.code || "STRIPE_CUSTOMER_INVALID",
        provider_status: customer.response.status,
      }, 502);
    }

    const params: Record<string, string> = {
      customer: customerId,
      return_url: `${origin}/configuracoes.html#plano`,
    };
    if (configuration) params.configuration = configuration;

    const portal = await stripeRequest("billing_portal/sessions", "POST", params);

    if (!portal.response.ok) {
      const stripeMessage = stripeError(portal.data);
      console.error("Stripe Billing Portal error:", {
        status: portal.response.status,
        code: portal.data?.error?.code || null,
        message: stripeMessage,
        customerId,
        configuration: configuration || "default",
      });

      return json({
        error: `A Stripe recusou o gerenciamento da assinatura. ${stripeMessage}`,
        code: portal.data?.error?.code || null,
        provider_status: portal.response.status,
        customer_id: customerId,
      }, 502);
    }

    if (!portal.data?.url) {
      return json({ error: "A Stripe não retornou o endereço do portal de gerenciamento." }, 502);
    }

    return json({ url: portal.data.url });
  } catch (e) {
    console.error("portal-assinatura error", e);
    const message = String((e as any)?.message || e);
    return json({
      error: message === "UNAUTHORIZED"
        ? "Sua sessão expirou. Entre novamente."
        : message,
    }, message === "UNAUTHORIZED" ? 401 : 500);
  }
});
