const { data: { user } } = await db.auth.getUser();

if (user) {
    console.log("Usuário:", user);
    console.log("Nome:", user.user_metadata.full_name);
    console.log("E-mail:", user.email);
}

async function verificarUsuario() {

    const { data: { user }, error } = await db.auth.getUser();

    if (error) {
        console.error("Erro ao buscar usuário:", error);
        return null;
    }

    if (user) {
        console.log("Usuário logado:", user);
        console.log("Nome:", user.user_metadata.full_name);
        console.log("E-mail:", user.email);

        return user;
    }

    console.log("Nenhum usuário logado.");

    return null;
}

async function exigirLogin() {

    const { data: { user } } = await db.auth.getUser();

    if (!user) {
        window.location.href = "cadastro.html";
        return;
    }

    console.log("Usuário autorizado:", user.email);
}
