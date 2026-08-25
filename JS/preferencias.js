(function () {
    "use strict";

    const KEY = "fintrackConfig";

    const DEFAULTS = {
        tema: "dark",
        modoPrivacidade: false,
        animacoes: true
    };

    function getConfig() {
        try {
            const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
            return { ...DEFAULTS, ...saved };
        } catch (e) {
            return { ...DEFAULTS };
        }
    }

    function resolveTheme(theme) {
        if (theme === "system") {
            return window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches
                ? "light"
                : "dark";
        }
        return theme === "light" ? "light" : "dark";
    }

    function apply() {
        const config = getConfig();
        const root = document.documentElement;

        root.dataset.theme = resolveTheme(config.tema);
        root.dataset.privacy = config.modoPrivacidade ? "true" : "false";
        root.dataset.animations = config.animacoes === false ? "false" : "true";
    }

    function save(partial) {
        const next = { ...getConfig(), ...partial };
        localStorage.setItem(KEY, JSON.stringify(next));
        apply();
        window.dispatchEvent(new CustomEvent("fintrack:preferences", { detail: next }));
        return next;
    }

    apply();

    window.FinTrackPreferences = {
        getConfig,
        apply,
        save
    };

    window.addEventListener("storage", apply);
    window.addEventListener("fintrack:preferences", apply);

    const media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null;

    if (media) {
        const listener = () => {
            if (getConfig().tema === "system") apply();
        };

        if (media.addEventListener) {
            media.addEventListener("change", listener);
        } else if (media.addListener) {
            media.addListener(listener);
        }
    }
})();
