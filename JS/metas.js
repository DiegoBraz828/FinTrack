/* =========================================================
   FINTRACK - METAS
========================================================= */

const STORAGE_KEY = "fintrackMetas";

let metas = JSON.parse(
    localStorage.getItem(STORAGE_KEY) || "[]"
);

let metaEditando = null;
let metaExcluindo = null;


/* =========================================================
   ELEMENTOS
========================================================= */

const $ = (id) => document.getElementById(id);


/* =========================================================
   FORMATAÇÃO
========================================================= */

function moeda(valor) {

    return Number(valor || 0).toLocaleString(
        "pt-BR",
        {
            style: "currency",
            currency: "BRL"
        }
    );

}


/* =========================================================
   ESCAPAR HTML
========================================================= */

function escapeHtml(texto) {

    return String(texto).replace(
        /[&<>"']/g,
        (char) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]
    );

}


/* =========================================================
   SALVAR
========================================================= */

function salvarMetas() {

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(metas)
    );

}


/* =========================================================
   RENDERIZAR METAS
========================================================= */

function renderizarMetas() {

    const lista = $("listaMetas");
    const vazio = $("metasVazio");

    if (!lista || !vazio) return;

    lista.innerHTML = "";

    if (metas.length === 0) {

        lista.style.display = "none";
        vazio.style.display = "block";

        return;

    }

    lista.style.display = "grid";
    vazio.style.display = "none";


    metas.forEach((meta, index) => {

        const valor = Number(meta.valor) || 0;
        const atual = Number(meta.atual) || 0;

        let porcentagem = 0;

        if (valor > 0) {

            porcentagem =
                (atual / valor) * 100;

        }

        porcentagem = Math.min(
            100,
            Math.max(0, porcentagem)
        );


        const concluida =
            porcentagem >= 100;


        const card =
            document.createElement("article");


        card.className =
            `goal-card ${concluida ? "completed" : ""}`;


        card.innerHTML = `

            <div class="goal-head">

                <div class="goal-title-area">

                    <div class="goal-name">
                        ${escapeHtml(meta.nome)}
                    </div>

                    <span class="goal-status">
                        ${
                            concluida
                                ? "Meta concluída"
                                : "Em andamento"
                        }
                    </span>

                </div>


                <div class="goal-actions">

                    <button
                        type="button"
                        class="goal-action goal-edit"
                        data-action="edit"
                        data-index="${index}"
                        title="Editar meta"
                        aria-label="Editar meta"
                    >
                        <i class="fa-solid fa-pen"></i>
                    </button>


                    <button
                        type="button"
                        class="goal-action goal-delete"
                        data-action="delete"
                        data-index="${index}"
                        title="Excluir meta"
                        aria-label="Excluir meta"
                    >
                        <i class="fa-solid fa-trash"></i>
                    </button>

                </div>

            </div>


            <div class="goal-values">

                <span class="goal-current">
                    ${moeda(atual)}
                </span>

                <span class="goal-target">
                    de
                    <strong>
                        ${moeda(valor)}
                    </strong>
                </span>

            </div>


            <div class="progress">

                <span
                    style="width: ${porcentagem}%"
                ></span>

            </div>


            <div class="goal-percent">

                <span>
                    ${
                        concluida
                            ? "Objetivo alcançado!"
                            : "Progresso"
                    }
                </span>

                <strong>
                    ${porcentagem.toFixed(0)}%
                </strong>

            </div>

        `;


        lista.appendChild(card);

    });


    adicionarEventosCards();

}


/* =========================================================
   EVENTOS DOS CARDS
========================================================= */

function adicionarEventosCards() {

    document
        .querySelectorAll("[data-action='edit']")
        .forEach((botao) => {

            botao.addEventListener(
                "click",
                () => {

                    const index =
                        Number(botao.dataset.index);

                    abrirEdicao(index);

                }
            );

        });


    document
        .querySelectorAll("[data-action='delete']")
        .forEach((botao) => {

            botao.addEventListener(
                "click",
                () => {

                    const index =
                        Number(botao.dataset.index);

                    abrirConfirmacaoExclusao(index);

                }
            );

        });

}


/* =========================================================
   ABRIR MODAL NOVA META
========================================================= */

function abrirNovaMeta() {

    metaEditando = null;

    $("tituloModalMeta").textContent =
        "Criar nova meta";

    $("descricaoModalMeta").textContent =
        "Escolha um objetivo e defina quanto você quer alcançar.";

    $("salvarMeta").innerHTML =
        '<i class="fa-solid fa-check"></i> Salvar meta';

    $("formMeta").reset();

    $("metaAtual").value = "0";

    limparErro();

    document
        .querySelectorAll(".goal-suggestion")
        .forEach((botao) => {

            botao.classList.remove("selected");

        });


    $("metaModal").classList.add("active");

    $("metaModal").setAttribute(
        "aria-hidden",
        "false"
    );

    setTimeout(() => {

        $("metaNome").focus();

    }, 100);

}


