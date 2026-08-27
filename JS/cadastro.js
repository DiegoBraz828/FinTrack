// ============================================================
// FINTRACK - CADASTRO / LOGIN
// ============================================================


// ============================================================
// CONFIGURAÇÕES
// ============================================================

const URL_DASHBOARD = "dashboard.html";
const URL_INDEX = "index.html";


// ============================================================
// ELEMENTOS PRINCIPAIS
// ============================================================

const body = document.body;

const btnSignin = document.getElementById("signin");
const btnSignup = document.getElementById("signup");


// ============================================================
// TROCAR ENTRE LOGIN E CADASTRO
// ============================================================

if (btnSignin) {

    btnSignin.addEventListener("click", () => {

        body.className = "sign-in-js";

    });

}


if (btnSignup) {

    btnSignup.addEventListener("click", () => {

        body.className = "sign-up-js";

    });

}


// ============================================================
// URL DO DASHBOARD
// ============================================================

function dashboardUrl() {

    return new URL(
        URL_DASHBOARD,
        window.location.href
    ).href;

}


// ============================================================
// MODAL PERSONALIZADO
// ============================================================

function mostrarModal(
    titulo,
    mensagem,
    tipo = "sucesso",
    callback = null
) {

    const overlay =
        document.getElementById("modalOverlay");

    const modal =
        document.getElementById("customModal");

    const icon =
        document.getElementById("modalIcon");

    const tituloElemento =
        document.getElementById("modalTitulo");

    const mensagemElemento =
        document.getElementById("modalMensagem");

    const botao =
        document.getElementById("modalBtn");


    // Se o modal não existir

    if (
        !overlay ||
        !modal ||
        !icon ||
        !tituloElemento ||
        !mensagemElemento ||
        !botao
    ) {

        console.error(
            "Modal do FinTrack não encontrado no HTML."
        );

        return;

    }


    // Remover classes anteriores

    modal.classList.remove(
        "error",
        "warning",
        "success"
    );


    // ========================================================
    // TIPO DO MODAL
    // ========================================================

    if (tipo === "erro") {

        modal.classList.add("error");

        icon.innerHTML =
            '<i class="fa-solid fa-xmark"></i>';

    }

    else if (tipo === "aviso") {

        modal.classList.add("warning");

        icon.innerHTML =
            '<i class="fa-solid fa-exclamation"></i>';

    }

    else {

        modal.classList.add("success");

        icon.innerHTML =
            '<i class="fa-solid fa-check"></i>';

    }


    // ========================================================
    // TEXTO
    // ========================================================

    tituloElemento.textContent =
        titulo;

    mensagemElemento.textContent =
        mensagem;


    // ========================================================
    // MOSTRAR
    // ========================================================

    overlay.classList.add("active");


    // ========================================================
    // BOTÃO
    // ========================================================

    botao.onclick = () => {

        overlay.classList.remove("active");


        if (typeof callback === "function") {

            callback();

        }

    };

}


// ============================================================
// FECHAR MODAL CLICANDO FORA
// ============================================================

const modalOverlay =
    document.getElementById("modalOverlay");


if (modalOverlay) {

    modalOverlay.addEventListener(
        "click",
        function (event) {

            if (event.target === modalOverlay) {

                modalOverlay.classList.remove("active");

            }

        }
    );

}


// ============================================================
// VALIDAR CPF
// ============================================================

function validarCPF(cpf) {

    cpf = cpf.replace(/\D/g, "");


    // Precisa ter 11 números

    if (cpf.length !== 11) {

        return false;

    }


    // Rejeitar números iguais

    if (/^(\d)\1{10}$/.test(cpf)) {

        return false;

    }


    // Primeiro dígito

    let soma = 0;


    for (let i = 0; i < 9; i++) {

        soma +=
            Number(cpf[i]) *
            (10 - i);

    }


    let resto =
        (soma * 10) % 11;


    if (resto === 10) {

        resto = 0;

    }


    if (resto !== Number(cpf[9])) {

        return false;

    }


    // Segundo dígito

    soma = 0;


    for (let i = 0; i < 10; i++) {

        soma +=
            Number(cpf[i]) *
            (11 - i);

    }


    resto =
        (soma * 10) % 11;


    if (resto === 10) {

        resto = 0;

    }


    if (resto !== Number(cpf[10])) {

        return false;

    }


    return true;

}


