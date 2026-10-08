// ============================================================
// FINTRACK - INVESTIMENTOS
// ============================================================
// IMPORTANTE:
//
// Este arquivo NÃO cria o cliente Supabase.
//
// O arquivo supabase.js deve ser carregado ANTES deste arquivo:
//
// <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
// <script src="./JS/supabase.js"></script>
// <script src="./JS/investimentos.js"></script>
//
// O supabase.js deve criar:
//
// const db = window.supabase.createClient(...);
//
// A BRAPI NÃO é chamada diretamente pelo navegador.
// A consulta passa pela Edge Function:
//
// FinTrack
//    ↓
// Supabase Edge Function
//    ↓
// BRAPI
//
// ============================================================


// ============================================================
// CONFIGURAÇÃO
// ============================================================

const FINTRACK_FUNCTION_URL =
    "https://coapfgisewlpfksgenze.supabase.co/functions/v1/buscar-cotacao";


// ============================================================
// VARIÁVEIS GLOBAIS
// ============================================================

let investimentos = [];

let cotacoes = {};

let tickerTimeout = null;

let carregandoCotacao = false;
let cotacaoRequestId = 0;

// Estado do modal
let modoEdicaoInvestimentoId = null;
let investimentoExclusaoId = null;


// ============================================================
// VERIFICAR SUPABASE
// ============================================================

if (typeof db === "undefined") {

    console.error(
        "FinTrack: o objeto 'db' não foi encontrado."
    );

    console.error(
        "Verifique se supabase.js está sendo carregado antes de investimentos.js."
    );

}


// ============================================================
// FORMATAR MOEDA
// ============================================================

function formatarMoeda(valor) {

    const numero =
        Number(valor) || 0;

    return numero.toLocaleString(
        "pt-BR",
        {
            style: "currency",
            currency: "BRL"
        }
    );
}


// ============================================================
// FORMATAR PERCENTUAL
// ============================================================

function formatarPercentual(valor) {

    const numero =
        Number(valor) || 0;

    return numero.toLocaleString(
        "pt-BR",
        {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }
    ) + "%";
}


// ============================================================
// FORMATAR QUANTIDADE
// ============================================================

function formatarQuantidade(valor) {

    const numero =
        Number(valor) || 0;

    return numero.toLocaleString(
        "pt-BR",
        {
            minimumFractionDigits: 0,
            maximumFractionDigits: 8
        }
    );
}


// ============================================================
// ESCAPAR HTML
// ============================================================

