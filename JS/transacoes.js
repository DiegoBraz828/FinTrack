// ============================================================
// FINTRACK - TRANSAÇÕES
// ============================================================


// ============================================================
// MENU LATERAL
// ============================================================

const menuToggle =
    document.getElementById("menuToggle");

const sidebar =
    document.getElementById("sidebar");

// Backdrop e fechamento rápido no celular
let sidebarBackdrop = document.getElementById("sidebarBackdrop");
if (!sidebarBackdrop && sidebar) {
    sidebarBackdrop = document.createElement("div");
    sidebarBackdrop.id = "sidebarBackdrop";
    sidebarBackdrop.className = "sidebar-backdrop";
    document.body.appendChild(sidebarBackdrop);
}



function atualizarIconeMenu(aberto) {

    if (!menuToggle) {
        return;
    }

    menuToggle.setAttribute(
        "aria-expanded",
        String(aberto)
    );

    menuToggle.setAttribute(
        "aria-label",
        aberto
            ? "Fechar menu"
            : "Abrir menu"
    );

    if (sidebarBackdrop) {
        sidebarBackdrop.classList.toggle(
            "active",
            aberto && window.innerWidth <= 850
        );
        document.body.classList.toggle(
            "sidebar-is-open",
            aberto && window.innerWidth <= 850
        );
    }

    const icon =
        menuToggle.querySelector("i");

    if (icon) {

        icon.className =
            aberto
                ? "fa-solid fa-xmark"
                : "fa-solid fa-bars";

    }
}


function aplicarEstadoMenu() {

    if (!sidebar || !menuToggle) {
        return;
    }

    const estado =
        localStorage.getItem("fintrackMenu");

    const mobile =
        window.innerWidth <= 850;


    // DESKTOP

    if (!mobile) {

        sidebar.classList.remove("open");

        if (estado === "fechado") {

            sidebar.classList.add("collapsed");

            atualizarIconeMenu(false);

        } else {

            sidebar.classList.remove("collapsed");

            atualizarIconeMenu(true);

        }

        return;
    }


    // CELULAR

    if (estado === "aberto") {

        sidebar.classList.add("open");

        atualizarIconeMenu(true);

    } else {

        sidebar.classList.remove("open");

        atualizarIconeMenu(false);

    }
}


function alternarMenu() {

    if (!sidebar || !menuToggle) {
        return;
    }

    const mobile =
        window.innerWidth <= 850;


    // DESKTOP

    if (!mobile) {

        const fechado =
            sidebar.classList.toggle(
                "collapsed"
            );

        localStorage.setItem(
            "fintrackMenu",
            fechado
                ? "fechado"
                : "aberto"
        );

        atualizarIconeMenu(!fechado);

        return;
    }


    // CELULAR

    const aberto =
        sidebar.classList.toggle(
            "open"
        );

    localStorage.setItem(
        "fintrackMenu",
        aberto
            ? "aberto"
            : "fechado"
    );

    atualizarIconeMenu(aberto);
}


if (menuToggle && sidebar) {

    menuToggle.addEventListener(
        "click",
        alternarMenu
    );

    aplicarEstadoMenu();

    window.addEventListener(
        "resize",
        aplicarEstadoMenu
    );

}



if (sidebarBackdrop) {
    sidebarBackdrop.addEventListener("click", () => {
        if (window.innerWidth <= 850) {
            sidebar.classList.remove("open");
            localStorage.setItem("fintrackMenu", "fechado");
            atualizarIconeMenu(false);
        }
    });
}

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && window.innerWidth <= 850 && sidebar.classList.contains("open")) {
        sidebar.classList.remove("open");
        localStorage.setItem("fintrackMenu", "fechado");
        atualizarIconeMenu(false);
    }
});

// ============================================================
// USUÁRIO
// ============================================================

async function obterUsuario() {

    const {
        data: { user },
        error
    } = await db.auth.getUser();


    if (error) {

        console.error(
            "Erro ao obter usuário:",
            error
        );

        return null;
    }


    if (!user) {

        window.location.href =
            "cadastro.html";

        return null;
    }


    return user;
}


