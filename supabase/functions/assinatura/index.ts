import { json, requireUser, serviceClient } from "../_shared.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({ ok: true });
  try {
    const user = await requireUser(req);
    const supabase = serviceClient();
    let { data, error } = await supabase
      .from("assinaturas")
      .select("plano,status,stripe_price_id,current_period_start,current_period_end,cancel_at_period_end")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      const created = await supabase.from("assinaturas").insert({ user_id: user.id, plano: "free", status: "active" }).select("plano,status,stripe_price_id,current_period_start,current_period_end,cancel_at_period_end").single();
      if (created.error) throw created.error;
      data = created.data;
    }

    const isPro = data.plano === "pro" && ["active", "trialing"].includes(data.status);
    return json({ ...data, is_pro: isPro });
  } catch (e) {
    const status = e?.message === "UNAUTHORIZED" ? 401 : 500;
    return json({ error: status === 401 ? "Não autorizado." : "Não foi possível consultar seu plano." }, status);
  }
});