// ============================================================
// VALIDAR TELEFONE
// ============================================================

function validarTelefone(telefone) {

    telefone =
        telefone.replace(/\D/g, "");


    // Celular brasileiro = 11 números

    if (telefone.length !== 11) {

        return false;

    }


    // DDD

    const ddd =
        Number(
            telefone.substring(0, 2)
        );


    if (ddd < 11 || ddd > 99) {

        return false;

    }


    // Celular deve começar com 9

    if (telefone[2] !== "9") {

        return false;

    }


    return true;

}


// ============================================================
// MÁSCARA CPF
// ============================================================

const cpfInput =
    document.getElementById(
        "cpfCadastro"
    );


if (cpfInput) {

    cpfInput.addEventListener(
        "input",
        function () {

            let valor =
                this.value.replace(
                    /\D/g,
                    ""
                );


            valor =
                valor.substring(
                    0,
                    11
                );


            if (valor.length > 9) {

                valor =
                    valor.replace(
                        /^(\d{3})(\d{3})(\d{3})(\d{1})$/,
                        "$1.$2.$3-$4"
                    );

            }

            else if (valor.length > 6) {

                valor =
                    valor.replace(
                        /^(\d{3})(\d{3})(\d+)/,
                        "$1.$2.$3"
                    );

            }

            else if (valor.length > 3) {

                valor =
                    valor.replace(
                        /^(\d{3})(\d+)/,
                        "$1.$2"
                    );

            }


            this.value =
                valor;

        }
    );

}


// ============================================================
// MÁSCARA TELEFONE
// ============================================================

const telefoneInput =
    document.getElementById(
        "telefoneCadastro"
    );


if (telefoneInput) {

    telefoneInput.addEventListener(
        "input",
        function () {

            let valor =
                this.value.replace(
                    /\D/g,
                    ""
                );


            valor =
                valor.substring(
                    0,
                    11
                );


            if (valor.length > 7) {

                valor =
                    valor.replace(
                        /^(\d{2})(\d{5})(\d+)/,
                        "($1) $2-$3"
                    );

            }

            else if (valor.length > 2) {

                valor =
                    valor.replace(
                        /^(\d{2})(\d+)/,
                        "($1) $2"
                    );

            }


            this.value =
                valor;

        }
    );

}


// ============================================================
// CRIAR / ATUALIZAR PERFIL
// ============================================================

async function criarOuAtualizarPerfil(user) {

    if (!user) {

        return;

    }


    const metadata =
        user.user_metadata || {};


    const perfil = {

        id:
            user.id,

        nome:
            metadata.full_name ||
            metadata.name ||
            "",

        email:
            user.email ||
            "",

        cpf:
            metadata.cpf
                ? String(metadata.cpf).replace(/\D/g, "")
                : null,

        telefone:
            metadata.telefone ||
            null,

        foto:
            metadata.avatar_url ||
            metadata.picture ||
            null

    };


    console.log(
        "Salvando perfil...",
        perfil
    );


    const {
        data,
        error
    } =
        await db
            .from("profiles")
            .upsert(
                perfil,
                {
                    onConflict: "id"
                }
            )
            .select()
            .single();


    if (error) {

        console.error(
            "Erro ao salvar perfil:",
            error
        );


        // Não impedir login caso a tabela
        // ainda não esteja configurada

        return null;

    }


    console.log(
        "Perfil salvo com sucesso:",
        data
    );


    return data;

}


// ============================================================
// LOGIN COM GOOGLE
// ============================================================

