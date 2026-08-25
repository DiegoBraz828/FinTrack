// =========================================================
// FINTRACK - HOME
// =========================================================


// =========================================================
// MENU RESPONSIVO
// =========================================================

function responsiveMenu() {

    const nav = document.querySelector("nav ul");

    if (!nav) {
        return;
    }

    /*
        No seu layout atual o menu fica oculto
        no celular.
    */

    if (window.innerWidth <= 900) {

        nav.style.display = "none";

    } else {

        nav.style.display = "flex";

    }

}

responsiveMenu();

window.addEventListener(
    "resize",
    responsiveMenu
);


// =========================================================
// ANIMAÇÃO DO VALOR
// R$ 0,00 → R$ 28.750,00
// =========================================================

function animarValor() {

    const elemento =
        document.getElementById(
            "valorAnimado"
        );

    if (!elemento) {
        return;
    }


    const valorFinal = 28750;

    const duracao = 1800;

    const inicio =
        performance.now();


    function atualizar(
        tempoAtual
    ) {

        const progresso =
            Math.min(
                (tempoAtual - inicio) /
                duracao,
                1
            );


        /*
            Easing:

            começa devagar,
            acelera,
            termina suavemente.
        */

        const suavizado =
            1 -
            Math.pow(
                1 - progresso,
                3
            );


        const valorAtual =
            valorFinal *
            suavizado;


        elemento.textContent =
            valorAtual.toLocaleString(
                "pt-BR",
                {
                    style: "currency",
                    currency: "BRL"
                }
            );


        /*
            Pequeno efeito de escala
            enquanto o dinheiro sobe.
        */

        if (progresso < 1) {

            const escala =
                1 +
                (Math.sin(
                    progresso * Math.PI * 10
                ) * 0.008);

            elemento.style.transform =
                `scale(${escala})`;

        } else {

            elemento.style.transform =
                "scale(1)";

            elemento.textContent =
                valorFinal.toLocaleString(
                    "pt-BR",
                    {
                        style: "currency",
                        currency: "BRL"
                    }
                );

        }


        if (progresso < 1) {

            requestAnimationFrame(
                atualizar
            );

        }

    }


    requestAnimationFrame(
        atualizar
    );

}


// =========================================================
// SCROLL REVEAL
// =========================================================

function iniciarAnimacoesScroll() {

    const elementos =
        document.querySelectorAll(
            ".reveal"
        );


    if (!elementos.length) {
        return;
    }


    /*
        IntersectionObserver detecta
        quando o elemento entra na tela.
    */

    const observer =
        new IntersectionObserver(

            (entries) => {

                entries.forEach(
                    (entry) => {

                        if (
                            entry.isIntersecting
                        ) {

                            entry.target.classList.add(
                                "active"
                            );


                            /*
                                Depois que a animação
                                aconteceu, não precisamos
                                observar novamente.
                            */

                            observer.unobserve(
                                entry.target
                            );

                        }

                    }
                );

            },

            {
                threshold: 0.12,

                rootMargin:
                    "0px 0px -50px 0px"
            }

        );


    elementos.forEach(
        (elemento) => {

            observer.observe(
                elemento
            );

        }
    );

}


// =========================================================
// BOTÃO SAIBA MAIS
// =========================================================

function configurarBotaoSaibaMais() {

    const botao =
        document.getElementById(
            "btnSaibaMais"
        );


    if (!botao) {
        return;
    }


    botao.addEventListener(
        "click",
        function () {

            const secao =
                document.getElementById(
                    "saibaMais"
                );


            if (!secao) {
                return;
            }


            secao.scrollIntoView({

                behavior: "smooth",

                block: "start"

            });

        }
    );

}


// =========================================================
// LINKS DO MENU COM SCROLL SUAVE
// =========================================================

function configurarLinksMenu() {

    const links =
        document.querySelectorAll(
            'nav a[href^="#"]'
        );


    links.forEach(
        (link) => {

            link.addEventListener(
                "click",
                function (event) {

                    const id =
                        this.getAttribute(
                            "href"
                        );


                    const destino =
                        document.querySelector(
                            id
                        );


                    if (!destino) {
                        return;
                    }


                    event.preventDefault();


                    destino.scrollIntoView({

                        behavior: "smooth",

                        block: "start"

                    });

                }
            );

        }
    );

}


// =========================================================
// ANIMAÇÃO DOS NÚMEROS DOS CARDS
// =========================================================

function animarNumero(
    elemento,
    valorFinal,
    duracao = 1200
) {

    if (!elemento) {
        return;
    }


    const inicio =
        performance.now();


    function atualizar(
        tempoAtual
    ) {

        const progresso =
            Math.min(
                (tempoAtual - inicio) /
                duracao,
                1
            );


        const suavizado =
            1 -
            Math.pow(
                1 - progresso,
                3
            );


        const valor =
            valorFinal *
            suavizado;


        elemento.textContent =
            valor.toLocaleString(
                "pt-BR",
                {
                    style: "currency",
                    currency: "BRL"
                }
            );


        if (progresso < 1) {

            requestAnimationFrame(
                atualizar
            );

        }

    }


    requestAnimationFrame(
        atualizar
    );

}


// =========================================================
// INICIALIZAÇÃO
// =========================================================

document.addEventListener(
    "DOMContentLoaded",
    function () {

        /*
            Primeiro anima o valor
            principal do dashboard.
        */

        animarValor();


        /*
            Ativa as animações
            conforme a página rola.
        */

        iniciarAnimacoesScroll();


        /*
            Botão Saiba Mais.
        */

        configurarBotaoSaibaMais();


        /*
            Links Recursos,
            Planos, Sobre e Blog.
        */

        configurarLinksMenu();

    }
);