function escaparHTML(valor) {

    return String(
        valor ?? ""
    )
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


// ============================================================
// OBTER USUÁRIO
// ============================================================

async function obterUsuario() {

    if (
        typeof db === "undefined" ||
        !db?.auth
    ) {

        console.error(
            "Supabase não inicializado."
        );

        return null;

    }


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


        if (!data?.user) {

            window.location.href =
                "cadastro.html";

            return null;

        }


        return data.user;

    }
    catch (erro) {

        console.error(
            "Erro ao obter usuário:",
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
        user.email || "";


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

        fotoUsuario.onerror =
            function () {

                this.src =
                    "./imagem/user-default.svg";

            };

    }


    return true;

}


// ============================================================
// CONSULTAR COTAÇÃO PELA EDGE FUNCTION
// ============================================================

async function buscarCotacao(ticker) {

    ticker =
        ticker
            .trim()
            .toUpperCase();


    if (!ticker) {
        return null;
    }


    console.log(
        "Consultando cotação pela Edge Function"
    );

    console.log(
        "Ticker:",
        ticker
    );


    const {
        data: {
            session
        }
    } =
        await db.auth.getSession();


    if (!session) {

        console.error(
            "Usuário não possui sessão."
        );

        throw new Error(
            "Sua sessão expirou. Faça login novamente."
        );

    }


    const url =
        `${SUPABASE_URL}/functions/v1/buscar-cotacao` +
        `?ticker=${encodeURIComponent(ticker)}`;


    console.log(
        "URL da Edge Function:",
        url
    );


    const resposta =
        await fetch(
            url,
            {

                method: "GET",

                headers: {

                    "Authorization":
                        `Bearer ${session.access_token}`,

                    "apikey":
                        SUPABASE_KEY,

                    "Content-Type":
                        "application/json"

                }

            }
        );


    const texto =
        await resposta.text();


    console.log(
        "Status da Edge Function:",
        resposta.status
    );


    console.log(
        "Resposta:",
        texto
    );


    let dados;


    try {

        dados =
            JSON.parse(
                texto
            );

    }
    catch {

        throw new Error(
            "Resposta inválida da Edge Function."
        );

    }


    if (!resposta.ok) {

        throw new Error(
            dados.error ||
            "Erro ao consultar cotação."
        );

    }


    if (
        !dados.success ||
        !dados.data
    ) {

        throw new Error(
            dados.error ||
            "Ativo não encontrado."
        );

    }


    return {

        ticker:
            dados.data.ticker,

        nome:
            dados.data.nome,

        preco:
            Number(
                dados.data.preco
            ),

        variacao:
            Number(
                dados.data.variacao
            ) || 0,

        variacaoPercentual:
            Number(
                dados.data.variacaoPercentual
            ) || 0,

        // A Edge Function pode repassar a logo da BRAPI.
        // Se não repassar, o FinTrack usa a URL pública da logo
        // como fallback em obterLogoAtivo().
        logoUrl:
            dados.data.logourl ||
            dados.data.logoUrl ||
            null

    };

}


// ============================================================
// PREVIEW DA COTAÇÃO
// ============================================================

async function atualizarPreviewCotacao() {

    const input =
        document.getElementById(
            "ticker"
        );


    const quantidadeInput =
        document.getElementById(
            "quantidade"
        );


    const preview =
        document.getElementById(
            "quotePreview"
        );


    if (
        !input ||
        !preview
    ) {

        return;

    }


    const selectedTicker = (typeof ativoSelecionado !== "undefined" && ativoSelecionado?.ticker)
        ? String(ativoSelecionado.ticker).trim().toUpperCase()
        : "";

    const ticker = selectedTicker ||
        input.value
            .trim()
            .toUpperCase();


    const quantidade =
        Number(
            quantidadeInput?.value
        ) || 0;


    if (!ticker) {

        preview.innerHTML = `

            <div class="quote-loading">

                <i class="fa-solid fa-chart-line"></i>

                Digite o código do ativo
                para consultar a cotação.

            </div>

        `;

        return;

    }


    // Cada seleção recebe um ID próprio.
    // Isso impede que uma consulta antiga (ex.: VALE) sobrescreva
    // uma seleção mais recente (ex.: VALE3).
    const requestId = ++cotacaoRequestId;
    carregandoCotacao = true;


    preview.innerHTML = `

        <div class="quote-loading">

            <i class="fa-solid fa-spinner fa-spin"></i>

            Consultando cotação...

        </div>

    `;


    try {

        const cotacao =
            await buscarCotacao(
                ticker
            );

        // Se o usuário já escolheu outro ativo enquanto esta consulta
        // estava acontecendo, ignora completamente esta resposta antiga.
        const tickerSelecionadoAgora = (typeof ativoSelecionado !== "undefined" && ativoSelecionado?.ticker)
            ? String(ativoSelecionado.ticker).trim().toUpperCase()
            : String(input.value || "").trim().toUpperCase();

        if (requestId !== cotacaoRequestId || tickerSelecionadoAgora !== ticker) {
            return;
        }

        if (!cotacao) {

            throw new Error(
                "Não foi possível encontrar esse ativo."
            );

        }


        cotacoes[
            cotacao.ticker
        ] =
            cotacao;

        // Ao clicar em uma sugestão, o preço precisa pertencer EXATAMENTE
        // ao ticker clicado. Portanto substituímos o preço anterior sempre.
        const precoCompraInput = document.getElementById("precoCompraEdicao");
        if (precoCompraInput) {
            precoCompraInput.value = Number(cotacao.preco).toFixed(2);
            precoCompraInput.dispatchEvent(new Event("input", { bubbles: true }));
        }
        atualizarTotalLancamento();


        const total =
            cotacao.preco *
            quantidade;


        preview.innerHTML = `

            <div class="quote-data">

                <div>

                    <div class="quote-symbol">

                        ${escaparHTML(
                            cotacao.ticker
                        )}

                    </div>

                    <div class="quote-name">

                        ${escaparHTML(
                            cotacao.nome
                        )}

                    </div>

                </div>

                <div>

                    <div class="quote-price">

                        ${formatarMoeda(
                            cotacao.preco
                        )}

                    </div>

                    <div class="quote-total">

                        ${
                            quantidade > 0
                                ? `Valor: ${formatarMoeda(total)}`
                                : "Informe a quantidade"
                        }

                    </div>

                </div>

            </div>

        `;

    }
    catch (erro) {

        console.error(
            "Erro no preview:",
            erro
        );


        preview.innerHTML = `

            <div class="quote-error">

                <i class="fa-solid fa-circle-exclamation"></i>

                ${escaparHTML(
                    erro.message ||
                    "Não foi possível consultar o ativo."
                )}

            </div>

        `;

    }
    finally {

        carregandoCotacao =
            false;

    }

}


// ============================================================
// INPUT TICKER
// ============================================================

const tickerInput =
    document.getElementById(
        "ticker"
    );


if (tickerInput) {

    tickerInput.addEventListener(
        "input",
        () => {

            clearTimeout(
                tickerTimeout
            );


            tickerTimeout =
                setTimeout(
                    () => {

                        atualizarPreviewCotacao();

                    },
                    700
                );

        }
    );

}


// ============================================================
// INPUT QUANTIDADE
// ============================================================

const quantidadeInput =
    document.getElementById(
        "quantidade"
    );


if (quantidadeInput) {

    quantidadeInput.addEventListener(
        "input",
        () => {

            const ticker =
                tickerInput?.value
                    ?.trim()
                    ?.toUpperCase();


            if (
                ticker &&
                cotacoes[ticker]
            ) {

                const preview =
                    document.getElementById(
                        "quotePreview"
                    );


                if (!preview) {
                    return;
                }


                const quantidade =
                    Number(
                        quantidadeInput.value
                    ) || 0;


                const cotacao =
                    cotacoes[ticker];


                const total =
                    cotacao.preco *
                    quantidade;


                preview.innerHTML = `

                    <div class="quote-data">

                        <div>

                            <div class="quote-symbol">

                                ${escaparHTML(
                                    cotacao.ticker
                                )}

                            </div>

                            <div class="quote-name">

                                ${escaparHTML(
                                    cotacao.nome
                                )}

                            </div>

                        </div>

                        <div>

                            <div class="quote-price">

                                ${formatarMoeda(
                                    cotacao.preco
                                )}

                            </div>

                            <div class="quote-total">

                                ${
                                    quantidade > 0
                                        ? `Valor: ${formatarMoeda(total)}`
                                        : "Informe a quantidade"
                                }

                            </div>

                        </div>

                    </div>

                `;

            }

        }
    );

}


// ============================================================
// BUSCAR INVESTIMENTOS NO SUPABASE
// ============================================================

async function buscarInvestimentos() {

    const user =
        await obterUsuario();


    if (!user) {

        return [];

    }


    try {

        const {
            data,
            error
        } = await db
            .from("investimentos")
            .select("*")
            .eq(
                "user_id",
                user.id
            )
            .order(
                "created_at",
                {
                    ascending: true
                }
            );


        if (error) {

            console.error(
                "Erro ao buscar investimentos:",
                error
            );


            mostrarMensagem(
                "Erro ao carregar",
                error.message ||
                "Não foi possível carregar seus investimentos.",
                "error"
            );


            return [];

        }


        return data || [];

    }
    catch (erro) {

        console.error(
            "Erro inesperado:",
            erro
        );

        return [];

    }

}


// ============================================================
// CATEGORIAS / RENDA FIXA
// ============================================================

const CATEGORIAS_MERCADO = new Set([
    "Ações", "FIIs", "ETFs", "BDRs", "Criptomoedas",
    "Stocks", "ETFs Internacionais", "REITs", "Fundos em Dólar"
]);

const CATEGORIAS_BRAPI = new Set([
    "Ações", "FIIs", "ETFs", "BDRs", "Criptomoedas"
]);

const CATEGORIAS_RENDA_FIXA = new Set([
    "Tesouro Direto",
    "CDB",
    "LCI/LCA",
    "Renda Fixa",
    "Fundos",
    "Outros"
]);

function normalizarCategoria(item) {
    const categoriaOriginal = String(item?.categoria || "").trim();
    const tipo = String(item?.tipo || "").trim().toLowerCase();
    const ticker = String(item?.ticker || "").trim().toUpperCase();
    const nome = String(item?.nome || "").trim().toLowerCase();

    const mapa = {
        acao: "Ações",
        acoes: "Ações",
        ação: "Ações",
        ações: "Ações",
        fii: "FIIs",
        fiis: "FIIs",
        etf: "ETFs",
        etfs: "ETFs",
        bdr: "BDRs",
        bdrs: "BDRs",
        stock: "Stocks",
        stocks: "Stocks",
        "etf internacional": "ETFs Internacionais",
        "etfs internacionais": "ETFs Internacionais",
        reit: "REITs",
        reits: "REITs",
        "fundo em dólar": "Fundos em Dólar",
        "fundos em dólar": "Fundos em Dólar",
        criptomoeda: "Criptomoedas",
        criptomoedas: "Criptomoedas",
        cripto: "Criptomoedas",
        renda_fixa: "Renda Fixa",
        "renda fixa": "Renda Fixa",
        "renda-fixa": "Renda Fixa",
        "tesouro-direto": "Tesouro Direto",
        "tesouro direto": "Tesouro Direto",
        tesouro: "Tesouro Direto",
        cdb: "CDB",
        "lci/lca": "LCI/LCA",
        fundo: "Fundos",
        fundos: "Fundos"
    };

    // ETFs conhecidos que também terminam em 11.
    const etfsConhecidos = new Set([
        "IVVB11", "BOVA11", "SMAL11", "DIVO11", "GOLD11",
        "NASD11", "WRLD11", "XINA11", "EURP11", "USTK11",
        "ACWI11", "NDIV11", "PIBB11", "ECOO11", "SPXI11"
    ]);

    // IMPORTANTE: registros antigos podem ter categoria/tipo incorretos.
    // Para ativos de mercado, o ticker é usado como correção de segurança.
    // Isso corrige, por exemplo, MXRF11 e XPML11 que estavam salvos como Ações.
    if (etfsConhecidos.has(ticker)) {
        return "ETFs";
    }

    if (/11$/.test(ticker)) {
        return "FIIs";
    }

    // Se o tipo salvo for específico, usamos o tipo.
    if (mapa[tipo]) {
        return mapa[tipo];
    }

    const tipoGenerico = !tipo || [
        "auto",
        "automático",
        "automatico",
        "investimento",
        "ativo",
        "outro",
        "outros"
    ].includes(tipo);

    if (tipoGenerico) {
        const nomePareceFII =
            nome.includes("fundo de investimento imobiliário") ||
            nome.includes("fundo imobiliário") ||
            nome.includes("fundo imobiliario");

        if (nomePareceFII) return "FIIs";

        // Ações brasileiras normalmente usam finais 3, 4, 5, 6, 7 ou 8.
        if (/[345678]$/.test(ticker)) {
            return "Ações";
        }
    }

    const categoria =
        mapa[categoriaOriginal.toLowerCase()] ||
        categoriaOriginal;

    // Correção final para registros antigos salvos como Ações.
    if (
        categoria === "Ações" &&
        (/11$/.test(ticker) ||
            nome.includes("fundo de investimento imobiliário") ||
            nome.includes("fundo imobiliário") ||
            nome.includes("fundo imobiliario")) &&
        !etfsConhecidos.has(ticker)
    ) {
        return "FIIs";
    }

    return categoria || "Outros";
}

function ehRendaFixa(itemOuCategoria) {
    const categoria = typeof itemOuCategoria === "string"
        ? itemOuCategoria
        : normalizarCategoria(itemOuCategoria);
    return !CATEGORIAS_MERCADO.has(categoria);
}

function gerarTickerInterno() {
    return `RF-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

function atualizarCamposPorCategoria() {
    const categoria = document.getElementById("categoriaInvestimento")?.value || "Ações";
    const rendaFixa = document.getElementById("rendaFixaFields");
    const tickerGroup = document.getElementById("tickerGroup");
    const marketFields = document.getElementById("marketFields");
    const tipoMercado = document.getElementById("subtipoMercadoFields");
    const tipoRenda = document.getElementById("tipoRendaFixaGroup");
    const tipoTesouro = document.getElementById("tipoTesouroGroup");
    const tesouroQtd = document.getElementById("tesouroQuantidadeGroup");
    const internacional = document.getElementById("mercadoInternacionalGroup");
    const ticker = document.getElementById("ticker");
    const quantidade = document.getElementById("quantidade");
    const subtitulo = document.getElementById("subtituloModalInvestimento");

    const ehTesouro = categoria === "Tesouro Direto";
    const ehRenda = ["Renda Fixa", "CDB", "LCI/LCA", "Fundos"].includes(categoria);
    const ehMercado = CATEGORIAS_MERCADO.has(categoria) && !ehTesouro;
    const ehInternacional = ["Stocks", "ETFs Internacionais", "REITs", "Fundos em Dólar"].includes(categoria);

    if (rendaFixa) rendaFixa.style.display = ehRenda ? "block" : "none";
    if (tickerGroup) tickerGroup.style.display = (ehMercado || ehInternacional) ? "block" : "none";
    if (tipoMercado) tipoMercado.style.display = ehMercado ? "block" : "none";
    if (tipoRenda) tipoRenda.style.display = ehRenda ? "block" : "none";
    if (tipoTesouro) tipoTesouro.style.display = ehTesouro ? "block" : "none";
    if (tesouroQtd) tesouroQtd.style.display = ehTesouro ? "block" : "none";
    if (internacional) internacional.style.display = ehInternacional ? "block" : "none";
    if (marketFields) marketFields.style.display = (ehMercado || ehInternacional) ? "grid" : "none";

    const launchBasic = document.getElementById("launchMarketBasicFields");
    if (launchBasic) {
        launchBasic.style.display = "grid";
        launchBasic.style.gridTemplateColumns = (ehMercado || ehInternacional) ? "1fr 1fr" : "1fr";
    }

    const launchQuantity = document.getElementById("marketQuantityGroup");
    if (launchQuantity) launchQuantity.style.display = (ehMercado || ehInternacional || ehTesouro) ? "block" : "none";

    const launchPrice = document.getElementById("launchPriceCosts");
    if (launchPrice) launchPrice.style.display = (ehMercado || ehInternacional || ehTesouro) ? "grid" : "none";

    if (ticker) {
        ticker.required = ehMercado || ehInternacional;
        if (!ehMercado && !ehInternacional && !ehTesouro) ticker.value = "";
        ticker.placeholder = ehInternacional ? "Ticker ou nome do ativo/fundo no exterior" : "Digite o ticker ou nome do ativo";
    }
    if (quantidade) {
        quantidade.required = ehMercado || ehInternacional;
        if (ehInternacional) {
            quantidade.min = "0.00000001";
            quantidade.step = "0.00000001";
        } else {
            quantidade.min = "1";
            quantidade.step = "1";
            quantidade.value = String(Math.max(1, Math.floor(Number(quantidade.value) || 1)));
        }
        if (!ehMercado && !ehInternacional) quantidade.value = "1";
    }

    const moedaAtual = document.getElementById("moedaInvestimento")?.value || "USD";
    const simboloMoeda = moedaAtual === "EUR" ? "€" : "US$";
    ["moedaCompraLabel", "moedaAtualLabel", "precoMoedaLabel", "custosMoedaLabel"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = (ehInternacional ? simboloMoeda : "R$");
    });

    const label = document.getElementById("categoriaSelecionadaLabel");
    if (label) label.textContent = categoria;

    if (subtitulo) {
        if (ehTesouro) subtitulo.textContent = "Informe o tipo de título, a quantidade, o PU e a taxa contratada.";
        else if (ehInternacional) subtitulo.textContent = "Cadastre o ativo no exterior usando a moeda e o câmbio da sua operação.";
        else if (ehRenda) subtitulo.textContent = "Cadastre sua aplicação de renda fixa sem precisar de cotação de bolsa.";
        else subtitulo.textContent = "Pesquise o ativo, confira a cotação e informe quantas cotas você possui.";
    }

    const preview = document.getElementById("quotePreview");
    if (preview && (ehRenda || ehTesouro || ehInternacional)) {
        preview.innerHTML = `<div class="quote-loading"><i class="fa-solid ${ehInternacional ? "fa-dollar-sign" : ehTesouro ? "fa-landmark" : "fa-shield-halved"}"></i> Preencha os dados da aplicação.</div>`;
    }
}

function obterValorAtualRendaFixa(item) {
    const atual = Number(item?.valor_atual_renda_fixa);
    const aplicado = Number(item?.valor_aplicado);
    if (Number.isFinite(atual) && atual >= 0 && atual > 0) return atual;
    return Number.isFinite(aplicado) && aplicado >= 0 ? aplicado : 0;
}

// ============================================================
// GRÁFICOS DA CARTEIRA
// ============================================================

let graficoEvolucaoPatrimonio = null;
let graficoAtivosCarteira = null;
let historicoPatrimonio = [];
let historicoDisponivel = true;

const CORES_GRAFICO = {
    aplicado: "#2dbb79",
    ganho: "#91e4bf",
    texto: "#8f9aaa",
    grade: "rgba(143,154,170,.16)",
    donut: [
        "#3fa1d5",
        "#35b9dc",
        "#58d0d2",
        "#8fdcb8",
        "#f6cc50",
        "#ff9279",
        "#a98cff",
        "#9aa6b2"
    ]
};

function categoriaParaGrafico(itemOuCategoria) {
    const categoria = typeof itemOuCategoria === "string"
        ? itemOuCategoria
        : normalizarCategoria(itemOuCategoria);

    if (categoria === "Ações") return "Ações";
    if (categoria === "FIIs") return "FIIs";
    if (categoria === "ETFs") return "ETFs";
    if (categoria === "Tesouro Direto") return "Tesouro Direto";
    if (["CDB", "LCI/LCA", "Renda Fixa"].includes(categoria)) return "Renda Fixa";
    if (categoria === "Criptomoedas") return "Criptomoedas";
    if (categoria === "Stocks") return "Stocks";
    if (categoria === "ETFs Internacionais") return "ETFs Internacionais";
    if (categoria === "REITs") return "REITs";
    if (categoria === "Fundos em Dólar") return "Fundos em Dólar";
    if (categoria === "Fundos") return "Fundos";
    return "Outros";
}

function calcularCarteiraPorCategoria(lista, filtro = "todos") {
    const grupos = new Map();

    (lista || []).forEach(investimento => {
        const categoria = categoriaParaGrafico(investimento);

        if (filtro !== "todos" && categoria !== filtro) return;

        const categoriaOriginal = normalizarCategoria(investimento);
        let aplicado = 0;
        let atual = 0;

        if (ehRendaFixa(categoriaOriginal)) {
            aplicado = Number(investimento.valor_aplicado) || Number(investimento.preco_compra) || 0;
            atual = obterValorAtualRendaFixa(investimento);
        } else {
            const ticker = String(investimento.ticker || "").trim().toUpperCase();
            const cotacao = cotacoes[ticker];
            const quantidade = Number(investimento.quantidade) || 0;
            const precoCompra = Number(investimento.preco_compra || investimento.preco_medio) || 0;
            const precoAtual = cotacao ? Number(cotacao.preco) : Number(investimento.preco_atual) || 0;

            aplicado = precoCompra * quantidade;
            atual = precoAtual > 0 ? precoAtual * quantidade : aplicado;
        }

        const anterior = grupos.get(categoria) || { aplicado: 0, atual: 0 };
        anterior.aplicado += aplicado;
        anterior.atual += atual;
        grupos.set(categoria, anterior);
    });

    return Array.from(grupos.entries())
        .map(([categoria, valores]) => ({
            categoria,
            aplicado: valores.aplicado,
            atual: valores.atual,
            ganho: valores.atual - valores.aplicado
        }))
        .filter(item => item.atual > 0 || item.aplicado > 0)
        .sort((a, b) => b.atual - a.atual);
}

function dataLocalISO() {
    const agora = new Date();
    const offset = agora.getTimezoneOffset() * 60000;
    return new Date(agora.getTime() - offset).toISOString().slice(0, 10);
}

async function salvarSnapshotPatrimonio(lista) {
    if (typeof db === "undefined") return;

    const user = await obterUsuario();
    if (!user) return;

    const grupos = calcularCarteiraPorCategoria(lista);
    const dataReferencia = dataLocalISO();

    if (!grupos.length) return;

    const registros = grupos.map(item => ({
        user_id: user.id,
        data_referencia: dataReferencia,
        categoria: item.categoria,
        valor_aplicado: Number(item.aplicado.toFixed(2)),
        valor_atual: Number(item.atual.toFixed(2))
    }));

    try {
        const { error } = await db
            .from("investimentos_historico")
            .upsert(registros, {
                onConflict: "user_id,data_referencia,categoria"
            });

        if (error) {
            historicoDisponivel = false;
            console.warn("Histórico de investimentos ainda não configurado:", error.message);
        }
    } catch (erro) {
        historicoDisponivel = false;
        console.warn("Não foi possível salvar o histórico da carteira:", erro);
    }
}

async function buscarHistoricoPatrimonio(meses = 12) {
    if (typeof db === "undefined" || !historicoDisponivel) return [];

    const user = await obterUsuario();
    if (!user) return [];

    const inicio = new Date();
    inicio.setMonth(inicio.getMonth() - Number(meses || 12));
    const inicioISO = inicio.toISOString().slice(0, 10);

    try {
        const { data, error } = await db
            .from("investimentos_historico")
            .select("data_referencia,categoria,valor_aplicado,valor_atual")
            .eq("user_id", user.id)
            .gte("data_referencia", inicioISO)
            .order("data_referencia", { ascending: true });

        if (error) {
            historicoDisponivel = false;
            console.warn("Não foi possível carregar o histórico:", error.message);
            return [];
        }

        return data || [];
    } catch (erro) {
        historicoDisponivel = false;
        console.warn("Erro ao carregar histórico:", erro);
        return [];
    }
}

function agruparHistorico(rows, filtro = "todos") {
    const porData = new Map();

    (rows || []).forEach(row => {
        const categoria = String(row.categoria || "Outros");
        if (filtro !== "todos" && categoria !== filtro) return;

        const data = row.data_referencia;
        if (!data) return;

        const atual = porData.get(data) || { aplicado: 0, atual: 0 };
        atual.aplicado += Number(row.valor_aplicado) || 0;
        atual.atual += Number(row.valor_atual) || 0;
        porData.set(data, atual);
    });

    return Array.from(porData.entries()).map(([data, valores]) => ({
        data,
        aplicado: valores.aplicado,
        atual: valores.atual,
        ganho: valores.atual - valores.aplicado
    }));
}

function formatarDataGrafico(data) {
    const [ano, mes, dia] = String(data).split("-").map(Number);
    if (!ano || !mes) return data;
    return new Intl.DateTimeFormat("pt-BR", {
        month: "2-digit",
        year: "2-digit"
    }).format(new Date(ano, mes - 1, dia || 1));
}

function atualizarGraficoEvolucao(rows, filtro = "todos") {
    const canvas = document.getElementById("graficoEvolucaoPatrimonio");
    const empty = document.getElementById("patrimonioChartEmpty");
    const subtitulo = document.getElementById("patrimonioChartSubtitulo");

    if (!canvas || typeof Chart === "undefined") return;

    const dados = agruparHistorico(rows, filtro);

    if (graficoEvolucaoPatrimonio) {
        graficoEvolucaoPatrimonio.destroy();
        graficoEvolucaoPatrimonio = null;
    }

    const contexto = canvas.getContext("2d");

    /*
 * Com apenas um registro ainda não existe uma evolução.
 * O primeiro registro representa somente o ponto inicial
 * da carteira.
 */
if (!dados.length) {
    canvas.style.display = "none";

    if (empty) {
        empty.hidden = false;

        const titulo = empty.querySelector("strong");
        const texto = empty.querySelector("span");

        if (titulo) {
            titulo.textContent = "Histórico começando agora";
        }

        if (texto) {
            texto.textContent =
                "O FinTrack começará a registrar a evolução da sua carteira a partir de agora.";
        }
    }

    return;
}

canvas.style.display = "block";

if (empty) {
    empty.hidden = true;
}

    canvas.style.display = "block";
    if (empty) empty.hidden = true;

    if (subtitulo) {
        subtitulo.textContent = historicoDisponivel
            ? "Valor aplicado e ganho de capital registrados ao longo do tempo."
            : "O histórico completo será registrado após configurar a tabela no Supabase.";
    }

    graficoEvolucaoPatrimonio = new Chart(contexto, {
        type: "bar",
        data: {
            labels: dados.map(item => formatarDataGrafico(item.data)),
            datasets: [
                {
                    label: "Valor aplicado",
                    data: dados.map(item => Number(item.aplicado.toFixed(2))),
                    backgroundColor: CORES_GRAFICO.aplicado,
                    borderRadius: 5,
                    borderSkipped: false,
                    stack: "patrimonio"
                },
                {
                    label: "Ganho de Capital",
                    data: dados.map(item => Number(item.ganho.toFixed(2))),
                    backgroundColor: CORES_GRAFICO.ganho,
                    borderRadius: 5,
                    borderSkipped: false,
                    stack: "patrimonio"
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: "index", intersect: false },
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label(context) {
                            return `${context.dataset.label}: ${formatarMoeda(context.raw)}`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    stacked: true,
                    grid: { display: false },
                    ticks: { color: CORES_GRAFICO.texto, font: { family: "Poppins", size: 10 } }
                },
                y: {
                    stacked: true,
                    beginAtZero: true,
                    grid: { color: CORES_GRAFICO.grade },
                    ticks: {
                        color: CORES_GRAFICO.texto,
                        font: { family: "Poppins", size: 10 },
                        callback: value => formatarMoeda(value)
                    }
                }
            }
        }
    });
}

function atualizarGraficoAtivos(lista, filtro = "todos") {
    const canvas = document.getElementById("graficoAtivosCarteira");
    const legenda = document.getElementById("legendaAtivosCarteira");
    const centro = document.getElementById("donutCentro");

    if (!canvas || typeof Chart === "undefined") return;

    const grupos = calcularCarteiraPorCategoria(lista, filtro);
    const total = grupos.reduce((soma, item) => soma + item.atual, 0);

    if (graficoAtivosCarteira) {
        graficoAtivosCarteira.destroy();
        graficoAtivosCarteira = null;
    }

    if (centro) {
        centro.querySelector("strong").textContent = formatarMoeda(total);
        centro.querySelector("span").textContent = filtro === "todos" ? "Patrimônio" : filtro;
    }

    if (!grupos.length || total <= 0) {
        canvas.style.display = "none";
        if (legenda) legenda.innerHTML = '<div class="chart-empty-small">Nenhum investimento neste filtro.</div>';
        return;
    }

    canvas.style.display = "block";

    const cores = grupos.map((_, index) => CORES_GRAFICO.donut[index % CORES_GRAFICO.donut.length]);

    graficoAtivosCarteira = new Chart(canvas.getContext("2d"), {
        type: "doughnut",
        data: {
            labels: grupos.map(item => item.categoria),
            datasets: [{
                data: grupos.map(item => Number(item.atual.toFixed(2))),
                backgroundColor: cores,
                borderWidth: 0,
                hoverOffset: 5
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "58%",
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label(context) {
                            const valor = Number(context.raw) || 0;
                            const percentual = total > 0 ? (valor / total) * 100 : 0;
                            return `${context.label}: ${formatarMoeda(valor)} (${percentual.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%)`;
                        }
                    }
                }
            }
        }
    });

    if (legenda) {
        legenda.innerHTML = grupos.map((item, index) => {
            const percentual = total > 0 ? (item.atual / total) * 100 : 0;
            return `
                <div class="ativo-legenda-item">
                    <span class="ativo-legenda-cor" style="background:${cores[index]}"></span>
                    <span class="ativo-legenda-nome">${escaparHTML(item.categoria)}</span>
                    <span class="ativo-legenda-percentual">${percentual.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%</span>
                </div>
            `;
        }).join("");
    }
}

async function atualizarGraficos(lista) {
    if (typeof Chart === "undefined") {
        console.warn("Chart.js não foi carregado.");
        return;
    }

    atualizarGraficoAtivos(lista, document.getElementById("filtroTipoAtivos")?.value || "todos");

    if (!lista.length) {
        atualizarGraficoEvolucao([], "todos");
        return;
    }

    await salvarSnapshotPatrimonio(lista);

    const meses = Number(document.getElementById("filtroPeriodoPatrimonio")?.value || 12);
    historicoPatrimonio = await buscarHistoricoPatrimonio(meses);

    if (!historicoPatrimonio.length) {
        const atual = calcularCarteiraPorCategoria(lista);
        const hoje = dataLocalISO();
        historicoPatrimonio = atual.length
            ? atual.map(item => ({
                data_referencia: hoje,
                categoria: item.categoria,
                valor_aplicado: item.aplicado,
                valor_atual: item.atual
            }))
            : [];
    }

    atualizarGraficoEvolucao(
        historicoPatrimonio,
        document.getElementById("filtroTipoPatrimonio")?.value || "todos"
    );
}

function configurarGraficos() {
    const periodo = document.getElementById("filtroPeriodoPatrimonio");
    const tipoPatrimonio = document.getElementById("filtroTipoPatrimonio");
    const tipoAtivos = document.getElementById("filtroTipoAtivos");

    periodo?.addEventListener("change", async () => {
        const meses = Number(periodo.value || 12);
        historicoPatrimonio = await buscarHistoricoPatrimonio(meses);

        if (!historicoPatrimonio.length && investimentos.length) {
            const atual = calcularCarteiraPorCategoria(investimentos);
            const hoje = dataLocalISO();
            historicoPatrimonio = atual.map(item => ({
                data_referencia: hoje,
                categoria: item.categoria,
                valor_aplicado: item.aplicado,
                valor_atual: item.atual
            }));
        }

        atualizarGraficoEvolucao(historicoPatrimonio, tipoPatrimonio?.value || "todos");
    });

    tipoPatrimonio?.addEventListener("change", () => {
        atualizarGraficoEvolucao(historicoPatrimonio, tipoPatrimonio.value);
    });

    tipoAtivos?.addEventListener("change", () => {
        atualizarGraficoAtivos(investimentos, tipoAtivos.value);
    });
}

// ============================================================
// SALVAR INVESTIMENTO
// ============================================================

// ============================================================
// SALVAR INVESTIMENTO
// ============================================================

async function salvarInvestimento(evento) {
    evento.preventDefault();
    const user = await obterUsuario();
    if (!user) return;

    const categoria = document.getElementById("categoriaInvestimento")?.value || "Ações";
    const botao = document.getElementById("salvarInvestimento");
    const modoEdicao = Boolean(modoEdicaoInvestimentoId);
    const tickerInput = document.getElementById("ticker");
    const tickerDigitado = tickerInput?.value?.trim()?.toUpperCase() || "";
    const quantidadeInput = document.getElementById("quantidade");
    const quantidade = Number(quantidadeInput?.value);
    const precoCompraEdicao = document.getElementById("precoCompraEdicao");
    const dataCompra = document.getElementById("dataCompra")?.value || null;
    const percentualIdeal = Number(document.getElementById("percentualIdeal")?.value);
    const observacao = document.getElementById("observacaoInvestimento")?.value?.trim() || null;
    const ideal = Number.isFinite(percentualIdeal) ? percentualIdeal : null;

    if (botao) {
        botao.disabled = true;
        botao.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${modoEdicao ? "Salvando..." : "Adicionando..."}`;
    }

    try {
        // ==================== TESOURO DIRETO ====================
        if (categoria === "Tesouro Direto") {
            const quantidadeVisivel = Number(document.getElementById("quantidade")?.value);
            const precoVisivel = Number(document.getElementById("precoCompraEdicao")?.value);
            const qtdTesouroInput = document.getElementById("quantidadeTesouro");
            const puCompraInput = document.getElementById("puCompraTesouro");
            const puAtualInput = document.getElementById("puAtualTesouro");
            if (Number.isFinite(quantidadeVisivel) && quantidadeVisivel > 0 && qtdTesouroInput) qtdTesouroInput.value = quantidadeVisivel;
            if (Number.isFinite(precoVisivel) && precoVisivel > 0 && puCompraInput) puCompraInput.value = precoVisivel;
            if ((!Number.isFinite(Number(puAtualInput?.value)) || Number(puAtualInput?.value) <= 0) && Number.isFinite(precoVisivel) && precoVisivel > 0 && puAtualInput) puAtualInput.value = precoVisivel;
            const nome = document.getElementById("nomeInvestimento")?.value?.trim() || `Tesouro ${document.getElementById("tipoTesouro")?.value || "Direto"}`;
            const tipoTesouro = document.getElementById("tipoTesouro")?.value || "Selic";
            const qtd = Number(document.getElementById("quantidadeTesouro")?.value);
            const puCompra = Number(document.getElementById("puCompraTesouro")?.value);
            const puAtual = Number(document.getElementById("puAtualTesouro")?.value);
            const taxaTesouro = Number(document.getElementById("taxaTesouro")?.value);
            const vencimento = document.getElementById("vencimento")?.value || null;

            if (!Number.isFinite(qtd) || qtd <= 0) throw new Error("Informe uma quantidade válida de títulos.");
            const centesimos = Math.round(qtd * 100);
            if (Math.abs(qtd * 100 - centesimos) > 1e-8) throw new Error("No Tesouro Direto, a quantidade deve ser múltipla de 0,01 título.");
            if (!Number.isFinite(puCompra) || puCompra <= 0) throw new Error("Informe o PU/preço de compra.");
            if (!Number.isFinite(puAtual) || puAtual <= 0) throw new Error("Informe o PU/valor atual.");

            const dados = {
                nome,
                ticker: `TD-${tipoTesouro.toUpperCase().replace(/[^A-Z0-9]+/g, "-")}`,
                tipo: "tesouro",
                subcategoria: tipoTesouro,
                categoria,
                quantidade: qtd,
                preco_compra: puCompra,
                preco_medio: puCompra,
                preco_atual: puAtual,
                valor_investido: puCompra * qtd,
                valor_aplicado: puCompra * qtd,
                valor_atual_renda_fixa: puAtual * qtd,
                taxa_tesouro: Number.isFinite(taxaTesouro) ? taxaTesouro : null,
                tipo_tesouro: tipoTesouro,
                vencimento,
                data_compra: dataCompra,
                percentual_ideal: ideal,
                observacao
            };

            if (modoEdicao) {
                const existente = investimentos.find(i => String(i.id) === String(modoEdicaoInvestimentoId));
                if (!existente) throw new Error("Investimento não encontrado.");
                const { error } = await db.from("investimentos").update(dados).eq("id", existente.id).eq("user_id", user.id);
                if (error) throw new Error(error.message);
            } else {
                const { error } = await db.from("investimentos").insert({ user_id: user.id, ...dados });
                if (error) throw new Error(error.message);
            }

            await carregarInvestimentos();
            fecharModalInvestimento();
            mostrarMensagem("Tesouro salvo!", `${nome} foi salvo com ${formatarQuantidade(qtd)} título(s).`, "success");
            return;
        }

        // ==================== RENDA FIXA ====================
        const ehRenda = ["Renda Fixa", "CDB", "LCI/LCA", "Fundos"].includes(categoria);
        if (ehRenda) {
            const nome = document.getElementById("nomeInvestimento")?.value?.trim() || "Investimento de renda fixa";
            const emissor = document.getElementById("emissor")?.value?.trim() || null;
            const tipoRenda = document.getElementById("tipoRendaFixa")?.value || categoria;
            const indexador = document.getElementById("indexador")?.value || null;
            const rentabilidade = Number(document.getElementById("rentabilidadeInvestimento")?.value);
            const valorAplicado = Number(document.getElementById("valorAplicado")?.value);
            const valorAtualInformado = Number(document.getElementById("valorAtualRendaFixa")?.value);
            const vencimento = document.getElementById("vencimento")?.value || null;
            const liquidez = document.getElementById("liquidez")?.value || null;

            if (!Number.isFinite(valorAplicado) || valorAplicado <= 0) throw new Error("Informe um valor aplicado maior que zero.");
            if (Number.isFinite(rentabilidade) && rentabilidade < 0) throw new Error("A rentabilidade não pode ser negativa.");
            const valorAtual = Number.isFinite(valorAtualInformado) && valorAtualInformado >= 0 ? valorAtualInformado : valorAplicado;
            const dados = {
                nome, emissor, indexador,
                rentabilidade: Number.isFinite(rentabilidade) ? rentabilidade : null,
                tipo_rentabilidade: indexador,
                subcategoria: tipoRenda,
                vencimento, liquidez,
                valor_aplicado: valorAplicado,
                valor_atual_renda_fixa: valorAtual,
                categoria,
                data_compra: dataCompra,
                percentual_ideal: ideal,
                observacao
            };

            if (modoEdicao) {
                const existente = investimentos.find(i => String(i.id) === String(modoEdicaoInvestimentoId));
                if (!existente) throw new Error("Investimento não encontrado.");
                const { error } = await db.from("investimentos").update(dados).eq("id", existente.id).eq("user_id", user.id);
                if (error) throw new Error(error.message);
            } else {
                const registro = {
                    user_id: user.id,
                    ticker: gerarTickerInterno(),
                    nome,
                    tipo: tipoRenda.toLowerCase(),
                    quantidade: 1,
                    preco_compra: valorAplicado,
                    preco_medio: valorAplicado,
                    preco_atual: valorAtual,
                    valor_investido: valorAplicado,
                    ...dados
                };
                const { error } = await db.from("investimentos").insert(registro);
                if (error) throw new Error(error.message);
            }

            await carregarInvestimentos();
            fecharModalInvestimento();
            mostrarMensagem("Investimento salvo!", `${nome} foi salvo com sucesso.`, "success");
            return;
        }

        // ==================== INTERNACIONAL ====================
        const ehInternacional = ["Stocks", "ETFs Internacionais", "REITs", "Fundos em Dólar"].includes(categoria);
        if (ehInternacional) {
            if (!tickerDigitado) throw new Error("Informe o ticker ou nome do ativo internacional.");
            if (!Number.isFinite(quantidade) || quantidade <= 0) throw new Error("Informe uma quantidade maior que zero.");

            const moeda = document.getElementById("moedaInvestimento")?.value || "USD";
            const precoUsd = Number(document.getElementById("precoCompraMoeda")?.value);
            const atualUsd = Number(document.getElementById("precoAtualMoeda")?.value);
            const cambioCompra = Number(document.getElementById("cambioCompra")?.value);
            const cambioAtual = Number(document.getElementById("cambioAtual")?.value);
            if (![precoUsd, atualUsd, cambioCompra, cambioAtual].every(v => Number.isFinite(v) && v > 0)) {
                throw new Error("Preencha preço médio, preço atual e os dois câmbios.");
            }

            const nome = tickerDigitado;
            const precoBrl = precoUsd * cambioCompra;
            const atualBrl = atualUsd * cambioAtual;
            const dados = {
                ticker: tickerDigitado,
                nome,
                tipo: categoria.toLowerCase(),
                categoria,
                quantidade,
                moeda,
                preco_compra_usd: precoUsd,
                preco_atual_usd: atualUsd,
                cambio_compra: cambioCompra,
                cambio_atual: cambioAtual,
                preco_compra: precoBrl,
                preco_medio: precoBrl,
                preco_atual: atualBrl,
                valor_investido: precoBrl * quantidade,
                valor_aplicado_usd: precoUsd * quantidade,
                valor_atual_usd: atualUsd * quantidade,
                data_compra: dataCompra,
                percentual_ideal: ideal,
                observacao
            };

            if (modoEdicao) {
                const existente = investimentos.find(i => String(i.id) === String(modoEdicaoInvestimentoId));
                if (!existente) throw new Error("Investimento não encontrado.");
                const { error } = await db.from("investimentos").update(dados).eq("id", existente.id).eq("user_id", user.id);
                if (error) throw new Error(error.message);
            } else {
                const existente = investimentos.find(i => normalizarCategoria(i) === categoria && String(i.ticker || "").trim().toUpperCase() === tickerDigitado);
                if (existente) {
                    const qtdAntiga = Number(existente.quantidade) || 0;
                    const pmAntigo = Number(existente.preco_compra) || 0;
                    const novaQtd = qtdAntiga + quantidade;
                    const novoPM = ((qtdAntiga * pmAntigo) + (quantidade * precoBrl)) / novaQtd;
                    const { error } = await db.from("investimentos").update({
                        quantidade: novaQtd, preco_compra: novoPM, preco_medio: novoPM,
                        preco_atual: atualBrl, valor_investido: novoPM * novaQtd,
                        preco_compra_usd: novoPM / cambioCompra, preco_atual_usd: atualUsd,
                        cambio_compra: cambioCompra, cambio_atual: cambioAtual,
                        valor_aplicado_usd: (precoUsd * quantidade) + (Number(existente.valor_aplicado_usd) || 0),
                        valor_atual_usd: atualUsd * novaQtd, percentual_ideal: ideal, data_compra: dataCompra, observacao
                    }).eq("id", existente.id).eq("user_id", user.id);
                    if (error) throw new Error(error.message);
                } else {
                    const { error } = await db.from("investimentos").insert({ user_id: user.id, ...dados });
                    if (error) throw new Error(error.message);
                }
            }

            await carregarInvestimentos();
            fecharModalInvestimento();
            mostrarMensagem("Investimento internacional salvo!", `${tickerDigitado} foi salvo em ${moeda}.`, "success");
            return;
        }

        // ==================== AÇÕES / FIIs / ETFs / BDRS / CRIPTO ====================
        if (!tickerDigitado) throw new Error("Informe o código ou selecione um ativo da lista.");
        if (!Number.isFinite(quantidade) || quantidade <= 0) throw new Error("Informe uma quantidade maior que zero.");

        let tickerFinal = tickerDigitado;
        let nomeFinal = tickerDigitado;
        let tipo = document.getElementById("tipoAtivo")?.value || categoria.toLowerCase();
        let cotacao = cotacoes[tickerFinal];
        if (!cotacao) cotacao = await buscarCotacao(tickerFinal);
        if (!cotacao || !Number.isFinite(Number(cotacao.preco)) || Number(cotacao.preco) <= 0) throw new Error(`Não foi possível obter uma cotação válida para ${tickerFinal}.`);
        const precoAtual = Number(cotacao.preco);
        const precoCompraInformado = Number(document.getElementById("precoCompraEdicao")?.value);
        const precoCompra = Number.isFinite(precoCompraInformado) && precoCompraInformado > 0
            ? precoCompraInformado
            : precoAtual;
        tickerFinal = String(cotacao.ticker || tickerFinal).trim().toUpperCase();
        nomeFinal = cotacao.nome || tickerFinal;
        cotacoes[tickerFinal] = { ...cotacao, ticker: tickerFinal, preco: precoAtual };

        if (modoEdicao) {
            const existente = investimentos.find(i => String(i.id) === String(modoEdicaoInvestimentoId));
            if (!existente) throw new Error("Investimento não encontrado.");
            const precoCompra = Number(precoCompraEdicao?.value);
            if (!Number.isFinite(precoCompra) || precoCompra <= 0) throw new Error("Informe um preço médio válido.");
            const { error } = await db.from("investimentos").update({ quantidade, preco_compra: precoCompra, preco_medio: precoCompra, preco_atual: precoAtual, valor_investido: precoCompra * quantidade, categoria, tipo, data_compra: dataCompra, percentual_ideal: ideal, observacao }).eq("id", existente.id).eq("user_id", user.id);
            if (error) throw new Error(error.message);
        } else {
            const existente = investimentos.find(i => normalizarCategoria(i) === categoria && String(i.ticker || "").trim().toUpperCase() === tickerFinal);
            if (existente) {
                const antiga = Number(existente.quantidade) || 0;
                const pmAntigo = Number(existente.preco_compra || existente.preco_medio) || 0;
                const novaQtd = antiga + quantidade;
                const novoPM = ((antiga * pmAntigo) + (quantidade * precoCompra)) / novaQtd;
                const { error } = await db.from("investimentos").update({ quantidade: novaQtd, preco_compra: novoPM, preco_medio: novoPM, preco_atual: precoAtual, valor_investido: novoPM * novaQtd, data_compra: dataCompra || existente.data_compra, percentual_ideal: ideal ?? existente.percentual_ideal, observacao: observacao ?? existente.observacao }).eq("id", existente.id).eq("user_id", user.id);
                if (error) throw new Error(error.message);
            } else {
                const { error } = await db.from("investimentos").insert({ user_id: user.id, ticker: tickerFinal, nome: nomeFinal, tipo, categoria, quantidade, preco_compra: precoCompra, preco_medio: precoCompra, preco_atual: precoAtual, valor_investido: precoAtual * quantidade, data_compra: dataCompra, percentual_ideal: ideal, observacao });
                if (error) throw new Error(error.message);
            }
        }

        await carregarInvestimentos();
        fecharModalInvestimento();
        mostrarMensagem("Investimento salvo!", `${tickerFinal} foi salvo com ${formatarQuantidade(quantidade)} unidade(s).`, "success");
    } catch (erro) {
        console.error("Erro ao salvar investimento:", erro);
        mostrarMensagem(modoEdicao ? "Não foi possível salvar" : "Não foi possível adicionar", erro.message || "Ocorreu um erro ao salvar o investimento.", "error");
    } finally {
        if (botao) {
            botao.disabled = false;
            botao.innerHTML = modoEdicao ? '<i class="fa-solid fa-check"></i> Salvar alterações' : '<i class="fa-solid fa-check"></i> Adicionar investimento';
        }
    }
}

// ============================================================
// CARREGAR INVESTIMENTOS
// ============================================================

async function carregarInvestimentos() {

    const loading =
        document.getElementById(
            "investimentosLoading"
        );


    const tabela =
        document.getElementById(
            "tabelaInvestimentosWrapper"
        );


    const vazio =
        document.getElementById(
            "investimentosVazio"
        );


    if (loading) {

        loading.style.display =
            "flex";

    }


    if (tabela) {

        tabela.style.display =
            "none";

    }


    if (vazio) {

        vazio.style.display =
            "none";

    }


    investimentos =
        await buscarInvestimentos();


    if (!investimentos.length) {

        if (loading) {

            loading.style.display =
                "none";

        }


        if (tabela) {

            tabela.style.display =
                "none";

        }


        if (vazio) {

            vazio.style.display =
                "flex";

        }


        atualizarResumo(
            []
        );

        await atualizarGraficos([]);

        return;

    }


    // ========================================================
    // TICKERS ÚNICOS (somente ativos negociados em mercado)
    // ========================================================

    const tickers = [
        ...new Set(
            investimentos
                .filter(item => CATEGORIAS_BRAPI.has(normalizarCategoria(item)))
                .map(item => String(item.ticker || "").trim().toUpperCase())
                .filter(Boolean)
        )
    ];

    // ========================================================
    // BUSCAR COTAÇÕES
    // ========================================================

    for (const ticker of tickers) {
        try {
            const cotacao = await buscarCotacao(ticker);
            if (cotacao) cotacoes[ticker] = cotacao;
        } catch (erro) {
            console.warn(`Não foi possível atualizar ${ticker}:`, erro.message);
        }
    }



    renderizarInvestimentos();



    if (loading) {

        loading.style.display =
            "none";

    }


    if (tabela) {

        tabela.style.display =
            "block";

    }


    if (vazio) {

        vazio.style.display =
            "none";

    }


    atualizarResumo(
        investimentos
    );

    await atualizarGraficos(investimentos);

}


// ============================================================
// ÍCONE DA CATEGORIA
// ============================================================

function obterIconeCategoria(categoria) {

    const tipo =
        String(categoria || "")
            .trim()
            .toLowerCase();


    if (
        tipo === "ações" ||
        tipo === "ação" ||
        tipo === "acoes" ||
        tipo === "acao"
    ) {
        return "fa-chart-line";
    }


    if (
        tipo === "fiis" ||
        tipo === "fii"
    ) {
        return "fa-building";
    }


    if (
        tipo === "renda fixa" ||
        tipo === "renda_fixa" ||
        tipo === "renda-fixa"
    ) {
        return "fa-shield-halved";
    }


    if (
        tipo === "tesouro direto" ||
        tipo === "tesouro"
    ) {
        return "fa-landmark";
    }


    if (
        tipo === "etfs" ||
        tipo === "etf"
    ) {
        return "fa-chart-pie";
    }


    if (
        tipo === "bdr" ||
        tipo === "bdrs"
    ) {
        return "fa-globe";
    }


    if (
        tipo === "cripto" ||
        tipo === "criptomoeda"
    ) {
        return "fa-bitcoin";
    }


    if (
        tipo === "fundos" ||
        tipo === "fundo"
    ) {
        return "fa-layer-group";
    }

    if (["stocks", "fundos em dólar"].includes(tipo)) return "fa-dollar-sign";
    if (tipo === "etfs internacionais") return "fa-earth-americas";
    if (tipo === "reits") return "fa-building-columns";

    return "fa-chart-pie";

}



    // ========================================================
    // RENDERIZAR
    // ========================================================

    // ============================================================
// LOGOS DOS ATIVOS
// ============================================================

function obterLogoAtivo(itemOuTicker, categoriaInformada = null) {

    const item =
        typeof itemOuTicker === "object" && itemOuTicker !== null
            ? itemOuTicker
            : null;

    const ticker =
        String(
            item?.ticker ||
            itemOuTicker ||
            ""
        )
            .trim()
            .toUpperCase();

    if (!ticker || ticker.startsWith("RF-")) {
        return null;
    }

    // 1. Logo já devolvida pela cotação/Edge Function.
    const cotacao = cotacoes[ticker];
    const logoDaCotacao =
        cotacao?.logoUrl ||
        cotacao?.logourl ||
        item?.logoUrl ||
        item?.logo_url ||
        item?.logourl ||
        null;

    if (logoDaCotacao) {
        return logoDaCotacao;
    }

    const categoria =
        categoriaInformada ||
        (item ? normalizarCategoria(item) : "");

    // 2. Ativos negociados no mercado brasileiro.
    // A BRAPI disponibiliza as logos oficiais neste padrão.
    if (CATEGORIAS_BRAPI.has(categoria)) {
        return `https://icons.brapi.dev/icons/${encodeURIComponent(ticker)}.svg`;
    }

    return null;
}

function obterIniciaisAtivo(itemOuTicker, nomeInformado = "") {

    const ticker =
        String(
            typeof itemOuTicker === "object"
                ? itemOuTicker?.ticker || ""
                : itemOuTicker || ""
        )
            .replace(/^RF-.*$/i, "")
            .trim()
            .toUpperCase();

    if (ticker) {
        return ticker.substring(0, 3);
    }

    const nome =
        String(nomeInformado || "Investimento")
            .trim()
            .split(/\s+/)
            .filter(Boolean);

    if (!nome.length) return "FT";

    return nome
        .slice(0, 2)
        .map(parte => parte.charAt(0))
        .join("")
        .toUpperCase();
}

function obterIconeAtivoFallback(categoria) {
    return obterIconeCategoria(categoria);
}

function renderizarLogoAtivo(item, categoria, nome) {

    const logo = obterLogoAtivo(item, categoria);
    const iniciais = escaparHTML(
        obterIniciaisAtivo(item, nome)
    );
    const icone = escaparHTML(
        obterIconeAtivoFallback(categoria)
    );

    if (!logo) {
        return `
            <div class="investment-asset-icon investment-logo-wrap investment-logo-fallback-only">
                <i class="fa-solid ${icone}"></i>
                <span class="investment-logo-initials">${iniciais}</span>
            </div>
        `;
    }

    return `
        <div class="investment-asset-icon investment-logo-wrap">

            <img
                class="investment-logo"
                src="${escaparHTML(logo)}"
                alt=""
                loading="lazy"
                decoding="async"
                onerror="this.style.display='none'; this.parentElement.classList.add('logo-error');"
            >

            <span class="investment-logo-initials">${iniciais}</span>

        </div>
    `;
}


function calcularTotaisCarteira() {
    return investimentos.reduce((soma, item) => {
        const categoria = normalizarCategoria(item);
        return soma + (ehRendaFixa(categoria) ? obterValorAtualRendaFixa(item) : (Number(item.preco_atual || item.preco_medio || 0) * Number(item.quantidade || 0)));
    }, 0);
}

function abrirModalParaComprar(id) {
    const item = investimentos.find(i => String(i.id) === String(id));
    if (!item) return;
    configurarModalAdicao();
    const categoria = normalizarCategoria(item);
    const categoriaInput = document.getElementById("categoriaInvestimento");
    if (categoriaInput) categoriaInput.value = categoria;
    atualizarCamposPorCategoria();
    const ticker = document.getElementById("ticker");
    if (ticker) ticker.value = String(item.ticker || "").startsWith("RF-") ? "" : String(item.ticker || "").toUpperCase();
    const ideal = document.getElementById("percentualIdeal");
    if (ideal) ideal.value = item.percentual_ideal ?? "";
    const data = document.getElementById("dataCompra");
    if (data) data.value = new Date().toISOString().slice(0,10);
    investimentoModal?.classList.add("active");
    setTimeout(() => ticker?.focus(), 80);
}

// ============================================================
// RENDERIZAR TABELA
// ============================================================

function renderizarInvestimentos() {

    const lista = document.getElementById("listaInvestimentos");

    if (!lista) return;


    // Limpa a tabela antes de renderizar novamente

    lista.innerHTML = "";


    // ========================================================
    // AGRUPAR POR CATEGORIA
    // ========================================================

    const grupos = {};

    investimentos.forEach(investimento => {

        const categoria = normalizarCategoria(investimento);

        if (!grupos[categoria]) {
            grupos[categoria] = [];
        }

        grupos[categoria].push(investimento);

    });


    // ========================================================
    // ORDEM DAS CATEGORIAS
    // ========================================================

    const ordemCategorias = [
        "Ações",
        "FIIs",
        "Renda Fixa",
        "Tesouro Direto",
        "ETFs",
        "BDRs",
        "Stocks",
        "ETFs Internacionais",
        "REITs",
        "Fundos em Dólar",
        "Cripto",
        "Criptomoedas",
        "Fundos"
    ];


    const categorias = Object.keys(grupos).sort((a, b) => {

        const indiceA = ordemCategorias.indexOf(a);
        const indiceB = ordemCategorias.indexOf(b);

        const ordemA =
            indiceA === -1
                ? 999
                : indiceA;

        const ordemB =
            indiceB === -1
                ? 999
                : indiceB;

        return ordemA - ordemB;

    });


    // ========================================================
    // RENDERIZAR CADA CATEGORIA
    // ========================================================

    categorias.forEach(categoria => {

        const grupo = grupos[categoria];


        // ====================================================
        // CABEÇALHO DA CATEGORIA
        // ====================================================

        const categoriaRow =
            document.createElement("tr");

        categoriaRow.className =
            "investment-category-row";


        const iconeCategoria =
            obterIconeCategoria(categoria);


        categoriaRow.innerHTML = `

            <td colspan="10">

                <div class="investment-category-header">

                    <div class="investment-category-title">

                        <div class="investment-category-icon">

                            <i class="fa-solid ${iconeCategoria}"></i>

                        </div>

                        <strong>
                            ${escaparHTML(categoria)}
                        </strong>

                        <span>
                            ${grupo.length}
                            ${grupo.length === 1 ? "ativo" : "ativos"}
                        </span>
                    </div>
                    <div class="investment-category-summary">
                        <span>Saldo <strong>${formatarMoeda(grupo.reduce((soma, item) => {
                            const cat = normalizarCategoria(item);
                            return soma + (ehRendaFixa(cat) ? obterValorAtualRendaFixa(item) : Number(item.preco_atual || item.preco_medio || 0) * Number(item.quantidade || 0));
                        }, 0))}</strong></span>
                        <button type="button" class="investment-category-toggle" aria-label="Recolher categoria" title="Recolher categoria"><i class="fa-solid fa-chevron-up"></i></button>
                    </div>

                </div>

            </td>

        `;


        lista.appendChild(categoriaRow);

        // Cabeçalho das colunas repetido dentro de cada bloco.
        // Assim, quando uma categoria é expandida, ela já mostra
        // exatamente quais informações pertencem às linhas abaixo.
        const colunasRow = document.createElement("tr");
        colunasRow.className = "investment-category-columns";
        colunasRow.innerHTML = `
            <th>Ativo</th>
            <th>Tipo</th>
            <th>Quantidade</th>
            <th>Preço médio</th>
            <th>Preço atual</th>
            <th>Variação</th>
            <th>Rentabilidade</th>
            <th>Saldo</th>
            <th>% atual</th>
            <th>Ações</th>
        `;
        lista.appendChild(colunasRow);


        // ====================================================
        // INVESTIMENTOS DO GRUPO
        // ====================================================

        grupo.forEach(investimento => {

            const categoriaAtual =
                normalizarCategoria(investimento);


            const rendaFixa =
                ehRendaFixa(categoriaAtual);


            const ticker =
                String(
                    investimento.ticker || ""
                )
                    .trim()
                    .toUpperCase();


            const nome =
                investimento.nome ||
                ticker ||
                "Investimento";


            const quantidade =
                Number(
                    investimento.quantidade
                ) || 0;


            // =================================================
            // PREÇO MÉDIO
            // =================================================

            const precoMedio =
                Number(
                    investimento.preco_compra ||
                    investimento.preco_medio
                ) || 0;


            // =================================================
            // PREÇO / VALOR ATUAL
            // =================================================

            let precoAtual = 0;

            let valorAtual = 0;


            if (rendaFixa) {

                valorAtual =
                    obterValorAtualRendaFixa(
                        investimento
                    );

                precoAtual =
                    valorAtual;

            } else {

                const cotacao =
                    cotacoes[ticker];


                precoAtual =
                    cotacao
                        ? Number(cotacao.preco)
                        : Number(
                            investimento.preco_atual
                        ) || precoMedio;


                valorAtual =
                    precoAtual * quantidade;

            }


            // =================================================
            // VALOR INVESTIDO
            // =================================================

            let valorInvestido = 0;


            if (rendaFixa) {

                valorInvestido =
                    Number(
                        investimento.valor_aplicado
                    ) ||
                    precoMedio ||
                    0;

            } else {

                valorInvestido =
                    precoMedio * quantidade;

            }


            // =================================================
            // RENTABILIDADE
            // =================================================

            let rentabilidade = 0;


            if (valorInvestido > 0) {

                rentabilidade =
                    (
                        (valorAtual - valorInvestido) /
                        valorInvestido
                    ) * 100;

            }


            const classeRentabilidade =
                rentabilidade >= 0
                    ? "profit"
                    : "loss";


            const textoRentabilidade =
                `${
                    rentabilidade >= 0
                        ? "+"
                        : ""
                }${formatarPercentual(
                    rentabilidade
                )}`;


            // =================================================
            // TIPO
            // =================================================

            const tipo =
                obterNomeTipo(
                    investimento.tipo ||
                    categoriaAtual
                );


            // =================================================
            // QUANTIDADE
            // =================================================

            const quantidadeTexto =
                rendaFixa
                    ? "—"
                    : formatarQuantidade(
                        quantidade
                    );


            // =================================================
            // NOME EXIBIDO
            // =================================================

            // Para renda fixa, o ticker RF-... é apenas um
            // identificador interno e nunca deve aparecer na tela.
            const identificador =
                rendaFixa
                    ? nome
                    : ticker || nome;


            // =================================================
            // LINHA
            // =================================================

            const tr =
                document.createElement("tr");


            tr.className =
                "investment-row";


            tr.innerHTML = `

                <td>

                    <div class="investment-asset">

                        ${renderizarLogoAtivo(
                            investimento,
                            categoriaAtual,
                            nome
                        )}


                        <div class="investment-asset-info">

                            <strong>
                                ${escaparHTML(
                                    identificador
                                )}
                            </strong>

                            <span>
                                ${escaparHTML(
                                    nome
                                )}
                            </span>

                        </div>

                    </div>

                </td>


                <td>

                    <span class="investment-type">

                        ${escaparHTML(
                            tipo
                        )}

                    </span>

                </td>


                <td>

                    ${quantidadeTexto}

                </td>


                <td>

                    ${formatarMoeda(
                        precoMedio
                    )}

                </td>


                <td>

                    ${formatarMoeda(
                        precoAtual
                    )}

                </td>


                <td>

                    <span class="investment-variation ${valorAtual - valorInvestido >= 0 ? "profit" : "loss"}">
                        ${valorAtual - valorInvestido >= 0 ? "+" : ""}${formatarMoeda(valorAtual - valorInvestido)}
                    </span>

                </td>

                <td>
                    <span class="${classeRentabilidade}">${textoRentabilidade}</span>
                </td>

                <td><strong>${formatarMoeda(valorAtual)}</strong></td>

                <td>${(() => {
                    const totalCarteira = calcularTotaisCarteira();
                    const percentualAtual = totalCarteira > 0 ? (valorAtual / totalCarteira) * 100 : 0;
                    return formatarPercentual(percentualAtual);
                })()}</td>

                <td>
                    <div class="investment-actions">
                        <button type="button" class="buy-investment" data-id="${investimento.id}" title="Comprar / adicionar posição" aria-label="Comprar / adicionar posição">
                            <i class="fa-solid fa-cart-plus"></i>
                            <span>Comprar</span>
                        </button>

                        <button
                            type="button"
                            class="edit-investment"
                            data-id="${investimento.id}"
                            title="Editar investimento"
                            aria-label="Editar investimento"
                        >

                            <i class="fa-solid fa-pen"></i>

                        </button>


                        <button
                            type="button"
                            class="delete-investment"
                            data-id="${investimento.id}"
                            title="Excluir investimento"
                            aria-label="Excluir investimento"
                        >

                            <i class="fa-solid fa-trash"></i>

                        </button>

                    </div>

                </td>

            `;


            lista.appendChild(tr);

        });

        const toggle = categoriaRow.querySelector(".investment-category-toggle");
        const chave = `fintrackCategoriaAberta:${categoria}`;
        const estadoSalvo = localStorage.getItem(chave);
        const aberto = estadoSalvo === null ? true : estadoSalvo === "1";
        const linhasGrupo = [];
        let proxima = categoriaRow.nextElementSibling;
        while (proxima && !proxima.classList.contains("investment-category-row")) {
            linhasGrupo.push(proxima);
            proxima = proxima.nextElementSibling;
        }

        const aplicarEstado = (mostrar) => {
            linhasGrupo.forEach(linha => {
                linha.style.display = mostrar ? "" : "none";
            });

            categoriaRow.classList.toggle("is-collapsed", !mostrar);

            if (toggle) {
                toggle.classList.toggle("collapsed", !mostrar);
                toggle.innerHTML = `<i class="fa-solid fa-chevron-${mostrar ? "up" : "down"}"></i>`;
                toggle.setAttribute("aria-label", mostrar ? "Recolher categoria" : "Expandir categoria");
                toggle.setAttribute("title", mostrar ? "Recolher categoria" : "Expandir categoria");
            }
        };

        const alternarCategoria = () => {
            const agoraAberto = !categoriaRow.classList.contains("is-collapsed");
            localStorage.setItem(chave, agoraAberto ? "0" : "1");
            aplicarEstado(!agoraAberto);
        };

        aplicarEstado(aberto);

        // O bloco inteiro é clicável, não apenas a setinha.
        categoriaRow.addEventListener("click", alternarCategoria);

        toggle?.addEventListener("click", (evento) => {
            evento.stopPropagation();
            alternarCategoria();
        });

    });

}// ============================================================
// TIPO DO ATIVO
// ============================================================

function obterNomeTipo(tipo) {

    const tipos = {

        acao:
            "Ação",

        acoes:
            "Ação",

        fii:
            "FII",

        fiis:
            "FII",

        etf:
            "ETF",

        bdr:
            "BDR",

        renda_fixa:
            "Renda Fixa",

        criptomoeda:
            "Cripto",

        cripto:
            "Cripto"

    };


    return tipos[
        String(tipo || "")
            .toLowerCase()
    ] || "Investimento";

}


// ============================================================
// ATUALIZAR RESUMO
// ============================================================

function atualizarResumo(lista) {
    let patrimonio = 0;
    let investido = 0;

    lista.forEach(investimento => {
        const categoria = normalizarCategoria(investimento);
        if (ehRendaFixa(categoria)) {
            investido += Number(investimento.valor_aplicado) || Number(investimento.preco_compra) || 0;
            patrimonio += obterValorAtualRendaFixa(investimento);
            return;
        }

        const ticker = String(investimento.ticker || "").trim().toUpperCase();
        const cotacao = cotacoes[ticker];
        const quantidade = Number(investimento.quantidade) || 0;
        const precoCompra = Number(investimento.preco_compra || investimento.preco_medio) || 0;
        const precoAtual = cotacao ? Number(cotacao.preco) : Number(investimento.preco_atual) || 0;
        investido += precoCompra * quantidade;
        patrimonio += precoAtual > 0 ? precoAtual * quantidade : precoCompra * quantidade;
    });

    const lucro = patrimonio - investido;
    const rentabilidade = investido > 0 ? (lucro / investido) * 100 : 0;

    const patrimonioEl = document.getElementById("patrimonioAtual");
    const investidoEl = document.getElementById("totalInvestido");
    const rentabilidadeEl = document.getElementById("rentabilidade");
    const ativosEl = document.getElementById("totalAtivos");

    if (patrimonioEl) patrimonioEl.textContent = formatarMoeda(patrimonio);
    if (investidoEl) investidoEl.textContent = formatarMoeda(investido);
    if (rentabilidadeEl) {
        rentabilidadeEl.textContent = `${rentabilidade >= 0 ? "+" : ""}${formatarPercentual(rentabilidade)}`;
        rentabilidadeEl.classList.remove("profit", "loss");
        rentabilidadeEl.classList.add(rentabilidade >= 0 ? "profit" : "loss");
    }
    if (ativosEl) {
        const ativosUnicos = new Set(lista.map(item => {
            const categoria = normalizarCategoria(item);
            return ehRendaFixa(categoria) ? `${categoria}:${item.id}` : String(item.ticker || "").trim().toUpperCase();
        }).filter(Boolean));
        ativosEl.textContent = ativosUnicos.size;
    }
}

// ============================================================
// EXCLUIR INVESTIMENTO
// ============================================================

async function excluirInvestimento(id) {

    const user = await obterUsuario();
    if (!user) return;

    try {
        const { error } = await db
            .from("investimentos")
            .delete()
            .eq("id", id)
            .eq("user_id", user.id);

        if (error) throw error;

        await carregarInvestimentos();
        fecharModalExclusao();
        mostrarMensagem("Investimento excluído!", "O investimento foi removido da sua carteira.", "success");
    } catch (erro) {
        console.error("Erro ao excluir investimento:", erro);
        fecharModalExclusao();
        mostrarMensagem(
            "Não foi possível excluir",
            erro.message || "Ocorreu um erro ao remover o investimento.",
            "error"
        );
    }
}


// ============================================================
// MODAL DE EXCLUSÃO
// ============================================================

const exclusaoInvestimentoModal = document.getElementById("exclusaoInvestimentoModal");
const confirmarExclusaoInvestimento = document.getElementById("confirmarExclusaoInvestimento");
const cancelarExclusaoInvestimento = document.getElementById("cancelarExclusaoInvestimento");

function abrirModalExclusao(id) {
    const investimento = investimentos.find(item => String(item.id) === String(id));
    if (!investimento || !exclusaoInvestimentoModal) return;

    investimentoExclusaoId = investimento.id;

    const titulo = document.getElementById("tituloExclusaoInvestimento");
    const texto = document.getElementById("textoExclusaoInvestimento");

    if (titulo) titulo.textContent = `Excluir ${String(investimento.ticker || "investimento").toUpperCase()}?`;
    if (texto) texto.textContent = ehRendaFixa(investimento)
        ? `Você está prestes a remover ${investimento.nome || "este investimento"} da sua carteira. Essa ação não pode ser desfeita.`
        : `Você está prestes a remover ${formatarQuantidade(investimento.quantidade)} cota(s) de ${String(investimento.ticker || "ativo").toUpperCase()} da sua carteira. Essa ação não pode ser desfeita.`;

    exclusaoInvestimentoModal.classList.add("active");
    exclusaoInvestimentoModal.setAttribute("aria-hidden", "false");
}

function fecharModalExclusao() {
    if (!exclusaoInvestimentoModal) return;
    exclusaoInvestimentoModal.classList.remove("active");
    exclusaoInvestimentoModal.setAttribute("aria-hidden", "true");
    investimentoExclusaoId = null;
}

if (confirmarExclusaoInvestimento) {
    confirmarExclusaoInvestimento.addEventListener("click", async () => {
        if (!investimentoExclusaoId) return;
        confirmarExclusaoInvestimento.disabled = true;
        confirmarExclusaoInvestimento.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Excluindo...';
        try {
            await excluirInvestimento(investimentoExclusaoId);
        } finally {
            confirmarExclusaoInvestimento.disabled = false;
            confirmarExclusaoInvestimento.innerHTML = '<i class="fa-solid fa-trash-can"></i> Excluir investimento';
        }
    });
}

if (cancelarExclusaoInvestimento) {
    cancelarExclusaoInvestimento.addEventListener("click", fecharModalExclusao);
}

document.addEventListener("click", event => {
    const comprar = event.target.closest(".buy-investment");
    if (comprar?.dataset.id) {
        abrirModalParaComprar(comprar.dataset.id);
        return;
    }

    const editar = event.target.closest(".edit-investment");
    if (editar?.dataset.id) {
        abrirModalEdicao(editar.dataset.id);
        return;
    }

    const excluir = event.target.closest(".delete-investment");
    if (excluir?.dataset.id) {
        abrirModalExclusao(excluir.dataset.id);
    }
});

if (exclusaoInvestimentoModal) {
    exclusaoInvestimentoModal.addEventListener("click", event => {
        if (event.target === exclusaoInvestimentoModal) fecharModalExclusao();
    });
}


// ============================================================
// MODAL
// ============================================================

const investimentoModal =
    document.getElementById(
        "investimentoModal"
    );


// ============================================================
// ABRIR MODAL
// ============================================================

function configurarModalAdicao() {
    modoEdicaoInvestimentoId = null;
    ativoSelecionado = null;

    const titulo = document.getElementById("tituloModalInvestimento");
    const subtitulo = document.getElementById("subtituloModalInvestimento");
    const ticker = document.getElementById("ticker");
    const tipo = document.getElementById("tipoAtivo");
    const categoria = document.getElementById("categoriaInvestimento");
    const quantidade = document.getElementById("quantidade");
    const precoEdicao = document.getElementById("precoCompraEdicao");
    const custos = document.getElementById("custosOperacao");
    const botao = document.getElementById("salvarInvestimento");
    const dataCompra = document.getElementById("dataCompra");
    const form = document.getElementById("formInvestimento");

    if (form) form.style.display = "block";
    if (titulo) titulo.textContent = "Adicionar Lançamento";
    if (subtitulo) subtitulo.textContent = "";
    if (ticker) { ticker.value = ""; ticker.readOnly = false; ticker.placeholder = "Selecionar"; }
    if (tipo) tipo.value = "auto";
    if (categoria) categoria.value = "Ações";
    if (quantidade) quantidade.value = "1";
    if (dataCompra) dataCompra.value = new Date().toISOString().slice(0, 10);
    if (precoEdicao) precoEdicao.value = "";
    if (custos) custos.value = "0";

    ["nomeInvestimento", "emissor", "rentabilidadeInvestimento", "valorAplicado", "valorAtualRendaFixa", "vencimento", "precoCompraMoeda", "precoAtualMoeda", "cambioCompra", "cambioAtual", "puCompraTesouro", "puAtualTesouro", "taxaTesouro"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = "";
    });

    const qtdTesouro = document.getElementById("quantidadeTesouro");
    if (qtdTesouro) qtdTesouro.value = "0.01";
    const moeda = document.getElementById("moedaInvestimento");
    if (moeda) moeda.value = "USD";
    const tipoTesouro = document.getElementById("tipoTesouro");
    if (tipoTesouro) tipoTesouro.value = "Selic";
    const tipoRenda = document.getElementById("tipoRendaFixa");
    if (tipoRenda) tipoRenda.value = "CDB";
    const indexador = document.getElementById("indexador");
    if (indexador) indexador.value = "CDI";

    if (botao) botao.innerHTML = '<i class="fa-solid fa-plus"></i> Adicionar Lançamento';
    document.querySelectorAll(".investment-operation").forEach(btn => {
        const ativo = btn.dataset.operation === "compra";
        btn.classList.toggle("active", ativo);
        btn.setAttribute("aria-pressed", ativo ? "true" : "false");
    });

    atualizarCamposPorCategoria();
    atualizarTotalLancamento();
}

function selecionarCategoriaInvestimento(categoria) {
    const categoriaInput = document.getElementById("categoriaInvestimento");
    if (categoriaInput) categoriaInput.value = categoria;
    atualizarCamposPorCategoria();
}

function abrirSeletorCategoriaInvestimento() {
    // Mantido por compatibilidade com versões anteriores do modal.
    const form = document.getElementById("formInvestimento");
    if (form) form.style.display = "block";
}

function configurarSeletorTipoInvestimento() {
    document.querySelectorAll(".investment-category-card").forEach(card => {
        card.addEventListener("click", () => selecionarCategoriaInvestimento(card.dataset.categoria));
    });
}

configurarSeletorTipoInvestimento();

function abrirModalInvestimento() {
    if (!investimentoModal) return;
    configurarModalAdicao();
    investimentoModal.classList.add("active");
    setTimeout(() => document.getElementById("ticker")?.focus(), 80);
}

async function abrirModalEdicao(id) {
    const investimento = investimentos.find(item => String(item.id) === String(id));
    if (!investimento || !investimentoModal) return;

    modoEdicaoInvestimentoId = investimento.id;
    ativoSelecionado = null;

    const categoria = normalizarCategoria(investimento);
    const rendaFixa = ["Renda Fixa", "CDB", "LCI/LCA", "Fundos"].includes(categoria);
    const ehTesouro = categoria === "Tesouro Direto";
    const ehInternacional = ["Stocks", "ETFs Internacionais", "REITs", "Fundos em Dólar"].includes(categoria);
    const titulo = document.getElementById("tituloModalInvestimento");
    const subtitulo = document.getElementById("subtituloModalInvestimento");
    const ticker = document.getElementById("ticker");
    const tipo = document.getElementById("tipoAtivo");
    const categoriaInput = document.getElementById("categoriaInvestimento");
    const quantidade = document.getElementById("quantidade");
    const precoGroup = document.getElementById("precoCompraGroup");
    const precoEdicao = document.getElementById("precoCompraEdicao");
    const botao = document.getElementById("salvarInvestimento");

    if (titulo) titulo.textContent = `Editar ${investimento.nome || String(investimento.ticker || "investimento").toUpperCase()}`;
    if (categoriaInput) categoriaInput.value = categoria;
    if (ticker) { ticker.value = ehInternacional || CATEGORIAS_BRAPI.has(categoria) ? String(investimento.ticker || "").toUpperCase() : ""; ticker.readOnly = CATEGORIAS_BRAPI.has(categoria) || ehInternacional; }
    if (tipo) tipo.value = investimento.tipo || "auto";
    if (quantidade) quantidade.value = Number(investimento.quantidade) || 1;
    if (precoGroup) precoGroup.style.display = rendaFixa ? "none" : "block";
    if (precoEdicao) precoEdicao.value = Number(investimento.preco_compra || investimento.preco_medio) || "";

    if (ehTesouro) {
        document.getElementById("nomeInvestimento").value = investimento.nome || "";
        document.getElementById("vencimento").value = investimento.vencimento || "";
        if (subtitulo) subtitulo.textContent = "Altere o título, a quantidade, o PU e a taxa contratada.";
    } else if (ehInternacional) {
        document.getElementById("moedaInvestimento").value = investimento.moeda || "USD";
        document.getElementById("precoCompraMoeda").value = investimento.preco_compra_usd ?? "";
        document.getElementById("precoAtualMoeda").value = investimento.preco_atual_usd ?? "";
        document.getElementById("cambioCompra").value = investimento.cambio_compra ?? "";
        document.getElementById("cambioAtual").value = investimento.cambio_atual ?? "";
        if (subtitulo) subtitulo.textContent = "Altere quantidade, preço em moeda e câmbio.";
    } else if (rendaFixa) {
        document.getElementById("nomeInvestimento").value = investimento.nome || "";
        document.getElementById("emissor").value = investimento.emissor || "";
        document.getElementById("indexador").value = investimento.indexador || investimento.tipo_rentabilidade || "CDI";
        document.getElementById("rentabilidadeInvestimento").value = investimento.rentabilidade ?? "";
        document.getElementById("valorAplicado").value = investimento.valor_aplicado ?? investimento.preco_compra ?? "";
        document.getElementById("valorAtualRendaFixa").value = obterValorAtualRendaFixa(investimento);
        document.getElementById("vencimento").value = investimento.vencimento || "";
        document.getElementById("liquidez").value = investimento.liquidez || "Diária";
        if (subtitulo) subtitulo.textContent = "Altere os dados da sua aplicação.";
    } else if (subtitulo) {
        subtitulo.textContent = "Altere a quantidade, o tipo ou o preço médio da sua posição.";
    }

    if (botao) botao.innerHTML = '<i class="fa-solid fa-check"></i> Salvar alterações';
    atualizarCamposPorCategoria();
    const etapaEdicao = document.getElementById("etapaCategoriaInvestimento");
    const formEdicao = document.getElementById("formInvestimento");
    if (etapaEdicao) etapaEdicao.style.display = "none";
    if (formEdicao) formEdicao.style.display = "block";
    document.getElementById("categoriaSelecionadaLabel") && (document.getElementById("categoriaSelecionadaLabel").textContent = categoria);
    document.getElementById("dataCompra") && (document.getElementById("dataCompra").value = investimento.data_compra || "");
    document.getElementById("percentualIdeal") && (document.getElementById("percentualIdeal").value = investimento.percentual_ideal ?? "");
    document.getElementById("observacaoInvestimento") && (document.getElementById("observacaoInvestimento").value = investimento.observacao || "");
    document.getElementById("tipoTesouro") && (document.getElementById("tipoTesouro").value = investimento.tipo_tesouro || "Selic");
    document.getElementById("quantidadeTesouro") && (document.getElementById("quantidadeTesouro").value = investimento.quantidade || "0.01");
    document.getElementById("puCompraTesouro") && (document.getElementById("puCompraTesouro").value = investimento.preco_compra || "");
    document.getElementById("puAtualTesouro") && (document.getElementById("puAtualTesouro").value = investimento.preco_atual || "");
    document.getElementById("taxaTesouro") && (document.getElementById("taxaTesouro").value = investimento.taxa_tesouro ?? "");
    document.getElementById("moedaInvestimento") && (document.getElementById("moedaInvestimento").value = investimento.moeda || "USD");
    document.getElementById("precoCompraMoeda") && (document.getElementById("precoCompraMoeda").value = investimento.preco_compra_usd ?? "");
    document.getElementById("precoAtualMoeda") && (document.getElementById("precoAtualMoeda").value = investimento.preco_atual_usd ?? "");
    document.getElementById("cambioCompra") && (document.getElementById("cambioCompra").value = investimento.cambio_compra ?? "");
    document.getElementById("cambioAtual") && (document.getElementById("cambioAtual").value = investimento.cambio_atual ?? "");
    investimentoModal.classList.add("active");

    if (CATEGORIAS_BRAPI.has(categoria)) {
        try { await atualizarPreviewCotacao(); } catch (erro) { console.error("Erro ao carregar cotação para edição:", erro); }
    }
}

function fecharModalInvestimento() {
    if (!investimentoModal) return;

    investimentoModal.classList.remove("active");
    modoEdicaoInvestimentoId = null;
    ativoSelecionado = null;

    const form = document.getElementById("formInvestimento");
    if (form) form.reset();

    const categoria = document.getElementById("categoriaInvestimento");
    const ticker = document.getElementById("ticker");
    const tipo = document.getElementById("tipoAtivo");
    const quantidade = document.getElementById("quantidade");
    const precoGroup = document.getElementById("precoCompraGroup");
    const precoEdicao = document.getElementById("precoCompraEdicao");
    const preview = document.getElementById("quotePreview");
    const titulo = document.getElementById("tituloModalInvestimento");
    const subtitulo = document.getElementById("subtituloModalInvestimento");
    const botao = document.getElementById("salvarInvestimento");

    if (categoria) categoria.value = "Ações";
    if (ticker) { ticker.value = ""; ticker.readOnly = false; }
    if (tipo) tipo.value = "auto";
    if (quantidade) quantidade.value = "1";
    if (precoGroup) precoGroup.style.display = "none";
    if (precoEdicao) precoEdicao.value = "";
    if (titulo) titulo.textContent = "Adicionar Lançamento";
    if (subtitulo) subtitulo.textContent = "";
    if (botao) botao.innerHTML = '<i class="fa-solid fa-plus"></i> Adicionar Lançamento';
    atualizarCamposPorCategoria();
    esconderAutocomplete();
}


function atualizarTotalLancamento() {
    const categoria = document.getElementById("categoriaInvestimento")?.value || "Ações";
    const totalEl = document.getElementById("launchTotalValue");
    if (!totalEl) return;

    let quantidade = Number(document.getElementById("quantidade")?.value) || 0;
    let preco = Number(document.getElementById("precoCompraEdicao")?.value) || 0;
    let custos = Number(document.getElementById("custosOperacao")?.value) || 0;
    let total = quantidade * preco + custos;
    let prefixo = "R$ ";

    if (categoria === "Tesouro Direto") {
        quantidade = Number(document.getElementById("quantidadeTesouro")?.value) || 0;
        preco = Number(document.getElementById("puCompraTesouro")?.value) || 0;
        total = quantidade * preco + custos;
    } else if (["Stocks", "ETFs Internacionais", "REITs", "Fundos em Dólar"].includes(categoria)) {
        preco = Number(document.getElementById("precoCompraMoeda")?.value) || 0;
        total = quantidade * preco + custos;
        prefixo = (document.getElementById("moedaInvestimento")?.value || "USD") === "EUR" ? "€ " : "US$ ";
    } else if (["Renda Fixa", "CDB", "LCI/LCA", "Fundos"].includes(categoria)) {
        total = Number(document.getElementById("valorAplicado")?.value) || 0;
        prefixo = "R$ ";
    }

    if (categoria === "Tesouro Direto" || ["Renda Fixa", "CDB", "LCI/LCA", "Fundos"].includes(categoria)) {
        custos = Number(document.getElementById("custosOperacao")?.value) || 0;
        total += custos;
    }

    totalEl.textContent = prefixo + total.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 8 });
}

