/* =========================================================
   FINTRACK — ORÇAMENTO
   ========================================================= */


/* =========================================================
   VARIÁVEIS
   ========================================================= */

let usuarioAtual = null;

let dataAtual = new Date();

let orcamentos = [];

let transacoes = [];


/* =========================================================
   ELEMENTOS
   ========================================================= */

const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");

const btnNovoOrcamento = document.getElementById("btnNovoOrcamento");
const btnNovoOrcamentoEmpty = document.getElementById("btnNovoOrcamentoEmpty");

const modalOrcamento = document.getElementById("modalOrcamento");
const fecharModalOrcamento = document.getElementById("fecharModalOrcamento");
const cancelarModalOrcamento = document.getElementById("cancelarModalOrcamento");

const formOrcamento = document.getElementById("formOrcamento");

const categoriaInput = document.getElementById("categoria");
const limiteInput = document.getElementById("limite");

const listaOrcamentos = document.getElementById("listaOrcamentos");
const emptyState = document.getElementById("emptyState");

const mesAtualElemento = document.getElementById("mesAtual");
const mesAnterior = document.getElementById("mesAnterior");
const mesProximo = document.getElementById("mesProximo");

const orcamentoTotalElemento = document.getElementById("orcamentoTotal");
const gastoTotalElemento = document.getElementById("gastoTotal");
const disponivelTotalElemento = document.getElementById("disponivelTotal");
const percentualTotalElemento = document.getElementById("percentualTotal");

const mensagemModal = document.getElementById("mensagemModal");
const mensagemIcon = document.getElementById("mensagemIcon");
const mensagemTitulo = document.getElementById("mensagemTitulo");
const mensagemTexto = document.getElementById("mensagemTexto");
const fecharMensagem = document.getElementById("fecharMensagem");

const confirmacaoModal = document.getElementById("confirmacaoModal");
const confirmacaoTitulo = document.getElementById("confirmacaoTitulo");
const confirmacaoTexto = document.getElementById("confirmacaoTexto");
const cancelarConfirmacao = document.getElementById("cancelarConfirmacao");
const confirmarAcao = document.getElementById("confirmarAcao");


/* =========================================================
   NOMES DOS MESES
   ========================================================= */

const nomesMeses = [
    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro"
];


/* =========================================================
   FORMATAÇÃO DE MOEDA
   ========================================================= */

function formatarMoeda(valor) {

    return Number(valor || 0).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

}


/* =========================================================
   ESCAPE HTML
   ========================================================= */

function escaparHTML(texto) {

    if (texto === null || texto === undefined) {
        return "";
    }

    return String(texto)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

}


/* =========================================================
   DATA / MÊS
   ========================================================= */

function obterMes() {

    return dataAtual.getMonth() + 1;

}


function obterAno() {

    return dataAtual.getFullYear();

}


/* =========================================================
   ATUALIZAR TEXTO DO MÊS
   ========================================================= */

function atualizarMes() {

    const mes = obterMes();
    const ano = obterAno();

    if (mesAtualElemento) {

        mesAtualElemento.textContent =
            `${nomesMeses[mes - 1]} de ${ano}`;

    }

}


/* =========================================================
   ABRIR SIDEBAR
   ========================================================= */

function abrirSidebar() {

    if (!sidebar) return;

    if (window.innerWidth <= 850) {

        sidebar.classList.add("open");

    } else {

        sidebar.classList.remove("collapsed");

    }

    atualizarIconeMenu();

}


/* =========================================================
   FECHAR SIDEBAR
   ========================================================= */

function fecharSidebar() {

    if (!sidebar) return;

    if (window.innerWidth <= 850) {

        sidebar.classList.remove("open");

    } else {

        sidebar.classList.add("collapsed");

    }

    atualizarIconeMenu();

}


/* =========================================================
   ALTERNAR SIDEBAR
   ========================================================= */

function alternarSidebar() {

    if (!sidebar) return;

    if (window.innerWidth <= 850) {

        sidebar.classList.toggle("open");

    } else {

        sidebar.classList.toggle("collapsed");

    }

    atualizarIconeMenu();

}


