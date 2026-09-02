"use strict";

(() => {
  const STORAGE_PREFIX = "fintrack_ai_history_";
  const MAX_HISTORY = 60;
  let initialized = false;

  function getStorageKey(userId) {
    return `${STORAGE_PREFIX}${userId}`;
  }

  function ensureAssistantUI() {
    let bubble = document.getElementById("fintrackAiBubble");

    if (!bubble) {
      bubble = document.createElement("button");
      bubble.id = "fintrackAiBubble";
      bubble.className = "fintrack-ai-bubble";
      bubble.type = "button";
      bubble.setAttribute("aria-label", "Abrir assistente FinTrack");
      bubble.innerHTML = '<i class="fa-solid fa-message"></i><span>Assistente FinTrack</span>';
      document.body.appendChild(bubble);
    }

    let modal = document.getElementById("modalAssistenteIA");

    if (!modal) {
      modal = document.createElement("div");
      modal.id = "modalAssistenteIA";
      modal.className = "ai-modal-overlay";
      modal.setAttribute("aria-hidden", "true");
      modal.innerHTML = `
        <div class="ai-modal" role="dialog" aria-modal="true" aria-labelledby="tituloAssistenteIA">
          <div class="ai-modal-head">
            <div class="ai-modal-brand">
              <div class="ai-modal-icon"><i class="fa-solid fa-wand-magic-sparkles"></i></div>
              <div>
                <strong id="tituloAssistenteIA">Assistente FinTrack</strong>
                <span>Seu assistente financeiro</span>
              </div>
            </div>
            <div class="ai-modal-actions">
              <button type="button" class="ai-clear" id="limparAssistenteIA" title="Limpar conversa" aria-label="Limpar conversa">
                <i class="fa-solid fa-trash-can"></i>
              </button>
              <button type="button" class="ai-close" id="fecharAssistenteIA" aria-label="Fechar">
                <i class="fa-solid fa-xmark"></i>
              </button>
            </div>
          </div>
          <div class="ai-messages" id="aiMessages"></div>
          <div class="ai-suggestions">
            <button type="button" class="ai-suggestion" data-ai-question="Como estão minhas finanças neste mês?">Como estão minhas finanças?</button>
            <button type="button" class="ai-suggestion" data-ai-question="Onde estou gastando mais?">Onde gasto mais?</button>
            <button type="button" class="ai-suggestion" data-ai-question="Como estão meus orçamentos neste mês?">Analisar orçamentos</button>
            <button type="button" class="ai-suggestion" data-ai-question="Faça uma análise educativa dos meus investimentos com base nos dados cadastrados.">Analisar investimentos</button>
          </div>
          <div class="ai-status" id="aiStatus" role="status"></div>
          <form class="ai-composer" id="aiForm">
            <textarea id="aiInput" maxlength="2000" placeholder="Pergunte algo sobre suas finanças..." aria-label="Pergunta para o assistente"></textarea>
            <button type="submit" class="ai-send" id="aiSend" aria-label="Enviar"><i class="fa-solid fa-paper-plane"></i></button>
          </form>
          <div class="ai-disclaimer">A IA usa os dados financeiros disponíveis no seu FinTrack. As respostas são informativas e não constituem recomendação financeira personalizada.</div>
        </div>`;
      document.body.appendChild(modal);
    }

    // Compatibilidade com o modal antigo que já existe no dashboard.
    const headActions = modal.querySelector(".ai-modal-actions") || (() => {
      const head = modal.querySelector(".ai-modal-head");
      if (!head) return null;
      const actions = document.createElement("div");
      actions.className = "ai-modal-actions";
      const close = document.getElementById("fecharAssistenteIA");
      if (close) {
        head.removeChild(close);
        actions.appendChild(close);
      }
      head.appendChild(actions);
      return actions;
    })();

    if (headActions && !document.getElementById("limparAssistenteIA")) {
      const clear = document.createElement("button");
      clear.type = "button";
      clear.className = "ai-clear";
      clear.id = "limparAssistenteIA";
      clear.title = "Limpar conversa";
      clear.setAttribute("aria-label", "Limpar conversa");
      clear.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
      headActions.insertBefore(clear, headActions.firstChild);
    }

    return { bubble, modal };
  }

  function init() {
    if (initialized) return;

    if (typeof db === "undefined" || typeof SUPABASE_URL === "undefined" || typeof SUPABASE_KEY === "undefined") {
      setTimeout(init, 150);
      return;
    }

    initialized = true;

    const { bubble, modal } = ensureAssistantUI();
    const close = document.getElementById("fecharAssistenteIA");
    const clear = document.getElementById("limparAssistenteIA");
    const form = document.getElementById("aiForm");
    const input = document.getElementById("aiInput");
    const send = document.getElementById("aiSend");
    const messages = document.getElementById("aiMessages");
    const status = document.getElementById("aiStatus");

    if (!modal || !form || !input || !send || !messages || !status) return;

    let currentUserId = null;
    let history = [];

    function setStatus(text = "", error = false) {
      status.textContent = text;
      status.classList.toggle("error", error);
    }

    function normalizeMessage(item) {
      if (!item) return null;
      const role = item.role === "user" ? "user" : "assistant";
      const text = String(item.text ?? item.content ?? "").trim();
      if (!text) return null;
      return {
        role,
        text,
        created_at: item.created_at || new Date().toISOString(),
      };
    }

    function saveLocalHistory() {
      if (!currentUserId) return;
      try {
        localStorage.setItem(getStorageKey(currentUserId), JSON.stringify(history.slice(-MAX_HISTORY)));
      } catch (e) {
        console.warn("FinTrack IA: não foi possível salvar a conversa localmente.", e);
      }
    }

    function loadLocalHistory() {
      if (!currentUserId) return [];
      try {
        const raw = localStorage.getItem(getStorageKey(currentUserId));
        const parsed = JSON.parse(raw || "[]");
        return Array.isArray(parsed) ? parsed.map(normalizeMessage).filter(Boolean).slice(-MAX_HISTORY) : [];
      } catch {
        return [];
      }
    }

    function renderHistory() {
      messages.innerHTML = "";
      if (!history.length) {
        addMessage("Olá! Posso analisar seus dados do FinTrack e ajudar você a entender seus gastos, orçamento, metas e investimentos. O que você quer saber?", "assistant", false);
        return;
      }
      history.forEach((item) => addMessage(item.text, item.role, false));
      messages.scrollTop = messages.scrollHeight;
    }

    function appendInlineMarkdown(parent, text) {
      const source = String(text || "");
      const pattern = /(\*\*([^*]+?)\*\*|__([^_]+?)__|`([^`]+?)`|\*([^*]+?)\*|_([^_]+?)_|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\))/g;
      let lastIndex = 0;
      let match;

      while ((match = pattern.exec(source)) !== null) {
        if (match.index > lastIndex) {
          parent.appendChild(document.createTextNode(source.slice(lastIndex, match.index)));
        }

        if (match[2] || match[3]) {
          const strong = document.createElement("strong");
          strong.textContent = match[2] || match[3];
          parent.appendChild(strong);
        } else if (match[4]) {
          const code = document.createElement("code");
          code.textContent = match[4];
          parent.appendChild(code);
        } else if (match[5] || match[6]) {
          const em = document.createElement("em");
          em.textContent = match[5] || match[6];
          parent.appendChild(em);
        } else if (match[7] && match[8]) {
          const link = document.createElement("a");
          link.textContent = match[7];
          link.href = match[8];
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          parent.appendChild(link);
        }

        lastIndex = pattern.lastIndex;
      }

      if (lastIndex < source.length) {
        parent.appendChild(document.createTextNode(source.slice(lastIndex)));
      }
    }

    function renderMarkdown(container, markdown) {
      container.replaceChildren();
      const lines = String(markdown || "").replace(/\r\n?/g, "\n").split("\n");
      let currentList = null;
      let currentListType = null;

      const finishList = () => {
        currentList = null;
        currentListType = null;
      };

      const addParagraph = (linesForParagraph) => {
        const p = document.createElement("p");
        linesForParagraph.forEach((line, index) => {
          if (index > 0) p.appendChild(document.createElement("br"));
          appendInlineMarkdown(p, line);
        });
        container.appendChild(p);
      };

      let paragraph = [];

      const flushParagraph = () => {
        if (paragraph.length) {
          addParagraph(paragraph);
          paragraph = [];
        }
      };

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        if (!trimmed) {
          flushParagraph();
          finishList();
          continue;
        }

        const heading = trimmed.match(/^(#{1,3})\s+(.+)$/);
        if (heading) {
          flushParagraph();
          finishList();
          const level = Math.min(heading[1].length + 1, 4);
          const h = document.createElement(`h${level}`);
          appendInlineMarkdown(h, heading[2]);
          container.appendChild(h);
          continue;
        }

        const unordered = trimmed.match(/^[-*]\s+(.+)$/);
        const ordered = trimmed.match(/^\d+[.)]\s+(.+)$/);
        if (unordered || ordered) {
          flushParagraph();
          const type = unordered ? "ul" : "ol";
          if (!currentList || currentListType !== type) {
            finishList();
            currentList = document.createElement(type);
            currentListType = type;
            container.appendChild(currentList);
          }
          const li = document.createElement("li");
          appendInlineMarkdown(li, unordered ? unordered[1] : ordered[1]);
          currentList.appendChild(li);
          continue;
        }

        finishList();
        paragraph.push(trimmed);
      }

      flushParagraph();
    }

    function addMessage(text, role, persist = true) {
      const clean = String(text || "").trim();
      if (!clean) return null;

      const el = document.createElement("div");
      el.className = `ai-message ${role}`;

      if (role === "assistant") {
        renderMarkdown(el, clean);
      } else {
        el.textContent = clean;
      }

      messages.appendChild(el);
      messages.scrollTop = messages.scrollHeight;

      if (persist) {
        history.push({ role: role === "user" ? "user" : "assistant", text: clean, created_at: new Date().toISOString() });
        history = history.slice(-MAX_HISTORY);
        saveLocalHistory();
      }
      return el;
    }

    function openModal() {
      modal.classList.add("active");
      modal.setAttribute("aria-hidden", "false");
      setTimeout(() => input.focus(), 50);
    }

    function closeModal() {
      modal.classList.remove("active");
      modal.setAttribute("aria-hidden", "true");
    }

    async function getSession() {
      const { data, error } = await db.auth.getSession();
      if (error || !data?.session) throw new Error("Sua sessão expirou. Entre novamente.");
      return data.session;
    }

    async function edgeRequest(session, payload) {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/assistente-financeiro`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          apikey: SUPABASE_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const rawText = await response.text();
      let body = {};
      try { body = rawText ? JSON.parse(rawText) : {}; } catch { body = {}; }

      if (!response.ok) {
        const details = body?.error || body?.message || rawText || "Sem detalhes retornados pelo servidor.";
        const providerStatus = body?.provider_status ? ` | Gemini HTTP ${body.provider_status}` : "";
        const providerCode = body?.provider_code ? ` | código ${body.provider_code}` : "";
        const model = body?.model ? ` | modelo ${body.model}` : "";
        const errorCode = body?.code ? ` | ${body.code}` : "";
        throw new Error(`Erro HTTP ${response.status}${providerStatus}${providerCode}${model}${errorCode}: ${details}`);
      }
      return body;
    }

    async function loadServerHistory(session) {
      try {
        const body = await edgeRequest(session, { action: "history", limit: MAX_HISTORY });
        if (!Array.isArray(body?.history)) return;

        const serverHistory = [];
        body.history.forEach((row) => {
          const question = String(row?.pergunta || "").trim();
          const answer = String(row?.resposta || "").trim();
          const created = row?.created_at || new Date().toISOString();
          if (question) serverHistory.push({ role: "user", text: question, created_at: created });
          if (answer) serverHistory.push({ role: "assistant", text: answer, created_at: created });
        });

        history = serverHistory.slice(-MAX_HISTORY);
        saveLocalHistory();
        renderHistory();
      } catch (e) {
        console.warn("FinTrack IA: histórico remoto indisponível; usando histórico local.", e);
      }
    }

    function ensureDeleteConfirmUI() {
      let overlay = document.getElementById("modalConfirmarExclusaoIA");

      if (overlay) return overlay;

      overlay = document.createElement("div");
      overlay.id = "modalConfirmarExclusaoIA";
      overlay.className = "ai-delete-confirm-overlay";
      overlay.setAttribute("aria-hidden", "true");

      overlay.innerHTML = `
        <div
          class="ai-delete-confirm-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tituloConfirmarExclusaoIA"
          aria-describedby="textoConfirmarExclusaoIA"
        >
          <div class="ai-delete-confirm-icon" aria-hidden="true">
            <i class="fa-solid fa-trash-can"></i>
          </div>

          <h3 id="tituloConfirmarExclusaoIA">Excluir conversa?</h3>

          <p id="textoConfirmarExclusaoIA">
            Tem certeza que deseja apagar toda a conversa com o Assistente FinTrack?
          </p>

          <span class="ai-delete-confirm-warning">
            Essa ação não poderá ser desfeita.
          </span>

          <div class="ai-delete-confirm-actions">
            <button type="button" class="ai-delete-confirm-cancel" id="cancelarExclusaoIA">
              Cancelar
            </button>

            <button type="button" class="ai-delete-confirm-ok" id="confirmarExclusaoIA">
              <i class="fa-solid fa-trash-can"></i>
              Excluir conversa
            </button>
          </div>
        </div>
      `;

      document.body.appendChild(overlay);

      return overlay;
    }

    function askDeleteConfirmation() {
      const overlay = ensureDeleteConfirmUI();
      const cancel = overlay.querySelector("#cancelarExclusaoIA");
      const confirm = overlay.querySelector("#confirmarExclusaoIA");

      return new Promise((resolve) => {
        let finished = false;

        const finish = (value) => {
          if (finished) return;
          finished = true;

          overlay.classList.remove("active");
          overlay.setAttribute("aria-hidden", "true");

          document.removeEventListener("keydown", onKeyDown);
          overlay.removeEventListener("click", onOverlayClick);
          cancel?.removeEventListener("click", onCancel);
          confirm?.removeEventListener("click", onConfirm);

          resolve(value);
        };

        const onCancel = () => finish(false);
        const onConfirm = () => finish(true);

        const onOverlayClick = (event) => {
          if (event.target === overlay) finish(false);
        };

        const onKeyDown = (event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            finish(false);
          }
        };

        overlay.classList.add("active");
        overlay.setAttribute("aria-hidden", "false");

        cancel?.addEventListener("click", onCancel);
        confirm?.addEventListener("click", onConfirm);
        overlay.addEventListener("click", onOverlayClick);
        document.addEventListener("keydown", onKeyDown);

        requestAnimationFrame(() => {
          cancel?.focus();
        });
      });
    }

    async function clearConversation() {
      if (!currentUserId) return;

      const ok = await askDeleteConfirmation();
      if (!ok) return;

      try {
        const session = await getSession();
        setStatus("Apagando conversa…");

        // Primeiro tenta apagar pelo servidor. A Edge Function é o caminho
        // principal porque usa a service role para remover somente os dados
        // pertencentes ao usuário autenticado.
        let serverDeleted = false;
        try {
          const result = await edgeRequest(session, { action: "clear_history" });
          serverDeleted = result?.ok === true;
        } catch (serverError) {
          console.warn("FinTrack IA: exclusão pela Edge Function falhou. Tentando exclusão autenticada direta…", serverError);
        }

        // Fallback para instalações em que a Edge Function antiga ainda está
        // publicada. O cliente autenticado só consegue apagar as próprias
        // linhas se a política DELETE da tabela ai_conversas permitir.
        if (!serverDeleted) {
          const { error: deleteError } = await db
            .from("ai_conversas")
            .delete()
            .eq("user_id", currentUserId);

          if (deleteError) {
            throw new Error(deleteError.message || "Não foi possível apagar a conversa no banco de dados.");
          }
        }

        // Só limpa a interface depois que a exclusão no servidor/banco
        // realmente terminou sem erro.
        history = [];
        localStorage.removeItem(getStorageKey(currentUserId));
        renderHistory();
        setStatus("");
      } catch (error) {
        console.error("FinTrack IA — limpar conversa:", error);
        setStatus(error?.message || "Não foi possível apagar a conversa.", true);
      }
    }

    async function userIsPro() {
      try {
        if (!window.FinTrackSubscription) return false;
        const plan = await window.FinTrackSubscription.getPlan();
        return Boolean(plan?.is_pro);
      } catch (error) {
        console.error("FinTrack plano IA:", error);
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

    async function ask(question) {
      question = String(question || "").trim();
      if (!question || send.disabled) return;

      addMessage(question, "user");
      input.value = "";
      send.disabled = true;
      setStatus("Analisando seus dados…");

      let localGoals = [];
      try {
        const parsed = JSON.parse(localStorage.getItem("fintrackMetas") || "[]");
        if (Array.isArray(parsed)) localGoals = parsed.slice(0, 20);
      } catch (e) {
        console.warn("FinTrack IA: não foi possível ler metas locais.", e);
      }

      try {
        const session = await getSession();
        const body = await edgeRequest(session, { question, localGoals });
        if (!body?.answer) throw new Error("A Edge Function respondeu sem uma resposta da IA.");
        addMessage(body.answer, "assistant");
        setStatus("");
      } catch (error) {
        console.error("FinTrack IA:", error);
        const message = error?.message || "Erro desconhecido ao consultar a IA.";
        addMessage(message, "assistant");
        setStatus(message, true);
      } finally {
        send.disabled = false;
        input.focus();
      }
    }

    const oldOpen = document.getElementById("btnAbrirAssistente");
    if (oldOpen && oldOpen !== bubble) oldOpen.style.display = "none";

    bubble.addEventListener("click", openAssistantOrPlans);
    close?.addEventListener("click", closeModal);
    clear?.addEventListener("click", clearConversation);

    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeModal();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && modal.classList.contains("active")) closeModal();
    });

    document.querySelectorAll("[data-ai-question]").forEach((button) => {
      if (button.dataset.aiBound === "1") return;
      button.dataset.aiBound = "1";
      button.addEventListener("click", () => ask(button.dataset.aiQuestion));
    });

    if (form.dataset.aiBound !== "1") {
      form.dataset.aiBound = "1";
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
    }

    (async () => {
      try {
        const session = await getSession();
        currentUserId = session.user.id;
        history = loadLocalHistory();
        renderHistory();
        await loadServerHistory(session);
      } catch (error) {
        console.warn("FinTrack IA: não foi possível inicializar o histórico.", error);
        renderHistory();
      }
    })();

    userIsPro().then((pro) => {
      if (!pro) {
        bubble.innerHTML = '<i class="fa-solid fa-crown"></i><span>FinTrack IA</span>';
        bubble.title = "Assistente financeiro — disponível no plano Pro";
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }





  
})();


