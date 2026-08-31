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


            <div class="ai-head-actions">

              <button
                type="button"
                class="ai-delete-chat"
                id="excluirConversaIA"
                aria-label="Excluir conversa"
                title="Excluir conversa"
              >
                <i class="fa-solid fa-trash-can"></i>
              </button>

              <button
                type="button"
                class="ai-close"
                id="fecharAssistenteIA"
                aria-label="Fechar"
              >

                <i class="fa-solid fa-xmark"></i>

              </button>

            </div>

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

    /* =====================================================
       MODAL DE CONFIRMAÇÃO DE EXCLUSÃO
    ===================================================== */

    let deleteModal =
      document.getElementById(
        "modalExcluirConversaIA"
      );

    if (!deleteModal) {

      deleteModal =
        document.createElement("div");

      deleteModal.id =
        "modalExcluirConversaIA";

      deleteModal.className =
        "ai-delete-overlay";

      deleteModal.setAttribute(
        "aria-hidden",
        "true"
      );

      deleteModal.innerHTML = `

        <div
          class="ai-delete-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tituloExcluirConversaIA"
        >

          <div class="ai-delete-icon">
            <i class="fa-solid fa-trash-can"></i>
          </div>

          <h3 id="tituloExcluirConversaIA">
            Excluir conversa?
          </h3>

          <p>
            Tem certeza que deseja excluir toda a conversa
            com o Assistente FinTrack?
          </p>

          <span class="ai-delete-warning">
            Essa ação não poderá ser desfeita.
          </span>

          <div class="ai-delete-actions">

            <button
              type="button"
              class="ai-delete-cancel"
              id="cancelarExclusaoIA"
            >
              Cancelar
            </button>

            <button
              type="button"
              class="ai-delete-confirm"
              id="confirmarExclusaoIA"
            >
              <i class="fa-solid fa-trash-can"></i>
              Excluir conversa
            </button>

          </div>

        </div>

      `;

      document.body.appendChild(
        deleteModal
      );

    }


    return {
      bubble,
      modal,
      deleteModal
    };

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
      modal,
      deleteModal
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

    const deleteButton =
      document.getElementById(
        "excluirConversaIA"
      );

    const cancelDelete =
      document.getElementById(
        "cancelarExclusaoIA"
      );

    const confirmDelete =
      document.getElementById(
        "confirmarExclusaoIA"
      );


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

    function openDeleteModal() {

      if (!deleteModal) {
        return;
      }

      deleteModal.classList.add(
        "active"
      );

      deleteModal.setAttribute(
        "aria-hidden",
        "false"
      );

    }


    function closeDeleteModal() {

      if (!deleteModal) {
        return;
      }

      deleteModal.classList.remove(
        "active"
      );

      deleteModal.setAttribute(
        "aria-hidden",
        "true"
      );

    }


    async function deleteConversation() {

      if (!confirmDelete) {
        return;
      }

      confirmDelete.disabled = true;

      confirmDelete.innerHTML =
        '<i class="fa-solid fa-spinner fa-spin"></i> Excluindo...';

      try {

        const {
          data: sessionData,
          error: sessionError
        } =
          await db.auth.getSession();

        if (
          sessionError ||
          !sessionData?.session
        ) {
          throw new Error(
            "Sua sessão expirou. Entre novamente."
          );
        }

        const session =
          sessionData.session;

        /*
         * A exclusão é feita diretamente no banco
         * respeitando o RLS da tabela ai_conversas.
         */

        const {
          error
        } =
          await db
            .from("ai_conversas")
            .delete()
            .eq("user_id", session.user.id);

        if (error) {
          throw new Error(
            `Não foi possível excluir a conversa: ${error.message}`
          );
        }

        /*
         * Limpa somente as mensagens exibidas.
         * A mensagem inicial permanece.
         */

        messages.innerHTML = "";

        addMessage(
          "Olá! Sou o assistente financeiro do FinTrack. Como posso ajudar?",
          "assistant"
        );

        closeDeleteModal();

        setStatus(
          "Conversa excluída."
        );

      } catch (error) {

        console.error(
          "FinTrack IA — exclusão:",
          error
        );

        setStatus(
          error?.message ||
          "Não foi possível excluir a conversa.",
          true
        );

      } finally {

        confirmDelete.disabled = false;

        confirmDelete.innerHTML =
          '<i class="fa-solid fa-trash-can"></i> Excluir conversa';

      }

    }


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


    deleteButton?.addEventListener(
      "click",
      openDeleteModal
    );


    cancelDelete?.addEventListener(
      "click",
      closeDeleteModal
    );


    confirmDelete?.addEventListener(
      "click",
      deleteConversation
    );


    deleteModal?.addEventListener(
      "click",
      (event) => {

        if (
          event.target ===
          deleteModal
        ) {

          closeDeleteModal();

        }

      }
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

        if (
          event.key ===
            "Escape" &&

          deleteModal?.classList.contains(
            "active"
          )
        ) {

          closeDeleteModal();

          return;

        }

        if (
          event.key ===
            "Escape" &&

          modal.classList.contains(
            "active"
          )
        ) {

          closeModal();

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