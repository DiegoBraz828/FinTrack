"use strict";

(() => {

  /* =======================================================
     CRIAR INTERFACE DO ASSISTENTE
  ======================================================= */

  function ensureAssistantUI() {

    let bubble =
      document.getElementById(
        "fintrackAiBubble"
      );


    if (!bubble) {

      bubble =
        document.createElement(
          "button"
        );

      bubble.id =
        "fintrackAiBubble";

      bubble.className =
        "fintrack-ai-bubble";

      bubble.type =
        "button";

      bubble.setAttribute(
        "aria-label",
        "Abrir assistente FinTrack"
      );

      bubble.innerHTML =
        '<i class="fa-solid fa-message"></i><span>Assistente FinTrack</span>';

      document.body.appendChild(
        bubble
      );

    }


    let modal =
      document.getElementById(
        "modalAssistenteIA"
      );


    if (!modal) {

      modal =
        document.createElement(
          "div"
        );

      modal.id =
        "modalAssistenteIA";

      modal.className =
        "ai-modal-overlay";

      modal.setAttribute(
        "aria-hidden",
        "true"
      );


      modal.innerHTML = `

        <div
          class="ai-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tituloAssistenteIA"
        >

          <div class="ai-modal-head">

            <div class="ai-modal-brand">

              <div class="ai-modal-icon">

                <i class="fa-solid fa-wand-magic-sparkles"></i>

              </div>

              <div>

                <strong id="tituloAssistenteIA">
                  Assistente FinTrack
                </strong>

                <span>
                  Seu assistente financeiro
                </span>

              </div>

            </div>


            <button
              type="button"
              class="ai-close"
              id="fecharAssistenteIA"
              aria-label="Fechar"
            >

              <i class="fa-solid fa-xmark"></i>

            </button>

            <button
              type="button"
              class="ai-delete"
              id="excluirConversaIA"
              aria-label="Excluir conversa"
              title="Excluir conversa"
            >

              <i class="fa-solid fa-trash-can"></i>

            </button>

          </div>


          <div
            class="ai-messages"
            id="aiMessages"
          >

            <div class="ai-message assistant">

              Olá! Sou o assistente financeiro do FinTrack.
              Como posso ajudar?

            </div>

          </div>


          <div class="ai-suggestions">

            <button
              class="ai-suggestion"
              type="button"
              data-ai-question="Como estão minhas finanças?"
            >

              Como estão minhas finanças?

            </button>


            <button
              class="ai-suggestion"
              type="button"
              data-ai-question="Onde posso economizar?"
            >

              Onde posso economizar?

            </button>


            <button
              class="ai-suggestion"
              type="button"
              data-ai-question="Analise meus gastos deste mês."
            >

              Analisar meus gastos

            </button>

          </div>


          <div
            class="ai-status"
            id="aiStatus"
          ></div>


          <form
            class="ai-composer"
            id="aiForm"
          >

            <textarea
              id="aiInput"
              maxlength="2000"
              placeholder="Pergunte algo sobre suas finanças..."
              aria-label="Pergunta para o assistente"
            ></textarea>


            <button
              class="ai-send"
              id="aiSend"
              type="submit"
              aria-label="Enviar"
            >

              <i class="fa-solid fa-paper-plane"></i>

            </button>

          </form>


          <div class="ai-disclaimer">

            A IA é um recurso do FinTrack Pro.
            Não compartilhe senhas ou dados bancários sensíveis.

          </div>

        </div>

      `;


      document.body.appendChild(
        modal
      );

    }


    // O modal pode existir diretamente no HTML (ex.: Dashboard).
    // Nesse caso, adicionamos apenas o botão de exclusão, sem alterar
    // qualquer outro comportamento do assistente.
    const modalHead = modal.querySelector(".ai-modal-head");

    if (
      modalHead &&
      !document.getElementById("excluirConversaIA")
    ) {

      const deleteButton = document.createElement("button");

      deleteButton.type = "button";
      deleteButton.className = "ai-delete";
      deleteButton.id = "excluirConversaIA";
      deleteButton.setAttribute("aria-label", "Excluir conversa");
      deleteButton.title = "Excluir conversa";
      deleteButton.innerHTML = '<i class="fa-solid fa-trash-can"></i>';

      modalHead.querySelector(".ai-modal-brand")?.insertAdjacentElement(
        "afterend",
        deleteButton
      );
    }

    return {
      bubble,
      modal
    };

  }


  /* =======================================================
     UI DE EXCLUSÃO DA CONVERSA
     Adicionada de forma não invasiva para não substituir
     o modal existente nem criar conflitos com as páginas.
  ======================================================= */

  function ensureDeleteUI(modal) {

    if (!modal) return null;

    let actions = modal.querySelector(".ai-head-actions");

    if (!actions) {
      actions = document.createElement("div");
      actions.className = "ai-head-actions";

      const close = modal.querySelector("#fecharAssistenteIA");
      if (close) {
        close.parentNode.insertBefore(actions, close);
        actions.appendChild(close);
      } else {
        modal.querySelector(".ai-modal-head")?.appendChild(actions);
      }
    }

    let deleteButton = document.getElementById("excluirConversaIA");

    if (!deleteButton) {
      deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "ai-delete-chat";
      deleteButton.id = "excluirConversaIA";
      deleteButton.setAttribute("aria-label", "Excluir conversa");
      deleteButton.title = "Excluir conversa";
      deleteButton.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
      actions.insertBefore(deleteButton, actions.firstChild);
    }

    let overlay = document.getElementById("modalExcluirConversaIA");

    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "modalExcluirConversaIA";
      overlay.className = "ai-delete-overlay";
      overlay.setAttribute("aria-hidden", "true");
      overlay.innerHTML = `
        <div class="ai-delete-modal" role="dialog" aria-modal="true" aria-labelledby="tituloExcluirConversaIA">
          <div class="ai-delete-icon">
            <i class="fa-solid fa-trash-can"></i>
          </div>
          <h3 id="tituloExcluirConversaIA">Excluir conversa?</h3>
          <p>Tem certeza que deseja excluir toda a conversa com o Assistente FinTrack?</p>
          <span class="ai-delete-warning">Essa ação não poderá ser desfeita.</span>
          <div class="ai-delete-actions">
            <button type="button" class="ai-delete-cancel" id="cancelarExclusaoIA">Cancelar</button>
            <button type="button" class="ai-delete-confirm" id="confirmarExclusaoIA">
              <i class="fa-solid fa-trash-can"></i> Excluir conversa
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);
    }

    return { deleteButton, overlay };
  }


  /* =======================================================
     INICIALIZAÇÃO
  ======================================================= */

  function init() {

    if (
      typeof db ===
        "undefined" ||

      typeof SUPABASE_URL ===
        "undefined"
    ) {

      setTimeout(
        init,
        150
      );

      return;

    }


    const {
      bubble,
      modal
    } =
      ensureAssistantUI();


    const close =
      document.getElementById(
        "fecharAssistenteIA"
      );


    const form =
      document.getElementById(
        "aiForm"
      );


    const input =
      document.getElementById(
        "aiInput"
      );


    const send =
      document.getElementById(
        "aiSend"
      );


    const messages =
      document.getElementById(
        "aiMessages"
      );


    const status =
      document.getElementById(
        "aiStatus"
      );


    const deleteUI =
      ensureDeleteUI(modal);


    if (
      !modal ||
      !form ||
      !input ||
      !messages ||
      !status
    ) {

      return;

    }


    /* =====================================================
       EXCLUSÃO DA CONVERSA — SOMENTE SOB CONFIRMAÇÃO
       Não altera o estado do modal ao trocar de página.
    ===================================================== */

    let deleteOverlay =
      document.getElementById("modalExcluirConversaIA");

    if (!deleteOverlay) {

      deleteOverlay = document.createElement("div");
      deleteOverlay.id = "modalExcluirConversaIA";
      deleteOverlay.className = "ai-delete-overlay";
      deleteOverlay.setAttribute("aria-hidden", "true");

      deleteOverlay.innerHTML = `
        <div class="ai-delete-modal" role="dialog" aria-modal="true" aria-labelledby="tituloExcluirConversaIA">
          <div class="ai-delete-icon">
            <i class="fa-solid fa-trash-can"></i>
          </div>
          <h3 id="tituloExcluirConversaIA">Excluir conversa?</h3>
          <p>Tem certeza que deseja excluir toda a conversa com o Assistente FinTrack?</p>
          <span class="ai-delete-warning">Essa ação não poderá ser desfeita.</span>
          <div class="ai-delete-actions">
            <button type="button" class="ai-delete-cancel" id="cancelarExclusaoIA">Cancelar</button>
            <button type="button" class="ai-delete-confirm" id="confirmarExclusaoIA">
              <i class="fa-solid fa-trash-can"></i> Excluir conversa
            </button>
          </div>
        </div>
      `;

      document.body.appendChild(deleteOverlay);
    }

    const deleteButton =
      document.getElementById("excluirConversaIA");

    const cancelDelete =
      document.getElementById("cancelarExclusaoIA");

    const confirmDelete =
      document.getElementById("confirmarExclusaoIA");

    function openDeleteModal() {
      deleteOverlay.classList.add("active");
      deleteOverlay.setAttribute("aria-hidden", "false");
      cancelDelete?.focus();
    }

    function closeDeleteModal() {
      deleteOverlay.classList.remove("active");
      deleteOverlay.setAttribute("aria-hidden", "true");
    }

    async function deleteConversation() {

      if (!confirmDelete) return;

      confirmDelete.disabled = true;
      confirmDelete.innerHTML =
        '<i class="fa-solid fa-spinner fa-spin"></i> Excluindo...';

      try {

        const { data: userData, error: userError } =
          await db.auth.getUser();

        if (userError || !userData?.user) {
          throw new Error("Sua sessão expirou. Entre novamente.");
        }

        const { error } = await db
          .from("ai_conversas")
          .delete()
          .eq("user_id", userData.user.id);

        if (error) {
          throw new Error(
            `Não foi possível excluir a conversa: ${error.message}`
          );
        }

        messages.innerHTML = `
          <div class="ai-message assistant">
            Olá! Posso analisar seus dados do FinTrack e ajudar você a entender seus gastos, orçamento, metas e investimentos. O que você quer saber?
          </div>
        `;

        input.value = "";
        setStatus("");
        closeDeleteModal();
        input.focus();

      } catch (error) {

        console.error("FinTrack IA — exclusão:", error);
        setStatus(
          error?.message || "Não foi possível excluir a conversa.",
          true
        );

      } finally {

        confirmDelete.disabled = false;
        confirmDelete.innerHTML =
          '<i class="fa-solid fa-trash-can"></i> Excluir conversa';
      }
    }

    deleteButton?.addEventListener("click", openDeleteModal);
    cancelDelete?.addEventListener("click", closeDeleteModal);

    deleteOverlay.addEventListener("click", (event) => {
      if (event.target === deleteOverlay) closeDeleteModal();
    });

    confirmDelete?.addEventListener("click", deleteConversation);


    /* =====================================================
       STATUS
    ===================================================== */

    function setStatus(
      text = "",
      error = false
    ) {

      status.textContent =
        text;

      status.classList.toggle(
        "error",
        error
      );

    }


    /* =====================================================
       MENSAGEM
    ===================================================== */

    function addMessage(
      text,
      role
    ) {

      const el =
        document.createElement(
          "div"
        );


      el.className =
        `ai-message ${role}`;


      el.textContent =
        text;


      messages.appendChild(
        el
      );


      messages.scrollTop =
        messages.scrollHeight;


      return el;

    }


    /* =====================================================
       ABRIR MODAL
    ===================================================== */

    function openModal() {

      modal.classList.add(
        "active"
      );


      modal.setAttribute(
        "aria-hidden",
        "false"
      );


      setTimeout(
        () =>
          input.focus(),
        50
      );

    }


    /* =====================================================
       FECHAR MODAL
    ===================================================== */

    function closeModal() {

      modal.classList.remove(
        "active"
      );


      modal.setAttribute(
        "aria-hidden",
        "true"
      );

    }


    /* =====================================================
       VERIFICAR PLANO
       
       Essa verificação é apenas para UX.

       A segurança REAL está na Edge Function.
    ===================================================== */

    async function userIsPro() {

      try {

        if (
          !window.FinTrackSubscription
        ) {

          return false;

        }


        const plan =
          await window
            .FinTrackSubscription
            .getPlan();


        return Boolean(
          plan?.is_pro
        );

      } catch (
        error
      ) {

        console.error(
          "FinTrack plano IA:",
          error
        );


        return false;

      }

    }


    /* =====================================================
       ABRIR ASSISTENTE OU PLANOS
    ===================================================== */

    async function openAssistantOrPlans() {

      const pro =
        await userIsPro();


      if (!pro) {

        window.location.href =
          "planos.html";

        return;

      }


      openModal();

    }


    /* =====================================================
       FAZER PERGUNTA
    ===================================================== */

    async function ask(
      question
    ) {

      question =
        String(
          question ||
          ""
        )
          .trim();


      if (
        !question ||
        send.disabled
      ) {

        return;

      }


      /* ================================================
         MOSTRAR PERGUNTA
      ================================================ */

      addMessage(
        question,
        "user"
      );


      input.value =
        "";


      send.disabled =
        true;


      setStatus(
        "Analisando seus dados…"
      );


      /* ================================================
         METAS LOCAIS
      ================================================ */

      let localGoals =
        [];


      try {

        const raw =
          localStorage.getItem(
            "fintrackMetas"
          );


        const parsed =
          JSON.parse(
            raw ||
            "[]"
          );


        if (
          Array.isArray(
            parsed
          )
        ) {

          localGoals =
            parsed.slice(
              0,
              20
            );

        }

      } catch (
        error
      ) {

        console.warn(
          "Não foi possível ler metas locais:",
          error
        );

      }


      /* ================================================
         BUSCAR SESSÃO
      ================================================ */

      try {

        const {
          data:
            sessionData,

          error:
            sessionError

        } =
          await db.auth.getSession();


        if (
          sessionError
        ) {

          throw new Error(
            `Erro ao obter sessão: ${sessionError.message}`
          );

        }


        const session =
          sessionData?.session;


        if (
          !session
        ) {

          throw new Error(
            "Sua sessão expirou. Entre novamente."
          );

        }


        /* ==============================================
           EDGE FUNCTION
        ============================================== */

        const endpoint =
          `${SUPABASE_URL}/functions/v1/assistente-financeiro`;


        const response =
          await fetch(
            endpoint,
            {

              method:
                "POST",

              headers: {

                Authorization:
                  `Bearer ${session.access_token}`,

                apikey:
                  SUPABASE_KEY,

                "Content-Type":
                  "application/json",

              },

              body:
                JSON.stringify({

                  question,

                  localGoals,

                }),

            }
          );


        /* ==============================================
           LER RESPOSTA
        ============================================== */

        const rawText =
          await response.text();


        let body =
          {};


        try {

          body =
            rawText
              ? JSON.parse(
                  rawText
                )
              : {};

        } catch (
          error
        ) {

          body = {};

        }


        /* ==============================================
           TRATAR ERRO
        ============================================== */

        if (
          !response.ok
        ) {

          const details =
            body?.error ||
            body?.message ||
            rawText ||
            "Sem detalhes retornados pelo servidor.";


          const providerStatus =
            body?.provider_status
              ? ` | Gemini HTTP ${body.provider_status}`
              : "";


          const providerCode =
            body?.provider_code
              ? ` | código ${body.provider_code}`
              : "";


          const model =
            body?.model
              ? ` | modelo ${body.model}`
              : "";


          const errorCode =
            body?.code
              ? ` | ${body.code}`
              : "";


          throw new Error(

            `Erro HTTP ${response.status}` +

            providerStatus +

            providerCode +

            model +

            errorCode +

            `: ${details}`

          );

        }


        /* ==============================================
           RESPOSTA DA IA
        ============================================== */

        if (
          !body?.answer
        ) {

          throw new Error(
            `A Edge Function respondeu sem uma resposta da IA. HTTP ${response.status}.`
          );

        }


        /* ==============================================
           MOSTRAR RESPOSTA
        ============================================== */

        addMessage(
          body.answer,
          "assistant"
        );


        setStatus(
          ""
        );

      } catch (
        error
      ) {

        console.error(
          "FinTrack IA:",
          error
        );


        const message =
          error?.message ||
          "Erro desconhecido ao consultar a IA.";


        addMessage(
          message,
          "assistant"
        );


        setStatus(
          message,
          true
        );

      } finally {

        send.disabled =
          false;


        input.focus();

      }

    }



    /* =====================================================
       EXCLUSÃO DA CONVERSA
    ===================================================== */

    const deleteButton = deleteUI?.deleteButton;
    const deleteOverlay = deleteUI?.overlay;
    const cancelDelete = document.getElementById("cancelarExclusaoIA");
    const confirmDelete = document.getElementById("confirmarExclusaoIA");

    function openDeleteModal() {
      if (!deleteOverlay) return;
      deleteOverlay.classList.add("active");
      deleteOverlay.setAttribute("aria-hidden", "false");
    }

    function closeDeleteModal() {
      if (!deleteOverlay) return;
      deleteOverlay.classList.remove("active");
      deleteOverlay.setAttribute("aria-hidden", "true");
    }

    async function deleteConversation() {
      if (!confirmDelete) return;

      confirmDelete.disabled = true;
      confirmDelete.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Excluindo...';

      try {
        const { data: sessionData, error: sessionError } = await db.auth.getSession();

        if (sessionError || !sessionData?.session?.user) {
          throw new Error("Sua sessão expirou. Entre novamente.");
        }

        const { error } = await db
          .from("ai_conversas")
          .delete()
          .eq("user_id", sessionData.session.user.id);

        if (error) {
          throw new Error(`Não foi possível excluir a conversa: ${error.message}`);
        }

        messages.innerHTML = "";
        addMessage(
          "Olá! Posso analisar seus dados do FinTrack e ajudar você a entender seus gastos, orçamento, metas e investimentos. O que você quer saber?",
          "assistant"
        );

        closeDeleteModal();
        setStatus("Conversa excluída.");

      } catch (error) {
        console.error("FinTrack IA — exclusão:", error);
        setStatus(error?.message || "Não foi possível excluir a conversa.", true);
      } finally {
        confirmDelete.disabled = false;
        confirmDelete.innerHTML = '<i class="fa-solid fa-trash-can"></i> Excluir conversa';
      }
    }

    deleteButton?.addEventListener("click", openDeleteModal);
    cancelDelete?.addEventListener("click", closeDeleteModal);
    confirmDelete?.addEventListener("click", deleteConversation);

    deleteOverlay?.addEventListener("click", (event) => {
      if (event.target === deleteOverlay) closeDeleteModal();
    });

    /* =====================================================
       BOTÃO ANTIGO
    ===================================================== */

    const oldOpen =
      document.getElementById(
        "btnAbrirAssistente"
      );


    if (
      oldOpen &&
      oldOpen !== bubble
    ) {

      oldOpen.style.display =
        "none";

    }


    /* =====================================================
       EVENTOS
    ===================================================== */

    bubble.addEventListener(
      "click",
      openAssistantOrPlans
    );


    close?.addEventListener(
      "click",
      closeModal
    );


    modal.addEventListener(
      "click",
      (
        event
      ) => {

        if (
          event.target ===
          modal
        ) {

          closeModal();

        }

      }
    );


    document.addEventListener(
      "keydown",
      (
        event
      ) => {

<<<<<<< HEAD
        if (event.key === "Escape" && deleteOverlay.classList.contains("active")) {

          closeDeleteModal();
          return;

        }

        if (
          event.key ===
            "Escape" &&
=======
        if (event.key === "Escape") {
>>>>>>> a7652d6c2d82be943af91184f222c20948995aba

          if (deleteOverlay?.classList.contains("active")) {
            closeDeleteModal();
            return;
          }

          if (modal.classList.contains("active")) {
            closeModal();
          }

        }

      }
    );


    /* =====================================================
       ESTADO DO BOTÃO
    ===================================================== */

    userIsPro()
      .then(
        (
          pro
        ) => {

          if (
            !pro
          ) {

            bubble.innerHTML =
              '<i class="fa-solid fa-crown"></i><span>FinTrack IA</span>';


            bubble.title =
              "Assistente financeiro — disponível no plano Pro";

          }

        }
      );


    /* =====================================================
       SUGESTÕES
    ===================================================== */

    document
      .querySelectorAll(
        "[data-ai-question]"
      )
      .forEach(
        (
          button
        ) => {

          if (
            button.dataset.aiBound ===
            "1"
          ) {

            return;

          }


          button.dataset.aiBound =
            "1";


          button.addEventListener(
            "click",
            () =>
              ask(
                button.dataset.aiQuestion
              )
          );

        }
      );


    /* =====================================================
       FORMULÁRIO
    ===================================================== */

    if (
      form.dataset.aiBound !==
      "1"
    ) {

      form.dataset.aiBound =
        "1";


      form.addEventListener(
        "submit",
        (
          event
        ) => {

          event.preventDefault();

          ask(
            input.value
          );

        }
      );


      input.addEventListener(
        "keydown",
        (
          event
        ) => {

          if (
            event.key ===
              "Enter" &&

            !event.shiftKey
          ) {

            event.preventDefault();

            form.requestSubmit();

          }

        }
      );

    }

  }


  /* =======================================================
     INICIALIZAR
  ======================================================= */

  if (
    document.readyState ===
    "loading"
  ) {

    document.addEventListener(
      "DOMContentLoaded",
      init
    );

  } else {

    init();

  }

})();