/* =========================================================
   ÍCONE DO MENU
   ========================================================= */

function atualizarIconeMenu() {

    if (!menuToggle) return;

    const icone = menuToggle.querySelector("i");

    if (!icone) return;


    const sidebarAbertaMobile =
        sidebar.classList.contains("open");

    const sidebarAbertaDesktop =
        !sidebar.classList.contains("collapsed");


    if (window.innerWidth <= 850) {

        if (sidebarAbertaMobile) {

            icone.className = "fa-solid fa-xmark";

            menuToggle.setAttribute(
                "aria-label",
                "Fechar menu"
            );

            menuToggle.setAttribute(
                "aria-expanded",
                "true"
            );

        } else {

            icone.className = "fa-solid fa-bars";

            menuToggle.setAttribute(
                "aria-label",
                "Abrir menu"
            );

            menuToggle.setAttribute(
                "aria-expanded",
                "false"
            );

        }

    } else {

        if (sidebarAbertaDesktop) {

            icone.className = "fa-solid fa-xmark";

            menuToggle.setAttribute(
                "aria-label",
                "Recolher menu"
            );

            menuToggle.setAttribute(
                "aria-expanded",
                "true"
            );

        } else {

            icone.className = "fa-solid fa-bars";

            menuToggle.setAttribute(
                "aria-label",
                "Abrir menu"
            );

            menuToggle.setAttribute(
                "aria-expanded",
                "false"
            );

        }

    }

}


/* =========================================================
   RESPONSIVIDADE DA SIDEBAR
   ========================================================= */

function ajustarSidebarTela() {

    if (!sidebar) return;

    if (window.innerWidth <= 850) {

        sidebar.classList.remove("collapsed");

    }

    atualizarIconeMenu();

}


/* =========================================================
   ABRIR MODAL DE ORÇAMENTO
   ========================================================= */

function abrirModalOrcamento() {

    if (!modalOrcamento) return;

    modalOrcamento.classList.add("active");

    document.body.style.overflow = "hidden";


    if (categoriaInput) {

        categoriaInput.focus();

    }

}


/* =========================================================
   FECHAR MODAL DE ORÇAMENTO
   ========================================================= */

function fecharModal() {

    if (!modalOrcamento) return;

    modalOrcamento.classList.remove("active");

    document.body.style.overflow = "";

}


/* =========================================================
   LIMPAR FORMULÁRIO
   ========================================================= */

function limparFormulario() {

    if (formOrcamento) {

        formOrcamento.reset();

    }

}


/* =========================================================
   USUÁRIO LOGADO
   ========================================================= */

async function obterUsuario() {

    try {

        const {
            data,
            error
        } = await db.auth.getUser();


        if (error) {

            console.error(
                "Erro ao obter usuário:",
                error
            );

            return null;

        }


        return data?.user || null;

    } catch (erro) {

        console.error(
            "Erro ao verificar usuário:",
            erro
        );

        return null;

    }

}


/* =========================================================
   CARREGAR DADOS DO USUÁRIO
   ========================================================= */

async function carregarUsuario() {

    usuarioAtual = await obterUsuario();


    if (!usuarioAtual) {

        console.warn(
            "Nenhum usuário autenticado."
        );

        return false;

    }


    const metadata =
        usuarioAtual.user_metadata || {};


    const nome =
        metadata.nome ||
        metadata.name ||
        metadata.full_name ||
        usuarioAtual.email?.split("@")[0] ||
        "Usuário";


    const foto =
        metadata.avatar_url ||
        metadata.picture ||
        "./imagem/user-default.svg";


    const nomeTopo =
        document.getElementById("nomeTopo");

    const emailUsuario =
        document.getElementById("emailUsuario");

    const fotoUsuario =
        document.getElementById("fotoUsuario");


    if (nomeTopo) {

        nomeTopo.textContent = nome;

    }


    if (emailUsuario) {

        emailUsuario.textContent =
            usuarioAtual.email || "";

    }


    if (fotoUsuario) {

        fotoUsuario.src = foto;

    }


    return true;

}


/* =========================================================
   BUSCAR ORÇAMENTOS
   ========================================================= */

