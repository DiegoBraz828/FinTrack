"use strict";

(() => {
  const $ = (id) => document.getElementById(id);
  const feedback = (msg = "") => { $("planFeedback").textContent = msg; };
  const money = "R$ 19,90/mês";

  async function init() {
    try {
      const { data: userData } = await db.auth.getUser();
      if (!userData?.user) { location.href = "index.html"; return; }
      const user = userData.user;
      const metadata = user.user_metadata || {};
      const name = metadata.full_name || metadata.name || user.email?.split("@")[0] || "Usuário";
      const photo = metadata.avatar_url || metadata.picture || "./imagem/user-default.svg";
      $("nomeUsuario").textContent = name;

      const photoEl = $("fotoUsuario");
      if (photoEl) {
        photoEl.src = photo;
        photoEl.onerror = () => {
          photoEl.onerror = null;
          photoEl.src = "./imagem/user-default.svg";
        };
      }

      const plan = await window.FinTrackSubscription.getPlan();
      if (plan.is_pro) {
        $("planStatusTitle").textContent = "⭐ FinTrack Pro ativo";
        $("planStatusText").textContent = plan.cancel_at_period_end ? "Cancelamento agendado para o fim do período atual." : `Assinatura ativa${plan.current_period_end ? ` até ${new Date(plan.current_period_end).toLocaleDateString("pt-BR")}` : ""}.`;
        $("btnAssinar").textContent = "Você já é Pro";
        $("btnAssinar").disabled = true;
        $("btnGerenciar").style.display = "inline-flex";
      } else {
        $("planStatusTitle").textContent = "🆓 FinTrack Free";
        $("planStatusText").textContent = "Você pode fazer upgrade para o Pro por R$ 19,90/mês.";
      }

      const checkout = new URLSearchParams(location.search).get("checkout");
      if (checkout === "success") feedback("Pagamento concluído. Aguarde alguns segundos enquanto a Stripe confirma sua assinatura.");
      if (checkout === "cancelled") feedback("Tudo bem. Nenhuma assinatura foi criada.");
    } catch (e) {
      feedback(e.message || "Não foi possível carregar seu plano.");
    }
  }

  $("btnAssinar")?.addEventListener("click", async () => {
    feedback("Abrindo checkout seguro…");
    $("btnAssinar").disabled = true;
    try { await window.FinTrackSubscription.checkout(); }
    catch (e) { feedback(e.message || "Não foi possível iniciar a assinatura."); $("btnAssinar").disabled = false; }
  });

  $("btnGerenciar")?.addEventListener("click", async () => {
    feedback("Abrindo gerenciamento…");
    $("btnGerenciar").disabled = true;
    try { await window.FinTrackSubscription.portal(); }
    catch (e) { feedback(e.message || "Não foi possível abrir o gerenciamento."); $("btnGerenciar").disabled = false; }
  });

  document.addEventListener("DOMContentLoaded", init);
})();