function configurarOperacaoLancamento() {
    document.querySelectorAll(".investment-operation").forEach(btn => {
        btn.addEventListener("click", () => {
            if (btn.dataset.operation !== "compra") return;
            document.querySelectorAll(".investment-operation").forEach(item => {
                const ativo = item === btn;
                item.classList.toggle("active", ativo);
                item.setAttribute("aria-pressed", ativo ? "true" : "false");
            });
        });
    });

    ["quantidade", "precoCompraEdicao", "custosOperacao", "quantidadeTesouro", "puCompraTesouro", "valorAplicado", "precoCompraMoeda", "moedaInvestimento", "categoriaInvestimento"].forEach(id => {
        document.getElementById(id)?.addEventListener("input", atualizarTotalLancamento);
        document.getElementById(id)?.addEventListener("change", () => {
            atualizarCamposPorCategoria();
            atualizarTotalLancamento();
        });
    });
}

configurarOperacaoLancamento();

// Garante que o total seja recalculado também quando os campos
// forem preenchidos/alterados por código após a seleção do ativo.
document.addEventListener("input", (event) => {
    if (["quantidade", "precoCompraEdicao", "custosOperacao"].includes(event.target?.id)) {
        atualizarTotalLancamento();
    }
});

// ============================================================
// CATEGORIA - CAMPOS DINÂMICOS
// ============================================================

