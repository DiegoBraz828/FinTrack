"use strict";

(() => {
  async function init() {
    const name = document.getElementById("configPlanoNome");
    const desc = document.getElementById("configPlanoDescricao");
    const manage = document.getElementById("configGerenciarPlano");
    if (!name || !window.FinTrackSubscription) return;
    try {
      const plan = await window.FinTrackSubscription.getPlan();
      if (plan.is_pro) {
        name.textContent = "⭐ FinTrack Pro";
        desc.textContent = plan.cancel_at_period_end ? "Cancelamento agendado para o fim do período." : "Assinatura Pro ativa.";
        manage.style.display = "inline-flex";
        manage.addEventListener("click", async () => {
          manage.disabled = true;
          try { await window.FinTrackSubscription.portal(); }
          catch (e) { document.getElementById("planoFeedback").textContent = e.message || "Não foi possível abrir o gerenciamento."; manage.disabled = false; }
        });
      } else {
        name.textContent = "🆓 FinTrack Free";
        desc.textContent = "Use os recursos básicos ou faça upgrade para liberar recursos premium.";
      }
    } catch (e) {
      name.textContent = "FinTrack Free";
      desc.textContent = "Não foi possível consultar a assinatura agora.";
    }
  }
  document.addEventListener("DOMContentLoaded", init);
})();