/* =========================================================
   EDITAR META
========================================================= */

function abrirEdicao(index) {

    const meta = metas[index];

    if (!meta) return;

    metaEditando = index;


    $("tituloModalMeta").textContent =
        "Editar meta";

    $("descricaoModalMeta").textContent =
        "Altere o objetivo ou atualize os valores da sua meta.";

    $("salvarMeta").innerHTML =
        '<i class="fa-solid fa-floppy-disk"></i> Salvar alterações';


    $("metaNome").value =
        meta.nome || "";

    $("metaValor").value =
        meta.valor || "";

    $("metaAtual").value =
        meta.atual || 0;


    limparErro();


    document
        .querySelectorAll(".goal-suggestion")
        .forEach((botao) => {

            const objetivo =
                botao.dataset.objective;

            botao.classList.toggle(
                "selected",
                objetivo === meta.nome
            );

        });


    $("metaModal").classList.add("active");

    $("metaModal").setAttribute(
        "aria-hidden",
        "false"
    );


    setTimeout(() => {

        $("metaNome").focus();

    }, 100);

}


/* =========================================================
   FECHAR MODAL META
========================================================= */

function fecharModalMeta() {

    $("metaModal").classList.remove("active");

    $("metaModal").setAttribute(
        "aria-hidden",
        "true"
    );

    metaEditando = null;

    $("formMeta").reset();

    $("metaAtual").value = "0";

    limparErro();

}


/* =========================================================
   SUGESTÕES
========================================================= */

function configurarSugestoes() {

    document
        .querySelectorAll(".goal-suggestion")
        .forEach((botao) => {

            botao.addEventListener(
                "click",
                () => {

                    const objetivo =
                        botao.dataset.objective;

                    $("metaNome").value =
                        objetivo;


                    document
                        .querySelectorAll(".goal-suggestion")
                        .forEach((item) => {

                            item.classList.remove(
                                "selected"
                            );

                        });


                    botao.classList.add(
                        "selected"
                    );


                    $("metaNome").focus();

                }
            );

        });

}


/* =========================================================
   ERROS
========================================================= */

function mostrarErro(mensagem) {

    const erro = $("metaErro");

    erro.textContent = mensagem;

    erro.classList.add("show");

}


function limparErro() {

    const erro = $("metaErro");

    if (!erro) return;

    erro.textContent = "";

    erro.classList.remove("show");

}


/* =========================================================
   SALVAR META
========================================================= */

function salvarMeta(event) {

    event.preventDefault();

    limparErro();


    const nome =
        $("metaNome").value.trim();

    const valor =
        Number($("metaValor").value);

    const atual =
        Number($("metaAtual").value) || 0;


    /* ---------------------------------------------
       VALIDAÇÕES
    --------------------------------------------- */

    if (!nome) {

        mostrarErro(
            "Digite um nome para sua meta."
        );

        $("metaNome").focus();

        return;

    }


    if (!Number.isFinite(valor) || valor <= 0) {

        mostrarErro(
            "Informe um valor de objetivo maior que zero."
        );

        $("metaValor").focus();

        return;

    }


    if (!Number.isFinite(atual) || atual < 0) {

        mostrarErro(
            "O valor já guardado não pode ser negativo."
        );

        $("metaAtual").focus();

        return;

    }


    if (atual > valor) {

        mostrarErro(
            "O valor já guardado não pode ser maior que o valor da meta."
        );

        $("metaAtual").focus();

        return;

    }


    /* ---------------------------------------------
       OBJETO
    --------------------------------------------- */

    const novaMeta = {

        nome: nome,

        valor: Number(
            valor.toFixed(2)
        ),

        atual: Number(
            atual.toFixed(2)
        )

    };


    /* ---------------------------------------------
       EDITAR
    --------------------------------------------- */

    if (metaEditando !== null) {

        metas[metaEditando] =
            novaMeta;

    }

    /* ---------------------------------------------
       NOVA
    --------------------------------------------- */

    else {

        metas.push(
            novaMeta
        );

    }


    salvarMetas();

    renderizarMetas();

    fecharModalMeta();

}


/* =========================================================
   ABRIR CONFIRMAÇÃO DE EXCLUSÃO
========================================================= */

function abrirConfirmacaoExclusao(index) {

    const meta = metas[index];

    if (!meta) return;

    metaExcluindo = index;


    $("nomeMetaExcluir").textContent =
        `"${meta.nome}"`;


    $("excluirModal").classList.add(
        "active"
    );

    $("excluirModal").setAttribute(
        "aria-hidden",
        "false"
    );

}


/* =========================================================
   FECHAR CONFIRMAÇÃO
========================================================= */

function fecharConfirmacaoExclusao() {

    $("excluirModal").classList.remove(
        "active"
    );

    $("excluirModal").setAttribute(
        "aria-hidden",
        "true"
    );

    metaExcluindo = null;

}


