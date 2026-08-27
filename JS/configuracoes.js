"use strict";

const CONFIG_KEY = "fintrackConfig";

const DEFAULT_CONFIG = {
    tema: "dark",
    menuRecolhido: false,
    modoPrivacidade: false,
    animacoes: true,
    moeda: "BRL",
    inicioMes: "1",
    formatoData: "DD/MM/YYYY",
    alertaOrcamento: "80",
    mostrarValores: true,
    notificacoesAtivas: true,
    alertaContas: true,
    alertaBudget: true,
    alertaMetas: true,
    alertaDividendos: true,
    silencioInicio: "22:00",
    silencioFim: "07:00"
};

let currentUser = null;
let pendingConfirm = null;

function getConfig() {
    try {
        return {
            ...DEFAULT_CONFIG,
            ...JSON.parse(localStorage.getItem(CONFIG_KEY) || "{}")
        };
    } catch (e) {
        return { ...DEFAULT_CONFIG };
    }
}

function saveConfig(partial) {
    const next = { ...getConfig(), ...partial };
    localStorage.setItem(CONFIG_KEY, JSON.stringify(next));

    if (window.FinTrackPreferences) {
        window.FinTrackPreferences.apply();
    }

    window.dispatchEvent(new CustomEvent("fintrack:preferences", {
        detail: next
    }));

    return next;
}

function el(id) {
    return document.getElementById(id);
}

function setValue(id, value) {
    const element = el(id);
    if (element) element.value = value ?? "";
}

function setChecked(id, value) {
    const element = el(id);
    if (element) element.checked = Boolean(value);
}

function loadConfig() {
    const c = getConfig();

    setValue("moeda", c.moeda);
    setValue("inicioMes", c.inicioMes);
    setValue("formatoData", c.formatoData);
    setValue("alertaOrcamento", c.alertaOrcamento);
    setValue("silencioInicio", c.silencioInicio);
    setValue("silencioFim", c.silencioFim);

    setChecked("menuRecolhido", c.menuRecolhido);
    setChecked("modoPrivacidade", c.modoPrivacidade);
    setChecked("animacoes", c.animacoes);
    setChecked("mostrarValores", c.mostrarValores);

    setChecked("notificacoesAtivas", c.notificacoesAtivas);
    setChecked("alertaContas", c.alertaContas);
    setChecked("alertaBudget", c.alertaBudget);
    setChecked("alertaMetas", c.alertaMetas);
    setChecked("alertaDividendos", c.alertaDividendos);

    document.querySelectorAll(".theme-option").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.themeValue === c.tema
        );
    });

    updateNotificationFields(c.notificacoesAtivas);
}

function updateNotificationFields(enabled) {
    [
        "alertaContas",
        "alertaBudget",
        "alertaMetas",
        "alertaDividendos",
        "silencioInicio",
        "silencioFim"
    ].forEach(id => {
        const element = el(id);
        if (element) element.disabled = !enabled;
    });
}

function feedback(id, message, success = true) {
    const element = el(id);
    if (!element) return;

    element.textContent = message;
    element.style.color = success ? "var(--green)" : "var(--danger)";

    clearTimeout(element._timer);
    element._timer = setTimeout(() => {
        element.textContent = "";
    }, 3500);
}

function flashSaved(message = "Alterações salvas") {
    const element = el("statusConfig");
    if (!element) return;

    element.textContent = message;
    clearTimeout(element._timer);
    element._timer = setTimeout(() => {
        element.textContent = "";
    }, 2500);
}

async function loadUser() {
    try {
        const { data, error } = await db.auth.getUser();

        if (error || !data?.user) {
            location.href = "index.html";
            return;
        }

        currentUser = data.user;
        const metadata = currentUser.user_metadata || {};
        const nome = metadata.full_name || metadata.name || currentUser.email?.split("@")[0] || "Usuário";
        const foto = metadata.avatar_url || metadata.picture || "./imagem/user-default.svg";

        ["nomeTopo"].forEach(id => {
            if (el(id)) el(id).textContent = nome;
        });

        setValue("nomePerfil", nome);
        setValue("emailPerfil", currentUser.email || "");

        ["perfilFoto", "fotoUsuario"].forEach(id => {
            const image = el(id);
            if (!image) return;

            image.src = foto;
            image.onerror = () => {
                image.src = "./imagem/user-default.svg";
            };
        });

        if (el("perfilNome")) el("perfilNome").textContent = nome;
        if (el("perfilEmail")) el("perfilEmail").textContent = currentUser.email || "";
    } catch (error) {
        console.error("Erro ao carregar usuário:", error);
    }
}

