"use strict";

(async function () {
    const { data, error } = await db.auth.getUser();
    if (error || !data?.user) {
        window.location.href = "cadastro.html";
        return;
    }

    const user = data.user;
    const lista = document.getElementById("listaContas");
    const vazio = document.getElementById("contasVazio");
    const btn = document.getElementById("btnConectarBanco");
    const modal = document.getElementById("modalBanco");
    const fechar = document.getElementById("fecharModalBanco");
    const feedback = document.getElementById("feedbackBanco");

    function money(v) {
        return Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    }

    function showFeedback(msg, ok = false) {
        if (!feedback) return;
        feedback.textContent = msg;
        feedback.className = `bank-feedback ${ok ? "success" : "error"}`;
    }

    async function carregar() {
        if (!lista || !vazio) return;
        const { data: contas, error } = await db
            .from("contas_bancarias")
            .select("id,nome,tipo,moeda,saldo,saldo_atualizado_em,conexoes_bancarias(provedor,instituicao_nome,status)")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false });

        if (error) {
            console.error("FinTrack contas:", error);
            showFeedback("A estrutura bancária ainda não foi configurada no Supabase.");
            return;
        }

        lista.innerHTML = "";
        vazio.hidden = (contas || []).length > 0;

        (contas || []).forEach(conta => {
            const banco = conta.conexoes_bancarias?.instituicao_nome || "Instituição";
            const card = document.createElement("article");
            card.className = "bank-card";
            card.innerHTML = `
                <div class="bank-card-icon"><i class="fa-solid fa-building-columns"></i></div>
                <div class="bank-card-main">
                    <span class="bank-name">${escapeHtml(banco)}</span>
                    <span class="bank-account">${escapeHtml(conta.nome || "Conta bancária")}</span>
                </div>
                <strong class="bank-balance">${money(conta.saldo)}</strong>
                <span class="bank-status">${escapeHtml(conta.conexoes_bancarias?.status || "ativa")}</span>
            `;
            lista.appendChild(card);
        });
    }

    function escapeHtml(value) {
        return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#039;"}[c]));
    }

    function openModal() {
        modal?.classList.add("active");
        modal?.setAttribute("aria-hidden", "false");
        showFeedback("");
    }

    function closeModal() {
        modal?.classList.remove("active");
        modal?.setAttribute("aria-hidden", "true");
    }

    async function iniciarConexao(provedor) {
        showFeedback("Preparando conexão segura…");
        const { data: sessionData } = await db.auth.getSession();
        const session = sessionData?.session;
        if (!session) {
            showFeedback("Sua sessão expirou. Entre novamente.");
            return;
        }

        try {
            const response = await fetch(`${SUPABASE_URL}/functions/v1/bank-connect`, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${session.access_token}`,
                    "apikey": SUPABASE_KEY,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    provider: provedor,
                    redirect_uri: `${window.location.origin}/contas.html`
                })
            });

            const body = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(body.error || "O provedor bancário ainda não foi configurado.");

            if (body.authorization_url) {
                window.location.href = body.authorization_url;
                return;
            }
            throw new Error("O provedor não retornou uma URL de autorização.");
        } catch (e) {
            console.error("FinTrack Open Finance:", e);
            showFeedback(e.message || "Não foi possível iniciar a conexão.");
        }
    }

    btn?.addEventListener("click", openModal);
    fechar?.addEventListener("click", closeModal);
    modal?.addEventListener("click", e => { if (e.target === modal) closeModal(); });
    document.querySelectorAll("[data-bank-provider]").forEach(button => {
        button.addEventListener("click", () => iniciarConexao(button.dataset.bankProvider));
    });

    document.getElementById("nomeTopo")?.replaceChildren(document.createTextNode(
        user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split("@")[0] || "Usuário"
    ));
    document.getElementById("emailUsuario")?.remove();

    await carregar();
})();
