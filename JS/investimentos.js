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
            maximumFractionDigits: 6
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
            ) || 0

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


    const ticker =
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


    // Evita chamadas simultâneas
    if (carregandoCotacao) {

        return;

    }


    carregandoCotacao =
        true;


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


        if (!cotacao) {

            throw new Error(
                "Não foi possível encontrar esse ativo."
            );

        }


        cotacoes[
            cotacao.ticker
        ] =
            cotacao;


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
// SALVAR INVESTIMENTO
// ============================================================

// ============================================================
// SALVAR INVESTIMENTO
// ============================================================

async function salvarInvestimento(evento) {

    evento.preventDefault();

    const user = await obterUsuario();
    if (!user) return;

    const tickerInput = document.getElementById("ticker");
    const tipoInput = document.getElementById("tipoAtivo");
    const quantidadeInput = document.getElementById("quantidade");
    const precoCompraEdicao = document.getElementById("precoCompraEdicao");
    const botao = document.getElementById("salvarInvestimento");

    const tickerDigitado = tickerInput?.value?.trim()?.toUpperCase() || "";
    const quantidade = Number(quantidadeInput?.value);
    const modoEdicao = Boolean(modoEdicaoInvestimentoId);

    if (!tickerDigitado) {
        mostrarMensagem("Ativo inválido", "Informe o código ou selecione um ativo da lista.", "error");
        return;
    }

    if (!Number.isFinite(quantidade) || quantidade <= 0) {
        mostrarMensagem("Quantidade inválida", "Informe uma quantidade maior que zero.", "error");
        return;
    }

    if (modoEdicao && precoCompraEdicao) {
        const precoEdicao = Number(precoCompraEdicao.value);
        if (!Number.isFinite(precoEdicao) || precoEdicao <= 0) {
            mostrarMensagem("Preço inválido", "Informe um preço de compra válido.", "error");
            return;
        }
    }

    if (botao) {
        botao.disabled = true;
        botao.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${modoEdicao ? "Salvando..." : "Adicionando..."}`;
    }

    try {
        let tickerFinal = tickerDigitado;
        let nomeFinal = tickerDigitado;
        let tipo = tipoInput?.value || "outro";

        if (ativoSelecionado?.ticker && !modoEdicao) {
            tickerFinal = String(ativoSelecionado.ticker).trim().toUpperCase();
            nomeFinal = ativoSelecionado.nome || tickerFinal;
            tipo = ativoSelecionado.tipo || tipo;
        }

        // A cotação já consultada no preview é reaproveitada.
        let cotacao = cotacoes[tickerFinal];
        if (!cotacao) {
            cotacao = await buscarCotacao(tickerFinal);
        }

        if (!cotacao || !Number.isFinite(Number(cotacao.preco)) || Number(cotacao.preco) <= 0) {
            throw new Error(`Não foi possível obter uma cotação válida para ${tickerFinal}.`);
        }

        const precoAtual = Number(cotacao.preco);
        tickerFinal = String(cotacao.ticker || tickerFinal).trim().toUpperCase();
        nomeFinal = cotacao.nome || nomeFinal || tickerFinal;
        cotacoes[tickerFinal] = { ...cotacao, ticker: tickerFinal, preco: precoAtual };

        // ====================================================
        // EDITAR INVESTIMENTO EXISTENTE
        // ====================================================
        if (modoEdicao) {
            const existente = investimentos.find(item => String(item.id) === String(modoEdicaoInvestimentoId));
            if (!existente) throw new Error("O investimento que você tentou editar não foi encontrado.");

            const precoCompra = Number(precoCompraEdicao?.value);
            const { error } = await db
                .from("investimentos")
                .update({
                    quantidade,
                    preco_compra: precoCompra,
                    tipo: tipoInput?.value || existente.tipo || "outro",
                    nome: existente.nome || nomeFinal
                })
                .eq("id", existente.id)
                .eq("user_id", user.id);

            if (error) throw new Error(error.message || "Não foi possível editar o investimento.");

            await carregarInvestimentos();
            fecharModalInvestimento();
            mostrarMensagem("Investimento atualizado!", `${tickerFinal} foi atualizado com sucesso.`, "success");
            return;
        }

        // ====================================================
        // ADICIONAR COTAS
        // ====================================================
        // Se o ativo já existir, não bloqueamos a operação.
        // As novas cotas são somadas à posição e o preço médio é recalculado.
        const existente = investimentos.find(item =>
            String(item.ticker || "").trim().toUpperCase() === tickerFinal
        );

        if (existente) {
            const quantidadeAntiga = Number(existente.quantidade) || 0;
            const precoMedioAntigo = Number(existente.preco_compra) || 0;
            const novaQuantidade = quantidadeAntiga + quantidade;
            const novoPrecoMedio = novaQuantidade > 0
                ? ((quantidadeAntiga * precoMedioAntigo) + (quantidade * precoAtual)) / novaQuantidade
                : precoAtual;

            const { error } = await db
                .from("investimentos")
                .update({
                    quantidade: novaQuantidade,
                    preco_compra: novoPrecoMedio,
                    nome: existente.nome || nomeFinal,
                    tipo: existente.tipo || tipo
                })
                .eq("id", existente.id)
                .eq("user_id", user.id);

            if (error) throw new Error(error.message || "Não foi possível adicionar as novas cotas.");

            await carregarInvestimentos();
            fecharModalInvestimento();
            mostrarMensagem(
                "Cotas adicionadas!",
                `${formatarQuantidade(quantidade)} ${tickerFinal} foram adicionadas à sua posição. O preço médio foi recalculado.`,
                "success"
            );
            return;
        }

        // ====================================================
        // NOVO ATIVO
        // ====================================================
        const registro = {
            user_id: user.id,
            ticker: tickerFinal,
            nome: nomeFinal,
            tipo,
            quantidade,
            preco_compra: precoAtual
        };

        const { error } = await db
            .from("investimentos")
            .insert(registro);

        if (error) throw new Error(error.message || "Erro ao salvar o investimento.");

        await carregarInvestimentos();
        fecharModalInvestimento();
        mostrarMensagem("Investimento adicionado!", `${tickerFinal} foi adicionado à sua carteira.`, "success");

    } catch (erro) {
        console.error("Erro ao salvar investimento:", erro);
        mostrarMensagem(
            modoEdicao ? "Não foi possível salvar" : "Não foi possível adicionar",
            erro.message || "Ocorreu um erro ao salvar o investimento.",
            "error"
        );
    } finally {
        if (botao) {
            botao.disabled = false;
            botao.innerHTML = modoEdicao
                ? `<i class="fa-solid fa-check"></i> Salvar alterações`
                : `<i class="fa-solid fa-check"></i> Adicionar investimento`;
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


        return;

    }


    // ========================================================
    // TICKERS ÚNICOS
    // ========================================================

    const tickers =
        [
            ...new Set(
                investimentos
                    .map(
                        item =>
                            String(
                                item.ticker ||
                                ""
                            )
                                .trim()
                                .toUpperCase()
                    )
                    .filter(Boolean)
            )
        ];


    // ========================================================
    // BUSCAR COTAÇÕES
    // ========================================================

    for (
        const ticker of tickers
    ) {

        try {

            const cotacao =
                await buscarCotacao(
                    ticker
                );


            if (cotacao) {

                cotacoes[ticker] =
                    cotacao;

            }

        }
        catch (erro) {

            console.warn(
                `Não foi possível atualizar ${ticker}:`,
                erro.message
            );

        }

    }


    // ========================================================
    // RENDERIZAR
    // ========================================================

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

}


// ============================================================
// RENDERIZAR TABELA
// ============================================================

function renderizarInvestimentos() {

    const lista =
        document.getElementById(
            "listaInvestimentos"
        );


    if (!lista) {

        return;

    }


    lista.innerHTML =
        "";


    investimentos.forEach(
        investimento => {

            const ticker =
                String(
                    investimento.ticker ||
                    ""
                )
                    .trim()
                    .toUpperCase();


            const cotacao =
                cotacoes[ticker];


            const quantidade =
                Number(
                    investimento.quantidade
                ) || 0;


            // =================================================
            // PREÇO DE ENTRADA
            // =================================================

            const precoCompra =
                Number(
                    investimento.preco_compra
                ) || 0;


            // =================================================
            // PREÇO ATUAL
            // =================================================

            const precoAtual =
                cotacao
                    ? Number(
                        cotacao.preco
                    )
                    : 0;


            // =================================================
            // CÁLCULOS
            // =================================================

            const valorInvestido =
                precoCompra *
                quantidade;


            const patrimonio =
                precoAtual > 0
                    ? precoAtual *
                        quantidade
                    : 0;


            const lucro =
                patrimonio -
                valorInvestido;


            const rentabilidade =
                valorInvestido > 0 &&
                precoAtual > 0
                    ? (
                        lucro /
                        valorInvestido
                    ) * 100
                    : 0;


            const classe =
                lucro >= 0
                    ? "profit"
                    : "loss";


            const sinal =
                lucro >= 0
                    ? "+"
                    : "";


            const tipo =
                obterNomeTipo(
                    investimento.tipo
                );


            const nome =
                cotacao?.nome ||
                investimento.nome ||
                ticker ||
                "Ativo";


            const tr =
                document.createElement(
                    "tr"
                );


            tr.innerHTML = `

                <td>

                    <div class="asset-cell">

                        <div class="asset-icon">

                            ${escaparHTML(
                                ticker.substring(
                                    0,
                                    3
                                )
                            )}

                        </div>

                        <div class="asset-info">

                            <strong>

                                ${escaparHTML(
                                    ticker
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

                    <span class="asset-type">

                        ${escaparHTML(
                            tipo
                        )}

                    </span>

                </td>


                <td>

                    ${formatarQuantidade(
                        quantidade
                    )}

                </td>


                <td>

                    <span class="price">

                        ${formatarMoeda(
                            precoCompra
                        )}

                    </span>

                </td>


                <td>

                    <span class="current-price">

                        ${
                            precoAtual > 0
                                ? formatarMoeda(
                                    precoAtual
                                )
                                : "Indisponível"
                        }

                    </span>

                </td>


                <td>

                    <strong>

                        ${
                            precoAtual > 0
                                ? formatarMoeda(
                                    patrimonio
                                )
                                : "—"
                        }

                    </strong>

                </td>


                <td>

                    <span
                        class="${classe}"
                    >

                        ${
                            precoAtual > 0
                                ? `${sinal}${formatarPercentual(
                                    rentabilidade
                                )}`
                                : "—"
                        }

                    </span>

                </td>


                <td>
                    <div class="investment-actions">
                        <button
                            type="button"
                            class="edit-investment"
                            data-id="${escaparHTML(investimento.id)}"
                            title="Editar investimento"
                            aria-label="Editar investimento"
                        >
                            <i class="fa-solid fa-pen"></i>
                        </button>

                        <button
                            type="button"
                            class="delete-investment"
                            data-id="${escaparHTML(investimento.id)}"
                            title="Excluir investimento"
                            aria-label="Excluir investimento"
                        >
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                </td>

            `;


            lista.appendChild(
                tr
            );

        }
    );

}


// ============================================================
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

    let patrimonio =
        0;


    let investido =
        0;


    lista.forEach(
        investimento => {

            const ticker =
                String(
                    investimento.ticker ||
                    ""
                )
                    .trim()
                    .toUpperCase();


            const cotacao =
                cotacoes[ticker];


            const quantidade =
                Number(
                    investimento.quantidade
                ) || 0;


            // =================================================
            // CORREÇÃO DO ERRO precoCompra
            // =================================================

            const precoCompra =
                Number(
                    investimento.preco_compra
                ) || 0;


            const precoAtual =
                cotacao
                    ? Number(
                        cotacao.preco
                    )
                    : 0;


            investido +=
                precoCompra *
                quantidade;


            if (precoAtual > 0) {

                patrimonio +=
                    precoAtual *
                    quantidade;

            }
            else {

                // Se a cotação estiver indisponível,
                // usamos o valor investido para não
                // zerar o patrimônio visualmente.

                patrimonio +=
                    precoCompra *
                    quantidade;

            }

        }
    );


    const lucro =
        patrimonio -
        investido;


    const rentabilidade =
        investido > 0
            ? (
                lucro /
                investido
            ) * 100
            : 0;


    // ========================================================
    // ELEMENTOS
    // ========================================================

    const patrimonioEl =
        document.getElementById(
            "patrimonioAtual"
        );


    const investidoEl =
        document.getElementById(
            "totalInvestido"
        );


    const rentabilidadeEl =
        document.getElementById(
            "rentabilidade"
        );


    const ativosEl =
        document.getElementById(
            "totalAtivos"
        );


    // ========================================================
    // PATRIMÔNIO
    // ========================================================

    if (patrimonioEl) {

        patrimonioEl.textContent =
            formatarMoeda(
                patrimonio
            );

    }


    // ========================================================
    // INVESTIDO
    // ========================================================

    if (investidoEl) {

        investidoEl.textContent =
            formatarMoeda(
                investido
            );

    }


    // ========================================================
    // RENTABILIDADE
    // ========================================================

    if (rentabilidadeEl) {

        rentabilidadeEl.textContent =
            `${rentabilidade >= 0 ? "+" : ""}${formatarPercentual(
                rentabilidade
            )}`;


        rentabilidadeEl.classList.remove(
            "profit",
            "loss"
        );


        rentabilidadeEl.classList.add(
            rentabilidade >= 0
                ? "profit"
                : "loss"
        );

    }


    // ========================================================
    // ATIVOS
    // ========================================================

    if (ativosEl) {

        const ativosUnicos =
            new Set(
                lista
                    .map(
                        item =>
                            String(
                                item.ticker ||
                                ""
                            )
                                .trim()
                                .toUpperCase()
                    )
                    .filter(Boolean)
            );


        ativosEl.textContent =
            ativosUnicos.size;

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
    if (texto) texto.textContent = `Você está prestes a remover ${formatarQuantidade(investimento.quantidade)} cota(s) da sua carteira. Essa ação não pode ser desfeita.`;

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
    const quantidade = document.getElementById("quantidade");
    const precoGroup = document.getElementById("precoCompraGroup");
    const precoEdicao = document.getElementById("precoCompraEdicao");
    const botao = document.getElementById("salvarInvestimento");

    if (titulo) titulo.textContent = "Adicionar investimento";
    if (subtitulo) subtitulo.textContent = "Pesquise o ativo, confira a cotação e informe quantas cotas você possui.";
    if (ticker) { ticker.value = ""; ticker.readOnly = false; ticker.placeholder = "Digite o ticker ou nome do ativo"; }
    if (tipo) tipo.value = "auto";
    if (quantidade) quantidade.value = "1";
    if (precoGroup) precoGroup.style.display = "none";
    if (precoEdicao) precoEdicao.value = "";
    if (botao) botao.innerHTML = '<i class="fa-solid fa-check"></i> Adicionar investimento';

    const preview = document.getElementById("quotePreview");
    if (preview) preview.innerHTML = '<div class="quote-loading"><i class="fa-solid fa-chart-line"></i> Digite o código ou nome do ativo para consultar a cotação.</div>';
}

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

    const titulo = document.getElementById("tituloModalInvestimento");
    const subtitulo = document.getElementById("subtituloModalInvestimento");
    const ticker = document.getElementById("ticker");
    const tipo = document.getElementById("tipoAtivo");
    const quantidade = document.getElementById("quantidade");
    const precoGroup = document.getElementById("precoCompraGroup");
    const precoEdicao = document.getElementById("precoCompraEdicao");
    const botao = document.getElementById("salvarInvestimento");

    if (titulo) titulo.textContent = `Editar ${String(investimento.ticker || "investimento").toUpperCase()}`;
    if (subtitulo) subtitulo.textContent = "Altere a quantidade, o tipo ou o preço médio da sua posição.";
    if (ticker) { ticker.value = String(investimento.ticker || "").toUpperCase(); ticker.readOnly = true; }
    if (tipo) tipo.value = investimento.tipo || "auto";
    if (quantidade) quantidade.value = Number(investimento.quantidade) || 1;
    if (precoGroup) precoGroup.style.display = "block";
    if (precoEdicao) precoEdicao.value = Number(investimento.preco_compra) || "";
    if (botao) botao.innerHTML = '<i class="fa-solid fa-check"></i> Salvar alterações';

    investimentoModal.classList.add("active");

    try {
        await atualizarPreviewCotacao();
    } catch (erro) {
        console.error("Erro ao carregar cotação para edição:", erro);
    }
}

function fecharModalInvestimento() {
    if (!investimentoModal) return;

    investimentoModal.classList.remove("active");
    modoEdicaoInvestimentoId = null;
    ativoSelecionado = null;

    const form = document.getElementById("formInvestimento");
    const ticker = document.getElementById("ticker");
    const quantidade = document.getElementById("quantidade");
    const tipo = document.getElementById("tipoAtivo");
    const precoGroup = document.getElementById("precoCompraGroup");
    const precoEdicao = document.getElementById("precoCompraEdicao");
    const preview = document.getElementById("quotePreview");
    const titulo = document.getElementById("tituloModalInvestimento");
    const subtitulo = document.getElementById("subtituloModalInvestimento");
    const botao = document.getElementById("salvarInvestimento");

    if (form) form.reset();
    if (ticker) { ticker.value = ""; ticker.readOnly = false; }
    if (tipo) tipo.value = "auto";
    if (quantidade) quantidade.value = "1";
    if (precoGroup) precoGroup.style.display = "none";
    if (precoEdicao) precoEdicao.value = "";
    if (titulo) titulo.textContent = "Adicionar investimento";
    if (subtitulo) subtitulo.textContent = "Pesquise o ativo, confira a cotação e informe quantas cotas você possui.";
    if (botao) botao.innerHTML = '<i class="fa-solid fa-check"></i> Adicionar investimento';
    if (preview) preview.innerHTML = '<div class="quote-loading"><i class="fa-solid fa-chart-line"></i> Digite o código ou nome do ativo para consultar a cotação.</div>';
    esconderAutocomplete();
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


                    const icone =
                        escaparHTML(
                            ativo.ticker
                                ?.substring(
                                    0,
                                    3
                                )
                                .toUpperCase()
                        );


                    return `

                        <button
                            type="button"
                            class="ticker-suggestion"
                            data-ticker="${ticker}"
                        >

                            <div
                                class="ticker-suggestion-icon"
                            >
                                ${icone}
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


    ativoSelecionado =
        ativo;


    tickerAutocompleteInput.value =
        ativo.ticker;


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

                ticker:
                    ticker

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