function showSection(target) {
    const section = document.getElementById(target);
    if (!section) return;

    document.querySelectorAll(".settings-tab").forEach(button => {
        button.classList.toggle("active", button.dataset.target === target);
    });

    document.querySelectorAll(".settings-section").forEach(item => {
        item.classList.toggle("active", item.id === target);
    });

    // Garante que a seção recém-aberta seja visível mesmo após mudanças de layout.
    section.scrollIntoView({ behavior: "smooth", block: "start" });
}

function saveProfile() {
    const input = el("nomePerfil");
    const nome = input?.value.trim();

    if (!nome) {
        feedback("perfilFeedback", "Digite seu nome.", false);
        return;
    }

    if (!currentUser) return;

    const metadata = {
        ...(currentUser.user_metadata || {}),
        full_name: nome,
        name: nome
    };

    db.auth.updateUser({ data: metadata }).then(({ error }) => {
        if (error) {
            feedback("perfilFeedback", error.message || "Não foi possível salvar.", false);
            return;
        }

        currentUser.user_metadata = metadata;

        if (el("perfilNome")) el("perfilNome").textContent = nome;
        if (el("nomeTopo")) el("nomeTopo").textContent = nome;

        feedback("perfilFeedback", "Perfil atualizado.");
        flashSaved();
    });
}

async function sendPasswordReset(feedbackId = "perfilFeedback") {
    if (!currentUser?.email) return;

    const { error } = await db.auth.resetPasswordForEmail(
        currentUser.email,
        { redirectTo: window.location.origin + "/redefinir-senha.html" }
    );

    feedback(
        feedbackId,
        error ? "Não foi possível enviar o link." : "Link enviado para seu e-mail.",
        !error
    );
}

function saveAppearance() {
    const activeTheme = document.querySelector(".theme-option.active")?.dataset.themeValue;

    const config = saveConfig({
        tema: activeTheme || getConfig().tema,
        menuRecolhido: Boolean(el("menuRecolhido")?.checked),
        modoPrivacidade: Boolean(el("modoPrivacidade")?.checked),
        animacoes: Boolean(el("animacoes")?.checked)
    });

    applySidebar(config.menuRecolhido);
    flashSaved();
}

function saveFinancial() {
    saveConfig({
        moeda: el("moeda")?.value || "BRL",
        inicioMes: el("inicioMes")?.value || "1",
        formatoData: el("formatoData")?.value || "DD/MM/YYYY",
        alertaOrcamento: el("alertaOrcamento")?.value || "80",
        mostrarValores: Boolean(el("mostrarValores")?.checked)
    });

    feedback("financeiroFeedback", "Preferências financeiras salvas.");
    flashSaved();
}

function saveNotifications() {
    const enabled = Boolean(el("notificacoesAtivas")?.checked);

    saveConfig({
        notificacoesAtivas: enabled,
        alertaContas: Boolean(el("alertaContas")?.checked),
        alertaBudget: Boolean(el("alertaBudget")?.checked),
        alertaMetas: Boolean(el("alertaMetas")?.checked),
        alertaDividendos: Boolean(el("alertaDividendos")?.checked),
        silencioInicio: el("silencioInicio")?.value || "22:00",
        silencioFim: el("silencioFim")?.value || "07:00"
    });

    updateNotificationFields(enabled);
    feedback("notificacoesFeedback", "Notificações salvas.");
    flashSaved();
}

function applySidebar(collapsed) {
    const sidebar = el("sidebar");
    const toggle = el("menuToggle");
    if (!sidebar) return;

    sidebar.classList.toggle("collapsed", Boolean(collapsed));
    localStorage.setItem("fintrackMenu", collapsed ? "fechado" : "aberto");

    if (toggle) {
        toggle.setAttribute("aria-expanded", String(!collapsed));
        toggle.setAttribute("aria-label", collapsed ? "Abrir menu" : "Fechar menu");
        const icon = toggle.querySelector("i");
        if (icon) icon.className = collapsed ? "fa-solid fa-bars" : "fa-solid fa-xmark";
    }
}