// ============================================================
// CARREGAR USUÁRIO NA TELA
// ============================================================

async function carregarUsuario() {

    const user =
        await obterUsuario();


    if (!user) {
        return false;
    }


    const metadata =
        user.user_metadata || {};


    // GOOGLE NORMALMENTE USA full_name
    // e avatar_url

    const nome =
        metadata.full_name ||
        metadata.name ||
        user.email?.split("@")[0] ||
        "Usuário";


    const email =
        user.email ||
        "E-mail não disponível";


    const foto =
        metadata.avatar_url ||
        metadata.picture ||
        "./imagem/user-default.svg";


    const nomeTopo =
        document.getElementById(
            "nomeTopo"
        );


    const emailUsuario =
        document.getElementById(
            "emailUsuario"
        );


    const fotoUsuario =
        document.getElementById(
            "fotoUsuario"
        );


    if (nomeTopo) {

        nomeTopo.textContent =
            nome;

    }


    if (emailUsuario) {

        emailUsuario.textContent =
            email;

    }


    if (fotoUsuario) {

        fotoUsuario.src =
            foto;

    }


    return true;
}


// ============================================================
// FORMATAR DATA
// ============================================================

function formatarData(data) {

    if (!data) {
        return "";
    }


    const partes =
        data.split("-");


    if (
        partes.length !== 3
    ) {

        return data;

    }


    return `
        ${partes[2]}/
        ${partes[1]}/
        ${partes[0]}
    `.replace(/\s/g, "");
}


// ============================================================
// FORMATAR MOEDA
// ============================================================

function formatarMoeda(valor) {

    return Number(
        valor || 0
    ).toLocaleString(
        "pt-BR",
        {
            style: "currency",
            currency: "BRL"
        }
    );
}


// ============================================================
// CARREGAR TRANSAÇÕES
// ============================================================

async function carregarTransacoes() {

    const user =
        await obterUsuario();


    if (!user) {
        return;
    }


    const {
        data,
        error
    } = await db
        .from("transacoes")
        .select("*")
        .eq("user_id", user.id)
        .order("data", {
            ascending: false
        })
        .order("created_at", {
            ascending: false
        });


    if (error) {

        console.error(
            "Erro ao carregar transações:",
            error
        );

        return;
    }


    const lista =
        document.getElementById(
            "listaTransacoes"
        );


    const contador =
        document.getElementById(
            "totalTransacoes"
        );


    if (!lista) {
        return;
    }


    lista.innerHTML = "";


    if (contador) {

        contador.textContent =
            `${data.length} ${
                data.length === 1
                    ? "transação"
                    : "transações"
            }`;

    }


    // ========================================
    // NENHUMA TRANSAÇÃO
    // ========================================

    if (!data.length) {

        lista.innerHTML = `

            <div class="empty-state">

                <i class="fa-solid fa-receipt"></i>

                <h3>
                    Nenhuma transação ainda
                </h3>

                <p>
                    Adicione sua primeira transação
                    pelo dashboard.
                </p>

                <a href="./dashboard.html">
                    Voltar ao dashboard
                </a>

            </div>

        `;

        return;
    }


    // ========================================
    // TRANSAÇÕES
    // ========================================

    data.forEach(
        (transacao) => {

            const receita =
                transacao.tipo ===
                "receita";


            const classe =
                receita
                    ? "income"
                    : "expense";


            const sinal =
                receita
                    ? "+"
                    : "-";


            const icone =
                receita
                    ? "fa-arrow-up"
                    : "fa-arrow-down";


            const item =
                document.createElement(
                    "div"
                );


            item.className =
                "transaction-row";


            item.innerHTML = `

                <div
                    class="transaction-icon ${classe}"
                >

                    <i
                        class="fa-solid ${icone}"
                    ></i>

                </div>


                <div
                    class="transaction-main"
                >

                    <strong>
                        ${transacao.descricao}
                    </strong>


                    <span>
                        ${
                            transacao.categoria ||
                            "Sem categoria"
                        }

                        •

                        ${formatarData(
                            transacao.data
                        )}

                    </span>

                </div>


                <strong
                    class="transaction-value ${classe}"
                >

                    ${sinal}
                    ${formatarMoeda(
                        transacao.valor
                    )}

                </strong>


                <button
                    type="button"
                    class="delete-full-transaction"
                    data-id="${transacao.id}"
                    title="Remover transação"
                    aria-label="Remover transação"
                >

                    <i
                        class="fa-solid fa-trash"
                    ></i>

                </button>

            `;


            lista.appendChild(
                item
            );

        }
    );
}


