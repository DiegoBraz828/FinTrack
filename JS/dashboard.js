// ============================================================
// FINTRACK - DASHBOARD
// ============================================================

let graficoSaldo = null;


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
        localStorage.getItem(
            "fintrackMenu"
        );


    const mobile =
        window.innerWidth <= 850;


    // ========================================================
    // DESKTOP
    // ========================================================

    if (!mobile) {

        sidebar.classList.remove(
            "open"
        );


        if (estado === "fechado") {

            sidebar.classList.add(
                "collapsed"
            );

            atualizarIconeMenu(
                false
            );

        } else {

            sidebar.classList.remove(
                "collapsed"
            );

            atualizarIconeMenu(
                true
            );

        }

        return;
    }


    // ========================================================
    // MOBILE
    // ========================================================

    /*
       No celular também respeitamos
       a preferência salva.
    */

    if (estado === "aberto") {

        sidebar.classList.add(
            "open"
        );

        atualizarIconeMenu(
            true
        );

    } else {

        sidebar.classList.remove(
            "open"
        );

        atualizarIconeMenu(
            false
        );

    }
}


function alternarMenu() {

    if (!sidebar || !menuToggle) {
        return;
    }


    const mobile =
        window.innerWidth <= 850;


    // ========================================================
    // DESKTOP
    // ========================================================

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


        atualizarIconeMenu(
            !fechado
        );


        return;
    }


    // ========================================================
    // MOBILE
    // ========================================================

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


    atualizarIconeMenu(
        aberto
    );
}


if (
    menuToggle &&
    sidebar
) {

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
// UTILITÁRIOS
// ============================================================

function formatarMoeda(valor) {

    return Number(valor || 0).toLocaleString(
        "pt-BR",
        {
            style: "currency",
            currency: "BRL"
        }
    );
}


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


    return `${partes[2]}/${partes[1]}/${partes[0]}`;
}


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


    return user || null;
}


async function exigirUsuario() {

    const user =
        await obterUsuario();


    if (!user) {

        window.location.href =
            "cadastro.html";

        return null;
    }


    return user;
}


async function carregarUsuario() {

    const user =
        await exigirUsuario();


    if (!user) {
        return false;
    }


    const metadata =
        user.user_metadata || {};


    const nome =
        metadata.full_name ||
        metadata.name ||
        "Usuário";


    const email =
        user.email || "";


    const foto =
        metadata.avatar_url ||
        metadata.picture ||
        "./imagem/user-default.svg";


    const nomeUsuario =
        document.getElementById(
            "nomeUsuario"
        );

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


    if (nomeUsuario) {
        nomeUsuario.textContent =
            nome;
    }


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
// TRANSAÇÕES
// ============================================================

async function buscarTransacoes() {

    const user =
        await obterUsuario();


    if (!user) {
        return [];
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
            "Erro ao buscar transações:",
            error
        );

        return [];
    }


    return data || [];
}


// ============================================================
// RESUMO
// ============================================================

async function carregarResumo() {

    const transacoes =
        await buscarTransacoes();


    let receitas = 0;
    let despesas = 0;


    transacoes.forEach(
        (transacao) => {

            const valor =
                Number(
                    transacao.valor
                ) || 0;


            if (
                transacao.tipo ===
                "receita"
            ) {

                receitas +=
                    valor;

            }


            if (
                transacao.tipo ===
                "despesa"
            ) {

                despesas +=
                    valor;

            }

        }
    );


    const saldo =
        receitas -
        despesas;


    const saldoAtual =
        document.getElementById(
            "saldoAtual"
        );

    const totalReceitas =
        document.getElementById(
            "totalReceitas"
        );

    const totalDespesas =
        document.getElementById(
            "totalDespesas"
        );


    if (saldoAtual) {

        saldoAtual.textContent =
            formatarMoeda(
                saldo
            );

    }


    if (totalReceitas) {

        totalReceitas.textContent =
            formatarMoeda(
                receitas
            );

    }


    if (totalDespesas) {

        totalDespesas.textContent =
            formatarMoeda(
                despesas
            );

    }


    mostrarUltimasTransacoes(
        transacoes
    );
}


// ============================================================
// ÚLTIMAS TRANSAÇÕES
// ============================================================