function openConfirm(title, text, callback) {
    pendingConfirm = callback;

    if (el("confirmTitle")) el("confirmTitle").textContent = title;
    if (el("confirmText")) el("confirmText").textContent = text;

    el("confirmModal")?.classList.add("active");
    el("confirmModal")?.setAttribute("aria-hidden", "false");
}

function closeConfirm() {
    pendingConfirm = null;
    el("confirmModal")?.classList.remove("active");
    el("confirmModal")?.setAttribute("aria-hidden", "true");
}

function exportConfig() {
    const blob = new Blob(
        [JSON.stringify(getConfig(), null, 2)],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = "fintrack-configuracoes.json";
    anchor.click();

    URL.revokeObjectURL(url);
    feedback("dadosFeedback", "Configurações exportadas.");
}

function importConfig(file) {
    const reader = new FileReader();

    reader.onload = () => {
        try {
            const incoming = JSON.parse(reader.result);
            saveConfig({ ...DEFAULT_CONFIG, ...incoming });
            loadConfig();
            applySidebar(getConfig().menuRecolhido);
            feedback("dadosFeedback", "Configurações importadas.");
        } catch (error) {
            feedback("dadosFeedback", "Arquivo inválido.", false);
        }
    };

    reader.readAsText(file);
}

function restoreConfig() {
    openConfirm(
        "Restaurar preferências?",
        "Todas as preferências deste dispositivo voltarão para o padrão.",
        () => {
            localStorage.setItem(CONFIG_KEY, JSON.stringify(DEFAULT_CONFIG));
            loadConfig();
            applySidebar(false);
            window.FinTrackPreferences?.apply();
            feedback("dadosFeedback", "Preferências restauradas.");
            flashSaved();
        }
    );
}

function clearPreferences() {
    openConfirm(
        "Limpar preferências?",
        "Isso removerá as configurações salvas neste navegador, mas não apagará sua conta.",
        () => {
            localStorage.removeItem(CONFIG_KEY);
            localStorage.removeItem("fintrackMenu");
            location.reload();
        }
    );
}

async function logout() {
    await db.auth.signOut();
    location.href = "index.html";
}

function bind(id, event, callback) {
    const element = el(id);
    if (element) element.addEventListener(event, callback);
}

document.addEventListener("DOMContentLoaded", () => {
    loadConfig();
    loadUser();

    // ABAS: delegação de evento deixa a navegação robusta.
    const settingsNav = el("settingsNav");
    if (settingsNav) {
        settingsNav.addEventListener("click", event => {
            const button = event.target.closest(".settings-tab");
            if (!button) return;
            event.preventDefault();
            showSection(button.dataset.target);
        });
    }

    // Tema: aplica imediatamente.
    document.querySelectorAll(".theme-option").forEach(button => {
        button.addEventListener("click", () => {
            document.querySelectorAll(".theme-option").forEach(item => item.classList.remove("active"));
            button.classList.add("active");
            saveConfig({ tema: button.dataset.themeValue });
            flashSaved("Tema aplicado");
        });
    });

    bind("salvarPerfil", "click", saveProfile);
    bind("alterarSenha", "click", () => sendPasswordReset());
    bind("senhaSeguranca", "click", () => sendPasswordReset("segurancaFeedback"));
    bind("salvarFinanceiro", "click", saveFinancial);
    bind("salvarNotificacoes", "click", saveNotifications);
    bind("exportarDados", "click", exportConfig);
    bind("restaurarConfig", "click", restoreConfig);
    bind("limparPreferencias", "click", clearPreferences);
    bind("btnLogout", "click", logout);

    bind("importarDados", "change", event => {
        if (event.target.files?.[0]) importConfig(event.target.files[0]);
    });

    bind("sairPerigo", "click", () => {
        openConfirm("Sair da conta?", "Sua sessão atual será encerrada.", logout);
    });

    bind("encerrarSessoes", "click", async () => {
        try {
            const { error } = await db.auth.signOut({ scope: "others" });
            feedback(
                "segurancaFeedback",
                error ? "Não foi possível encerrar as outras sessões." : "Outras sessões foram encerradas.",
                !error
            );
        } catch (error) {
            feedback("segurancaFeedback", "Seu projeto atual não permite encerrar outras sessões.", false);
        }
    });

    bind("confirmCancel", "click", closeConfirm);
    bind("confirmOk", "click", () => {
        const callback = pendingConfirm;
        closeConfirm();
        if (callback) callback();
    });

    bind("confirmModal", "click", event => {
        if (event.target === el("confirmModal")) closeConfirm();
    });

    // Aparência
    bind("menuRecolhido", "change", () => {
        saveConfig({ menuRecolhido: el("menuRecolhido").checked });
        applySidebar(el("menuRecolhido").checked);
        flashSaved();
    });

    bind("modoPrivacidade", "change", () => {
        saveConfig({ modoPrivacidade: el("modoPrivacidade").checked });
        flashSaved();
    });

    bind("animacoes", "change", () => {
        saveConfig({ animacoes: el("animacoes").checked });
        flashSaved();
    });

    // Preferências financeiras: além do botão, cada alteração já é salva.
    ["moeda", "inicioMes", "formatoData", "alertaOrcamento"].forEach(id => {
        bind(id, "change", saveFinancial);
    });

    bind("mostrarValores", "change", saveFinancial);

    // Notificações: salvamento imediato + botão explícito.
    ["alertaContas", "alertaBudget", "alertaMetas", "alertaDividendos", "silencioInicio", "silencioFim"].forEach(id => {
        bind(id, "change", saveNotifications);
    });

    bind("notificacoesAtivas", "change", () => {
        updateNotificationFields(el("notificacoesAtivas").checked);
        saveNotifications();
    });

    // Sidebar
    const sidebar = el("sidebar");
    const toggle = el("menuToggle");
    const config = getConfig();

    applySidebar(config.menuRecolhido);

    // A interação do menu é controlada pelo JS global da sidebar.
    // Aqui apenas aplicamos a preferência salva inicialmente.
    if (toggle && sidebar) {
        toggle.setAttribute("aria-expanded", String(!sidebar.classList.contains("collapsed")));
    }
});

const btnConectarBanco = document.getElementById("btnConectarBanco");

if (btnConectarBanco) {
    btnConectarBanco.addEventListener("click", async () => {

        try {

            btnConectarBanco.disabled = true;
            btnConectarBanco.innerHTML = `
                <i class="fa-solid fa-spinner fa-spin"></i>
                Carregando...
            `;

            const {
                data: { user },
                error: userError
            } = await db.auth.getUser();

            if (userError || !user) {
                throw new Error("Sua sessão expirou. Faça login novamente.");
            }

            // Chama a Edge Function
            const { data, error } = await db.functions.invoke(
                "criar-connect-token",
                {
                    body: {
                        clientUserId: user.id
                    }
                }
            );

            if (error) {
                console.error("Erro Edge Function:", error);
                throw new Error(error.message);
            }

            if (!data || !data.accessToken) {
                console.error("Resposta:", data);
                throw new Error(
                    "A Pluggy não retornou um Connect Token."
                );
            }

            console.log("Connect Token recebido.");

            // Abre o Pluggy Connect
            const pluggyConnect = new PluggyConnect({
                connectToken: data.accessToken,

                // IMPORTANTE:
                // true enquanto você estiver usando Sandbox
                includeSandbox: true,

                // No celular, mantém o Pluggy em modal para evitar
                // problemas de toque/renderização em modo fullscreen.
                allowFullscreen: false,
                allowConnectInBackground: false,

                onSuccess: async (itemData) => {

                    console.log(
                        "Banco conectado com sucesso:",
                        itemData
                    );

                    alert("Banco conectado com sucesso!");

                    // Aqui posteriormente vamos salvar o itemId
                    // no Supabase.

                    location.reload();
                },

                onError: (error) => {

                    console.error(
                        "Erro Pluggy Connect:",
                        error
                    );

                    alert(
                        "Não foi possível conectar o banco."
                    );
                }
            });

            pluggyConnect.init();

        } catch (error) {

            console.error(error);

            alert(
                error.message ||
                "Não foi possível iniciar a conexão."
            );

        } finally {

            btnConectarBanco.disabled = false;

            btnConectarBanco.innerHTML = `
                <i class="fa-solid fa-link"></i>
                Conectar outro banco
            `;
        }
    });
}