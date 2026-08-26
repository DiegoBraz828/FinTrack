// ============================================================
// FINTRACK - RELATÓRIOS
// ============================================================


// ============================================================
// CORES DOS GRÁFICOS CONFORME O TEMA
// ============================================================
function obterCoresRelatorios() {
    const claro = document.documentElement.dataset.theme === "light";

    return {
        texto: claro ? "#17202a" : "#ffffff",
        textoSecundario: claro ? "#728092" : "#7f8998",
        grade: claro ? "rgba(23,32,42,0.08)" : "rgba(255,255,255,0.04)"
    };
}


// ============================================================
// VARIÁVEIS DOS GRÁFICOS
// ============================================================

let graficoEvolucao = null;
let graficoCategorias = null;
let graficoComparacao = null;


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

            atualizarIconeMenu(false);

        } else {

            sidebar.classList.remove(
                "collapsed"
            );

            atualizarIconeMenu(true);

        }

        return;
    }


    // ========================================================
    // MOBILE
    // ========================================================

    sidebar.classList.remove(
        "collapsed"
    );


    if (estado === "aberto") {

        sidebar.classList.add(
            "open"
        );

        atualizarIconeMenu(true);

    } else {

        sidebar.classList.remove(
            "open"
        );

        atualizarIconeMenu(false);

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
// UTILITÁRIOS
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


function formatarData(data) {

    if (!data) {
        return "";
    }

    const partes =
        data.split("-");

    if (partes.length !== 3) {
        return data;
    }

    return `${partes[2]}/${partes[1]}/${partes[0]}`;
}


function obterDataTransacao(data) {

    if (!data) {
        return null;
    }

    return new Date(
        `${data}T00:00:00`
    );
}


function nomeMes(data) {

    return data
        .toLocaleDateString(
            "pt-BR",
            {
                month: "short"
            }
        )
        .replace(".", "")
        .replace(
            /^./,
            letra => letra.toUpperCase()
        );
}


// ============================================================
// USUÁRIO
// ============================================================

async function obterUsuario() {

    try {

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

    } catch (erro) {

        console.error(
            "Erro ao verificar usuário:",
            erro
        );

        return null;
    }
}


// ============================================================
// CARREGAR USUÁRIO
// ============================================================

async function carregarUsuario() {

    const user =
        await obterUsuario();


    if (!user) {
        return false;
    }


    const metadata =
        user.user_metadata || {};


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
// BUSCAR TRANSAÇÕES NO SUPABASE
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
        .eq(
            "user_id",
            user.id
        )
        .order(
            "data",
            {
                ascending: true
            }
        )
        .order(
            "created_at",
            {
                ascending: true
            }
        );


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
// PERÍODO SELECIONADO
// ============================================================

function obterPeriodo() {

    const seletor =
        document.getElementById(
            "periodoRelatorio"
        );


    if (!seletor) {
        return 6;
    }


    return Number(
        seletor.value || 6
    );
}


// ============================================================
// FILTRAR TRANSAÇÕES
// ============================================================

function filtrarTransacoes(
    transacoes
) {

    const meses =
        obterPeriodo();


    const hoje =
        new Date();


    const inicio =
        new Date(
            hoje.getFullYear(),
            hoje.getMonth() -
                (meses - 1),
            1
        );


    inicio.setHours(
        0,
        0,
        0,
        0
    );


    return transacoes.filter(
        transacao => {

            const data =
                obterDataTransacao(
                    transacao.data
                );


            if (!data) {
                return false;
            }


            return data >= inicio;

        }
    );
}


// ============================================================
// CALCULAR RESUMO
// ============================================================

function calcularResumo(
    transacoes
) {

    let receitas = 0;

    let despesas = 0;


    transacoes.forEach(
        transacao => {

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


    const taxaEconomia =
        receitas > 0
            ? (
                saldo /
                receitas
            ) * 100
            : 0;


    return {

        receitas,

        despesas,

        saldo,

        taxaEconomia

    };
}


// ============================================================
// ATUALIZAR CARDS
// ============================================================

function atualizarResumo(
    resumo
) {

    const receitas =
        document.getElementById(
            "relatorioReceitas"
        );


    const despesas =
        document.getElementById(
            "relatorioDespesas"
        );


    const saldo =
        document.getElementById(
            "relatorioSaldo"
        );


    const economia =
        document.getElementById(
            "taxaEconomia"
        );


    if (receitas) {

        receitas.textContent =
            formatarMoeda(
                resumo.receitas
            );

    }


    if (despesas) {

        despesas.textContent =
            formatarMoeda(
                resumo.despesas
            );

    }


    if (saldo) {

        saldo.textContent =
            formatarMoeda(
                resumo.saldo
            );

    }


    if (economia) {

        economia.textContent =
            `${resumo.taxaEconomia.toFixed(1)}%`;

    }
}


// ============================================================
// EVOLUÇÃO FINANCEIRA
// RECEITAS + DESPESAS + SALDO
// ============================================================

function criarGraficoEvolucao(
    transacoes
) {

    const canvas =
        document.getElementById(
            "graficoEvolucao"
        );


    if (
        !canvas ||
        typeof Chart === "undefined"
    ) {
        return;
    }


    const meses =
        obterPeriodo();


    const hoje =
        new Date();


    const dadosMensais = [];


    for (
        let i = meses - 1;
        i >= 0;
        i--
    ) {

        const data =
            new Date(
                hoje.getFullYear(),
                hoje.getMonth() - i,
                1
            );


        dadosMensais.push({

            ano:
                data.getFullYear(),

            mes:
                data.getMonth(),

            label:
                nomeMes(data),

            receitas:
                0,

            despesas:
                0

        });

    }


    transacoes.forEach(
        transacao => {

            const data =
                obterDataTransacao(
                    transacao.data
                );


            if (!data) {
                return;
            }


            const item =
                dadosMensais.find(
                    mes =>
                        mes.ano ===
                            data.getFullYear() &&
                        mes.mes ===
                            data.getMonth()
                );


            if (!item) {
                return;
            }


            const valor =
                Number(
                    transacao.valor
                ) || 0;


            if (
                transacao.tipo ===
                "receita"
            ) {

                item.receitas +=
                    valor;

            }


            if (
                transacao.tipo ===
                "despesa"
            ) {

                item.despesas +=
                    valor;

            }

        }
    );


    let saldoAcumulado = 0;


    const labels =
        dadosMensais.map(
            item =>
                item.label
        );


    const receitas =
        dadosMensais.map(
            item =>
                item.receitas
        );


    const despesas =
        dadosMensais.map(
            item =>
                item.despesas
        );


    const saldos =
        dadosMensais.map(
            item => {

                saldoAcumulado +=
                    item.receitas -
                    item.despesas;

                return saldoAcumulado;

            }
        );


    if (graficoEvolucao) {

        graficoEvolucao.destroy();

    }


    graficoEvolucao =
        new Chart(
            canvas,
            {

                type: "line",

                data: {

                    labels,

                    datasets: [

                        {

                            label:
                                "Receitas",

                            data:
                                receitas,

                            borderColor:
                                "#00d26a",

                            backgroundColor:
                                "rgba(0, 210, 106, 0.10)",

                            borderWidth:
                                2,

                            pointRadius:
                                3,

                            pointHoverRadius:
                                5,

                            tension:
                                0.35,

                            fill:
                                false

                        },

                        {

                            label:
                                "Despesas",

                            data:
                                despesas,

                            borderColor:
                                "#ff6570",

                            backgroundColor:
                                "rgba(255, 101, 112, 0.10)",

                            borderWidth:
                                2,

                            pointRadius:
                                3,

                            pointHoverRadius:
                                5,

                            tension:
                                0.35,

                            fill:
                                false

                        },

                        {

                            label:
                                "Saldo acumulado",

                            data:
                                saldos,

                            borderColor:
                                "#5ea7ff",

                            backgroundColor:
                                "rgba(94, 167, 255, 0.10)",

                            borderWidth:
                                2,

                            pointRadius:
                                3,

                            pointHoverRadius:
                                5,

                            tension:
                                0.35,

                            fill:
                                false

                        }

                    ]

                },

                options: {

                    responsive:
                        true,

                    maintainAspectRatio:
                        false,

                    interaction: {

                        mode:
                            "index",

                        intersect:
                            false

                    },

                    plugins: {

                        legend: {

                            labels: {

                                color:
                                    obterCoresRelatorios().texto,

                                font: {

                                    family:
                                        "Poppins",

                                    size:
                                        10

                                },

                                usePointStyle:
                                    true,

                                padding:
                                    15

                            }

                        },

                        tooltip: {

                            callbacks: {

                                label:
                                    function(context) {

                                        return (
                                            `${context.dataset.label}: ` +
                                            formatarMoeda(
                                                context.raw
                                            )
                                        );

                                    }

                            }

                        }

                    },

                    scales: {

                        x: {

                            grid: {

                                color:
                                    obterCoresRelatorios().grade

                            },

                            ticks: {

                                color:
                                    obterCoresRelatorios().textoSecundario,

                                font: {

                                    family:
                                        "Poppins",

                                    size:
                                        9

                                }

                            }

                        },

                        y: {

                            beginAtZero:
                                true,

                            grid: {

                                color:
                                    obterCoresRelatorios().grade

                            },

                            ticks: {

                                color:
                                    obterCoresRelatorios().textoSecundario,

                                font: {

                                    family:
                                        "Poppins",

                                    size:
                                        9

                                },

                                callback:
                                    function(value) {

                                        return formatarMoeda(
                                            value
                                        );

                                    }

                            }

                        }

                    }

                }

            }
        );
}


// ============================================================
// DESPESAS POR CATEGORIA
// ============================================================

function obterDespesasPorCategoria(
    transacoes
) {

    const categorias = {};


    transacoes
        .filter(
            transacao =>
                transacao.tipo ===
                "despesa"
        )
        .forEach(
            transacao => {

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


    return Object.entries(
        categorias
    )
    .sort(
        (a, b) =>
            b[1] - a[1]
    );
}


// ============================================================
// GRÁFICO DE CATEGORIAS
// ============================================================

function criarGraficoCategorias(
    transacoes
) {

    const canvas =
        document.getElementById(
            "graficoCategorias"
        );


    if (
        !canvas ||
        typeof Chart === "undefined"
    ) {
        return;
    }


    const entradas =
        obterDespesasPorCategoria(
            transacoes
        );


    const labels =
        entradas.map(
            item => item[0]
        );


    const valores =
        entradas.map(
            item => item[1]
        );


    if (graficoCategorias) {

        graficoCategorias.destroy();

    }


    if (!entradas.length) {

        graficoCategorias = null;

        const contexto =
            canvas.getContext("2d");

        contexto.clearRect(
            0,
            0,
            canvas.width,
            canvas.height
        );

        atualizarLegendaCategorias(
            []
        );

        return;
    }


    const cores = [

        "#00d26a",
        "#4d8dff",
        "#ffb020",
        "#ff5c5c",
        "#9b59b6",
        "#00bcd4",
        "#e67e22",
        "#95a5a6",
        "#f06292",
        "#7f8c8d"

    ];


    graficoCategorias =
        new Chart(
            canvas,
            {

                type: "doughnut",

                data: {

                    labels,

                    datasets: [

                        {

                            data:
                                valores,

                            backgroundColor:
                                cores,

                            borderWidth:
                                0,

                            hoverOffset:
                                4

                        }

                    ]

                },

                options: {

                    responsive:
                        true,

                    maintainAspectRatio:
                        false,

                    cutout:
                        "68%",

                    plugins: {

                        legend: {

                            display:
                                false

                        },

                        tooltip: {

                            callbacks: {

                                label:
                                    function(context) {

                                        return (
                                            `${context.label}: ` +
                                            formatarMoeda(
                                                context.raw
                                            )
                                        );

                                    }

                            }

                        }

                    }

                }

            }
        );


    atualizarLegendaCategorias(
        entradas,
        cores
    );
}


// ============================================================
// LEGENDA DAS CATEGORIAS
// ============================================================

function atualizarLegendaCategorias(
    entradas,
    cores = []
) {

    const container =
        document.getElementById(
            "legendaCategorias"
        );


    if (!container) {
        return;
    }


    container.innerHTML = "";


    if (!entradas.length) {

        container.innerHTML = `

            <div class="report-loading">

                Nenhuma despesa registrada
                no período selecionado.

            </div>

        `;

        return;
    }


    entradas.forEach(
        ([categoria, valor], index) => {

            const item =
                document.createElement(
                    "div"
                );


            item.className =
                "category-legend-item";


            item.innerHTML = `

                <div
                    class="category-legend-left"
                >

                    <span
                        class="category-legend-dot"
                        style="
                            background:
                            ${cores[index % cores.length]};
                        "
                    ></span>

                    <span
                        class="category-legend-name"
                        title="${categoria}"
                    >
                        ${categoria}
                    </span>

                </div>


                <span
                    class="category-legend-value"
                >
                    ${formatarMoeda(valor)}
                </span>

            `;


            container.appendChild(
                item
            );

        }
    );
}


// ============================================================
// GRÁFICO RECEITAS X DESPESAS
// ============================================================

function criarGraficoComparacao(
    transacoes
) {

    const canvas =
        document.getElementById(
            "graficoComparacao"
        );


    if (
        !canvas ||
        typeof Chart === "undefined"
    ) {
        return;
    }


    const meses =
        obterPeriodo();


    const hoje =
        new Date();


    const dadosMensais = [];


    for (
        let i = meses - 1;
        i >= 0;
        i--
    ) {

        const data =
            new Date(
                hoje.getFullYear(),
                hoje.getMonth() - i,
                1
            );


        dadosMensais.push({

            ano:
                data.getFullYear(),

            mes:
                data.getMonth(),

            label:
                nomeMes(data),

            receitas:
                0,

            despesas:
                0

        });

    }


    transacoes.forEach(
        transacao => {

            const data =
                obterDataTransacao(
                    transacao.data
                );


            if (!data) {
                return;
            }


            const item =
                dadosMensais.find(
                    mes =>
                        mes.ano ===
                            data.getFullYear() &&
                        mes.mes ===
                            data.getMonth()
                );


            if (!item) {
                return;
            }


            const valor =
                Number(
                    transacao.valor
                ) || 0;


            if (
                transacao.tipo ===
                "receita"
            ) {

                item.receitas +=
                    valor;

            }


            if (
                transacao.tipo ===
                "despesa"
            ) {

                item.despesas +=
                    valor;

            }

        }
    );


    const labels =
        dadosMensais.map(
            item =>
                item.label
        );


    const receitas =
        dadosMensais.map(
            item =>
                item.receitas
        );


    const despesas =
        dadosMensais.map(
            item =>
                item.despesas
        );


    if (graficoComparacao) {

        graficoComparacao.destroy();

    }


    graficoComparacao =
        new Chart(
            canvas,
            {

                type: "bar",

                data: {

                    labels,

                    datasets: [

                        {

                            label:
                                "Receitas",

                            data:
                                receitas,

                            backgroundColor:
                                "rgba(0, 210, 106, 0.75)",

                            borderRadius:
                                6

                        },

                        {

                            label:
                                "Despesas",

                            data:
                                despesas,

                            backgroundColor:
                                "rgba(255, 101, 112, 0.75)",

                            borderRadius:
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

                            labels: {

                                color:
                                    obterCoresRelatorios().texto,

                                font: {

                                    family:
                                        "Poppins",

                                    size:
                                        10

                                },

                                usePointStyle:
                                    true,

                                padding:
                                    15

                            }

                        },

                        tooltip: {

                            callbacks: {

                                label:
                                    function(context) {

                                        return (
                                            `${context.dataset.label}: ` +
                                            formatarMoeda(
                                                context.raw
                                            )
                                        );

                                    }

                            }

                        }

                    },

                    scales: {

                        x: {

                            grid: {

                                color:
                                    obterCoresRelatorios().grade

                            },

                            ticks: {

                                color:
                                    obterCoresRelatorios().textoSecundario,

                                font: {

                                    family:
                                        "Poppins",

                                    size:
                                        9

                                }

                            }

                        },

                        y: {

                            beginAtZero:
                                true,

                            grid: {

                                color:
                                    obterCoresRelatorios().grade

                            },

                            ticks: {

                                color:
                                    obterCoresRelatorios().textoSecundario,

                                font: {

                                    family:
                                        "Poppins",

                                    size:
                                        9

                                },

                                callback:
                                    function(value) {

                                        return formatarMoeda(
                                            value
                                        );

                                    }

                            }

                        }

                    }

                }

            }
        );
}


// ============================================================
// RANKING DE MAIORES DESPESAS
// ============================================================

function criarRankingDespesas(
    transacoes
) {

    const container =
        document.getElementById(
            "rankingDespesas"
        );


    if (!container) {
        return;
    }


    container.innerHTML = "";


    const entradas =
        obterDespesasPorCategoria(
            transacoes
        );


    if (!entradas.length) {

        container.innerHTML = `

            <div class="report-loading">

                Nenhuma despesa registrada
                no período selecionado.

            </div>

        `;

        return;
    }


    const maiores =
        entradas.slice(
            0,
            5
        );


    const maiorValor =
        maiores[0][1];


    maiores.forEach(
        ([categoria, valor], index) => {

            const percentual =
                maiorValor > 0
                    ? (
                        valor /
                        maiorValor
                    ) * 100
                    : 0;


            const item =
                document.createElement(
                    "div"
                );


            item.className =
                "expense-ranking-item";


            item.innerHTML = `

                <div
                    class="expense-ranking-number"
                >
                    ${index + 1}
                </div>


                <div
                    class="expense-ranking-content"
                >

                    <div
                        class="expense-ranking-top"
                    >

                        <span
                            class="expense-ranking-name"
                            title="${categoria}"
                        >
                            ${categoria}
                        </span>


                        <span
                            class="expense-ranking-value"
                        >
                            ${formatarMoeda(valor)}
                        </span>

                    </div>


                    <div
                        class="expense-ranking-bar"
                    >

                        <div
                            class="expense-ranking-fill"
                            style="
                                width:${percentual}%;
                            "
                        ></div>

                    </div>

                </div>

            `;


            container.appendChild(
                item
            );

        }
    );
}


// ============================================================
// RESUMO MENSAL
// ============================================================

function criarTabelaMensal(
    transacoes
) {

    const tabela =
        document.getElementById(
            "tabelaMensal"
        );


    if (!tabela) {
        return;
    }


    tabela.innerHTML = "";


    const meses =
        obterPeriodo();


    const hoje =
        new Date();


    const dadosMensais = [];


    for (
        let i = meses - 1;
        i >= 0;
        i--
    ) {

        const data =
            new Date(
                hoje.getFullYear(),
                hoje.getMonth() - i,
                1
            );


        dadosMensais.push({

            ano:
                data.getFullYear(),

            mes:
                data.getMonth(),

            nome:
                nomeMes(data),

            receitas:
                0,

            despesas:
                0

        });

    }


    transacoes.forEach(
        transacao => {

            const data =
                obterDataTransacao(
                    transacao.data
                );


            if (!data) {
                return;
            }


            const item =
                dadosMensais.find(
                    mes =>
                        mes.ano ===
                            data.getFullYear() &&
                        mes.mes ===
                            data.getMonth()
                );


            if (!item) {
                return;
            }


            const valor =
                Number(
                    transacao.valor
                ) || 0;


            if (
                transacao.tipo ===
                "receita"
            ) {

                item.receitas +=
                    valor;

            }


            if (
                transacao.tipo ===
                "despesa"
            ) {

                item.despesas +=
                    valor;

            }

        }
    );


    dadosMensais.forEach(
        item => {

            const saldo =
                item.receitas -
                item.despesas;


            const linha =
                document.createElement(
                    "tr"
                );


            linha.innerHTML = `

                <td>
                    ${item.nome}
                </td>


                <td
                    class="monthly-income"
                >
                    ${formatarMoeda(
                        item.receitas
                    )}
                </td>


                <td
                    class="monthly-expense"
                >
                    ${formatarMoeda(
                        item.despesas
                    )}
                </td>


                <td
                    class="${
                        saldo >= 0
                            ? "monthly-positive"
                            : "monthly-negative"
                    }"
                >
                    ${formatarMoeda(
                        saldo
                    )}
                </td>

            `;


            tabela.appendChild(
                linha
            );

        }
    );
}


// ============================================================
// ESTADO VAZIO
// ============================================================

function atualizarEstadoVazio(
    transacoes
) {

    const vazio =
        document.getElementById(
            "relatoriosVazio"
        );


    if (!vazio) {
        return;
    }


    if (!transacoes.length) {

        vazio.style.display =
            "flex";

    } else {

        vazio.style.display =
            "none";

    }
}


// ============================================================
// ATUALIZAR RELATÓRIO COMPLETO
// ============================================================

async function atualizarRelatorio() {

    const todasTransacoes =
        await buscarTransacoes();


    const transacoes =
        filtrarTransacoes(
            todasTransacoes
        );


    atualizarEstadoVazio(
        transacoes
    );


    const resumo =
        calcularResumo(
            transacoes
        );


    atualizarResumo(
        resumo
    );


    criarGraficoEvolucao(
        transacoes
    );


    criarGraficoCategorias(
        transacoes
    );


    criarGraficoComparacao(
        transacoes
    );


    criarRankingDespesas(
        transacoes
    );


    criarTabelaMensal(
        transacoes
    );
}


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

                return;
            }


            window.location.href =
                "index.html";

        }
    );
}


// ============================================================
// FILTRO DE PERÍODO
// ============================================================

const periodoRelatorio =
    document.getElementById(
        "periodoRelatorio"
    );


if (periodoRelatorio) {

    periodoRelatorio.addEventListener(
        "change",
        async () => {

            await atualizarRelatorio();

        }
    );
}


// ============================================================
// INICIALIZAÇÃO
// ============================================================

async function iniciarRelatorios() {

    const user =
        await obterUsuario();


    if (!user) {
        return;
    }


    // Carrega os dados do usuário
    await carregarUsuario();


    // Carrega o relatório
    await atualizarRelatorio();

}


iniciarRelatorios();