function mostrarUltimasTransacoes(
    transacoes
) {

    const container =
        document.querySelector(
            ".transactions"
        );


    if (!container) {
        return;
    }


    container.innerHTML = "";


    const ultimas =
        transacoes.slice(
            0,
            5
        );


    if (!ultimas.length) {

        container.innerHTML = `

            <div class="transaction">

                <div class="transaction-info">

                    <strong>
                        Nenhuma transação
                    </strong>

                    <span>
                        Adicione sua primeira movimentação.
                    </span>

                </div>

            </div>

        `;

        return;
    }


    ultimas.forEach(
        (transacao) => {

            const receita =
                transacao.tipo ===
                "receita";


            const classe =
                receita
                    ? "income"
                    : "expense";


            const classeTexto =
                receita
                    ? "income-text"
                    : "expense-text";


            const icone =
                receita
                    ? "fa-money-bill"
                    : "fa-cart-shopping";


            const sinal =
                receita
                    ? "+"
                    : "-";


            const item =
                document.createElement(
                    "div"
                );


            item.className =
                "transaction";


            item.innerHTML = `

                <div
                    class="transaction-icon ${classe}"
                >

                    <i
                        class="fa-solid ${icone}"
                    ></i>

                </div>


                <div class="transaction-info">

                    <strong>
                        ${transacao.descricao}
                    </strong>

                    <span>
                        ${
                            transacao.categoria ||
                            "Sem categoria"
                        }

                        •
                        ${
                            formatarData(
                                transacao.data
                            )
                        }

                    </span>

                </div>


                <strong
                    class="transaction-value ${classeTexto}"
                >

                    ${sinal}
                    ${formatarMoeda(
                        transacao.valor
                    )}

                </strong>


                <button
                    type="button"
                    class="delete-transaction"
                    data-id="${transacao.id}"
                    title="Remover transação"
                >

                    <i
                        class="fa-solid fa-trash"
                    ></i>

                </button>

            `;


            container.appendChild(
                item
            );

        }
    );
}


// ============================================================
// DISTRIBUIÇÃO
// ============================================================

async function carregarDistribuicao() {

    const container =
        document.getElementById(
            "distribuicao"
        );


    if (!container) {
        return;
    }


    const transacoes =
        await buscarTransacoes();


    container.innerHTML = "";


    const despesas =
        transacoes.filter(
            (transacao) =>
                String(
                    transacao.tipo
                ).toLowerCase() ===
                "despesa"
        );


    if (!despesas.length) {

        container.innerHTML = `

            <div class="distribution-empty">

                <i
                    class="fa-solid fa-chart-pie"
                ></i>

                <strong>
                    Nenhuma despesa registrada
                </strong>

                <span>
                    Adicione uma despesa para
                    ver a distribuição.
                </span>

            </div>

        `;

        return;
    }


    const categorias = {};


    despesas.forEach(
        (transacao) => {

            const categoria =
                transacao.categoria?.trim() ||
                "Outros";


            const valor =
                Number(
                    transacao.valor
                ) || 0;


            categorias[categoria] =
                (
                    categorias[categoria] ||
                    0
                ) + valor;

        }
    );


    const totalDespesas =
        Object.values(
            categorias
        ).reduce(
            (total, valor) =>
                total + valor,
            0
        );


    if (!totalDespesas) {
        return;
    }


    Object.entries(categorias)
        .sort(
            (a, b) =>
                b[1] - a[1]
        )
        .slice(0, 5)
        .forEach(
            ([categoria, valor]) => {

                const percentual =
                    (
                        valor /
                        totalDespesas
                    ) * 100;


                const item =
                    document.createElement(
                        "div"
                    );


                item.className =
                    "distribution-item";


                item.innerHTML = `

                    <div
                        class="distribution-info"
                    >

                        <span>
                            ${categoria}
                        </span>

                        <strong>
                            ${percentual.toFixed(0)}%
                        </strong>

                    </div>


                    <div
                        class="distribution-bar"
                    >

                        <div
                            class="distribution-fill"
                            style="width:${percentual}%"
                        ></div>

                    </div>

                `;


                container.appendChild(
                    item
                );

            }
        );
}


// ============================================================
// MODAL NOVA TRANSAÇÃO
// ============================================================

