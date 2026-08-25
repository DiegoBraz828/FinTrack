"use strict";

(function () {
    const state = { user: null, modal: null };

    function esc(v) { return String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#039;"}[c])); }
    function feedback(msg, ok=false) {
        document.querySelectorAll("#feedbackBanco,#bancosFeedback").forEach(el => {
            el.textContent = msg || "";
            el.className = el.id === "feedbackBanco" ? `bank-feedback ${ok ? "success" : "error"}` : "action-feedback";
        });
    }
    function openModal() {
        state.modal = document.getElementById("modalBanco");
        if (!state.modal) return;
        state.modal.classList.add("active"); state.modal.setAttribute("aria-hidden","false"); feedback("");
    }
    function closeModal() {
        if (!state.modal) return;
        state.modal.classList.remove("active"); state.modal.setAttribute("aria-hidden","true");
    }
    async function connect(provider) {
        feedback("Preparando conexão segura…");
        const { data: sessionData } = await db.auth.getSession();
        const session = sessionData?.session;
        if (!session) { feedback("Sua sessão expirou. Entre novamente."); return; }
        try {
            const response = await fetch(`${SUPABASE_URL}/functions/v1/bank-connect`, {
                method:"POST",
                headers:{ Authorization:`Bearer ${session.access_token}`, apikey:SUPABASE_KEY, "Content-Type":"application/json" },
                body:JSON.stringify({ provider, redirect_uri:`${window.location.origin}/dashboard.html` })
            });
            const body = await response.json().catch(()=>({}));
            if (!response.ok) throw new Error(body.error || "Não foi possível iniciar a conexão.");
            if (!body.authorization_url) throw new Error("O provedor não retornou a URL de autorização.");
            window.location.href = body.authorization_url;
        } catch (e) { console.error("FinTrack Open Finance:",e); feedback(e.message || "Falha na conexão."); }
    }
    async function loadConnections() {
        const list = document.getElementById("listaBancosConfiguracoes");
        if (!list) return;
        const { data: userData, error: userError } = await db.auth.getUser();
        if (userError || !userData?.user) return;
        state.user = userData.user;
        const { data, error } = await db.from("conexoes_bancarias").select("id,provedor,instituicao_nome,status,ultima_sincronizacao,created_at").eq("user_id",state.user.id).order("created_at",{ascending:false});
        if (error) { list.innerHTML='<div class="bank-settings-empty">Não foi possível carregar as conexões. Verifique o SQL de Open Finance no Supabase.</div>'; return; }
        if (!data?.length) { list.innerHTML='<div class="bank-settings-empty"><i class="fa-solid fa-building-columns"></i><strong>Nenhum banco conectado</strong><span>Conecte um banco pelo botão do Dashboard.</span></div>'; return; }
        list.innerHTML = data.map(c => `<article class="bank-settings-card"><div class="bank-settings-icon"><i class="fa-solid fa-building-columns"></i></div><div class="bank-settings-main"><strong>${esc(c.instituicao_nome || c.provedor)}</strong><span>${esc(c.status || "ativa")} · ${c.ultima_sincronizacao ? `Sincronizado ${new Date(c.ultima_sincronizacao).toLocaleString("pt-BR")}` : "Aguardando sincronização"}</span></div><button type="button" class="btn-danger-outline" data-disconnect="${esc(c.id)}"><i class="fa-solid fa-link-slash"></i> Desconectar</button></article>`).join("");
    }
    async function disconnect(id) {
        if (!confirm("Desconectar este banco? Novas sincronizações serão interrompidas. As transações já importadas permanecerão no histórico.")) return;
        const { error } = await db.from("conexoes_bancarias").delete().eq("id",id).eq("user_id",state.user?.id);
        if (error) { feedback(error.message || "Não foi possível desconectar."); return; }
        feedback("Banco desconectado com sucesso.", true); await loadConnections();
    }
    document.addEventListener("click", e => {
        const connectBtn = e.target.closest("#btnConectarBancoDashboard,#btnConectarBancoConfiguracoes");
        if (connectBtn) { openModal(); return; }
        if (e.target.closest("#fecharModalBanco")) { closeModal(); return; }
        const provider = e.target.closest("[data-bank-provider]");
        if (provider) { connect(provider.dataset.bankProvider); return; }
        const disconnectBtn = e.target.closest("[data-disconnect]");
        if (disconnectBtn) disconnect(disconnectBtn.dataset.disconnect);
    });
    document.addEventListener("click", e => { const m=e.target.closest("#modalBanco"); if(m && e.target===m) closeModal(); });
    document.addEventListener("keydown", e => { if(e.key === "Escape") closeModal(); });
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", loadConnections); else loadConnections();
})();
