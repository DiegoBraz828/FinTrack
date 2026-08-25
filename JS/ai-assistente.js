"use strict";

(() => {
  const modal = document.getElementById("modalAssistenteIA");
  const open = document.getElementById("btnAbrirAssistente");
  const close = document.getElementById("fecharAssistenteIA");
  const form = document.getElementById("aiForm");
  const input = document.getElementById("aiInput");
  const send = document.getElementById("aiSend");
  const messages = document.getElementById("aiMessages");
  const status = document.getElementById("aiStatus");
  if (!modal || !open || !form) return;

  function setStatus(text = "", error = false) {
    status.textContent = text;
    status.classList.toggle("error", error);
  }

  function addMessage(text, role) {
    const el = document.createElement("div");
    el.className = `ai-message ${role}`;
    el.textContent = text;
    messages.appendChild(el);
    messages.scrollTop = messages.scrollHeight;
    return el;
  }

  function openModal() {
    modal.classList.add("active");
    modal.setAttribute("aria-hidden", "false");
    setTimeout(() => input?.focus(), 50);
  }
  async function userIsPro() {
    try {
      if (!window.FinTrackSubscription) return false;
      const plan = await window.FinTrackSubscription.getPlan();
      return Boolean(plan?.is_pro);
    } catch (e) {
      console.error("FinTrack plano IA:", e);
      return false;
    }
  }

  async function openAssistantOrPlans() {
    const pro = await userIsPro();
    if (!pro) {
      window.location.href = "planos.html";
      return;
    }
    openModal();
  }

  function closeModal() {
    modal.classList.remove("active");
    modal.setAttribute("aria-hidden", "true");
  }

  async function ask(question) {
    question = String(question || "").trim();
    if (!question || send.disabled) return;

    addMessage(question, "user");
    input.value = "";
    send.disabled = true;
    setStatus("Analisando seus dados…");

    let localGoals = [];
    try {
      const raw = localStorage.getItem("fintrackMetas");
      const parsed = JSON.parse(raw || "[]");
      if (Array.isArray(parsed)) localGoals = parsed.slice(0, 20);
    } catch (_) {}

    try {
      const { data: sessionData, error: sessionError } = await db.auth.getSession();
      if (sessionError) throw new Error(`Erro ao obter sessão: ${sessionError.message}`);

      const session = sessionData?.session;
      if (!session) throw new Error("Sua sessão expirou. Entre novamente.");

      const endpoint = `${SUPABASE_URL}/functions/v1/assistente-financeiro`;
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          apikey: SUPABASE_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ question, localGoals })
      });

      const rawText = await response.text();
      let body = {};
      try {
        body = rawText ? JSON.parse(rawText) : {};
      } catch (_) {
        body = {};
      }

      if (!response.ok) {
        const details = body?.error || body?.message || rawText || "Sem detalhes retornados pelo servidor.";
        const providerStatus = body?.provider_status ? ` | OpenAI HTTP ${body.provider_status}` : "";
        const providerCode = body?.provider_code ? ` | código ${body.provider_code}` : "";
        const model = body?.model ? ` | modelo ${body.model}` : "";

        const diagnostic = `Erro HTTP ${response.status}${providerStatus}${providerCode}${model}: ${details}`;
        console.error("FinTrack IA - erro completo", {
          httpStatus: response.status,
          providerStatus: body?.provider_status,
          providerCode: body?.provider_code,
          model: body?.model,
          requestId: body?.request_id,
          raw: rawText
        });
        throw new Error(diagnostic);
      }

      if (!body?.answer) {
        throw new Error(`A Edge Function respondeu sem uma resposta da IA. HTTP ${response.status}.`);
      }

      addMessage(body.answer, "assistant");
      setStatus("");
    } catch (error) {
      console.error("FinTrack IA:", error);
      const message = error?.message || "Erro desconhecido ao consultar a IA.";
      addMessage(message, "assistant");
      setStatus(message, true);
    } finally {
      send.disabled = false;
      input?.focus();
    }
  }

  open.addEventListener("click", openAssistantOrPlans);
  close?.addEventListener("click", closeModal);
  modal.addEventListener("click", (event) => { if (event.target === modal) closeModal(); });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape" && modal.classList.contains("active")) closeModal(); });

  userIsPro().then((pro) => {
    if (!pro) {
      open.innerHTML = '<i class="fa-solid fa-crown"></i> Ver plano Pro';
      open.title = "A IA é um recurso do plano Pro";
    }
  });

  document.querySelectorAll("[data-ai-question]").forEach((button) => {
    button.addEventListener("click", () => ask(button.dataset.aiQuestion));
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    ask(input.value);
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
})();