// ============================================================
// MODAL DE MENSAGEM
// ============================================================

function mostrarMensagem(
    titulo,
    texto,
    tipo = "success"
) {

    const modal =
        document.getElementById(
            "mensagemModal"
        );


    const tituloEl =
        document.getElementById(
            "mensagemTitulo"
        );


    const textoEl =
        document.getElementById(
            "mensagemTexto"
        );


    const icon =
        document.getElementById(
            "mensagemIcon"
        );


    const fechar =
        document.getElementById(
            "fecharMensagem"
        );


    if (
        !modal ||
        !tituloEl ||
        !textoEl ||
        !icon ||
        !fechar
    ) {

        console.error(
            "Modal de mensagem não encontrado."
        );

        return;
    }


    tituloEl.textContent =
        titulo;


    textoEl.textContent =
        texto;


    icon.className =
        `message-icon ${
            tipo === "error"
                ? "error"
                : "success"
        }`;


    icon.innerHTML =
        tipo === "error"

            ? '<i class="fa-solid fa-xmark"></i>'

            : '<i class="fa-solid fa-check"></i>';

    // Modal de resultado: nunca reutilizar o texto "Remover"
    // da confirmação de exclusão.
    fechar.textContent = "Entendi";

    const cancelar = document.getElementById("cancelarMensagem");
    if (cancelar) {
        cancelar.style.display = "none";
    }


    modal.classList.add(
        "active"
    );


    fechar.onclick = () => {

        modal.classList.remove(
            "active"
        );

    };
}


// ============================================================
// CONFIRMAÇÃO DE EXCLUSÃO
// ============================================================

function mostrarConfirmacao(
    callback
) {

    const modal =
        document.getElementById(
            "mensagemModal"
        );


    const tituloEl =
        document.getElementById(
            "mensagemTitulo"
        );


    const textoEl =
        document.getElementById(
            "mensagemTexto"
        );


    const icon =
        document.getElementById(
            "mensagemIcon"
        );


    const fechar =
        document.getElementById(
            "fecharMensagem"
        );


    if (
        !modal ||
        !tituloEl ||
        !textoEl ||
        !icon ||
        !fechar
    ) {

        return;
    }


    tituloEl.textContent =
        "Remover transação?";


    textoEl.textContent =
        "Essa movimentação será excluída permanentemente.";


    icon.className =
        "message-icon warning";


    icon.innerHTML =
        '<i class="fa-solid fa-trash"></i>';


    fechar.textContent =
        "Remover";


    modal.classList.add(
        "active"
    );


    const cancelar =
        document.getElementById(
            "cancelarMensagem"
        );


    if (cancelar) {

        cancelar.style.display =
            "block";

        cancelar.textContent =
            "Cancelar";


        cancelar.onclick =
            () => {

                modal.classList.remove(
                    "active"
                );

                cancelar.style.display =
                    "none";

            };

    }


    fechar.onclick =
        async () => {

            modal.classList.remove(
                "active"
            );


            if (cancelar) {

                cancelar.style.display =
                    "none";

            }


            await callback();

        };

}


// ============================================================
// EXCLUIR TRANSAÇÃO
// ============================================================

async function excluirTransacao(
    id
) {

    const user =
        await obterUsuario();


    if (!user) {
        return;
    }


    const {
        error
    } = await db
        .from("transacoes")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);


    if (error) {

        console.error(
            "Erro ao excluir:",
            error
        );


        mostrarMensagem(
            "Não foi possível remover",
            error.message,
            "error"
        );

        return;
    }


    await carregarTransacoes();


    mostrarMensagem(
        "Transação removida!",
        "A movimentação foi excluída com sucesso.",
        "success"
    );
}