function abrirModalTransacao() {

    const modal =
        document.getElementById(
            "modalTransacao"
        );


    if (!modal) {
        return;
    }


    modal.classList.add(
        "active"
    );


    const form =
        document.getElementById(
            "formTransacao"
        );


    if (form) {
        form.reset();
    }


    const data =
        document.getElementById(
            "data"
        );


    if (data) {

        data.value =
            new Date()
                .toISOString()
                .split("T")[0];

    }


    const descricao =
        document.getElementById(
            "descricao"
        );


    if (descricao) {

        setTimeout(
            () =>
                descricao.focus(),
            50
        );

    }
}


function fecharModalTransacao() {

    const modal =
        document.getElementById(
            "modalTransacao"
        );


    if (modal) {

        modal.classList.remove(
            "active"
        );

    }
}


// ============================================================
// MENSAGENS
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

    const cancelar =
        document.getElementById(
            "cancelarMensagem"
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


    if (cancelar) {
        cancelar.style.display =
            "none";
    }

    // Modal de resultado (ex.: "Transação removida!")
    // deve ser encerrado com "Entendi", nunca "Remover".
    fechar.textContent = "Entendi";

    modal.classList.add(
        "active"
    );


    fechar.onclick =
        () => {

            modal.classList.remove(
                "active"
            );

        };
}


function mostrarConfirmacao(
    titulo,
    texto,
    confirmarAcao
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

    const confirmar =
        document.getElementById(
            "fecharMensagem"
        );

    const cancelar =
        document.getElementById(
            "cancelarMensagem"
        );


    if (
        !modal ||
        !tituloEl ||
        !textoEl ||
        !icon ||
        !confirmar ||
        !cancelar
    ) {
        return;
    }


    tituloEl.textContent =
        titulo;

    textoEl.textContent =
        texto;


    icon.className =
        "message-icon warning";


    icon.innerHTML =
        '<i class="fa-solid fa-trash"></i>';


    confirmar.textContent =
        "Remover";


    cancelar.style.display =
        "block";


    modal.classList.add(
        "active"
    );


    cancelar.onclick =
        () => {

            modal.classList.remove(
                "active"
            );

            cancelar.style.display =
                "none";

        };


    confirmar.onclick =
        async () => {

            modal.classList.remove(
                "active"
            );

            cancelar.style.display =
                "none";

            await confirmarAcao();

        };
}


// ============================================================
// SALVAR TRANSAÇÃO
// ============================================================

async function salvarTransacao(
    event
) {

    event.preventDefault();


    const user =
        await exigirUsuario();


    if (!user) {
        return;
    }


    const descricao =
        document.getElementById(
            "descricao"
        )?.value.trim();


    const valor =
        parseFloat(
            document.getElementById(
                "valor"
            )?.value
        );


    const tipo =
        document.getElementById(
            "tipo"
        )?.value;


    const categoriaSelecionada =
        document.getElementById("categoria")?.value.trim() || null;

    const categoria = categoriaSelecionada
        ? normalizarCategoria(categoriaSelecionada)
        : null;


    const data =
        document.getElementById(
            "data"
        )?.value;


    if (!descricao) {

        mostrarMensagem(
            "Descrição obrigatória",
            "Digite uma descrição para a transação.",
            "error"
        );

        return;
    }


    if (
        !Number.isFinite(valor) ||
        valor <= 0
    ) {

        mostrarMensagem(
            "Valor inválido",
            "Digite um valor maior que zero.",
            "error"
        );

        return;
    }


    if (
        ![
            "receita",
            "despesa"
        ].includes(tipo)
    ) {

        mostrarMensagem(
            "Tipo inválido",
            "Escolha receita ou despesa.",
            "error"
        );

        return;
    }


    if (!data) {

        mostrarMensagem(
            "Data obrigatória",
            "Selecione a data.",
            "error"
        );

        return;
    }


    const {
        error
    } = await db
        .from("transacoes")
        .insert({

            user_id:
                user.id,

            descricao:
                descricao,

            valor:
                valor,

            tipo:
                tipo,

            categoria:
                categoria,

            data:
                data

        });


    if (error) {

        console.error(
            "Erro ao salvar:",
            error
        );


        mostrarMensagem(
            "Não foi possível salvar",
            error.message,
            "error"
        );

        return;
    }


    fecharModalTransacao();


    await carregarResumo();
    await carregarGrafico();
    await carregarDistribuicao();


    mostrarMensagem(
        "Transação adicionada!",
        "Sua movimentação foi salva com sucesso.",
        "success"
    );
}


