"use strict";

window.FinTrackSubscription = (() => {
  const endpoint = (name) => `${SUPABASE_URL}/functions/v1/${name}`;

  async function session() {
    const { data, error } = await db.auth.getSession();
    if (error || !data?.session) throw new Error("Sua sessão expirou. Entre novamente.");
    return data.session;
  }

  async function request(name, method = "POST") {
    const s = await session();
    const response = await fetch(endpoint(name), {
      method,
      headers: { Authorization: `Bearer ${s.access_token}`, apikey: SUPABASE_KEY, "Content-Type": "application/json" }
    });
    const text = await response.text();
    let body = {}; try { body = text ? JSON.parse(text) : {}; } catch { body = { error: text }; }
    if (!response.ok) {
      const details = body?.provider_status ? ` (Stripe HTTP ${body.provider_status})` : "";
      throw new Error((body?.error || `Erro HTTP ${response.status}`) + details);
    }
    return body;
  }

  async function getPlan() {
    try {
      return await request("assinatura", "GET");
    } catch (e) {
      console.error("FinTrack assinatura:", e);
      return { plano: "free", status: "active", is_pro: false, error: e.message };
    }
  }

  async function checkout() {
    const body = await request("criar-checkout");
    if (!body.url) throw new Error("A Stripe não retornou o endereço do checkout.");
    window.location.href = body.url;
  }

  async function portal() {
    const body = await request("portal-assinatura");
    if (!body.url) throw new Error("Não foi possível abrir o gerenciamento da assinatura.");
    window.location.href = body.url;
  }

  return { getPlan, checkout, portal };
})();