async function buscarOrcamentos() {

    if (!usuarioAtual) return [];


    const mes = obterMes();
    const ano = obterAno();


    const {
        data,
        error
    } = await db
        .from("orcamentos")
        .select("*")
        .eq("user_id", usuarioAtual.id)
        .eq("mes", mes)
        .eq("ano", ano)
        .order("categoria", {
            ascending: true
        });


    if (error) {

        console.error(
            "Erro ao buscar orçamentos:",
            error
        );

        throw error;

    }


    return data || [];

}


/* =========================================================
   BUSCAR TRANSAÇÕES DO MÊS
   ========================================================= */

async function buscarTransacoes() {

    if (!usuarioAtual) return [];


    const mes = obterMes();
    const ano = obterAno();


    const primeiroDia =
        `${ano}-${String(mes).padStart(2, "0")}-01`;


    const proximoMes =
        mes === 12
            ? 1
            : mes + 1;


    const proximoAno =
        mes === 12
            ? ano + 1
            : ano;


    const primeiroDiaProximoMes =
        `${proximoAno}-${String(proximoMes).padStart(2, "0")}-01`;


    const {
        data,
        error
    } = await db
        .from("transacoes")
        .select("*")
        .eq("user_id", usuarioAtual.id)
        .gte("data", primeiroDia)
        .lt("data", primeiroDiaProximoMes);


    if (error) {

        console.error(
            "Erro ao buscar transações:",
            error
        );

        throw error;

    }


    return data || [];

}


/* =========================================================
   CALCULAR GASTO DE UMA CATEGORIA
   ========================================================= */

function calcularGastoCategoria(categoria) {

    return transacoes
        .filter(transacao => {

            return (
                transacao.tipo === "despesa" &&
                normalizarCategoria(transacao.categoria) === categoria
            );

        })
        .reduce((total, transacao) => {

            return total + Number(
                transacao.valor || 0
            );

        }, 0);

}


/* =========================================================
   ATUALIZAR RESUMO
   ========================================================= */

function atualizarResumo() {

    const totalOrcamento =
        orcamentos.reduce(
            (total, orcamento) => {

                return total +
                    Number(
                        orcamento.limite || 0
                    );

            },
            0
        );


    const totalGasto =
        orcamentos.reduce(
            (total, orcamento) => {

                return total +
                    calcularGastoCategoria(
                        orcamento.categoria
                    );

            },
            0
        );


    const disponivel =
        totalOrcamento - totalGasto;


    let percentual = 0;


    if (totalOrcamento > 0) {

        percentual =
            (totalGasto / totalOrcamento) * 100;

    }


    if (orcamentoTotalElemento) {

        orcamentoTotalElemento.textContent =
            formatarMoeda(totalOrcamento);

    }


    if (gastoTotalElemento) {

        gastoTotalElemento.textContent =
            formatarMoeda(totalGasto);

    }


    if (disponivelTotalElemento) {

        disponivelTotalElemento.textContent =
            formatarMoeda(disponivel);

    }


    if (percentualTotalElemento) {

        percentualTotalElemento.textContent =
            `${Math.round(percentual)}%`;

    }

}


/* =========================================================
   ÍCONE POR CATEGORIA
   ========================================================= */

function obterIconeCategoria(categoria) {

    const icones = {

        "Alimentação":
            "fa-utensils",

        "Moradia":
            "fa-house",

        "Transporte":
            "fa-car",

        "Lazer":
            "fa-gamepad",

        "Saúde":
            "fa-heart-pulse",

        "Educação":
            "fa-graduation-cap",

        "Compras":
            "fa-cart-shopping",

        "Assinaturas":
            "fa-repeat",

        "Contas":
            "fa-file-invoice-dollar",

        "Outros":
            "fa-wallet"

    };


    return icones[categoria] ||
        "fa-wallet";

}


/* =========================================================
   CLASSE DA BARRA
   ========================================================= */

function obterClasseProgresso(percentual) {

    if (percentual >= 100) {

        return "danger";

    }

    if (percentual >= 80) {

        return "warning";

    }

    return "";

}


/* =========================================================
   MOSTRAR ORÇAMENTOS
   ========================================================= */

