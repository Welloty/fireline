(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const body = document.body;
    const revealSelector = [
        'main.wrapper > .hero .hero-copy',
        'main.wrapper > .hero .hero-visual',
        'main.wrapper > .hero .hero-downloads > .btn-hero-cta',
        '.showcase > .section-tag-centered',
        '.showcase > .section-main-title',
        '.showcase > .showcase-subtitle',
        '.showcase-video-card',
        '.showcase-carousel-wrapper',
        '.features > .section-tag-centered',
        '.features > .section-main-title',
        '.features-grid > .card',
        '.community > *',
        '.cta-block > *',
        '.page-header > *',
        '.news-grid > .news-card',
        '#article-root > *',
        '.wrapper > header.hero',
        '.links-grid > .link-card'
    ].join(',');

    body.classList.add('motion-enhanced');

    const revealObserver = 'IntersectionObserver' in window
        ? new IntersectionObserver((entries, observer) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -36px 0px' })
        : null;

    function observeElement(element) {
        if (!(element instanceof Element) || !element.matches(revealSelector)) return;
        if (element.classList.contains('motion-reveal')) return;
        element.classList.add('motion-reveal');
        if (revealObserver) revealObserver.observe(element);
        else element.classList.add('is-visible');
    }

    function scan(root) {
        if (root instanceof Element) observeElement(root);
        root.querySelectorAll?.(revealSelector).forEach(observeElement);
    }

    document.querySelectorAll('.features-grid, .links-grid, .news-grid, .hero-actions').forEach((group) => {
        Array.from(group.children).forEach((item, index) => {
            item.style.setProperty('--motion-delay', `${Math.min(index * 75, 300)}ms`);
        });
    });

    scan(body);

    const contentObserver = new MutationObserver((records) => {
        records.forEach((record) => record.addedNodes.forEach(scan));
    });
    contentObserver.observe(body, { childList: true, subtree: true });
})();