async function loginGoogle() {

    console.log(
        "Iniciando login com Google..."
    );


    const {
        data,
        error
    } =
        await db.auth.signInWithOAuth({

            provider: "google",

            options: {

                redirectTo:
                    dashboardUrl()

            }

        });


    if (error) {

        console.error(
            "Erro no Google:",
            error
        );


        mostrarModal(
            "Erro ao entrar",
            "Não foi possível entrar com o Google.\n\n" +
            error.message,
            "erro"
        );


        return;

    }


    console.log(
        "Redirecionando para Google..."
    );

}


// ============================================================
// CADASTRO COM E-MAIL E SENHA
// ============================================================

async function cadastrarUsuario(event) {

    event.preventDefault();

    const nomeInput = document.getElementById("nomeCadastro");
    const cpfInput = document.getElementById("cpfCadastro");
    const telefoneInput = document.getElementById("telefoneCadastro");
    const emailInput = document.getElementById("emailCadastro");
    const senhaInput = document.getElementById("senhaCadastro");
    const confirmarSenhaInput = document.getElementById("confirmarSenhaCadastro");

    if (!nomeInput || !cpfInput || !telefoneInput || !emailInput || !senhaInput || !confirmarSenhaInput) {
        mostrarModal("Erro no formulário", "Não foi possível encontrar todos os campos do cadastro.", "erro");
        return;
    }

    const nome = nomeInput.value.trim();
    const cpf = cpfInput.value.trim();
    const cpfLimpo = cpf.replace(/\D/g, "");
    const telefone = telefoneInput.value.trim();
    const email = emailInput.value.trim().toLowerCase();
    const senha = senhaInput.value;
    const confirmarSenha = confirmarSenhaInput.value;

    if (!nome || !cpf || !telefone || !email || !senha || !confirmarSenha) {
        mostrarModal("Campos obrigatórios", "Preencha todos os campos para criar sua conta.", "aviso");
        return;
    }

    if (!validarCPF(cpf)) {
        mostrarModal("CPF inválido", "Digite um CPF válido.", "erro");
        cpfInput.focus();
        return;
    }

    // Verificação adicional no banco para impedir que o mesmo CPF
    // seja usado em outra conta. A proteção definitiva fica no SQL
    // com índice UNIQUE.
    try {
        const { data: cpfDisponivel, error: cpfCheckError } = await db.rpc(
            "cpf_disponivel",
            { p_cpf: cpfLimpo }
        );

        if (cpfCheckError) {
            console.error("Erro ao verificar CPF:", cpfCheckError);
            mostrarModal(
                "Não foi possível validar o CPF",
                "Não conseguimos verificar se este CPF já está cadastrado. Execute o SQL de CPF único incluído no projeto e tente novamente.",
                "erro"
            );
            cpfInput.focus();
            return;
        }

        if (cpfDisponivel === false) {
            mostrarModal(
                "CPF já cadastrado",
                "Este CPF já está vinculado a uma conta no FinTrack. Entre com a conta existente ou utilize outro CPF.",
                "erro"
            );
            cpfInput.focus();
            return;
        }
    } catch (cpfError) {
        console.error("Falha na verificação de CPF:", cpfError);
        mostrarModal(
            "Não foi possível validar o CPF",
            "Tente novamente em alguns instantes.",
            "erro"
        );
        return;
    }

    if (!validarTelefone(telefone)) {
        mostrarModal("Telefone inválido", "Digite um telefone celular válido.", "erro");
        telefoneInput.focus();
        return;
    }

    if (senha.length < 6) {
        mostrarModal("Senha muito curta", "A senha precisa ter pelo menos 6 caracteres.", "erro");
        senhaInput.focus();
        return;
    }

    if (senha !== confirmarSenha) {
        mostrarModal("Senhas diferentes", "A senha e a confirmação precisam ser iguais.", "erro");
        confirmarSenhaInput.focus();
        return;
    }

    const botaoCadastro = document.querySelector("#formCadastro button[type='submit']");
    if (botaoCadastro) {
        botaoCadastro.disabled = true;
        botaoCadastro.textContent = "Criando conta...";
    }

    try {
        console.log("Criando conta no Supabase...");

        const { data, error } = await db.auth.signUp({
            email,
            password: senha,
            options: {
                data: {
                    full_name: nome,
                    cpf: cpfLimpo,
                    telefone: telefone.replace(/\D/g, "")
                }
            }
        });

        console.log("Resultado do cadastro:", data, error);

        if (error) {
            const erro = String(error.message || "").toLowerCase();
            let mensagem = error.message || "Não foi possível criar a conta.";

            if (erro.includes("email signups are disabled")) {
                mensagem = "O cadastro por e-mail está desativado no Supabase. Ative o provedor Email em Authentication → Providers → Email.";
            } else if (erro.includes("already registered") || erro.includes("user already registered")) {
                mensagem = "Este e-mail já possui uma conta. Tente fazer login.";
            } else if (erro.includes("rate limit") || erro.includes("too many requests")) {
                mensagem = "Muitas tentativas foram realizadas recentemente. Aguarde alguns minutos e tente novamente.";
            }

            mostrarModal("Não foi possível criar a conta", mensagem, "erro");
            return;
        }

        if (!data?.user) {
            mostrarModal("Não foi possível criar a conta", "O Supabase não retornou o usuário criado.", "erro");
            return;
        }

        // Com "Confirm email" DESATIVADO no Supabase, o signUp deve
        // retornar usuário + sessão. Não tratamos a ausência de sessão
        // como confirmação de e-mail automaticamente; tentamos entrar
        // com as mesmas credenciais para acomodar configurações antigas.
        let session = data.session;

        if (!session) {
            console.warn("Cadastro criado sem sessão. Tentando login automático...");

            const loginResult = await db.auth.signInWithPassword({
                email,
                password: senha
            });

            if (loginResult.error) {
                const loginError = String(loginResult.error.message || "").toLowerCase();

                if (loginError.includes("email not confirmed") || loginError.includes("email_not_confirmed")) {
                    mostrarModal(
                        "Confirmação de e-mail ainda ativa",
                        "O Supabase ainda está exigindo confirmação de e-mail para este usuário. Com Confirm email desligado, um novo cadastro deve entrar automaticamente. Verifique Authentication → Providers → Email no projeto correto.",
                        "erro"
                    );
                } else {
                    mostrarModal(
                        "Conta criada, mas não foi possível entrar",
                        loginResult.error.message || "Tente fazer login novamente.",
                        "erro"
                    );
                }
                return;
            }

            session = loginResult.data?.session || null;
        }

        if (!session) {
            mostrarModal(
                "Não foi possível entrar",
                "O Supabase criou o usuário, mas não liberou uma sessão. Isso indica que alguma configuração do Auth ainda está bloqueando o login.",
                "erro"
            );
            return;
        }

        await criarOuAtualizarPerfil(data.user);

        mostrarModal(
            "Conta criada!",
            "Sua conta foi criada com sucesso. Você será direcionado para o FinTrack.",
            "sucesso",
            () => { window.location.href = dashboardUrl(); }
        );

    } catch (erro) {
        console.error("Erro inesperado no cadastro:", erro);
        mostrarModal(
            "Não foi possível criar a conta",
            erro?.message || "Ocorreu um erro inesperado. Tente novamente.",
            "erro"
        );
    } finally {
        if (botaoCadastro) {
            botaoCadastro.disabled = false;
            botaoCadastro.textContent = "Criar Conta";
        }
    }
}


