"use strict";

(function () {
    const state = {
        user: null,
        modal: null,
        pluggy: null
    };

    function esc(v) {
        return String(v ?? "").replace(/[&<>"']/g, c => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            "\"": "&quot;",
            "'": "&#039;"
        }[c]));
    }

    function feedback(msg, ok = false) {
        document.querySelectorAll("#feedbackBanco,#bancosFeedback").forEach(el => {
            el.textContent = msg || "";
            el.className =
                el.id === "feedbackBanco"
                    ? `bank-feedback ${ok ? "success" : "error"}`
                    : "action-feedback";
        });
    }

    function openModal() {
        state.modal = document.getElementById("modalBanco");
        if (!state.modal) return;

        state.modal.classList.add("active");
        state.modal.setAttribute("aria-hidden", "false");
        feedback("");
    }

    function closeModal() {
        if (!state.modal) return;

        state.modal.classList.remove("active");
        state.modal.setAttribute("aria-hidden", "true");
    }

    async function getAuthenticatedUser() {
        const { data, error } = await db.auth.getUser();

        if (error || !data?.user) {
            throw new Error("Sua sessão expirou. Entre novamente.");
        }

        state.user = data.user;
        return data.user;
    }

    async function createPluggyConnectToken(user) {
        const { data: sessionData, error: sessionError } =
            await db.auth.getSession();

        const session = sessionData?.session;

        if (sessionError || !session) {
            throw new Error("Sua sessão expirou. Entre novamente.");
        }

        const response = await fetch(
            `${SUPABASE_URL}/functions/v1/criar-connect-token`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${session.access_token}`,
                    apikey: SUPABASE_KEY,
                    "Content-Type": "application/json",
                    Accept: "application/json"
                },
                body: JSON.stringify({
                    clientUserId: user.id
                })
            }
        );

        const body = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                body.error ||
                "Não foi possível preparar a conexão bancária."
            );
        }

        if (!body.accessToken) {
            throw new Error(
                "A Pluggy não retornou um Connect Token."
            );
        }

        return body.accessToken;
    }

    async function savePluggyConnection(itemData) {
        const user = await getAuthenticatedUser();

        // A Pluggy pode entregar o Item diretamente ou dentro de { item }.
        const item = itemData?.item || itemData;

        const itemId = item?.id || itemData?.itemId;

        if (!itemId) {
            throw new Error(
                "A conexão foi concluída, mas o identificador do banco não foi retornado."
            );
        }

        const connector = item?.connector || {};

        const institutionId =
            connector?.id != null
                ? String(connector.id)
                : null;

        const institutionName =
            connector?.name ||
            connector?.institution?.name ||
            item?.connectorName ||
            "Instituição conectada";

        let status = "pendente";

        const rawStatus =
            String(
                item?.status ||
                item?.executionStatus ||
                ""
            ).toUpperCase();

        if (
            rawStatus === "UPDATED" ||
            rawStatus === "UPDATED_SUCCESSFULLY" ||
            rawStatus === "LOGIN_SUCCESS" ||
            rawStatus === "SUCCESS" ||
            rawStatus === "ACTIVE"
        ) {
            status = "ativa";
        }

        const { error } = await db
            .from("conexoes_bancarias")
            .upsert(
                {
                    user_id: user.id,
                    item_id: String(itemId),
                    provedor: "pluggy",
                    instituicao_id: institutionId,
                    instituicao_nome: institutionName,
                    status,
                    ultima_sincronizacao: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                },
                {
                    onConflict: "user_id,item_id"
                }
            );

        if (error) {
            console.error(
                "Erro salvando conexão bancária:",
                error
            );

            throw new Error(
                "O banco foi conectado, mas não conseguimos salvar a conexão no FinTrack. Verifique a tabela de Open Finance no Supabase."
            );
        }

        return {
            itemId: String(itemId),
            institutionName
        };
    }

    async function startPluggy() {
        const button = document.getElementById("btnIniciarPluggy");

        if (button) {
            button.disabled = true;
            button.classList.add("is-loading");
        }

        feedback("Preparando conexão segura…");

        try {
            if (
                typeof window.PluggyConnect !== "function"
            ) {
                throw new Error(
                    "O módulo de conexão bancária não foi carregado. Recarregue a página e tente novamente."
                );
            }

            const user =
                await getAuthenticatedUser();

            const connectToken =
                await createPluggyConnectToken(user);

            closeModal();

            state.pluggy =
                new window.PluggyConnect({
                    connectToken,
                    includeSandbox: true,

                    // No celular, evita o modo fullscreen do widget,
                    // que pode causar problemas de toque em alguns navegadores.
                    allowFullscreen: false,
                    allowConnectInBackground: false,

onSuccess: async (itemData) => {

    console.log(
        "FinTrack: banco conectado",
        itemData
    );

    try {

        // =====================================================
        // 1. SALVA A CONEXÃO
        // =====================================================

        const result =
            await savePluggyConnection(
                itemData
            );


        const itemId =
            result.itemId;


        if (!itemId) {

            throw new Error(
                "A Pluggy não retornou o itemId da conexão."
            );
        }


        console.log(
            "FinTrack: itemId:",
            itemId
        );


        // =====================================================
        // 2. PEGA A SESSÃO ATUAL
        // =====================================================

        const {
            data: sessionData,
            error: sessionError
        } =
            await db.auth.getSession();


        const session =
            sessionData?.session;


        if (
            sessionError ||
            !session?.access_token
        ) {

            throw new Error(
                "Sua sessão expirou. Faça login novamente."
            );
        }


        // =====================================================
        // 3. SINCRONIZA CONTAS E TRANSAÇÕES
        // =====================================================

        console.log(
            "FinTrack: iniciando sincronização..."
        );


        const syncResponse =
            await fetch(
                `${SUPABASE_URL}/functions/v1/sincronizar-pluggy`,
                {

                    method:
                        "POST",

                    headers: {

                        "Content-Type":
                            "application/json",

                        "apikey":
                            SUPABASE_KEY,

                        "Authorization":
                            `Bearer ${session.access_token}`

                    },

                    body:
                        JSON.stringify({

                            itemId:
                                String(itemId)

                        })

                }
            );


        const syncData =
            await syncResponse
                .json()
                .catch(
                    () => ({})
                );


        console.log(
            "FinTrack: resposta sincronização:",
            syncData
        );


        if (
            !syncResponse.ok
        ) {

            throw new Error(
                syncData?.error ||
                "O banco foi conectado, mas não foi possível importar os dados."
            );
        }


        // =====================================================
        // 4. SUCESSO
        // =====================================================

        state.pluggy =
            null;


        alert(
            `Banco conectado com sucesso!\n\n` +
            `${result.institutionName}\n\n` +
            `Contas importadas: ${syncData.contas ?? 0}\n` +
            `Transações importadas: ${syncData.transacoes ?? 0}`
        );


        // Atualiza a lista de bancos
        await loadConnections();


        // =====================================================
        // 5. ATUALIZA O DASHBOARD
        // =====================================================

        if (
            typeof carregarResumo ===
            "function"
        ) {
            await carregarResumo();
        }


        if (
            typeof carregarGrafico ===
            "function"
        ) {
            await carregarGrafico();
        }


        if (
            typeof carregarDistribuicao ===
            "function"
        ) {
            await carregarDistribuicao();
        }


    } catch (error) {

        console.error(
            "FinTrack: erro após conectar banco:",
            error
        );


        alert(
            error?.message ||
            "Banco conectado, mas ocorreu um erro ao importar os dados."
        );

    } finally {

        state.pluggy =
            null;
    }
},

                    onError: (error) => {
                        console.error(
                            "FinTrack Pluggy:",
                            error
                        );

                        state.pluggy = null;

                        const message =
                            error?.message ||
                            "Não foi possível conectar o banco.";

                        alert(message);
                    },

                    onClose: () => {
                        state.pluggy = null;
                    }
                });

            state.pluggy.init();

        } catch (error) {
            console.error(
                "FinTrack Open Finance:",
                error
            );

            feedback(
                error.message ||
                "Falha ao iniciar a conexão."
            );
        } finally {
            if (button) {
                button.disabled = false;
                button.classList.remove("is-loading");
            }
        }
    }

    async function loadConnections() {
        const list =
            document.getElementById(
                "listaBancosConfiguracoes"
            );

        if (!list) return;

        const {
            data: userData,
            error: userError
        } = await db.auth.getUser();

        if (
            userError ||
            !userData?.user
        ) {
            return;
        }

        state.user = userData.user;

        const {
            data,
            error
        } = await db
            .from("conexoes_bancarias")
            .select(
                "id,item_id,provedor,instituicao_nome,status,ultima_sincronizacao,created_at"
            )
            .eq(
                "user_id",
                state.user.id
            )
            .order(
                "created_at",
                { ascending: false }
            );

        if (error) {
            list.innerHTML =
                '<div class="bank-settings-empty">Não foi possível carregar as conexões. Verifique o SQL de Open Finance no Supabase.</div>';

            return;
        }

        if (!data?.length) {
            list.innerHTML =
                '<div class="bank-settings-empty"><i class="fa-solid fa-building-columns"></i><strong>Nenhum banco conectado</strong><span>Conecte um banco pelo botão do Dashboard.</span></div>';

            return;
        }

        list.innerHTML = data
            .map(c => `
                <article class="bank-settings-card">
                    <div class="bank-settings-icon">
                        <i class="fa-solid fa-building-columns"></i>
                    </div>

                    <div class="bank-settings-main">
                        <strong>
                            ${esc(
                                c.instituicao_nome ||
                                c.provedor
                            )}
                        </strong>

                        <span>
                            ${esc(
                                c.status ||
                                "ativa"
                            )}
                            ·
                            ${
                                c.ultima_sincronizacao
                                    ? `Sincronizado ${new Date(
                                          c.ultima_sincronizacao
                                      ).toLocaleString("pt-BR")}`
                                    : "Aguardando sincronização"
                            }
                        </span>
                    </div>

                    <button
                        type="button"
                        class="btn-danger-outline"
                        data-disconnect="${esc(c.id)}"
                    >
                        <i class="fa-solid fa-link-slash"></i>
                        Desconectar
                    </button>
                </article>
            `)
            .join("");
    }

    let pendingDisconnectId = null;

    function openDisconnectModal(id, institutionName) {
        pendingDisconnectId = id;

        const modal = document.getElementById("modalDesconectarBanco");
        const text = document.getElementById("desconectarBancoTexto");

        if (!modal) {
            // Fallback somente para páginas que não possuem o modal de configurações.
            if (confirm(`Desconectar ${institutionName || "este banco"}? Novas sincronizações serão interrompidas. As transações já importadas permanecerão no histórico.`)) {
                disconnect(id);
            }
            return;
        }

        if (text) {
            text.textContent = `Desconectar ${institutionName || "este banco"}? As novas sincronizações serão interrompidas. As transações já importadas permanecerão no histórico.`;
        }

        modal.classList.add("active");
        modal.setAttribute("aria-hidden", "false");
    }

    function closeDisconnectModal() {
        pendingDisconnectId = null;

        const modal = document.getElementById("modalDesconectarBanco");
        if (!modal) return;

        modal.classList.remove("active");
        modal.setAttribute("aria-hidden", "true");
    }

    async function disconnect(id) {
        const user = state.user || (await getAuthenticatedUser());

        const {
            error
        } = await db
            .from("conexoes_bancarias")
            .delete()
            .eq("id", id)
            .eq(
                "user_id",
                user.id
            );

        if (error) {
            feedback(
                error.message ||
                "Não foi possível desconectar."
            );

            return;
        }

        feedback(
            "Banco desconectado com sucesso.",
            true
        );

        await loadConnections();
    }

    document.addEventListener(
        "click",
        async (event) => {
            const connectBtn =
                event.target.closest(
                    "#btnConectarBancoDashboard,#btnConectarBancoConfiguracoes,#btnConectarBanco"
                );

            if (connectBtn) {
                openModal();
                return;
            }

            if (
                event.target.closest(
                    "#fecharModalBanco"
                )
            ) {
                closeModal();
                return;
            }

            if (
                event.target.closest(
                    "#btnIniciarPluggy"
                )
            ) {
                startPluggy();
                return;
            }

            const disconnectBtn =
                event.target.closest(
                    "[data-disconnect]"
                );

            if (disconnectBtn) {
                const card = disconnectBtn.closest(".bank-settings-card");
                const institution = card?.querySelector(".bank-settings-main strong")?.textContent?.trim();
                openDisconnectModal(
                    disconnectBtn.dataset.disconnect,
                    institution
                );
                return;
            }

            if (event.target.closest("#desconectarBancoCancelar")) {
                closeDisconnectModal();
                return;
            }

            if (event.target.closest("#desconectarBancoConfirmar")) {
                const id = pendingDisconnectId;
                closeDisconnectModal();
                if (id) await disconnect(id);
                return;
            }
        }
    );

    document.addEventListener(
        "click",
        (event) => {
            const modal =
                event.target.closest(
                    "#modalBanco"
                );

            if (
                modal &&
                event.target === modal
            ) {
                closeModal();
            }

            const disconnectModal = event.target.closest("#modalDesconectarBanco");
            if (disconnectModal && event.target === disconnectModal) {
                closeDisconnectModal();
            }
        }
    );

    document.addEventListener(
        "keydown",
        (event) => {
            if (
                event.key === "Escape"
            ) {
                closeModal();
                closeDisconnectModal();
            }
        }
    );

    if (
        document.readyState ===
        "loading"
    ) {
        document.addEventListener(
            "DOMContentLoaded",
            loadConnections
        );
    } else {
        loadConnections();
    }
})();