function mostrarOrcamentos() {

    if (!listaOrcamentos) return;


    listaOrcamentos.innerHTML = "";


    if (orcamentos.length === 0) {

        listaOrcamentos.style.display = "none";

        if (emptyState) {

            emptyState.style.display = "flex";

        }

        return;

    }


    listaOrcamentos.style.display = "grid";


    if (emptyState) {

        emptyState.style.display = "none";

    }


    orcamentos.forEach(orcamento => {

        const limite =
            Number(orcamento.limite || 0);


        const gasto =
            calcularGastoCategoria(
                orcamento.categoria
            );


        const disponivel =
            limite - gasto;


        let percentual =
            limite > 0
                ? (gasto / limite) * 100
                : 0;


        const percentualBarra =
            Math.min(
                Math.max(percentual, 0),
                100
            );


        const classeProgresso =
            obterClasseProgresso(
                percentual
            );


        const icone =
            obterIconeCategoria(
                orcamento.categoria
            );


        const card =
            document.createElement("div");


        card.className =
            "budget-card";


        card.innerHTML = `

            <div class="budget-card-header">

                <div class="budget-card-info">

                    <div class="budget-card-icon">

                        <i class="fa-solid ${icone}"></i>

                    </div>

                    <div class="budget-card-title">

                        <strong>
                            ${escaparHTML(
                                orcamento.categoria
                            )}
                        </strong>

                        <span>
                            Orçamento mensal
                        </span>

                    </div>

                </div>

                <button
                    type="button"
                    class="delete-budget"
                    data-id="${orcamento.id}"
                    aria-label="Excluir orçamento"
                    title="Excluir orçamento"
                >
                    <i class="fa-solid fa-trash"></i>
                </button>

            </div>


            <div class="budget-card-values">

                <span>
                    Gasto
                </span>

                <strong>
                    ${formatarMoeda(gasto)}
                </strong>

            </div>


            <div class="budget-progress">

                <div
                    class="budget-progress-fill ${classeProgresso}"
                    style="width: ${percentualBarra}%"
                ></div>

            </div>


            <div class="budget-card-values">

                <span>
                    ${Math.round(percentual)}% utilizado
                </span>

                <strong>
                    Limite: ${formatarMoeda(limite)}
                </strong>

            </div>

        `;


        listaOrcamentos.appendChild(card);

    });

}


/* =========================================================
   CARREGAR ORÇAMENTOS
   ========================================================= */

async function carregarOrcamentos() {

    try {

        if (!usuarioAtual) {

            return;

        }


        listaOrcamentos.innerHTML = `

            <div class="budget-loading">

                <i class="fa-solid fa-spinner fa-spin"></i>

                Carregando orçamentos...

            </div>

        `;


        listaOrcamentos.style.display =
            "grid";


        if (emptyState) {

            emptyState.style.display =
                "none";

        }


        orcamentos =
            await buscarOrcamentos();


        transacoes =
            await buscarTransacoes();


        atualizarResumo();

        mostrarOrcamentos();


    } catch (erro) {

        console.error(
            "Erro ao carregar orçamento:",
            erro
        );


        listaOrcamentos.innerHTML = `

            <div class="budget-loading">

                <i class="fa-solid fa-triangle-exclamation"></i>

                Não foi possível carregar os orçamentos.

            </div>

        `;

    }

}


/* =========================================================
   SALVAR ORÇAMENTO
   ========================================================= */