const categoriaInvestimentoInput = document.getElementById("categoriaInvestimento");
if (categoriaInvestimentoInput) {
    categoriaInvestimentoInput.addEventListener("change", atualizarCamposPorCategoria);
}

// ============================================================
// BOTÃO ABRIR
// ============================================================

const abrirModal =
    document.getElementById(
        "abrirModalInvestimento"
    );


if (abrirModal) {

    abrirModal.addEventListener(
        "click",
        abrirModalInvestimento
    );

}


// ============================================================
// BOTÃO ABRIR - ESTADO VAZIO
// ============================================================

const abrirModalVazio =
    document.getElementById(
        "abrirModalVazio"
    );


if (abrirModalVazio) {

    abrirModalVazio.addEventListener(
        "click",
        abrirModalInvestimento
    );

}


// ============================================================
// BOTÃO FECHAR
// ============================================================

const fecharModal =
    document.getElementById(
        "fecharModalInvestimento"
    );


if (fecharModal) {

    fecharModal.addEventListener(
        "click",
        fecharModalInvestimento
    );

}


// ============================================================
// BOTÃO CANCELAR
// ============================================================

const cancelarInvestimento =
    document.getElementById(
        "cancelarInvestimento"
    );


if (cancelarInvestimento) {

    cancelarInvestimento.addEventListener(
        "click",
        fecharModalInvestimento
    );

}


