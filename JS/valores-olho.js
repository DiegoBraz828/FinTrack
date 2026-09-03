"use strict";

(function () {

    const STORAGE_KEY = "fintrackValoresOcultos";

    function estaOculto() {
        return localStorage.getItem(STORAGE_KEY) === "true";
    }

    function salvarEstado(oculto) {
        localStorage.setItem(
            STORAGE_KEY,
            oculto ? "true" : "false"
        );
    }

    function mascararValores() {

        const elementos = document.querySelectorAll(
            "h1, h2, h3, h4, h5, h6, strong, span, p, small, td, th, div"
        );

        elementos.forEach(function (elemento) {

            if (elemento.children.length > 0) {
                return;
            }

            const texto = elemento.textContent.trim();

            if (!texto.includes("R$")) {
                return;
            }

            if (elemento.dataset.valorOriginal === undefined) {
                elemento.dataset.valorOriginal =
                    elemento.textContent;
            }

            elemento.textContent = "R$ •••••";
        });
    }

    function mostrarValores() {

        const elementos =
            document.querySelectorAll("[data-valor-original]");

        elementos.forEach(function (elemento) {

            elemento.textContent =
                elemento.dataset.valorOriginal;

        });
    }

    function atualizarOlho() {

        const oculto = estaOculto();

        if (oculto) {
            mascararValores();
        } else {
            mostrarValores();
        }

        const olho =
            document.getElementById("btnOlhoValores");

        if (!olho) return;

        if (oculto) {

            olho.innerHTML =
                '<i class="fa-solid fa-eye-slash"></i>';

            olho.setAttribute(
                "aria-label",
                "Mostrar valores"
            );

            olho.title = "Mostrar valores";

        } else {

            olho.innerHTML =
                '<i class="fa-solid fa-eye"></i>';

            olho.setAttribute(
                "aria-label",
                "Esconder valores"
            );

            olho.title = "Esconder valores";
        }
    }

    function criarBotao() {

        const botao =
            document.getElementById("btnOlhoValores");

        if (!botao) return;

        botao.addEventListener("click", function () {

            const novoEstado =
                !estaOculto();

            salvarEstado(novoEstado);

            atualizarOlho();
        });

        atualizarOlho();
    }

    function iniciar() {

        criarBotao();

        setTimeout(atualizarOlho, 500);
        setTimeout(atualizarOlho, 1500);
        setTimeout(atualizarOlho, 3000);
    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            iniciar
        );

    } else {

        iniciar();

    }

})();