async function salvarOrcamento(event) {

    event.preventDefault();


    if (!usuarioAtual) {

        mostrarMensagem(
            "Sessão não encontrada",
            "Não foi possível identificar o usuário conectado.",
            "warning"
        );

        return;

    }


    const categoria =
        normalizarCategoria(categoriaInput.value);


    const limite =
        Number(limiteInput.value);


    if (!categoria) {

        mostrarMensagem(
            "Categoria obrigatória",
            "Selecione uma categoria para continuar.",
            "warning"
        );

        return;

    }


    if (!limite || limite <= 0) {

        mostrarMensagem(
            "Valor inválido",
            "Informe um limite maior que zero.",
            "warning"
        );

        return;

    }


    const mes = obterMes();
    const ano = obterAno();


    /* -----------------------------------------------------
       Verificar se já existe orçamento para a categoria
       ----------------------------------------------------- */

    const existente =
        orcamentos.find(orcamento => {

            return (
                normalizarCategoria(orcamento.categoria) === categoria
            );

        });


    if (existente) {

        mostrarMensagem(
            "Orçamento já existe",
            `Você já possui um orçamento para ${categoria} neste mês.`,
            "warning"
        );

        return;

    }


    const botao =
        document.getElementById(
            "salvarOrcamento"
        );


    const textoOriginal =
        botao
            ? botao.innerHTML
            : "";


    if (botao) {

        botao.disabled = true;

        botao.innerHTML = `

            <i class="fa-solid fa-spinner fa-spin"></i>

            Salvando...

        `;

    }


    try {

        /*
         * IMPORTANTE:
         *
         * "mes" recebe somente o número do mês:
         * 1 = Janeiro
         * 8 = Agosto
         * 12 = Dezembro
         *
         * "ano" recebe somente:
         * 2026
         *
         * NÃO enviamos "2026-08-01" para mes.
         */

        const dados = {

            user_id:
                usuarioAtual.id,

            categoria:
                categoria,

            limite:
                limite,

            mes:
                mes,

            ano:
                ano

        };


        const {
            data,
            error
        } = await db
            .from("orcamentos")
            .insert(dados)
            .select()
            .single();


        if (error) {

            console.error(
                "Erro ao salvar orçamento:",
                error
            );

            throw error;

        }


        console.log(
            "Orçamento salvo:",
            data
        );


        fecharModal();

        limparFormulario();


        await carregarOrcamentos();


        mostrarMensagem(
            "Orçamento criado",
            `O orçamento de ${formatarMoeda(limite)} para ${categoria} foi criado com sucesso.`,
            "success"
        );


    } catch (erro) {

        console.error(
            "Erro completo ao salvar:",
            erro
        );


        mostrarMensagem(
            "Não foi possível salvar",
            erro.message ||
            "Ocorreu um erro ao salvar o orçamento.",
            "warning"
        );


    } finally {

        if (botao) {

            botao.disabled = false;

            botao.innerHTML =
                textoOriginal;

        }

    }

}


/* =========================================================
   EXCLUIR ORÇAMENTO
   ========================================================= */

let idOrcamentoParaExcluir = null;


function solicitarExclusao(id) {

    idOrcamentoParaExcluir = id;


    const orcamento =
        orcamentos.find(item => {

            return String(item.id) ===
                String(id);

        });


    if (!orcamento) return;


    if (confirmacaoTitulo) {

        confirmacaoTitulo.textContent =
            "Excluir orçamento";

    }


    if (confirmacaoTexto) {

        confirmacaoTexto.textContent =
            `Tem certeza que deseja excluir o orçamento de ${orcamento.categoria}?`;

    }


    if (confirmacaoModal) {

        confirmacaoModal.classList.add("active");

    }


    document.body.style.overflow = "hidden";

}


/* =========================================================
   CANCELAR CONFIRMAÇÃO
   ========================================================= */

function fecharConfirmacao() {

    if (confirmacaoModal) {

        confirmacaoModal.classList.remove("active");

    }

    idOrcamentoParaExcluir = null;

    document.body.style.overflow = "";

}


/* =========================================================
   CONFIRMAR EXCLUSÃO
   ========================================================= */

async function excluirOrcamento() {

    if (!idOrcamentoParaExcluir) {

        return;

    }


    const id =
        idOrcamentoParaExcluir;


    if (confirmarAcao) {

        confirmarAcao.disabled = true;

        confirmarAcao.innerHTML = `

            <i class="fa-solid fa-spinner fa-spin"></i>

            Excluindo...

        `;

    }


    try {

        const {
            error
        } = await db
            .from("orcamentos")
            .delete()
            .eq("id", id)
            .eq(
                "user_id",
                usuarioAtual.id
            );


        if (error) {

            throw error;

        }


        fecharConfirmacao();


        await carregarOrcamentos();


        mostrarMensagem(
            "Orçamento excluído",
            "O orçamento foi removido com sucesso.",
            "success"
        );


    } catch (erro) {

        console.error(
            "Erro ao excluir orçamento:",
            erro
        );


        mostrarMensagem(
            "Não foi possível excluir",
            erro.message ||
            "Ocorreu um erro ao excluir o orçamento.",
            "warning"
        );


    } finally {

        if (confirmarAcao) {

            confirmarAcao.disabled = false;

            confirmarAcao.innerHTML =
                "Excluir";

        }

    }

}