/* =========================================================
   EXCLUIR META
========================================================= */

function excluirMeta() {

    if (metaExcluindo === null) {
        return;
    }


    metas.splice(
        metaExcluindo,
        1
    );


    salvarMetas();

    renderizarMetas();

    fecharConfirmacaoExclusao();

}


/* =========================================================
   USUÁRIO
========================================================= */

async function carregarUsuarioTopo() {

    try {

        const {
            data,
            error
        } = await db.auth.getUser();


        if (error || !data.user) {

            location.href =
                "index.html";

            return;

        }


        const usuario =
            data.user;

        const metadata =
            usuario.user_metadata || {};


        const nome =
            metadata.full_name ||
            metadata.name ||
            usuario.email?.split("@")[0] ||
            "Usuário";


        const foto =
            metadata.avatar_url ||
            metadata.picture ||
            "./imagem/user-default.svg";


        $("nomeTopo").textContent =
            nome;

        $("emailUsuario").textContent =
            usuario.email || "";


        const imagem =
            $("fotoUsuario");


        if (imagem) {

            imagem.src =
                foto;

            imagem.onerror = () => {

                imagem.src =
                    "./imagem/user-default.svg";

            };

        }

    }

    catch (erro) {

        console.error(
            "Erro ao carregar usuário:",
            erro
        );

    }

}


/* =========================================================
   MENU
========================================================= */

function atualizarIconeMenu(aberto) {

    const toggle =
        $("menuToggle");

    if (!toggle) return;


    toggle.setAttribute(
        "aria-expanded",
        String(aberto)
    );


    toggle.setAttribute(
        "aria-label",
        aberto
            ? "Fechar menu"
            : "Abrir menu"
    );


    const icon =
        toggle.querySelector("i");


    if (icon) {

        icon.className =
            aberto
                ? "fa-solid fa-xmark"
                : "fa-solid fa-bars";

    }

}


/* =========================================================
   INICIALIZAÇÃO
========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    () => {

        renderizarMetas();

        configurarSugestoes();

        carregarUsuarioTopo();


        /* -----------------------------------------
           NOVA META
        ----------------------------------------- */

        $("novaMeta").addEventListener(
            "click",
            abrirNovaMeta
        );


        $("novaMetaVazia").addEventListener(
            "click",
            abrirNovaMeta
        );


        /* -----------------------------------------
           MODAL META
        ----------------------------------------- */

        $("fecharMeta").addEventListener(
            "click",
            fecharModalMeta
        );


        $("cancelarMeta").addEventListener(
            "click",
            fecharModalMeta
        );


        $("formMeta").addEventListener(
            "submit",
            salvarMeta
        );


        $("metaModal").addEventListener(
            "click",
            (event) => {

                if (
                    event.target ===
                    $("metaModal")
                ) {

                    fecharModalMeta();

                }

            }
        );


        /* -----------------------------------------
           MODAL EXCLUSÃO
        ----------------------------------------- */

        $("cancelarExclusao").addEventListener(
            "click",
            fecharConfirmacaoExclusao
        );


        $("confirmarExclusao").addEventListener(
            "click",
            excluirMeta
        );


        $("excluirModal").addEventListener(
            "click",
            (event) => {

                if (
                    event.target ===
                    $("excluirModal")
                ) {

                    fecharConfirmacaoExclusao();

                }

            }
        );


        /* -----------------------------------------
           ESC
        ----------------------------------------- */

        document.addEventListener(
            "keydown",
            (event) => {

                if (event.key !== "Escape") {
                    return;
                }


                if (
                    $("excluirModal")
                        .classList
                        .contains("active")
                ) {

                    fecharConfirmacaoExclusao();

                    return;

                }


                if (
                    $("metaModal")
                        .classList
                        .contains("active")
                ) {

                    fecharModalMeta();

                }

            }
        );


        /* -----------------------------------------
           MENU SIDEBAR
        ----------------------------------------- */

        const toggle =
            $("menuToggle");

        const sidebar =
            $("sidebar");


        if (toggle && sidebar) {

            const fechado =
                localStorage.getItem(
                    "fintrackMenu"
                ) === "fechado";


            sidebar.classList.toggle(
                "collapsed",
                fechado
            );


            atualizarIconeMenu(
                !fechado
            );


            toggle.addEventListener(
                "click",
                () => {

                    const colapsado =
                        sidebar.classList.toggle(
                            "collapsed"
                        );


                    localStorage.setItem(
                        "fintrackMenu",
                        colapsado
                            ? "fechado"
                            : "aberto"
                    );


                    atualizarIconeMenu(
                        !colapsado
                    );

                }
            );

        }


        /* -----------------------------------------
           LOGOUT
        ----------------------------------------- */

        const logout =
            $("btnLogout");


        if (logout) {

            logout.addEventListener(
                "click",
                async () => {

                    await db.auth.signOut();

                    location.href =
                        "index.html";

                }
            );

        }

    }
);