// ============================================================
// CLICAR FORA DO MODAL
// ============================================================

if (investimentoModal) {

    investimentoModal.addEventListener(
        "click",
        event => {

            if (
                event.target ===
                investimentoModal
            ) {

                fecharModalInvestimento();

            }

        }
    );

}


// ============================================================
// ESC FECHA MODAL
// ============================================================

document.addEventListener(
    "keydown",
    event => {

        if (
            event.key ===
            "Escape"
        ) {

            if (investimentoModal?.classList.contains("active")) {
                fecharModalInvestimento();
            }

            if (exclusaoInvestimentoModal?.classList.contains("active")) {
                fecharModalExclusao();
            }

        }

    }
);


// ============================================================
// FORMULÁRIO
// ============================================================

const formInvestimento =
    document.getElementById(
        "formInvestimento"
    );


if (formInvestimento) {

    formInvestimento.addEventListener(
        "submit",
        salvarInvestimento
    );

}


// ============================================================
// ATUALIZAR COTAÇÕES
// ============================================================

const atualizarCotacoes =
    document.getElementById(
        "atualizarCotacoes"
    );


// ============================================================
// Botão de adicionar investimento: usa o botão original do HTML.

if (atualizarCotacoes) {

    atualizarCotacoes.addEventListener(
        "click",
        async () => {

            atualizarCotacoes.classList.add(
                "loading"
            );


            atualizarCotacoes.disabled =
                true;


            try {

                // Limpar cache
                cotacoes = {};


                await carregarInvestimentos();

            }
            catch (erro) {

                console.error(
                    "Erro ao atualizar cotações:",
                    erro
                );

            }
            finally {

                atualizarCotacoes.classList.remove(
                    "loading"
                );


                atualizarCotacoes.disabled =
                    false;

            }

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
        !icon
    ) {

        console.log(
            titulo,
            texto
        );

        return;

    }


    tituloEl.textContent =
        titulo;


    textoEl.textContent =
        texto;


    if (
        tipo ===
        "error"
    ) {

        icon.className =
            "message-icon error";


        icon.innerHTML =
            '<i class="fa-solid fa-xmark"></i>';

    }
    else {

        icon.className =
            "message-icon";


        icon.innerHTML =
            '<i class="fa-solid fa-check"></i>';

    }


    modal.classList.add(
        "active"
    );


    if (fechar) {

        fechar.onclick =
            () => {

                modal.classList.remove(
                    "active"
                );

            };

    }

}


// ============================================================
// FECHAR MODAL DE MENSAGEM CLICANDO FORA
// ============================================================

const mensagemModal =
    document.getElementById(
        "mensagemModal"
    );


if (mensagemModal) {

    mensagemModal.addEventListener(
        "click",
        event => {

            if (
                event.target ===
                mensagemModal
            ) {

                mensagemModal.classList.remove(
                    "active"
                );

            }

        }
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

            try {

                const {
                    error
                } = await db.auth.signOut({
                    scope: "local"
                });


                if (error) {

                    throw error;

                }


                window.location.href =
                    "index.html";

            }
            catch (erro) {

                console.error(
                    "Erro ao sair:",
                    erro
                );


                mostrarMensagem(
                    "Não foi possível sair",
                    erro.message ||
                    "Ocorreu um erro ao sair da conta.",
                    "error"
                );

            }

        }
    );

}


