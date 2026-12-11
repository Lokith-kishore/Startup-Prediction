(function() {
    const storageKey = 'spa_theme';

    function applyTheme(theme) {
        if (theme === 'light') {
            document.documentElement.setAttribute('data-theme', 'light');
        } else {
            document.documentElement.setAttribute('data-theme', 'dark');
        }
    }

    function getPreferredTheme() {
        const saved = localStorage.getItem(storageKey);
        if (saved === 'light' || saved === 'dark') return saved;
        return 'dark';
    }

    function setTheme(theme) {
        localStorage.setItem(storageKey, theme);
        applyTheme(theme);
        const btn = document.getElementById('themeToggle');
        if (btn) {
            btn.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
            btn.textContent = theme === 'light' ? 'Dark' : 'Light';
        }
    }

    document.addEventListener('DOMContentLoaded', function() {
        setTheme(getPreferredTheme());

        const btn = document.getElementById('themeToggle');
        if (!btn) return;

        btn.addEventListener('click', function() {
            const current = document.documentElement.getAttribute('data-theme') || 'dark';
            setTheme(current === 'light' ? 'dark' : 'light');
        });
    });

    applyTheme(getPreferredTheme());
})();
