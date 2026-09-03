"use strict";

(function () {

    const STORAGE_KEY = "fintrackValoresOcultos";

    function estaOculto() {
        return localStorage.getItem(STORAGE_KEY) === "true";
    }

    function salvarEstado(oculto) {
        localStorage.setItem(STORAGE_KEY, oculto ? "true" : "false");
    }

    function mascararValores() {
        const elementos = document.querySelectorAll(
            "h1, h2, h3, h4, h5, h6, strong, span, p, small, td, th, div"
        );

        elementos.forEach(elemento => {

            if (elemento.children.length > 0) return;

            const texto = elemento.textContent.trim();

            if (!texto.includes("R$")) return;

            if (elemento.dataset.valorOriginal === undefined) {
                elemento.dataset.valorOriginal = elemento.textContent;
            }

            elemento.textContent = "R$ •••••";
        });
    }

    function mostrarValores() {
        const elementos = document.querySelectorAll("[data-valor-original]");

        elementos.forEach(elemento => {
            elemento.textContent = elemento.dataset.valorOriginal;
        });
    }

    function atualizarOlho() {

        const oculto = estaOculto();

        if (oculto) {
            mascararValores();
        } else {
            mostrarValores();
        }

        const olhos = document.querySelectorAll(".fintrack-olho-valores");

        olhos.forEach(olho => {
            olho.innerHTML = oculto
                ? '<i class="fa-solid fa-eye-slash"></i>'
                : '<i class="fa-solid fa-eye"></i>';

            olho.setAttribute(
                "aria-label",
                oculto ? "Mostrar valores" : "Esconder valores"
            );

            olho.title = oculto
                ? "Mostrar valores"
                : "Esconder valores";
        });
    }

    function criarBotao() {

        if (document.querySelector(".fintrack-olho-valores")) return;

        const botao = document.createElement("button");

        botao.type = "button";
        botao.className = "fintrack-olho-valores";

        botao.addEventListener("click", function () {

            const novoEstado = !estaOculto();

            salvarEstado(novoEstado);

            atualizarOlho();
        });

        document.body.appendChild(botao);

        atualizarOlho();
    }

    function iniciar() {

        criarBotao();

        /*
         * Alguns valores são carregados depois pelo Supabase.
         * Por isso verificamos novamente após o carregamento.
         */
        setTimeout(atualizarOlho, 500);
        setTimeout(atualizarOlho, 1500);
        setTimeout(atualizarOlho, 3000);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", iniciar);
    } else {
        iniciar();
    }

})();