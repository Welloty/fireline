(() => {
    const copy = {
        ru: { label: 'Фон сайта', standard: 'Стандартный', winter: 'Зимний' },
        ua: { label: 'Тло сайту', standard: 'Стандартне', winter: 'Зимове' },
        en: { label: 'Site background', standard: 'Standard', winter: 'Winter' }
    };
    const storageKey = 'fireline-background';
    const modalBody = document.querySelector('#settings-modal .modal-body, #settings-modal .modal-content');
    const canvas = document.getElementById('winter-snow');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let snowContext = canvas ? canvas.getContext('2d') : null;
    let width = 0;
    let height = 0;
    let flakes = [];
    let frame = 0;
    let lastFrame = 0;
    let snowRunning = false;

    function selectedLanguage() {
        return localStorage.getItem('fireline-lang') || 'ru';
    }

    function updateLabels(section) {
        const words = copy[selectedLanguage()] || copy.ru;
        section.querySelector('[data-background-label]').textContent = words.label;
        section.querySelector('[role="group"]').setAttribute('aria-label', words.label);
        section.querySelector('[data-background="standard"]').textContent = words.standard;
        section.querySelector('[data-background="winter"]').textContent = words.winter;
    }

    function resizeSnow() {
        if (!canvas || !snowContext) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        snowContext.setTransform(dpr, 0, 0, dpr, 0, 0);
        const count = Math.max(26, Math.min(58, Math.round(width / 22)));
        flakes = Array.from({ length: count }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            radius: Math.random() * 1.7 + 0.7,
            speed: Math.random() * 0.55 + 0.32,
            drift: Math.random() * 0.36 - 0.18,
            phase: Math.random() * Math.PI * 2
        }));
    }

    function drawSnow(timestamp) {
        if (!snowRunning || document.hidden) return;
        if (timestamp - lastFrame < 30) {
            frame = requestAnimationFrame(drawSnow);
            return;
        }
        lastFrame = timestamp;
        snowContext.clearRect(0, 0, width, height);
        const light = document.body.classList.contains('theme-light');
        for (const flake of flakes) {
            flake.y += flake.speed;
            flake.phase += 0.012;
            flake.x += flake.drift + Math.sin(flake.phase) * 0.18;
            if (flake.y > height + 5) {
                flake.y = -5;
                flake.x = Math.random() * width;
            }
            if (flake.x < -5) flake.x = width + 5;
            if (flake.x > width + 5) flake.x = -5;
            snowContext.beginPath();
            snowContext.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
            snowContext.fillStyle = light ? 'rgba(61, 126, 158, 0.34)' : 'rgba(224, 243, 252, 0.68)';
            snowContext.fill();
        }
        frame = requestAnimationFrame(drawSnow);
    }

    function stopSnow() {
        snowRunning = false;
        cancelAnimationFrame(frame);
        if (snowContext && canvas) snowContext.clearRect(0, 0, width, height);
    }

    function startSnow() {
        if (!canvas || !snowContext || prefersReducedMotion.matches || snowRunning) return;
        resizeSnow();
        snowRunning = true;
        lastFrame = 0;
        frame = requestAnimationFrame(drawSnow);
    }

    function applyBackground(mode, persist = true) {
        const winter = mode === 'winter';
        document.body.classList.toggle('winter-background', winter);
        document.querySelectorAll('.winter-background-opt').forEach((button) => {
            const active = button.dataset.background === (winter ? 'winter' : 'standard');
            button.classList.toggle('active', active);
            button.setAttribute('aria-pressed', String(active));
        });
        if (persist) localStorage.setItem(storageKey, winter ? 'winter' : 'standard');
        if (winter) startSnow();
        else stopSnow();
    }

    function addBackgroundSetting() {
        if (!modalBody) return null;
        const section = document.createElement('section');
        section.className = 'settings-section winter-background-setting';
        section.innerHTML = `
            <h3 data-background-label></h3>
            <div class="winter-background-selector" role="group" aria-label="Site background">
                <button type="button" class="winter-background-opt" data-background="standard" aria-pressed="false"></button>
                <button type="button" class="winter-background-opt" data-background="winter" aria-pressed="false"></button>
            </div>`;
        modalBody.appendChild(section);
        updateLabels(section);
        section.querySelectorAll('.winter-background-opt').forEach((button) => {
            button.addEventListener('click', () => applyBackground(button.dataset.background));
        });
        document.addEventListener('click', (event) => {
            if (event.target.closest('.lang-opt')) setTimeout(() => updateLabels(section), 0);
        });
        return section;
    }

    const backgroundSetting = addBackgroundSetting();
    applyBackground(localStorage.getItem(storageKey) || 'standard', false);
    if (backgroundSetting) updateLabels(backgroundSetting);

    window.addEventListener('resize', () => {
        if (snowRunning) resizeSnow();
    }, { passive: true });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            cancelAnimationFrame(frame);
        } else if (snowRunning) {
            frame = requestAnimationFrame(drawSnow);
        }
    });
    prefersReducedMotion.addEventListener?.('change', () => {
        if (prefersReducedMotion.matches) stopSnow();
        else if (document.body.classList.contains('winter-background')) startSnow();
    });
})();
