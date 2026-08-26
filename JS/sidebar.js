/* =========================================================
   FINTRACK — SIDEBAR GLOBAL
   Mantém o menu consistente em páginas sem lógica própria.
========================================================= */
(() => {
    const menuToggle = document.getElementById("menuToggle");
    const sidebar = document.getElementById("sidebar");

    if (!menuToggle || !sidebar) return;

    let backdrop = document.getElementById("sidebarBackdrop");
    if (!backdrop) {
        backdrop = document.createElement("div");
        backdrop.id = "sidebarBackdrop";
        backdrop.className = "sidebar-backdrop";
        backdrop.setAttribute("aria-hidden", "true");
        document.body.appendChild(backdrop);
    }

    const isMobile = () => window.innerWidth <= 850;

    function setIcon(open) {
        menuToggle.setAttribute("aria-expanded", String(open));
        menuToggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
        const icon = menuToggle.querySelector("i");
        if (icon) icon.className = open ? "fa-solid fa-xmark" : "fa-solid fa-bars";
        backdrop.classList.toggle("active", open && isMobile());
        document.body.classList.toggle("sidebar-is-open", open && isMobile());
    }

    function applyState() {
        const mobile = isMobile();
        const state = localStorage.getItem("fintrackMenu");

        if (mobile) {
            sidebar.classList.remove("collapsed");
            const open = state === "aberto";
            sidebar.classList.toggle("open", open);
            setIcon(open);
        } else {
            sidebar.classList.remove("open");
            const collapsed = state === "fechado";
            sidebar.classList.toggle("collapsed", collapsed);
            setIcon(!collapsed);
        }
    }

    function toggle() {
        if (isMobile()) {
            const open = !sidebar.classList.contains("open");
            sidebar.classList.toggle("open", open);
            localStorage.setItem("fintrackMenu", open ? "aberto" : "fechado");
            setIcon(open);
        } else {
            const collapsed = !sidebar.classList.contains("collapsed");
            sidebar.classList.toggle("collapsed", collapsed);
            localStorage.setItem("fintrackMenu", collapsed ? "fechado" : "aberto");
            setIcon(!collapsed);
        }
    }

    menuToggle.addEventListener("click", toggle);
    backdrop.addEventListener("click", () => {
        if (isMobile()) {
            sidebar.classList.remove("open");
            localStorage.setItem("fintrackMenu", "fechado");
            setIcon(false);
        }
    });

    sidebar.querySelectorAll("a.menu-item").forEach(link => {
        link.addEventListener("click", () => {
            if (isMobile()) {
                localStorage.setItem("fintrackMenu", "fechado");
                sidebar.classList.remove("open");
                setIcon(false);
            }
        });
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && isMobile() && sidebar.classList.contains("open")) {
            sidebar.classList.remove("open");
            localStorage.setItem("fintrackMenu", "fechado");
            setIcon(false);
        }
    });

    window.addEventListener("resize", applyState);
    applyState();
})();
