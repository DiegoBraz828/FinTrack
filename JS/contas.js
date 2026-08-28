"use strict";

(async function () {

    // ============================================================
    // AUTENTICAÇÃO
    // ============================================================

    const { data: userData, error: userError } =
        await db.auth.getUser();

    if (userError || !userData?.user) {
        window.location.href = "cadastro.html";
        return;
    }

    const user = userData.user;

    // ============================================================
    // ELEMENTOS
    // ============================================================

    const lista = document.getElementById("listaContas");
    const vazio = document.getElementById("contasVazio");

    const btn = document.getElementById("btnConectarBanco");
    const modal = document.getElementById("modalBanco");
    const fechar = document.getElementById("fecharModalBanco");
    const feedback = document.getElementById("feedbackBanco");

    // ============================================================
    // FORMATAÇÕES
    // ============================================================

    function money(valor, moeda = "BRL") {

        const numero = Number(valor || 0);

        try {

            return numero.toLocaleString("pt-BR", {
                style: "currency",
                currency: moeda
            });

        } catch {

            return numero.toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL"
            });

        }
    }

    function escapeHtml(value) {

        return String(value ?? "")
            .replace(/[&<>"']/g, c => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            }[c]));

    }

    function formatarTipo(tipo) {

        const tipos = {
            conta: "Conta corrente",
            corrente: "Conta corrente",
            checking: "Conta corrente",
            poupança: "Poupança",
            poupanca: "Poupança",
            savings: "Poupança",
            cartao: "Cartão",
            credit: "Cartão de crédito",
            debit: "Conta",
            conta_corrente: "Conta corrente"
        };

        return tipos[String(tipo || "").toLowerCase()]
            || "Conta bancária";
    }

    function formatarData(data) {

        if (!data) {
            return "Não informado";
        }

        const d = new Date(data);

        if (Number.isNaN(d.getTime())) {
            return "Não informado";
        }

        return d.toLocaleString("pt-BR");
    }

    // ============================================================
    // FEEDBACK
    // ============================================================

    function showFeedback(msg, ok = false) {

        if (!feedback) return;

        feedback.textContent = msg;

        feedback.className =
            `bank-feedback ${ok ? "success" : "error"}`;

    }

    // ============================================================
    // CARREGAR CONTAS
    // ============================================================

    async function carregar() {

        if (!lista || !vazio) return;

        lista.innerHTML = `
            <div class="accounts-loading">
                <i class="fa-solid fa-spinner fa-spin"></i>
                <span>Carregando suas contas...</span>
            </div>
        `;

        vazio.hidden = true;

        try {

            const { data: contas, error } = await db
                .from("contas_bancarias")
                .select(`
                    id,
                    nome,
                    tipo,
                    moeda,
                    saldo,
                    saldo_atualizado_em,
                    conta_externa_id,
                    conexao_id,
                    conexoes_bancarias (
                        id,
                        provedor,
                        instituicao_nome,
                        status
                    )
                `)
                .eq("user_id", user.id)
                .order("created_at", {
                    ascending: false
                });

            if (error) {

                console.error(
                    "FinTrack - erro carregando contas:",
                    error
                );

                lista.innerHTML = "";

                vazio.hidden = false;

                showFeedback(
                    "Não foi possível carregar suas contas."
                );

                return;
            }

            lista.innerHTML = "";

            if (!contas || contas.length === 0) {

                vazio.hidden = false;

                return;
            }

            vazio.hidden = true;

            contas.forEach(conta => {

                const conexao =
                    conta.conexoes_bancarias;

                const banco =
                    conexao?.instituicao_nome ||
                    "Instituição bancária";

                const status =
                    conexao?.status ||
                    "ativa";

                const moeda =
                    conta.moeda ||
                    "BRL";

                const tipo =
                    formatarTipo(conta.tipo);

                const saldo =
                    money(conta.saldo, moeda);

                const atualizado =
                    formatarData(
                        conta.saldo_atualizado_em
                    );

                const card =
                    document.createElement("article");

                card.className = "bank-card";

                card.innerHTML = `

                    <div class="bank-card-icon">
                        <i class="fa-solid fa-building-columns"></i>
                    </div>

                    <div class="bank-card-main">

                        <span class="bank-name">
                            ${escapeHtml(banco)}
                        </span>

                        <span class="bank-account">
                            ${escapeHtml(
                                conta.nome ||
                                "Conta bancária"
                            )}
                        </span>

                        <div class="bank-account-details">

                            <span>
                                <i class="fa-solid fa-wallet"></i>
                                ${escapeHtml(tipo)}
                            </span>

                            <span>
                                <i class="fa-solid fa-coins"></i>
                                ${escapeHtml(moeda)}
                            </span>

                        </div>

                    </div>

                    <div class="bank-card-right">

                        <strong class="bank-balance">
                            ${saldo}
                        </strong>

                        <span class="bank-status ${status === "ativa" ? "active" : ""}">
                            <i class="fa-solid fa-circle"></i>
                            ${escapeHtml(status)}
                        </span>

                    </div>

                    <div class="bank-card-footer">

                        <span>
                            Atualizado:
                            ${escapeHtml(atualizado)}
                        </span>

                        <span>
                            Conta Pluggy:
                            ${escapeHtml(
                                conta.conta_externa_id ||
                                "—"
                            )}
                        </span>

                    </div>
                `;

                lista.appendChild(card);

            });

        } catch (error) {

            console.error(
                "FinTrack - erro inesperado:",
                error
            );

            lista.innerHTML = "";

            vazio.hidden = false;

            showFeedback(
                "Ocorreu um erro ao carregar suas contas."
            );

        }

    }

    // ============================================================
    // ABRIR MODAL
    // ============================================================

    function openModal() {

        modal?.classList.add("active");

        modal?.setAttribute(
            "aria-hidden",
            "false"
        );

        showFeedback("");

    }

    // ============================================================
    // FECHAR MODAL
    // ============================================================

    function closeModal() {

        modal?.classList.remove("active");

        modal?.setAttribute(
            "aria-hidden",
            "true"
        );

        showFeedback("");

    }

    // ============================================================
    // INICIAR CONEXÃO
    // ============================================================

    async function iniciarConexao(provedor) {

        showFeedback(
            "Preparando conexão segura..."
        );

        try {

            const {
                data: sessionData,
                error: sessionError
            } = await db.auth.getSession();

            if (
                sessionError ||
                !sessionData?.session
            ) {

                showFeedback(
                    "Sua sessão expirou. Entre novamente."
                );

                return;
            }

            const session =
                sessionData.session;

            // ====================================================
            // CHAMA EDGE FUNCTION
            // ====================================================

            const response = await fetch(
                `${SUPABASE_URL}/functions/v1/bank-connect`,
                {
                    method: "POST",

                    headers: {
                        "Authorization":
                            `Bearer ${session.access_token}`,

                        "apikey":
                            SUPABASE_KEY,

                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({

                        provider: provedor,

                        redirect_uri:
                            `${window.location.origin}/contas.html`

                    })
                }
            );

            const body =
                await response.json()
                    .catch(() => ({}));

            console.log(
                "FinTrack - resposta bank-connect:",
                body
            );

            if (!response.ok) {

                throw new Error(
                    body?.error ||
                    "O provedor bancário ainda não foi configurado."
                );

            }

            // ====================================================
            // REDIRECIONA PARA PLUGGY
            // ====================================================

            if (body.authorization_url) {

                window.location.href =
                    body.authorization_url;

                return;
            }

            throw new Error(
                "O provedor não retornou uma URL de autorização."
            );

        } catch (error) {

            console.error(
                "FinTrack Open Finance:",
                error
            );

            showFeedback(
                error?.message ||
                "Não foi possível iniciar a conexão."
            );

        }

    }

    // ============================================================
    // BOTÃO CONECTAR
    // ============================================================

    btn?.addEventListener(
        "click",
        openModal
    );

    // ============================================================
    // FECHAR MODAL
    // ============================================================

    fechar?.addEventListener(
        "click",
        closeModal
    );

    modal?.addEventListener(
        "click",
        event => {

            if (event.target === modal) {
                closeModal();
            }

        }
    );

    // ============================================================
    // ESC FECHA MODAL
    // ============================================================

    document.addEventListener(
        "keydown",
        event => {

            if (
                event.key === "Escape" &&
                modal?.classList.contains("active")
            ) {

                closeModal();

            }

        }
    );

    // ============================================================
    // PROVIDER OPEN FINANCE
    // ============================================================

    document
        .querySelectorAll("[data-bank-provider]")
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    const provider =
                        button.dataset.bankProvider;

                    iniciarConexao(provider);

                }
            );

        });

    // ============================================================
    // NOME DO USUÁRIO
    // ============================================================

    const nome =
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split("@")[0] ||
        "Usuário";

    document
        .getElementById("nomeTopo")
        ?.replaceChildren(
            document.createTextNode(nome)
        );

    document
        .getElementById("emailUsuario")
        ?.remove();

    // ============================================================
    // CARREGA AS CONTAS
    // ============================================================

    await carregar();

})();