// ============================================================
// LOGIN COM E-MAIL E SENHA
// ============================================================

async function loginUsuario(event) {

    event.preventDefault();


    // ========================================================
    // CAMPOS
    // ========================================================

    const emailInput =
        document.getElementById(
            "emailLogin"
        );

    const senhaInput =
        document.getElementById(
            "senhaLogin"
        );


    if (
        !emailInput ||
        !senhaInput
    ) {

        mostrarModal(
            "Erro no formulário",
            "Não foi possível encontrar os campos de login.",
            "erro"
        );

        return;

    }


    const email =
        emailInput.value.trim();

    const senha =
        senhaInput.value;


    // ========================================================
    // VALIDAR
    // ========================================================

    if (!email || !senha) {

        mostrarModal(
            "Campos obrigatórios",
            "Digite seu e-mail e sua senha.",
            "aviso"
        );

        return;

    }


    // ========================================================
    // DESABILITAR BOTÃO
    // ========================================================

    const botaoLogin =
        document.querySelector(
            "#formLogin button[type='submit']"
        );


    if (botaoLogin) {

        botaoLogin.disabled = true;

        botaoLogin.textContent =
            "Entrando...";

    }


    console.log(
        "Realizando login..."
    );


    // ========================================================
    // LOGIN SUPABASE
    // ========================================================

    const {
        data,
        error
    } =
        await db.auth.signInWithPassword({

            email:
                email,

            password:
                senha

        });


    // ========================================================
    // REATIVAR BOTÃO
    // ========================================================

    if (botaoLogin) {

        botaoLogin.disabled =
            false;

        botaoLogin.textContent =
            "Entrar";

    }


    // ========================================================
    // ERRO
    // ========================================================

    if (error) {

        console.error(
            "Erro no login:",
            error
        );


        let mensagem =
            "O e-mail ou a senha estão incorretos.";


        const erro =
            error.message.toLowerCase();


        mostrarModal(
            "Não foi possível entrar",
            mensagem,
            "erro"
        );


        return;

    }


    // ========================================================
    // LOGIN REALIZADO
    // ========================================================

    console.log(
        "Login realizado:",
        data
    );


    // ========================================================
    // SALVAR / ATUALIZAR PERFIL
    // ========================================================

    await criarOuAtualizarPerfil(
        data.user
    );


    // ========================================================
    // DASHBOARD
    // ========================================================

    window.location.href =
        dashboardUrl();

}