/* =========================================================
   MENSAGEM
   ========================================================= */

function mostrarMensagem(
    titulo,
    texto,
    tipo = "success"
) {

    if (!mensagemModal) return;


    if (mensagemTitulo) {

        mensagemTitulo.textContent =
            titulo;

    }


    if (mensagemTexto) {

        mensagemTexto.textContent =
            texto;

    }


    if (mensagemIcon) {

        if (tipo === "warning") {

            mensagemIcon.className =
                "message-icon warning";


            mensagemIcon.innerHTML = `

                <i class="fa-solid fa-triangle-exclamation"></i>

            `;

        } else {

            mensagemIcon.className =
                "message-icon";


            mensagemIcon.innerHTML = `

                <i class="fa-solid fa-check"></i>

            `;

        }

    }


    mensagemModal.classList.add(
        "active"
    );


    document.body.style.overflow =
        "hidden";

}


/* =========================================================
   FECHAR MENSAGEM
   ========================================================= */

function fecharMensagemModal() {

    if (!mensagemModal) return;

    mensagemModal.classList.remove(
        "active"
    );

    document.body.style.overflow = "";

}


/* =========================================================
   MUDAR MÊS — ANTERIOR
   ========================================================= */

async function irParaMesAnterior() {

    dataAtual.setMonth(
        dataAtual.getMonth() - 1
    );


    atualizarMes();

    await carregarOrcamentos();

}


/* =========================================================
   MUDAR MÊS — PRÓXIMO
   ========================================================= */

async function irParaMesProximo() {

    dataAtual.setMonth(
        dataAtual.getMonth() + 1
    );


    atualizarMes();

    await carregarOrcamentos();

}


/* =========================================================
   FECHAR MODAL CLICANDO FORA
   ========================================================= */

function fecharModalAoClicarFora(event) {

    if (
        event.target === modalOrcamento
    ) {

        fecharModal();

    }


    if (
        event.target === mensagemModal
    ) {

        fecharMensagemModal();

    }


    if (
        event.target === confirmacaoModal
    ) {

        fecharConfirmacao();

    }

}


/* =========================================================
   TECLA ESC
   ========================================================= */

function teclaEscape(event) {

    if (event.key !== "Escape") {

        return;

    }


    if (
        modalOrcamento &&
        modalOrcamento.classList.contains(
            "active"
        )
    ) {

        fecharModal();

        return;

    }


    if (
        mensagemModal &&
        mensagemModal.classList.contains(
            "active"
        )
    ) {

        fecharMensagemModal();

        return;

    }


    if (
        confirmacaoModal &&
        confirmacaoModal.classList.contains(
            "active"
        )
    ) {

        fecharConfirmacao();

        return;

    }


    if (
        window.innerWidth <= 850 &&
        sidebar &&
        sidebar.classList.contains("open")
    ) {

        fecharSidebar();

    }

}


/* =========================================================
   CLIQUE NOS ORÇAMENTOS
   ========================================================= */

if (listaOrcamentos) {

    listaOrcamentos.addEventListener(
        "click",
        event => {

            const botao =
                event.target.closest(
                    ".delete-budget"
                );


            if (!botao) {

                return;

            }


            const id =
                botao.dataset.id;


            solicitarExclusao(id);

        }
    );

}


/* =========================================================
   EVENTOS — MENU
   ========================================================= */

if (menuToggle) {

    menuToggle.addEventListener(
        "click",
        alternarSidebar
    );

}


/* =========================================================
   EVENTOS — MODAL
   ========================================================= */