// ============================================================
// EXCLUIR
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

        mostrarMensagem(
            "Não foi possível remover",
            error.message,
            "error"
        );

        return;
    }


    await carregarResumo();
    await carregarGrafico();
    await carregarDistribuicao();


    mostrarMensagem(
        "Transação removida!",
        "A movimentação foi excluída com sucesso.",
        "success"
    );
}


// ============================================================
// GRÁFICO
// ============================================================

async function carregarGrafico() {

    const canvas =
        document.getElementById(
            "graficoSaldo"
        );


    if (
        !canvas ||
        typeof Chart ===
        "undefined"
    ) {
        return;
    }


    const transacoes =
        await buscarTransacoes();


    const periodo =
        Number(
            document.getElementById(
                "periodo"
            )?.value || 6
        );


    const hoje =
        new Date();


    const primeiroMes =
        new Date(
            hoje.getFullYear(),
            hoje.getMonth() -
                (periodo - 1),
            1
        );


    const meses = [];


    for (
        let i = 0;
        i < periodo;
        i++
    ) {

        const mes =
            new Date(
                primeiroMes.getFullYear(),
                primeiroMes.getMonth() + i,
                1
            );


        meses.push({

            ano:
                mes.getFullYear(),

            mes:
                mes.getMonth(),

            nome:
                mes
                    .toLocaleDateString(
                        "pt-BR",
                        {
                            month: "short"
                        }
                    )
                    .replace(".", "")

        });

    }


    let saldoAnterior = 0;


    transacoes.forEach(
        (transacao) => {

            const data =
                new Date(
                    `${transacao.data}T00:00:00`
                );


            if (
                data <
                primeiroMes
            ) {

                const valor =
                    Number(
                        transacao.valor
                    ) || 0;


                saldoAnterior +=
                    transacao.tipo ===
                    "receita"

                        ? valor

                        : -valor;
            }

        }
    );


    const valoresSaldo = [];


    meses.forEach(
        (mesAtual) => {

            let movimento =
                0;


            transacoes.forEach(
                (transacao) => {

                    const data =
                        new Date(
                            `${transacao.data}T00:00:00`
                        );


                    if (
                        data.getFullYear() ===
                        mesAtual.ano &&
                        data.getMonth() ===
                        mesAtual.mes
                    ) {

                        const valor =
                            Number(
                                transacao.valor
                            ) || 0;


                        movimento +=
                            transacao.tipo ===
                            "receita"

                                ? valor

                                : -valor;

                    }

                }
            );


            saldoAnterior +=
                movimento;


            valoresSaldo.push(
                saldoAnterior
            );

        }
    );


    const labels =
        meses.map(
            (mes) =>
                mes.nome
                    .charAt(0)
                    .toUpperCase() +
                mes.nome.slice(1)
        );


    if (graficoSaldo) {
        graficoSaldo.destroy();
    }


    graficoSaldo =
        new Chart(
            canvas,
            {

                type: "line",

                data: {

                    labels,

                    datasets: [

                        {

                            label:
                                "Saldo",

                            data:
                                valoresSaldo,

                            borderColor:
                                "#00d26a",

                            backgroundColor:
                                "rgba(0,210,106,0.10)",

                            borderWidth:
                                3,

                            fill:
                                true,

                            tension:
                                0.35,

                            pointRadius:
                                4,

                            pointHoverRadius:
                                6

                        }

                    ]

                },

                options: {

                    responsive:
                        true,

                    maintainAspectRatio:
                        false,

                    plugins: {

                        legend: {
                            display:
                                false
                        },

                        tooltip: {

                            callbacks: {

                                label:
                                    (context) =>
                                        `Saldo: ${formatarMoeda(
                                            context.raw
                                        )}`

                            }

                        }

                    },

                    scales: {

                        x: {

                            grid: {
                                color:
                                    "rgba(255,255,255,0.05)"
                            },

                            ticks: {
                                color:
                                    "#7f8998"
                            }

                        },

                        y: {

                            grid: {
                                color:
                                    "rgba(255,255,255,0.05)"
                            },

                            ticks: {

                                color:
                                    "#7f8998",

                                callback:
                                    (value) =>
                                        `R$ ${Number(
                                            value
                                        ).toLocaleString(
                                            "pt-BR"
                                        )}`

                            }

                        }

                    }

                }

            }
        );
}


// ============================================================
// LOGOUT
// ============================================================