// ============================================================
// GOOGLE - BOTÃO CADASTRO
// ============================================================

const googleCadastro =
    document.getElementById(
        "googleCadastro"
    );


if (googleCadastro) {

    googleCadastro.addEventListener(
        "click",
        loginGoogle
    );

}


// ============================================================
// GOOGLE - BOTÃO LOGIN
// ============================================================

const googleLogin =
    document.getElementById(
        "googleLogin"
    );


if (googleLogin) {

    googleLogin.addEventListener(
        "click",
        loginGoogle
    );

}


// ============================================================
// FORMULÁRIO DE CADASTRO
// ============================================================

const formCadastro =
    document.getElementById(
        "formCadastro"
    );


if (formCadastro) {

    formCadastro.addEventListener(
        "submit",
        cadastrarUsuario
    );

}


// ============================================================
// FORMULÁRIO DE LOGIN
// ============================================================

const formLogin =
    document.getElementById(
        "formLogin"
    );


if (formLogin) {

    formLogin.addEventListener(
        "submit",
        loginUsuario
    );

}


// ============================================================
// VERIFICAR SE JÁ ESTÁ LOGADO
// ============================================================

async function verificarSessao() {

    try {

        const {
            data,
            error
        } =
            await db.auth.getSession();


        if (error) {

            console.error(
                "Erro ao verificar sessão:",
                error
            );

            return;

        }


        // ====================================================
        // SE JÁ ESTIVER LOGADO
        // ====================================================

        if (data.session) {

            console.log(
                "Usuário já está logado:",
                data.session.user
            );


            window.location.href =
                dashboardUrl();

        }

    }

    catch (erro) {

        console.error(
            "Erro inesperado:",
            erro
        );

    }

}


// ============================================================
// INICIAR VERIFICAÇÃO
// ============================================================

verificarSessao();