// ============================================================
// EXCLUIR TODAS AS TRANSAÇÕES
// ============================================================

async function excluirTodasTransacoes() {

    const user =
        await obterUsuario();

    if (!user) {
        return;
    }

    const {
        error
    } = await db
        .from("transacoes")
        .delete()
        .eq("user_id", user.id);

    if (error) {
        console.error(
            "Erro ao excluir todas as transações:",
            error
        );

        mostrarMensagem(
            "Não foi possível excluir",
            error.message,
            "error"
        );

        return;
    }

    await carregarTransacoes();

    mostrarMensagem(
        "Transações excluídas!",
        "Todas as suas transações foram excluídas com sucesso.",
        "success"
    );
}

function mostrarConfirmacaoTodasTransacoes() {

    const modal =
        document.getElementById(
            "mensagemModal"
        );

    const tituloEl =
        document.getElementById(
            "mensagemTitulo"
        );

    const textoEl =
        document.getElementById(
            "mensagemTexto"
        );

    const icon =
        document.getElementById(
            "mensagemIcon"
        );

    const confirmar =
        document.getElementById(
            "fecharMensagem"
        );

    const cancelar =
        document.getElementById(
            "cancelarMensagem"
        );

    if (!modal || !tituloEl || !textoEl || !icon || !confirmar) {
        return;
    }

    tituloEl.textContent =
        "Excluir todas as transações?";

    textoEl.textContent =
        "Todas as movimentações da sua conta serão excluídas permanentemente. Essa ação não pode ser desfeita.";

    icon.className =
        "message-icon warning";

    icon.innerHTML =
        '<i class="fa-solid fa-trash-can"></i>';

    confirmar.textContent =
        "Excluir todas";

    modal.classList.add(
        "active"
    );

    if (cancelar) {
        cancelar.style.display =
            "block";

        cancelar.textContent =
            "Cancelar";

        cancelar.onclick = () => {
            modal.classList.remove(
                "active"
            );
            cancelar.style.display =
                "none";
        };
    }

    confirmar.onclick = async () => {
        modal.classList.remove(
            "active"
        );

        if (cancelar) {
            cancelar.style.display =
                "none";
        }

        await excluirTodasTransacoes();
    };
}


// ============================================================
// BOTÕES DE EXCLUSÃO
// ============================================================

document.addEventListener(
    "click",
    (event) => {

        if (event.target.closest("#btnExcluirTodasTransacoes")) {
            const total = document.querySelectorAll(".delete-full-transaction").length;

            if (!total) {
                mostrarMensagem(
                    "Nenhuma transação",
                    "Não há transações para excluir.",
                    "success"
                );
                return;
            }

            mostrarConfirmacaoTodasTransacoes();
            return;
        }

        const botao =
            event.target.closest(
                ".delete-full-transaction"
            );


        if (!botao) {
            return;
        }


        const id =
            botao.dataset.id;


        if (!id) {
            return;
        }


        mostrarConfirmacao(
            async () => {

                await excluirTransacao(
                    id
                );

            }
        );

    }
);


// ============================================================
// LOGOUT
// ============================================================

const btnLogout =
    document.getElementById(
        "btnLogout"
    );


if (btnLogout) {

    btnLogout.addEventListener(
        "click",
        async () => {

            const {
                error
            } = await db.auth.signOut({
                scope: "local"
            });


            if (error) {

                console.error(
                    "Erro ao sair:",
                    error
                );

                mostrarMensagem(
                    "Não foi possível sair",
                    error.message,
                    "error"
                );

                return;
            }


            window.location.href =
                "index.html";

        }
    );

}


// ============================================================
// INICIALIZAÇÃO
// ============================================================

async function iniciarTransacoes() {

    const user =
        await obterUsuario();


    if (!user) {
        return;
    }


    // PRIMEIRO carrega o usuário
    await carregarUsuario();


    // DEPOIS carrega as transações
    await carregarTransacoes();

}


iniciarTransacoes();