// ============================================================
// MENU LATERAL
// ============================================================

const menuToggle =
    document.getElementById(
        "menuToggle"
    );


const sidebar =
    document.getElementById(
        "sidebar"
    );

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
        menuToggle.querySelector(
            "i"
        );


    if (icon) {

        icon.className =
            aberto
                ? "fa-solid fa-xmark"
                : "fa-solid fa-bars";

    }

}


// ============================================================
// ESTADO DO MENU
// ============================================================

function aplicarEstadoMenu() {

    if (
        !sidebar ||
        !menuToggle
    ) {

        return;

    }


    const estado =
        localStorage.getItem(
            "fintrackMenu"
        );


    const mobile =
        window.innerWidth <= 850;


    if (!mobile) {

        sidebar.classList.remove(
            "open"
        );


        if (
            estado ===
            "fechado"
        ) {

            sidebar.classList.add(
                "collapsed"
            );


            atualizarIconeMenu(
                false
            );

        }
        else {

            sidebar.classList.remove(
                "collapsed"
            );


            atualizarIconeMenu(
                true
            );

        }


        return;

    }


    if (
        estado ===
        "aberto"
    ) {

        sidebar.classList.add(
            "open"
        );


        atualizarIconeMenu(
            true
        );

    }
    else {

        sidebar.classList.remove(
            "open"
        );


        atualizarIconeMenu(
            false
        );

    }

}