async function fazerLogout() {

    const {
        error
    } = await db.auth.signOut({
        scope: "local"
    });


    if (error) {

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


// ============================================================
// EVENTOS
// ============================================================

const btnNovaTransacao =
    document.getElementById(
        "btnNovaTransacao"
    );


if (btnNovaTransacao) {

    btnNovaTransacao.addEventListener(
        "click",
        abrirModalTransacao
    );

}


const fecharModal =
    document.getElementById(
        "fecharModal"
    );


if (fecharModal) {

    fecharModal.addEventListener(
        "click",
        fecharModalTransacao
    );

}


const cancelarTransacao =
    document.getElementById(
        "cancelarTransacao"
    );


if (cancelarTransacao) {

    cancelarTransacao.addEventListener(
        "click",
        fecharModalTransacao
    );

}


const formTransacao =
    document.getElementById(
        "formTransacao"
    );


if (formTransacao) {

    formTransacao.addEventListener(
        "submit",
        salvarTransacao
    );

}


const modalTransacao =
    document.getElementById(
        "modalTransacao"
    );


if (modalTransacao) {

    modalTransacao.addEventListener(
        "click",
        (event) => {

            if (
                event.target ===
                modalTransacao
            ) {

                fecharModalTransacao();

            }

        }
    );

}


const periodo =
    document.getElementById(
        "periodo"
    );


if (periodo) {

    periodo.addEventListener(
        "change",
        carregarGrafico
    );

}


const btnLogout =
    document.getElementById(
        "btnLogout"
    );


if (btnLogout) {

    btnLogout.addEventListener(
        "click",
        fazerLogout
    );

}


document.addEventListener(
    "click",
    (event) => {

        const botao =
            event.target.closest(
                ".delete-transaction"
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

            "Remover transação?",

            "Essa movimentação será excluída permanentemente.",

            async () => {

                await excluirTransacao(
                    id
                );

            }

        );

    }
);


// ============================================================
// INICIALIZAÇÃO
// ============================================================

async function iniciarDashboard() {

    const user =
        await obterUsuario();


    if (!user) {

        window.location.href =
            "cadastro.html";

        return;
    }


    await carregarUsuario();

    await carregarResumo();

    await carregarGrafico();

    await carregarDistribuicao();

}


iniciarDashboard();

// Categorias unificadas entre Transações e Orçamentos.
document.addEventListener("DOMContentLoaded", () => {
    if (typeof categoriasParaSelect === "function") {
        categoriasParaSelect(document.getElementById("categoria"));
    }
});

// ============================================================
// CONECTAR BANCO - OPEN FINANCE / PLUGGY
// ============================================================

async function conectarBanco() {
    try {

        // ========================================================
        // 1. USUÁRIO LOGADO
        // ========================================================

        const {
            data: { user },
            error: userError
        } = await db.auth.getUser();

        if (userError || !user) {
            alert("Você precisa estar logado para conectar um banco.");
            return;
        }


        // ========================================================
        // 2. SESSÃO ATUAL
        // ========================================================

        const {
            data: { session },
            error: sessionError
        } = await db.auth.getSession();

        if (sessionError || !session?.access_token) {

            console.error(
                "Erro ao obter sessão:",
                sessionError
            );

            alert(
                "Sua sessão expirou. Faça login novamente."
            );

            return;
        }


        // ========================================================
        // 3. BOTÃO
        // ========================================================

        const button =
            document.getElementById("btnConectarBanco");

        if (button) {

            button.disabled = true;

            button.innerHTML =
                '<i class="fa-solid fa-spinner fa-spin"></i> Conectando...';

        }


        // ========================================================
        // 4. PEDE O CONNECT TOKEN PARA A EDGE FUNCTION
        // ========================================================

        const functionUrl =
            `${SUPABASE_URL}/functions/v1/pluggy-connect-token`;

        const response =
            await fetch(
                functionUrl,
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",

                        "apikey":
                            SUPABASE_KEY,

                        // IMPORTANTE:
                        // Aqui é o JWT do usuário.
                        "Authorization":
                            `Bearer ${session.access_token}`
                    },

                    body: JSON.stringify({
                        clientUserId: user.id
                    })
                }
            );


        const data =
            await response.json();


        console.log(
            "Resposta da Pluggy:",
            data
        );


        if (!response.ok) {

            console.error(
                "Erro ao criar Connect Token:",
                data
            );

            throw new Error(
                data?.details?.message ||
                data?.error ||
                "Não foi possível iniciar a conexão."
            );

        }


        // ========================================================
        // 5. VERIFICA TOKEN
        // ========================================================

        if (!data.accessToken) {

            throw new Error(
                "A Pluggy não retornou o Connect Token."
            );

        }


        // ========================================================
        // 6. ABRE PLUGGY CONNECT
        // ========================================================

        const pluggyConnect =
            new PluggyConnect({

                connectToken:
                    data.accessToken,

                includeSandbox:
                    true,

                allowFullscreen:
                    true,


                // ==================================================
                // BANCO CONECTADO
                // ==================================================

                onSuccess:
                    async (itemData) => {

                        try {

                            console.log(
                                "Banco conectado:",
                                itemData
                            );


                            // ======================================
                            // 7. PEGA O ITEM ID
                            // ======================================

                            const itemId =
                                itemData?.item?.id ||
                                itemData?.id;


                            console.log(
                                "Item ID:",
                                itemId
                            );


                            if (!itemId) {

                                throw new Error(
                                    "A Pluggy não retornou o ID da conexão."
                                );

                            }


                            // ======================================
                            // 8. PEGA A SESSÃO NOVAMENTE
                            // ======================================

                            const {
                                data: {
                                    session:
                                        currentSession
                                },
                                error:
                                    currentSessionError
                            } =
                                await db.auth.getSession();


                            if (
                                currentSessionError ||
                                !currentSession?.access_token
                            ) {

                                throw new Error(
                                    "Sua sessão expirou. Faça login novamente."
                                );

                            }


                            // ======================================
                            // 9. SALVA A CONEXÃO
                            // ======================================

                            const saveUrl =
                                `${SUPABASE_URL}/functions/v1/pluggy-save-connection`;


                            console.log(
                                "Salvando conexão no Supabase..."
                            );


                            const saveResponse =
                                await fetch(
                                    saveUrl,
                                    {
                                        method: "POST",

                                        headers: {

                                            "Content-Type":
                                                "application/json",

                                            "apikey":
                                                SUPABASE_KEY,

                                            "Authorization":
                                                `Bearer ${currentSession.access_token}`

                                        },

                                        body:
                                            JSON.stringify({

                                                itemId:
                                                    String(itemId)

                                            })

                                    }
                                );


                            const saveData =
                                await saveResponse.json();


                            console.log(
                                "Resposta ao salvar:",
                                saveData
                            );


                            // ======================================
                            // 10. ERRO AO SALVAR
                            // ======================================

                            if (!saveResponse.ok) {

                                throw new Error(
                                    saveData?.details ||
                                    saveData?.error ||
                                    "O banco foi conectado, mas não conseguimos salvar a conexão no FinTrack."
                                );

                            }


                            // ======================================
                            // 11. SUCESSO
                            // ======================================

                            alert(
                                "Banco conectado e salvo com sucesso!"
                            );


                            console.log(
                                "Conexão salva no Supabase:",
                                saveData
                            );


                            // ======================================
                            // 12. ATUALIZA DASHBOARD
                            // ======================================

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
                                "Erro ao salvar conexão:",
                                error
                            );


                            alert(
                                error?.message ||
                                "O banco foi conectado, mas não conseguimos salvar a conexão no FinTrack."
                            );

                        }

                    },


                // ==================================================
                // ERRO
                // ==================================================

                onError:
                    (error) => {

                        console.error(
                            "Erro Pluggy:",
                            error
                        );

                        alert(
                            error?.message ||
                            "Não foi possível conectar o banco."
                        );

                    },


                // ==================================================
                // FECHOU
                // ==================================================

                onClose:
                    () => {

                        console.log(
                            "Pluggy Connect fechado."
                        );

                    }

            });


        // ========================================================
        // 13. INICIA
        // ========================================================

        pluggyConnect.init();


    } catch (error) {

        console.error(
            "Erro ao iniciar conexão:",
            error
        );

        alert(
            error?.message ||
            "Erro ao conectar banco."
        );


    } finally {

        // ========================================================
        // 14. RESTAURA BOTÃO
        // ========================================================

        const button =
            document.getElementById(
                "btnConectarBanco"
            );


        if (button) {

            button.disabled =
                false;

            button.innerHTML =
                '<i class="fa-solid fa-building-columns"></i> Conectar banco';

        }

    }
}