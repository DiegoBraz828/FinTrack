"use strict";

(() => {
  const $ = (id) => document.getElementById(id);

  function plansUrl() {
    return new URL("./planos.html", window.location.href).href;
  }

  function goToPlans(event) {
    event?.preventDefault();
    window.location.assign(plansUrl());
  }

  async function openPortal(button, feedback) {
    const subscription = window.FinTrackSubscription;

    if (!subscription?.portal) {
      if (feedback) feedback.textContent = "Módulo de assinatura não carregado. Recarregue a página e tente novamente.";
      return;
    }

    const original = button.innerHTML;
    button.disabled = true;
    button.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Abrindo...';
    if (feedback) feedback.textContent = "Abrindo gerenciamento seguro…";

    try {
      await subscription.portal();
    } catch (e) {
      console.error("FinTrack portal:", e);
      if (feedback) feedback.textContent = e?.message || "Não foi possível abrir o gerenciamento da assinatura.";
      button.disabled = false;
      button.innerHTML = original;
    }
  }

  function setButton(button, { pro, feedback }) {
    if (!button) return;

    button.style.display = "inline-flex";
    button.disabled = false;

    if (pro) {
      button.href = "#plano";
      button.innerHTML = '<i class="fa-solid fa-credit-card"></i> Gerenciar assinatura';
      button.onclick = () => openPortal(button, feedback);
      button.setAttribute("aria-label", "Gerenciar assinatura");
    } else {
      button.href = plansUrl();
      button.innerHTML = '<i class="fa-solid fa-crown"></i> Gerenciar planos';
      button.onclick = goToPlans;
      button.setAttribute("aria-label", "Gerenciar planos");
    }
  }

  async function init() {
    const name = $("configPlanoNome");
    const desc = $("configPlanoDescricao");
    const button = $("configVerPlanos");
    const feedback = $("planoFeedback");

    if (!name) return;

    // O botão de planos é configurado antes da consulta da assinatura.
    // Assim, mesmo se a Edge Function estiver temporariamente indisponível,
    // o usuário consegue acessar planos.html.
    setButton(button, { pro: false, feedback });

    if (!window.FinTrackSubscription?.getPlan) {
      name.textContent = "FinTrack Free";
      desc.textContent = "Use os recursos básicos ou faça upgrade para liberar recursos premium.";
      return;
    }

    try {
      const plan = await window.FinTrackSubscription.getPlan();
      const pro = Boolean(plan?.is_pro);

      if (pro) {
        name.textContent = "⭐ FinTrack Pro";
        desc.textContent = plan.cancel_at_period_end
          ? "Cancelamento agendado para o fim do período."
          : "Assinatura Pro ativa.";
      } else {
        name.textContent = "🆓 FinTrack Free";
        desc.textContent = "Use os recursos básicos ou faça upgrade para liberar recursos premium.";
      }

      setButton(button, { pro, feedback });
    } catch (e) {
      console.error("FinTrack assinatura:", e);
      name.textContent = "FinTrack Free";
      desc.textContent = "Use os recursos básicos ou faça upgrade para liberar recursos premium.";
      if (feedback) feedback.textContent = "Não foi possível consultar sua assinatura. Você ainda pode abrir os planos.";
      setButton(button, { pro: false, feedback });
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