// ============================================================
// ALTERNAR MENU
// ============================================================

function alternarMenu() {

    if (
        !sidebar ||
        !menuToggle
    ) {

        return;

    }


    const mobile =
        window.innerWidth <= 850;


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


// ============================================================
// FECHAR MENU MOBILE AO CLICAR EM LINK
// ============================================================

if (sidebar) {

    sidebar.addEventListener(
        "click",
        event => {

            const link =
                event.target.closest(
                    "a"
                );


            if (
                !link ||
                window.innerWidth > 850
            ) {

                return;

            }


            sidebar.classList.remove(
                "open"
            );


            localStorage.setItem(
                "fintrackMenu",
                "fechado"
            );


            atualizarIconeMenu(
                false
            );

        }
    );

}


// ============================================================
// INICIALIZAÇÃO
// ============================================================

async function iniciarInvestimentos() {

    console.log(
        "Iniciando página de investimentos..."
    );


    const user =
        await obterUsuario();


    if (!user) {

        return;

    }


    await carregarUsuario();

    configurarGraficos();

    await carregarInvestimentos();


    console.log(
        "Página de investimentos carregada."
    );

}


// ============================================================
// INICIAR
// ============================================================

document.addEventListener(
    "DOMContentLoaded",
    () => {

        iniciarInvestimentos();

    }
);

// ============================================================
// FINTRACK - AUTOCOMPLETE DE ATIVOS
// ============================================================

const BUSCAR_ATIVOS_URL =
    `${SUPABASE_URL}/functions/v1/buscar-ativos`;


let autocompleteTimeout = null;

let autocompleteController = null;

let ativoSelecionado = null;


// ============================================================
// ELEMENTOS
// ============================================================

const tickerAutocompleteInput =
    document.getElementById("ticker");


const tickerSuggestions =
    document.getElementById(
        "tickerSuggestions"
    );


// ============================================================
// ESCAPAR HTML
// ============================================================

function escaparHTML(valor) {

    return String(
        valor || ""
    )
    .replace(
        /&/g,
        "&amp;"
    )
    .replace(
        /</g,
        "&lt;"
    )
    .replace(
        />/g,
        "&gt;"
    )
    .replace(
        /"/g,
        "&quot;"
    )
    .replace(
        /'/g,
        "&#039;"
    );

}


// ============================================================
// BUSCAR ATIVOS
// ============================================================

async function buscarAtivos(
    termo
) {

    termo =
        termo
            .trim()
            .toUpperCase();


    if (!termo) {

        return [];

    }


    // Cancela uma busca anterior
    // se o usuário digitou novamente.

    if (autocompleteController) {

        autocompleteController.abort();

    }


    autocompleteController =
        new AbortController();


    const url =
        `${BUSCAR_ATIVOS_URL}` +
        `?search=${encodeURIComponent(termo)}`;


    console.log(
        "Buscando ativos:",
        termo
    );


    const { data: sessionData } = await db.auth.getSession();
    const session = sessionData?.session;

    if (!session) {
        console.error("Usuário sem sessão para buscar ativos.");
        return;
    }

    try {

        const resposta =
            await fetch(
                url,
                {
                    method: "GET",

                    headers: {
                        "Authorization":
                            `Bearer ${session?.access_token || SUPABASE_KEY}`,

                        "apikey":
                            SUPABASE_KEY,

                        "Content-Type":
                            "application/json"
                    },

                    signal:
                        autocompleteController.signal
                }
            );


        const dados =
            await resposta.json();


        console.log(
            "Resposta buscar-ativos:",
            dados
        );


        if (!resposta.ok) {

            throw new Error(
                dados.error ||
                "Erro ao buscar ativos."
            );

        }


        if (!dados.success) {

            throw new Error(
                dados.error ||
                "Não foi possível buscar os ativos."
            );

        }


        return Array.isArray(
            dados.results
        )
            ? dados.results
            : [];

    }
    catch (erro) {

        if (
            erro.name ===
            "AbortError"
        ) {

            return [];

        }


        console.error(
            "Erro no autocomplete:",
            erro
        );


        return [];

    }

}


// ============================================================
// MOSTRAR CARREGANDO
// ============================================================

function mostrarAutocompleteLoading() {

    if (!tickerSuggestions) {

        return;

    }


    tickerSuggestions.innerHTML = `

        <div class="ticker-suggestions-loading">

            <i class="fa-solid fa-spinner fa-spin"></i>

            Buscando ativos...

        </div>

    `;


    tickerSuggestions.classList.add(
        "active"
    );

}


// ============================================================
// ESCONDER AUTOCOMPLETE
// ============================================================

function esconderAutocomplete() {

    if (!tickerSuggestions) {

        return;

    }


    tickerSuggestions.classList.remove(
        "active"
    );

}


// ============================================================
// RENDERIZAR SUGESTÕES
// ============================================================

function renderizarSugestoes(
    ativos
) {

    if (!tickerSuggestions) {

        return;

    }


    if (!ativos.length) {

        tickerSuggestions.innerHTML = `

            <div class="ticker-suggestions-empty">

                Nenhum ativo encontrado.

            </div>

        `;


        tickerSuggestions.classList.add(
            "active"
        );


        return;

    }


    tickerSuggestions.innerHTML =
        ativos
            .slice(
                0,
                10
            )
            .map(
                (ativo) => {

                    const ticker =
                        escaparHTML(
                            ativo.ticker
                        );


                    const nome =
                        escaparHTML(
                            ativo.nome ||
                            "Ativo"
                        );


                    const tipo =
                        escaparHTML(
                            obterTipoAutocomplete(
                                ativo
                            )
                        );


                    const categoriaAtivo =
                        ativo.categoria ||
                        ativo.tipo ||
                        "Ações";

                    const logo =
                        obterLogoAtivo(
                            ativo,
                            // O autocomplete pesquisa ativos negociados;
                            // a logo da BRAPI funciona para ações, FIIs, ETFs e BDRs.
                            "Ações"
                        );

                    const iniciais =
                        escaparHTML(
                            obterIniciaisAtivo(
                                ativo,
                                ativo.nome
                            )
                        );

                    const visualLogo = logo
                        ? `
                            <img
                                src="${escaparHTML(logo)}"
                                alt=""
                                loading="lazy"
                                decoding="async"
                                onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
                            >
                            <span style="display:none">${iniciais}</span>
                        `
                        : `<span>${iniciais}</span>`;

                    return `

                        <button
                            type="button"
                            class="ticker-suggestion"
                            data-ticker="${ticker}"
                            data-nome="${nome}"
                        >

                            <div
                                class="ticker-suggestion-icon ticker-suggestion-logo"
                            >
                                ${visualLogo}
                            </div>


                            <div
                                class="ticker-suggestion-info"
                            >

                                <span
                                    class="ticker-suggestion-symbol"
                                >
                                    ${ticker}
                                </span>


                                <span
                                    class="ticker-suggestion-name"
                                >
                                    ${nome}
                                </span>

                            </div>


                            <span
                                class="ticker-suggestion-type"
                            >
                                ${tipo}
                            </span>

                        </button>

                    `;

                }
            )
            .join("");


    tickerSuggestions.classList.add(
        "active"
    );

}


// ============================================================
// TIPO DO ATIVO
// ============================================================

function obterTipoAutocomplete(
    ativo
) {

    const tipo =
        String(
            ativo.tipo ||
            ativo.subType ||
            ""
        )
        .toLowerCase();


    if (
        tipo.includes("fund") ||
        tipo.includes("fii")
    ) {

        return "FII";

    }


    if (
        tipo.includes("bdr")
    ) {

        return "BDR";

    }


    if (
        tipo.includes("etf")
    ) {

        return "ETF";

    }


    if (
        tipo.includes("stock") ||
        tipo.includes("acao")
    ) {

        return "Ação";

    }


    return "Ativo";

}


// ============================================================
// SELECIONAR ATIVO
// ============================================================

async function selecionarAtivo(
    ativo
) {

    if (!tickerAutocompleteInput) {

        return;

    }


    // A seleção manual sempre vence o texto que estava sendo digitado.
    // Incrementamos o ID antes da nova consulta para invalidar qualquer
    // resposta pendente do termo anterior (ex.: VALE).
    ++cotacaoRequestId;
    ativoSelecionado = {
        ...ativo,
        ticker: String(ativo.ticker || "").trim().toUpperCase()
    };

    tickerAutocompleteInput.value =
        ativoSelecionado.ticker;

    // O card da direita deve mostrar o TICKER selecionado (ex.: VALE3),
    // e não apenas o nome comercial do ativo (ex.: VALE).
    const previewAssetName = document.getElementById("previewAssetName");
    const previewAssetSub = document.getElementById("previewAssetSub");
    if (previewAssetName) previewAssetName.textContent = String(ativo.ticker || "").toUpperCase();
    if (previewAssetSub) previewAssetSub.textContent = ativo.nome ? String(ativo.nome) : "Ativo selecionado";

    esconderAutocomplete();


    // ========================================================
    // AGORA CONSULTA O PREÇO
    // ========================================================

    try {

        await atualizarPreviewCotacao();

    }
    catch (erro) {

        console.error(
            "Erro ao consultar ativo selecionado:",
            erro
        );

    }

}


// ============================================================
// CLIQUE NAS SUGESTÕES
// ============================================================

if (tickerSuggestions) {

    tickerSuggestions.addEventListener(
        "click",
        (event) => {

            const botao =
                event.target.closest(
                    ".ticker-suggestion"
                );


            if (!botao) {

                return;

            }


            const ticker =
                botao.dataset.ticker;


            if (!ticker) {

                return;

            }


            selecionarAtivo({

                ticker: ticker,
                nome: botao.dataset.nome || ticker,
                tipo: botao.dataset.tipo || ""

            });

        }
    );

}


// ============================================================
// DIGITAÇÃO
// ============================================================

if (tickerAutocompleteInput) {

    tickerAutocompleteInput.addEventListener(
        "input",
        () => {

            const termo =
                tickerAutocompleteInput.value
                    .trim();


            ativoSelecionado =
                null;


            clearTimeout(
                autocompleteTimeout
            );


            if (!termo) {

                esconderAutocomplete();

                return;

            }


            mostrarAutocompleteLoading();


            autocompleteTimeout =
                setTimeout(
                    async () => {

                        const ativos =
                            await buscarAtivos(
                                termo
                            );


                        renderizarSugestoes(
                            ativos
                        );

                    },
                    300
                );

        }
    );

}


// ============================================================
// FOCUS
// ============================================================

if (tickerAutocompleteInput) {

    tickerAutocompleteInput.addEventListener(
        "focus",
        async () => {

            const termo =
                tickerAutocompleteInput.value
                    .trim();


            if (!termo) {

                return;

            }


            mostrarAutocompleteLoading();


            const ativos =
                await buscarAtivos(
                    termo
                );


            renderizarSugestoes(
                ativos
            );

        }
    );

}


// ============================================================
// CLICAR FORA
// ============================================================

document.addEventListener(
    "click",
    (event) => {

        if (
            !event.target.closest(
                ".ticker-autocomplete"
            )
        ) {

            esconderAutocomplete();

        }

    }
);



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
