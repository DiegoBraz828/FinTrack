/* =========================================================
   FINTRACK — CATEGORIAS GLOBAIS
   Uma única fonte de verdade para Transações e Orçamentos.
   ========================================================= */

const FINTRACK_CATEGORIAS = [
    "Alimentação",
    "Moradia",
    "Transporte",
    "Lazer",
    "Saúde",
    "Educação",
    "Compras",
    "Assinaturas",
    "Contas",
    "Investimentos",
    "Salário",
    "Outros"
];

function normalizarCategoria(categoria) {
    if (categoria === null || categoria === undefined) return "Outros";

    const valor = String(categoria).trim();
    if (!valor) return "Outros";

    const chave = valor
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/\s+/g, " ");

    const aliases = {
        "alimentacao": "Alimentação",
        "comida": "Alimentação",
        "mercado": "Alimentação",
        "supermercado": "Alimentação",

        "moradia": "Moradia",
        "casa": "Moradia",
        "aluguel": "Moradia",

        "transporte": "Transporte",
        "uber": "Transporte",
        "combustivel": "Transporte",
        "gasolina": "Transporte",

        "lazer": "Lazer",
        "saude": "Saúde",
        "educacao": "Educação",
        "compras": "Compras",
        "assinaturas": "Assinaturas",
        "assinatura": "Assinaturas",
        "contas": "Contas",
        "conta": "Contas",
        "investimentos": "Investimentos",
        "investimento": "Investimentos",
        "salario": "Salário",
        "salários": "Salário",
        "salarios": "Salário",
        "outros": "Outros"
    };

    return aliases[chave] ||
        FINTRACK_CATEGORIAS.find(categoriaPadrao =>
            categoriaPadrao.toLowerCase() === valor.toLowerCase()
        ) ||
        valor;
}

function categoriasParaSelect(select, { incluirVazio = true } = {}) {
    if (!select) return;

    const valorAtual = select.value;
    select.innerHTML = "";

    if (incluirVazio) {
        const vazio = document.createElement("option");
        vazio.value = "";
        vazio.textContent = "Selecione uma categoria";
        select.appendChild(vazio);
    }

    FINTRACK_CATEGORIAS.forEach(categoria => {
        const option = document.createElement("option");
        option.value = categoria;
        option.textContent = categoria;
        select.appendChild(option);
    });

    if (valorAtual) {
        select.value = normalizarCategoria(valorAtual);
    }
}