if (btnNovoOrcamento) {

    btnNovoOrcamento.addEventListener(
        "click",
        abrirModalOrcamento
    );

}


if (btnNovoOrcamentoEmpty) {

    btnNovoOrcamentoEmpty.addEventListener(
        "click",
        abrirModalOrcamento
    );

}


if (fecharModalOrcamento) {

    fecharModalOrcamento.addEventListener(
        "click",
        fecharModal
    );

}


if (cancelarModalOrcamento) {

    cancelarModalOrcamento.addEventListener(
        "click",
        fecharModal
    );

}


/* =========================================================
   EVENTO — FORMULÁRIO
   ========================================================= */

if (formOrcamento) {

    formOrcamento.addEventListener(
        "submit",
        salvarOrcamento
    );

}


/* =========================================================
   EVENTOS — MÊS
   ========================================================= */

if (mesAnterior) {

    mesAnterior.addEventListener(
        "click",
        irParaMesAnterior
    );

}


if (mesProximo) {

    mesProximo.addEventListener(
        "click",
        irParaMesProximo
    );

}


/* =========================================================
   EVENTOS — MENSAGEM
   ========================================================= */

if (fecharMensagem) {

    fecharMensagem.addEventListener(
        "click",
        fecharMensagemModal
    );

}


/* =========================================================
   EVENTOS — CONFIRMAÇÃO
   ========================================================= */

if (cancelarConfirmacao) {

    cancelarConfirmacao.addEventListener(
        "click",
        fecharConfirmacao
    );

}


if (confirmarAcao) {

    confirmarAcao.addEventListener(
        "click",
        excluirOrcamento
    );

}


/* =========================================================
   EVENTO — CLIQUE FORA
   ========================================================= */

if (modalOrcamento) {

    modalOrcamento.addEventListener(
        "click",
        fecharModalAoClicarFora
    );

}


if (mensagemModal) {

    mensagemModal.addEventListener(
        "click",
        fecharModalAoClicarFora
    );

}


if (confirmacaoModal) {

    confirmacaoModal.addEventListener(
        "click",
        fecharModalAoClicarFora
    );

}


/* =========================================================
   EVENTO — ESC
   ========================================================= */

document.addEventListener(
    "keydown",
    teclaEscape
);


/* =========================================================
   EVENTO — REDIMENSIONAR
   ========================================================= */

window.addEventListener(
    "resize",
    ajustarSidebarTela
);


/* =========================================================
   INICIALIZAÇÃO
   ========================================================= */

async function iniciarOrcamento() {

    console.log(
        "FinTrack — Orçamento iniciando..."
    );


    atualizarMes();


    ajustarSidebarTela();


    const usuarioExiste =
        await carregarUsuario();


    if (!usuarioExiste) {

        console.warn(
            "Usuário não autenticado."
        );

        /*
         * Não redirecionamos automaticamente
         * para evitar o problema de sessão expirada
         * enquanto estamos configurando a página.
         */

        if (listaOrcamentos) {

            listaOrcamentos.innerHTML = `

                <div class="budget-loading">

                    <i class="fa-solid fa-user"></i>

                    Faça login para visualizar seus orçamentos.

                </div>

            `;

        }

        return;

    }


    await carregarOrcamentos();


    console.log(
        "FinTrack — Orçamento carregado."
    );

}


/* =========================================================
   INICIAR
   ========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    iniciarOrcamento
);

// Categorias unificadas entre Transações e Orçamentos.
document.addEventListener("DOMContentLoaded", () => {
    if (typeof categoriasParaSelect === "function") {
        categoriasParaSelect(document.getElementById("categoria"));
    }
});

/* =========================================================
   LOGOUT
   ========================================================= */

const btnLogout = document.getElementById("btnLogout");

if (btnLogout) {

    btnLogout.addEventListener("click", async () => {

        try {

            btnLogout.disabled = true;

            const { error } = await db.auth.signOut();

            if (error) {
                throw error;
            }

            window.location.href = "index.html";

        } catch (error) {

            console.error("Erro ao sair:", error);

            btnLogout.disabled = false;

            alert("Não foi possível sair da conta. Tente novamente.");

        }

    });

}