/* -------------------------------------------------------------
 * PORTFOLIO INTERACTION ENGINE (VANILLA JS)
 * Mugala Sai Pranith — Java Backend Developer & Systems Architect
 * ------------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = Boolean(
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  /* ==========================================================
   * 1. DESKTOP GRAIN OVERLAY (NO MOBILE SVG NOISE OVERHEAD)
   * Hero content renders at t=0 for optimal FCP / LCP.
   * ========================================================== */
  const isTouchCursor = window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches;
  if (!isTouchCursor && !prefersReducedMotion) {
    const grainEl = document.createElement('div');
    grainEl.id = 'grain-overlay';
    grainEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(grainEl);
  }

  /* ==========================================================
   * 2. SMOOTH LENIS INITIALIZATIONS (DESKTOP ONLY, LAZY / IDLE)
   * Defers Lenis instantiation out of initial critical render
   * path to avoid startup forced reflows & speed up FCP/LCP.
   * ========================================================== */
  const canUseLenis = !isTouchCursor && !prefersReducedMotion && typeof Lenis !== 'undefined';
  let lenisInstance = null;
  let lenisTickerAttached = false;
  let lenisPaused = false;

  function ensureLenis() {
    if (!canUseLenis) return null;
    if (!lenisInstance) {
      lenisInstance = new Lenis({
        duration: 0.9,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        direction: 'vertical',
        gestureDirection: 'vertical',
        smooth: true,
        mouseMultiplier: 1,
        smoothTouch: false,
        touchMultiplier: 2,
        infinite: false,
      });
      if (lenisPaused) {
        lenisInstance.stop();
      }
    }
    if (!lenisTickerAttached && typeof gsap !== 'undefined') {
      lenisTickerAttached = true;
      gsap.ticker.add((time) => {
        if (!document.hidden && lenisInstance && !lenisPaused) {
          lenisInstance.raf(time * 1000);
        }
      });
    }
    return lenisInstance;
  }

  const lenis = {
    stop() {
      lenisPaused = true;
      if (lenisInstance) lenisInstance.stop();
    },
    start() {
      lenisPaused = false;
      if (lenisInstance) lenisInstance.start();
    },
    scrollTo(target, options) {
      const instance = ensureLenis();
      if (instance) {
        instance.scrollTo(target, options);
        return;
      }
      const behavior = prefersReducedMotion ? 'auto' : 'smooth';
      if (typeof target === 'number') {
        window.scrollTo({ top: target, behavior });
      } else if (target && typeof target.scrollIntoView === 'function') {
        target.scrollIntoView({ behavior });
      }
    }
  };
  window.__portfolioLenis = lenis;

  if (canUseLenis) {
    const initLenisEarly = () => {
      ensureLenis();
      window.removeEventListener('wheel', initLenisEarly);
      window.removeEventListener('pointerdown', initLenisEarly);
      window.removeEventListener('keydown', initLenisEarly);
    };
    window.addEventListener('wheel', initLenisEarly, { once: true, passive: true });
    window.addEventListener('pointerdown', initLenisEarly, { once: true, passive: true });
    window.addEventListener('keydown', initLenisEarly, { once: true, passive: true });
    window.addEventListener('load', () => {
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(() => ensureLenis(), { timeout: 1800 });
      } else {
        setTimeout(() => ensureLenis(), 900);
      }
    }, { once: true });
  }

  /* ==========================================================
   * 3. FLUID DUAL CUSTOM CURSOR TRACKERS (desktop hover only)
   * Created dynamically on desktop so mobile parses zero extra nodes.
   * ========================================================== */
  let cursorDot = null;
  let cursorRing = null;

  if (!isTouchCursor && !prefersReducedMotion && typeof gsap !== 'undefined') {
    cursorDot = document.createElement('div');
    cursorDot.id = 'custom-cursor-dot';
    cursorDot.setAttribute('aria-hidden', 'true');
    cursorRing = document.createElement('div');
    cursorRing.id = 'custom-cursor-ring';
    cursorRing.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cursorDot);
    document.body.appendChild(cursorRing);

    gsap.set([cursorDot, cursorRing], { xPercent: -50, yPercent: -50 });
    const ringX = gsap.quickTo(cursorRing, 'x', { duration: 0.15, ease: 'power2.out' });
    const ringY = gsap.quickTo(cursorRing, 'y', { duration: 0.15, ease: 'power2.out' });
    const dotX = gsap.quickTo(cursorDot, 'x', { duration: 0 });
    const dotY = gsap.quickTo(cursorDot, 'y', { duration: 0 });

    window.addEventListener('mousemove', (e) => {
      dotX(e.clientX);
      dotY(e.clientY);
      ringX(e.clientX);
      ringY(e.clientY);
    }, { passive: true });

    const interactives = document.querySelectorAll('a, button, .menu-btn, #menu-toggle');
    interactives.forEach(elem => {
      elem.addEventListener('mouseenter', () => {
        cursorRing.classList.add('cursor-active');
        cursorDot.classList.add('cursor-active');
      });

      elem.addEventListener('mouseleave', () => {
        cursorRing.classList.remove('cursor-active');
        cursorDot.classList.remove('cursor-active');
      });
    });
  }

  /* ==========================================================
   * 4. STICKY HAMBURGER TOGGLES & DRAWERS
   * ========================================================== */
  const menuToggle = document.getElementById('menu-toggle');
  const menuOverlayBg = document.getElementById('menu-overlay-bg');
  const menuDrawer = document.getElementById('menu-drawer');
  const menuButtons = document.querySelectorAll('.menu-btn');

  function toggleMenuDrawer(forceState, skipFocusRestore = false) {
    if (!menuToggle || !menuDrawer || !menuOverlayBg) return;
    const nextState = typeof forceState === 'boolean'
      ? forceState
      : !menuToggle.classList.contains('active');

    menuToggle.classList.toggle('active', nextState);
    menuToggle.setAttribute('aria-expanded', nextState ? 'true' : 'false');
    menuDrawer.classList.toggle('active', nextState);
    menuDrawer.setAttribute('aria-hidden', nextState ? 'false' : 'true');
    menuOverlayBg.classList.toggle('active', nextState);

    if (nextState) {
      menuDrawer.removeAttribute('inert');
      lenis.stop();
      const firstFocusable = menuDrawer.querySelector('a, button');
      if (firstFocusable) {
        setTimeout(() => firstFocusable.focus(), 60);
      }
    } else {
      menuDrawer.setAttribute('inert', '');
      lenis.start();
      if (!skipFocusRestore) {
        menuToggle.focus();
      }
    }
  }

  if (menuToggle) {
    menuToggle.addEventListener('click', () => toggleMenuDrawer());
  }

  if (menuOverlayBg) {
    menuOverlayBg.addEventListener('click', () => toggleMenuDrawer(false));
  }

  // Smooth scroll links inside drawer menu
  menuButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');

      toggleMenuDrawer(false, true);

      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        setTimeout(() => {
          if (prefersReducedMotion) {
            targetElement.scrollIntoView({ behavior: 'auto' });
            return;
          }
          lenis.scrollTo(targetElement, {
            offset: 0,
            duration: 1.2,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t))
          });
        }, 280);
      }
    });
  });

  // ESC & focus management for drawer menu
  document.addEventListener('keydown', (e) => {
    if (!menuToggle || !menuToggle.classList.contains('active')) return;
    if (e.key === 'Escape') {
      toggleMenuDrawer(false);
      return;
    }
    if (e.key === 'Tab' && menuDrawer) {
      const focusable = Array.from(menuDrawer.querySelectorAll('a, button, [tabindex]:not([tabindex="-1"])'));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        last.focus();
        e.preventDefault();
      } else if (!e.shiftKey && document.activeElement === last) {
        first.focus();
        e.preventDefault();
      }
    }
  });

  /* ==========================================================
   * 5. FLOATING SCROLLBAR PROGRESS INDICATOR (GPU transform, cached height)
   * ========================================================== */
  const scrollThumb = document.getElementById('scroll-thumb');
  if (scrollThumb) {
    let maxScroll = 0;
    let metricsDirty = true;
    let scrollTicking = false;

    const refreshMaxScroll = () => {
      metricsDirty = false;
      maxScroll = Math.max(0, document.documentElement.scrollHeight - document.documentElement.clientHeight);
    };
    window.__refreshScrollMetrics = () => {
      metricsDirty = true;
    };

    const updateThumb = () => {
      scrollTicking = false;
      if (metricsDirty) refreshMaxScroll();
      const winScroll = window.scrollY || document.documentElement.scrollTop || 0;
      const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, winScroll / maxScroll)) : 0;
      scrollThumb.style.transform = `scaleY(${ratio.toFixed(4)})`;
    };

    window.addEventListener('resize', () => {
      metricsDirty = true;
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(updateThumb);
      }
    }, { passive: true });

    window.addEventListener('scroll', () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(updateThumb);
      }
    }, { passive: true });
  }

  /* ==========================================================
   * 6. GITHUB REPOSITORY STATS (PERSONAL PROJECTS)
   * Fetches stars, forks, primary language, and optional homepage
   * with sessionStorage caching and graceful fallback.
   * ========================================================== */
  (function initGitHubRepoStats() {
    const cards = document.querySelectorAll('.personal-project-card');
    if (!cards.length) return;

    const CACHE_KEY = 'portfolio_gh_repo_stats_v1';
    const CACHE_TTL_MS = 15 * 60 * 1000;

    function readCache() {
      try {
        const raw = sessionStorage.getItem(CACHE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return {};
        return parsed;
      } catch (_) {
        return {};
      }
    }

    function writeCache(cache) {
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(cache));
      } catch (_) {
        // Ignore storage restrictions
      }
    }

    async function fetchJson(url) {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 5000) : null;
      try {
        const res = await fetch(url, {
          method: 'GET',
          signal: controller ? controller.signal : undefined
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    function applyRepoToCard(card, repo) {
      if (!repo || typeof repo !== 'object') return;

      const langText = card.querySelector('.repo-lang-text');
      const starsWrap = card.querySelector('.repo-stars');
      const starsCount = card.querySelector('.repo-stars-count');
      const forksWrap = card.querySelector('.repo-forks');
      const forksCount = card.querySelector('.repo-forks-count');
      const fallbackLabel = card.querySelector('.repo-fallback-label');
      const repoBtn = card.querySelector('.repo-link-btn');
      const repoBtnLabel = card.querySelector('.repo-btn-label');
      const demoBtn = card.querySelector('.repo-demo-btn');

      const hasStars = typeof repo.stargazers_count === 'number' && repo.stargazers_count > 0;
      const hasForks = typeof repo.forks_count === 'number' && repo.forks_count > 0;

      if (langText && repo.language) {
        langText.textContent = repo.language;
      }
      if (starsWrap && starsCount) {
        if (hasStars) {
          starsCount.textContent = String(repo.stargazers_count);
          starsWrap.hidden = false;
        } else {
          starsWrap.hidden = true;
        }
      }
      if (forksWrap && forksCount) {
        if (hasForks) {
          forksCount.textContent = String(repo.forks_count);
          forksWrap.hidden = false;
        } else {
          forksWrap.hidden = true;
        }
      }
      if (fallbackLabel) {
        fallbackLabel.hidden = hasStars || hasForks;
      }
      if (repoBtn && repo.html_url) {
        repoBtn.href = repo.html_url;
        if (repoBtnLabel) repoBtnLabel.textContent = 'GitHub Repository';
      }
      if (demoBtn && typeof repo.homepage === 'string' && /^https?:\/\//i.test(repo.homepage.trim())) {
        demoBtn.href = repo.homepage.trim();
        demoBtn.hidden = false;
      }
    }

    async function loadCardStats(card) {
      const cache = readCache();
      const now = Date.now();
      const exactRepo = card.getAttribute('data-github-repo');
      const ghUser = card.getAttribute('data-github-user');
      const matchToken = (card.getAttribute('data-repo-match') || '').toLowerCase();

      const cacheId = exactRepo || `${ghUser}:${matchToken}`;
      const cached = cache[cacheId];
      if (cached && now - cached.ts < CACHE_TTL_MS && cached.data) {
        applyRepoToCard(card, cached.data);
        return;
      }

      try {
        let repoData = null;
        if (exactRepo) {
          repoData = await fetchJson(`https://api.github.com/repos/${exactRepo}`);
        } else if (ghUser && matchToken) {
          const repos = await fetchJson(`https://api.github.com/users/${ghUser}/repos?per_page=100&sort=updated`);
          if (Array.isArray(repos)) {
            repoData = repos.find(r => r && typeof r.name === 'string' && r.name.toLowerCase().includes(matchToken)) || null;
          }
        }

        if (repoData) {
          const snapshot = {
            language: repoData.language,
            stargazers_count: repoData.stargazers_count,
            forks_count: repoData.forks_count,
            html_url: repoData.html_url,
            homepage: repoData.homepage
          };
          cache[cacheId] = { ts: now, data: snapshot };
          writeCache(cache);
          applyRepoToCard(card, snapshot);
        }
      } catch (_) {
        // Graceful fallback: keep static verified Java & GitHub link
      }
    }

    const scheduleStats = window.requestIdleCallback
      ? (fn) => window.requestIdleCallback(fn, { timeout: 1200 })
      : (fn) => setTimeout(fn, 150);

    scheduleStats(() => {
      cards.forEach(loadCardStats);
    });
  }());

  /* ==========================================================
   * 7. LIGHTWEIGHT SCROLL REVEALS & VIEWPORT ANIMATION CONTROLLER
   * ========================================================== */
  let animateCareerStats = null;

  function triggerBannerReveal() {
    if (typeof animateCareerStats === 'function') {
      animateCareerStats();
    }
  }

  requestAnimationFrame(triggerBannerReveal);

  // Single IntersectionObserver reveals below-the-fold sections cleanly without mobile CPU overhead
  const revealElements = document.querySelectorAll('.slide-reveal');
  if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
    revealElements.forEach((elem) => {
      elem.classList.add('revealed');
      elem.querySelectorAll('.experience-item').forEach(item => item.classList.add('revealed'));
    });
  } else {
    const revealObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const elem = entry.target;
        elem.classList.add('revealed');
        const expItems = elem.querySelectorAll('.experience-item');
        if (expItems.length > 0) {
          expItems.forEach((item, idx) => {
            setTimeout(() => item.classList.add('revealed'), idx * 80);
          });
        }
        obs.unobserve(elem);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });

    revealElements.forEach(elem => revealObserver.observe(elem));
  }

  // Pause infinite decorative CSS animations when offscreen or when browser tab is inactive
  document.addEventListener('visibilitychange', () => {
    document.documentElement.classList.toggle('tab-hidden', document.hidden);
  });

  if (typeof IntersectionObserver !== 'undefined') {
    const loopTargets = document.querySelectorAll('.marquee-section, .animate-spin, .otw-badge, .exp-status-dot, .visitor-badge-live');
    if (loopTargets.length) {
      const loopObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          entry.target.classList.toggle('anim-paused', !entry.isIntersecting);
        });
      }, { rootMargin: '40px 0px' });
      loopTargets.forEach(el => loopObserver.observe(el));
    }
  }

  // High-Performance Space Canvas Parallax Starfield (mobile-throttled)
  const canvas = document.getElementById('space-canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let dpr = 1;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let isMobileViewport = width < 768;

    function getStarCount() {
      if (width < 768) return 30;
      if (width >= 1600) return 140;
      return 100;
    }

    function sizeCanvas() {
      width = window.innerWidth;
      height = window.innerHeight;
      isMobileViewport = width < 768;
      dpr = isMobileViewport ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Pre-render one offscreen radial glow sprite (zero per-frame gradient allocations)
    const glowSprite = document.createElement('canvas');
    glowSprite.width = 64;
    glowSprite.height = 64;
    const gCtx = glowSprite.getContext('2d');
    if (gCtx) {
      const grad = gCtx.createRadialGradient(32, 32, 8, 32, 32, 32);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      gCtx.fillStyle = grad;
      gCtx.fillRect(0, 0, 64, 64);
    }

    sizeCanvas();

    const stars = [];
    let resizeTimer = null;

    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        sizeCanvas();
        initStars();
        if (prefersReducedMotion) {
          drawStaticFrame();
        }
      }, 150);
    }, { passive: true });

    class Star {
      constructor() {
        this.reset(true);
      }

      reset(initial = false) {
        if (initial) {
          this.x = Math.random() * width;
          this.y = Math.random() * height;
        } else {
          this.x = Math.random() * width;
          this.y = -10;
        }

        const depth = Math.random();

        if (depth < 0.62) {
          // Subtle micro-dust layer
          this.size = Math.random() * 0.4 + 0.45;
          this.baseAlpha = Math.random() * 0.14 + 0.1;
          this.speedX = 0;
          this.speedY = Math.random() * 0.08 + 0.07;
          this.glow = false;
          this.twinkle = false;
        } else if (depth < 0.88) {
          // Soft small stars
          this.size = Math.random() * 0.4 + 0.85;
          this.baseAlpha = Math.random() * 0.14 + 0.18;
          this.speedX = 0;
          this.speedY = Math.random() * 0.14 + 0.14;
          this.glow = false;
          this.twinkle = true;
          this.twinkleSpeed = Math.random() * 0.01 + 0.004;
        } else if (depth < 0.96) {
          // Gentle mid-layer stars
          this.size = Math.random() * 0.35 + 1.15;
          this.baseAlpha = Math.random() * 0.14 + 0.28;
          this.speedX = 0;
          this.speedY = Math.random() * 0.22 + 0.22;
          this.glow = true;
          this.twinkle = true;
          this.twinkleSpeed = Math.random() * 0.012 + 0.006;
        } else {
          // Subtle focal stars (capped radius & restrained opacity)
          this.size = 1.65;
          this.baseAlpha = Math.random() * 0.12 + 0.38;
          this.speedX = 0;
          this.speedY = Math.random() * 0.28 + 0.32;
          this.glow = true;
          this.twinkle = true;
          this.twinkleSpeed = Math.random() * 0.015 + 0.007;
        }

        this.angle = Math.random() * Math.PI * 2;
      }

      update() {
        this.x += this.speedX;
        this.y += this.speedY;

        if (this.twinkle) {
          this.angle += this.twinkleSpeed;
          this.alpha = this.baseAlpha + Math.sin(this.angle) * 0.08;

          const minAlpha = this.size >= 1.5 ? 0.22 : 0.08;
          if (this.alpha < minAlpha) this.alpha = minAlpha;
          if (this.alpha > 0.55) this.alpha = 0.55;
        } else {
          this.alpha = this.baseAlpha;
        }

        if (this.y > height + 10 || this.x < -10 || this.x > width + 10) {
          this.reset(false);
        }
      }

      draw() {
        ctx.fillStyle = `rgba(255, 255, 255, ${this.alpha})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();

        if (!isMobileViewport && this.glow && gCtx) {
          const glowRadius = this.size * 2.1;
          ctx.save();
          ctx.globalAlpha = this.alpha;
          ctx.drawImage(
            glowSprite,
            this.x - glowRadius,
            this.y - glowRadius,
            glowRadius * 2,
            glowRadius * 2
          );
          ctx.restore();
        }
      }
    }

    function initStars() {
      const targetCount = getStarCount();
      stars.length = 0;
      for (let i = 0; i < targetCount; i++) {
        stars.push(new Star());
      }
    }

    function drawStaticFrame() {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < stars.length; i++) {
        stars[i].alpha = stars[i].baseAlpha;
        stars[i].draw();
      }
    }

    // Hardware accelerated loop with mobile frame pacing & tab visibility pausing
    let animationFrameId = null;
    let isPaused = false;
    let lastFrameTime = 0;

    function loop(now) {
      if (isPaused || prefersReducedMotion || document.hidden) return;
      animationFrameId = requestAnimationFrame(loop);

      if (isMobileViewport && now - lastFrameTime < 33) {
        return; // ~30fps cap on mobile reduces battery & CPU use
      }
      lastFrameTime = now || performance.now();

      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < stars.length; i++) {
        stars[i].update();
        stars[i].draw();
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (prefersReducedMotion) return;
      if (document.hidden) {
        isPaused = true;
        if (animationFrameId) {
          cancelAnimationFrame(animationFrameId);
          animationFrameId = null;
        }
      } else {
        isPaused = false;
        if (!animationFrameId) {
          animationFrameId = requestAnimationFrame(loop);
        }
      }
    });

    initStars();
    drawStaticFrame();
    if (!prefersReducedMotion) {
      const startCanvasLoop = () => {
        if (!isPaused && !document.hidden && !animationFrameId) {
          animationFrameId = requestAnimationFrame(loop);
        }
      };
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(startCanvasLoop, { timeout: 350 });
      } else {
        setTimeout(startCanvasLoop, 200);
      }
    }
  }

  /* Visitor Counter is initialized independently below (Section 8) */

  /* ==========================================================
   * 11. MAGNETIC CTA BUTTON & SMOOTH HERO NAVIGATION
   * Desktop / hover-capable devices get magnetic cursor lerp;
   * clicking Explore My Work smoothly scrolls to #selected-projects.
   * ========================================================== */
  (function initMagneticBtn() {
    const btn = document.getElementById('magnetic-btn');
    if (!btn) return;

    btn.addEventListener('click', (e) => {
      const targetId = btn.getAttribute('href');
      const targetEl = targetId && targetId.startsWith('#') ? document.querySelector(targetId) : null;
      if (!targetEl) return;

      e.preventDefault();
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reducedMotion) {
        targetEl.scrollIntoView({ behavior: 'auto' });
        return;
      }

      if (typeof lenis !== 'undefined' && lenis && typeof lenis.scrollTo === 'function') {
        lenis.scrollTo(targetEl, {
          offset: 0,
          duration: 1.2,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t))
        });
      } else {
        targetEl.scrollIntoView({ behavior: 'smooth' });
      }
    });

    // Magnetic effect on hover-capable devices only
    const isTouch      = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isTouch || reducedMotion || typeof gsap === 'undefined') return;

    const RADIUS   = 120; // px proximity zone
    const STRENGTH = 0.38; // max displacement factor

    const moveX = gsap.quickTo(btn, 'x', { duration: 0.5, ease: 'power3.out' });
    const moveY = gsap.quickTo(btn, 'y', { duration: 0.5, ease: 'power3.out' });
    let isInsideRadius = false;
    let cachedRect = null;
    let rectDirty = true;

    const markRectDirty = () => {
      rectDirty = true;
    };
    const ensureRect = () => {
      if (rectDirty || !cachedRect) {
        cachedRect = btn.getBoundingClientRect();
        rectDirty = false;
      }
      return cachedRect;
    };

    window.addEventListener('load', markRectDirty, { once: true });
    window.addEventListener('resize', markRectDirty, { passive: true });
    window.addEventListener('scroll', markRectDirty, { passive: true });
    btn.addEventListener('mouseenter', ensureRect, { passive: true });

    window.addEventListener('mousemove', (e) => {
      const rect = ensureRect();
      const cx   = rect.left + rect.width  / 2;
      const cy   = rect.top  + rect.height / 2;
      const dx   = e.clientX - cx;
      const dy   = e.clientY - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < RADIUS) {
        if (!isInsideRadius) {
          isInsideRadius = true;
          gsap.to(btn, { scale: 1.04, duration: 0.3, ease: 'power2.out', overwrite: 'auto' });
        }
        const f = (1 - dist / RADIUS) * STRENGTH;
        moveX(dx * f);
        moveY(dy * f);
      } else if (isInsideRadius) {
        isInsideRadius = false;
        moveX(0);
        moveY(0);
        gsap.to(btn, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.45)', overwrite: 'auto' });
      }
    }, { passive: true });
  }());

  /* ==========================================================
   * 12. CAREER STATISTICS — DERIVED & DYNAMICALLY ANIMATED
   * Derives Years of Experience (from earliest role date in
   * #my-experience), Enterprise Projects, Organizations Worked
   * With, and Professional Certifications directly from the DOM.
   * ========================================================== */
  (function initCareerStatistics() {
    const MONTHS = {
      jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2,
      apr: 3, april: 3, may: 4, jun: 5, june: 5, jul: 6, july: 6,
      aug: 7, august: 7, sep: 8, september: 8, oct: 9, october: 9,
      nov: 10, november: 10, dec: 11, december: 11
    };

    // 1. Years of experience from earliest career start date
    let earliestStart = null;
    document.querySelectorAll('#my-experience .exp-date-badge').forEach(badge => {
      const match = badge.textContent.trim().match(/^([A-Za-z]+)\s+(\d{4})/);
      if (!match) return;
      const monthIdx = MONTHS[match[1].toLowerCase()];
      const year = parseInt(match[2], 10);
      if (monthIdx === undefined || !Number.isFinite(year)) return;
      const date = new Date(year, monthIdx, 1);
      if (!earliestStart || date < earliestStart) {
        earliestStart = date;
      }
    });
    if (!earliestStart) earliestStart = new Date(2022, 2, 1); // Mar 2022 fallback

    const now = new Date();
    const totalMonths =
      (now.getFullYear() - earliestStart.getFullYear()) * 12 +
      (now.getMonth() - earliestStart.getMonth());
    const yearsExp = Math.max(1, Math.floor(totalMonths / 12));

    // 2. Enterprise projects from #selected-projects case study cards
    const enterpriseProjects = document.querySelectorAll('#selected-projects .enterprise-case-card').length;

    // 3. Unique organizations worked with from #my-experience
    const orgs = new Set();
    document.querySelectorAll('#my-experience [data-organization]').forEach(el => {
      const name = (el.getAttribute('data-organization') || '').trim();
      if (name) orgs.add(name);
    });

    // 4. Professional certifications from #certifications
    const certCount = document.querySelectorAll('#certifications .cert-card').length;

    const derivedTargets = {
      'stat-experience': yearsExp,
      'stat-enterprise-projects': enterpriseProjects || 4,
      'stat-organizations': orgs.size || 2,
      'stat-certifications': certCount || 2
    };

    Object.entries(derivedTargets).forEach(([id, value]) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.setAttribute('data-target', String(value));
      const suffix = el.getAttribute('data-suffix') || '';
      el.textContent = `${value}${suffix}`;
    });

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const statEls = document.querySelectorAll('.stat-number');
    if (!statEls.length) return;

    function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

    function animateStat(el) {
      if (el.dataset.animated === 'true') return;
      el.dataset.animated = 'true';

      const target  = parseInt(el.getAttribute('data-target'), 10) || 0;
      const suffix  = el.getAttribute('data-suffix')  || '';
      const divisor = parseFloat(el.getAttribute('data-divisor')) || 1;
      const finalText = (divisor > 1 ? Math.round(target / divisor) : target) + suffix;

      if (reducedMotion) {
        el.textContent = finalText;
        return;
      }

      const duration  = 1100;
      const startTime = performance.now();

      (function step(nowTime) {
        const progress = Math.min((nowTime - startTime) / duration, 1);
        const value    = Math.round(target * easeOut(progress));
        el.textContent = (divisor > 1 ? Math.round(value / divisor) : value) + suffix;
        if (progress < 1) requestAnimationFrame(step);
        else el.textContent = finalText;
      }(performance.now()));
    }

    animateCareerStats = () => {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            animateStat(entry.target);
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.25 });

      statEls.forEach(el => observer.observe(el));
    };

    if (typeof animateCareerStats === 'function') {
      animateCareerStats();
    }
  }());

  /* ==========================================================
   * 13. CURSOR TRAIL PARTICLES (desktop hover only)
   * Created dynamically on desktop; stops rAF loop when idle.
   * ========================================================== */
  (function initCursorTrail() {
    const isTouch      = window.matchMedia('(hover: none), (pointer: coarse)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isTouch || reducedMotion || typeof gsap === 'undefined') return;

    const trails = [1, 2, 3].map((idx) => {
      const el = document.createElement('div');
      el.className = 'cursor-trail';
      el.id = `cursor-trail-${idx}`;
      el.setAttribute('aria-hidden', 'true');
      document.body.appendChild(el);
      return el;
    });

    if (!trails.length) return;

    const history  = [];
    const DELAYS   = [4, 8, 12]; // history indices each trail tracks
    let   visible  = false;
    let   idleTimer;
    let   rafId    = null;

    function tick() {
      rafId = null;
      trails.forEach((trail, i) => {
        const pos = history[DELAYS[i]];
        if (!pos) return;
        const alpha = visible ? (1 - i * 0.3) * 0.55 : 0;
        const scale = 1 - i * 0.22;
        gsap.set(trail, {
          x:        pos.x,
          y:        pos.y,
          xPercent: -50,
          yPercent: -50,
          opacity:  alpha,
          scale,
        });
      });

      if (visible && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function ensureRunning() {
      if (!rafId && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    }

    window.addEventListener('mousemove', (e) => {
      history.unshift({ x: e.clientX, y: e.clientY });
      if (history.length > 16) history.pop();

      visible = true;
      ensureRunning();
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        visible = false;
        ensureRunning(); // run one fade-out frame, then stop loop
      }, 150);
    }, { passive: true });
  }());

  /* ==========================================================
   * 14. SCROLL-TO-TOP BUTTON
   * Appears once user scrolls >400px. Uses Lenis scrollTo so
   * the animation is eased and matches the site's scroll style.
   * ========================================================== */
  (function initScrollToTop() {
    const btn = document.getElementById('scroll-to-top');
    if (!btn) return;

    window.addEventListener('scroll', () => {
      const scrolled = window.scrollY || document.documentElement.scrollTop;
      btn.classList.toggle('visible', scrolled > 400);
    }, { passive: true });

    btn.addEventListener('click', () => {
      if (prefersReducedMotion) {
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }
      lenis.scrollTo(0, {
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t))
      });
    });
  }());

  /* ==========================================================
   * 15. ACTIVE NAV INDICATOR
   * IntersectionObserver watches each section. When a section
   * enters the viewport, its corresponding hamburger menu item
   * gets the .nav-active class (neon green dot highlight).
   * ========================================================== */
  (function initActiveNav() {
    const sectionMap = {
      'banner':            '#banner',
      'about-me':          '#about-me',
      'my-experience':     '#my-experience',
      'certifications':    '#certifications',
      'education':         '#education',
      'selected-projects': '#selected-projects',
    };

    function setActive(sectionId) {
      document.querySelectorAll('.menu-btn').forEach(btn => {
        const target = btn.getAttribute('data-target');
        btn.classList.toggle('nav-active', target === sectionMap[sectionId]);
      });
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { threshold: 0.3, rootMargin: '-10% 0px -10% 0px' });

    Object.keys(sectionMap).forEach(id => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
  }());

  /* ==========================================================
   * 16. FOOTER YEAR AUTO-FILL
   * ========================================================== */
  const footerYearEl = document.getElementById('footer-year');
  if (footerYearEl) {
    footerYearEl.textContent = new Date().getFullYear();
  }

  /* ==========================================================
   * 17. EMAIL COPY TO CLIPBOARD
   * "mailto:" links often fail on Windows if no mail app is configured.
   * Intercept them, copy to clipboard, and show "Copied!".
   * ========================================================== */
  const mailtoLinks = document.querySelectorAll('a[href^="mailto:"]:not([data-mailto-direct])');
  mailtoLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const email = link.getAttribute('href').replace('mailto:', '');

      navigator.clipboard.writeText(email).then(() => {
        if (link.hasAttribute('data-copy-tooltip')) {
          link.classList.add('is-copied');
          setTimeout(() => {
            link.classList.remove('is-copied');
          }, 2000);
          return;
        }

        const originalText = link.innerHTML;
        link.textContent = 'Copied to clipboard!';
        link.style.color = 'hsl(var(--primary))';

        setTimeout(() => {
          link.innerHTML = originalText;
          link.style.color = '';
        }, 2000);
      }).catch(() => {
        // Fallback if clipboard fails
        window.location.href = link.getAttribute('href');
      });
    });
  });
  /* ==========================================================
   * 18. DARK/LIGHT THEME SWITCHER
   * ========================================================== */
  (function initThemeSwitcher() {
    const toggleBtn = document.getElementById('theme-toggle');
    const moonIcon = document.getElementById('theme-icon-moon');
    const sunIcon = document.getElementById('theme-icon-sun');
    if (!toggleBtn || !moonIcon || !sunIcon) return;

    // Determine starting theme
    let currentTheme = localStorage.getItem('theme');
    if (!currentTheme) {
      currentTheme = document.documentElement.classList.contains('theme-light') ? 'light' : 'dark';
    }

    function applyTheme(theme) {
      if (theme === 'light') {
        document.documentElement.classList.add('theme-light');
        moonIcon.classList.remove('hidden');
        sunIcon.classList.add('hidden');
        toggleBtn.setAttribute('aria-pressed', 'true');
      } else {
        document.documentElement.classList.remove('theme-light');
        sunIcon.classList.remove('hidden');
        moonIcon.classList.add('hidden');
        toggleBtn.setAttribute('aria-pressed', 'false');
      }
      localStorage.setItem('theme', theme);
    }

    // Apply initial state
    applyTheme(currentTheme);

    // Toggle on click
    toggleBtn.addEventListener('click', () => {
      currentTheme = document.documentElement.classList.contains('theme-light') ? 'dark' : 'light';
      applyTheme(currentTheme);
    });
  }());

  /* ==========================================================
   * 19. CERTIFICATIONS MODAL & DYNAMIC SVG RENDERER
   * ========================================================== */
  (function initCertifications() {
    const triggers = document.querySelectorAll('[data-cert-trigger]');
    const modal = document.getElementById('cert-modal');
    const modalClose = document.getElementById('modal-close');
    const modalBody = document.getElementById('modal-body');

    if (!modal || !modalClose || !modalBody || !triggers.length) return;

    let lastFocusedElement = null;

    const certTemplates = {
      'gcp-cdl': `
        <div class="flex flex-col items-center gap-4 w-full">
          <img
            src="assets/1707991092404.jpg"
            alt="Google Cloud Certified – Cloud Digital Leader"
            decoding="async"
            class="w-full max-w-2xl rounded-xl shadow-2xl border border-white/10 object-contain"
            style="max-height: 70vh;"
          />
          <p class="text-xs text-muted-foreground font-mono tracking-widest uppercase text-center">
            Google Cloud Certified &middot; Cloud Digital Leader &middot; Issued 13 Feb 2024 &middot; Expires 13 Feb 2027
          </p>
        </div>
      `,
      'capgemini-java': `
        <div class="flex flex-col items-center gap-4 w-full">
          <img
            src="assets/Sai_Pranith_Mugala_Ocean.png"
            alt="Capgemini OCEAN – Java Core Java Practitioner"
            decoding="async"
            class="w-full max-w-2xl rounded-xl shadow-2xl border border-white/10 object-contain"
            style="max-height: 70vh;"
          />
          <p class="text-xs text-muted-foreground font-mono tracking-widest uppercase text-center">
            Capgemini OCEAN &middot; Java – Core Java &middot; Practitioner &middot; Issued Dec 2023
          </p>
        </div>
      `
    };

    function openModal(certKey, triggerEl) {
      const template = certTemplates[certKey];
      if (!template) return;

      lastFocusedElement = triggerEl || document.activeElement;
      modalBody.innerHTML = template;
      modal.removeAttribute('inert');
      modal.classList.add('active');
      modal.setAttribute('aria-hidden', 'false');

      if (window.__portfolioLenis && typeof window.__portfolioLenis.stop === 'function') {
        window.__portfolioLenis.stop();
      }

      requestAnimationFrame(() => {
        setTimeout(() => {
          modalClose.focus();
        }, 50);
      });
    }

    function closeModal() {
      modal.classList.remove('active');
      modal.setAttribute('aria-hidden', 'true');
      modal.setAttribute('inert', '');

      if (window.__portfolioLenis && typeof window.__portfolioLenis.start === 'function') {
        window.__portfolioLenis.start();
      }

      if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
        lastFocusedElement.focus();
      }

      setTimeout(() => { modalBody.innerHTML = ''; }, 400);
    }

    triggers.forEach(btn => {
      btn.addEventListener('click', () => {
        const certKey = btn.getAttribute('data-cert-trigger');
        openModal(certKey, btn);
      });
    });

    modalClose.addEventListener('click', closeModal);

    // Close on overlay click
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });

    // Close on ESC, and implement the keyboard focus trap
    document.addEventListener('keydown', (e) => {
      if (!modal.classList.contains('active')) return;

      if (e.key === 'Escape') {
        closeModal();
        return;
      }

      if (e.key === 'Tab') {
        // Query all focusable elements inside the modal
        const focusableEls = modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (focusableEls.length === 0) return;

        const firstFocusableEl = focusableEls[0];
        const lastFocusableEl = focusableEls[focusableEls.length - 1];

        if (e.shiftKey) {
          // Shift + Tab
          if (document.activeElement === firstFocusableEl) {
            lastFocusableEl.focus();
            e.preventDefault();
          }
        } else {
          // Tab
          if (document.activeElement === lastFocusableEl) {
            firstFocusableEl.focus();
            e.preventDefault();
          }
        }
      }
    });
  }());

});

/* ==========================================================
 * 20. EXPERIENCE EXPANDABLE PROJECT CARDS (Independent of GSAP)
 * ========================================================== */
(function initExperienceAccordion() {
  function setup() {
    const toggles = document.querySelectorAll('#my-experience .exp-project-toggle');
    if (!toggles.length) return;

    toggles.forEach(btn => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.exp-project-card');
        if (!card) return;

        const isOpen = card.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');

        if (typeof window.__refreshScrollMetrics === 'function') {
          setTimeout(window.__refreshScrollMetrics, 340);
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setup);
  } else {
    setup();
  }
})();

/* ==========================================================
 * 21. ENTERPRISE CASE STUDY MODAL (Independent of GSAP)
 * ========================================================== */
(function initCaseStudyModal() {
  const caseStudies = {
    grir: {
      eyebrow: 'Enterprise Project · Finance Automation',
      title: 'PepsiCo — GRIR Platform',
      impactBadge: '',
      image: 'assets/GRIR.jpg',
      imageAlt: 'GRIR Reconciliation Platform visual',
      overview:
        'An event-driven financial reconciliation platform built on Spring Boot microservices to automate Goods Receipt and Invoice Receipt (GRIR) matching across enterprise ERP and procurement systems.',
      problem:
        'High-volume financial reconciliation across multiple source systems created manual exception handling, delayed status visibility, and fragmented tracking between goods receipts and invoices.',
      contributions: [
        'Designed and implemented Spring Boot REST APIs and business validation frameworks for GR creation, reversals, partial receipts, and service-entry workflows.',
        'Built asynchronous event routing and status-tracking flows over Azure Service Bus to decouple reconciliation steps.',
        'Developed scheduled ingestion services synchronizing discrepancy records from Celonis into SQL Server for automated exception workflows.',
        'Implemented orchestrator services handling payload transformation, source-system routing, and JUnit/Mockito integration verification.'
      ],
      challenges:
        'Coordinating asynchronous reconciliation states across heterogeneous ERP and procurement boundaries required idempotent message handling, deterministic validation rules, and clean observability across distributed workflows.',
      stack: ['Java', 'Spring Boot', 'Microservices', 'REST APIs', 'Azure Service Bus', 'Celonis', 'SQL Server', 'JUnit & Mockito'],
      impact:
        'Automated end-to-end GRIR reconciliation and exception synchronization, improving operational traceability and reducing manual intervention.'
    },
    wfm: {
      eyebrow: 'Enterprise Project · Database Migration',
      title: 'Zebra — WFM Migration',
      impactBadge: '40% Faster Report Generation',
      image: 'assets/WFM.png',
      imageAlt: 'Workforce Management Migration visual',
      overview:
        'Database modernization initiative migrating a production Workforce Management backend from legacy IBM DB2 to Google Cloud AlloyDB while preserving API compatibility and minimal downtime.',
      problem:
        'Legacy DB2 database dependencies limited horizontal scalability and caused slow execution on complex workforce reporting queries.',
      contributions: [
        'Audited and refactored MyBatis XML mappings and JDBC queries to address SQL dialect, function, and type-casting differences for AlloyDB.',
        'Tuned complex reporting SQL queries and joins specifically for AlloyDB execution plans.',
        'Partnered with database administrators and application engineers to verify schema and data parity across environments.',
        'Built JUnit integration tests, validated endpoints with Postman and Swagger, and added post-migration query logging and monitoring.'
      ],
      challenges:
        'Translating deeply embedded DB2-specific SQL syntax and MyBatis parameter mappings without breaking existing business logic or introducing subtle data-type regressions during migration.',
      stack: ['Java 8', 'AlloyDB', 'IBM DB2', 'MyBatis', 'JDBC', 'SQL', 'JUnit', 'Postman & Swagger'],
      impact:
        'Delivered a smooth DB2-to-AlloyDB transition with minimal downtime and improved report generation performance by 40%.'
    },
    optimus: {
      eyebrow: 'Enterprise Project · Resource Planning',
      title: 'TCL — Optimus ERP',
      impactBadge: '',
      image: 'assets/tcl-optimus.webp',
      imageAlt: 'Optimus ERP Platform visual',
      overview:
        'Backend API and relational data layer powering interconnected enterprise resource planning modules including Orders, Network, Inventory, Billing, Invoice, and Reports.',
      problem:
        'Enterprise operations across six tightly coupled ERP domains needed consistent REST contracts and responsive SQL queries under concurrent multi-module usage.',
      contributions: [
        'Designed and implemented RESTful APIs enabling reliable communication across Orders, Network, Inventory, Billing, Invoice, and Reports modules.',
        'Worked with database engineers to design, modify, and optimize PostgreSQL and MySQL schemas and complex SQL queries.',
        'Collaborated closely with frontend developers on API integration, defect resolution, and Java 8 performance improvements.',
        'Maintained structured logging and JUnit test suites to validate API behavior and simplify production troubleshooting.'
      ],
      challenges:
        'Balancing normalized schema integrity with fast query performance across interconnected ERP modules while keeping API contracts stable for parallel frontend development.',
      stack: ['Java 8', 'Spring Boot', 'RESTful APIs', 'PostgreSQL', 'MySQL', 'SQL', 'JUnit'],
      impact:
        'Delivered reliable, maintainable backend services supporting consistent data retrieval and cross-module ERP operations.'
    },
    ruckkus: {
      eyebrow: 'Enterprise Project · Recruitment Management',
      title: 'Ruckkus — Hiring Module',
      impactBadge: '',
      image: 'assets/Ruckkus-hiring.png',
      imageAlt: 'Ruckkus Hiring Module visual',
      overview:
        'Backend application module powering candidate registration, authentication, and applicant tracking workflows for enterprise recruitment operations.',
      problem:
        'Recruitment workflows required structured backend APIs with strict authentication and role-based access control across candidate and hiring actions.',
      contributions: [
        'Developed REST APIs, domain data models, and core business logic for the Hiring Module.',
        'Implemented user registration, login, and role-based access control using Spring Security.',
        'Applied Java 8 stream and code optimizations alongside structured application logging.',
        'Wrote JUnit and Mockito test suites and verified frontend-backend API integration via Postman and Swagger.'
      ],
      challenges:
        'Enforcing clean authentication and authorization boundaries across hiring workflows while keeping API responses predictable and easy to integrate on the frontend.',
      stack: ['Java 8', 'Spring Boot', 'Spring Security', 'REST APIs', 'JUnit & Mockito', 'Postman & Swagger'],
      impact:
        'Provided secure, thoroughly tested backend hiring workflows with clean API documentation and seamless frontend integration.'
    }
  };

  function setup() {
    const modal = document.getElementById('case-study-modal');
    const modalBody = document.getElementById('case-modal-body');
    const modalClose = document.getElementById('case-modal-close');
    const triggers = document.querySelectorAll('[data-case-study]');
    if (!modal || !modalBody || !modalClose || !triggers.length) return;

    let lastFocused = null;

    function buildMarkup(data) {
      const badgeHtml = data.impactBadge
        ? `<span class="exp-impact-badge">${data.impactBadge}</span>`
        : '';
      const contribHtml = data.contributions.map(item => `<li>${item}</li>`).join('');
      const stackHtml = data.stack.map(tech => `<li>${tech}</li>`).join('');

      return `
        <img src="${data.image}" alt="${data.imageAlt}" class="case-modal-hero-img" width="780" height="190" loading="lazy" decoding="async" />
        <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
          <p class="case-card-eyebrow mb-0">${data.eyebrow}</p>
          ${badgeHtml}
        </div>
        <h3 id="case-modal-title" class="text-2xl sm:text-3xl font-anton uppercase tracking-wide text-foreground mb-2">
          ${data.title}
        </h3>
        <div class="case-modal-grid">
          <section class="case-modal-section">
            <h4>Project Overview</h4>
            <p>${data.overview}</p>
          </section>
          <section class="case-modal-section">
            <h4>Business Problem</h4>
            <p>${data.problem}</p>
          </section>
          <section class="case-modal-section">
            <h4>Technical Contributions</h4>
            <ul class="case-modal-list">${contribHtml}</ul>
          </section>
          <section class="case-modal-section">
            <h4>Engineering Challenges</h4>
            <p>${data.challenges}</p>
          </section>
          <section class="case-modal-section">
            <h4>Technology Stack</h4>
            <ul class="case-tech-chips">${stackHtml}</ul>
          </section>
          <section class="case-modal-section">
            <h4>Business Impact</h4>
            <p>${data.impact}</p>
          </section>
        </div>
      `;
    }

    function openCaseModal(key, triggerEl) {
      const data = caseStudies[key];
      if (!data) return;

      lastFocused = triggerEl || document.activeElement;
      modalBody.innerHTML = buildMarkup(data);
      modal.removeAttribute('inert');
      modal.classList.add('active');
      modal.setAttribute('aria-hidden', 'false');

      const dialog = modal.querySelector('.case-study-modal-dialog');
      if (dialog) dialog.scrollTop = 0;

      if (window.__portfolioLenis && typeof window.__portfolioLenis.stop === 'function') {
        window.__portfolioLenis.stop();
      }

      requestAnimationFrame(() => {
        setTimeout(() => modalClose.focus(), 50);
      });
    }

    function closeCaseModal() {
      modal.classList.remove('active');
      modal.setAttribute('aria-hidden', 'true');
      modal.setAttribute('inert', '');

      if (window.__portfolioLenis && typeof window.__portfolioLenis.start === 'function') {
        window.__portfolioLenis.start();
      }

      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }

      setTimeout(() => { modalBody.innerHTML = ''; }, 350);
    }

    triggers.forEach(btn => {
      btn.addEventListener('click', () => {
        openCaseModal(btn.getAttribute('data-case-study'), btn);
      });
    });

    modalClose.addEventListener('click', closeCaseModal);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeCaseModal();
    });

    document.addEventListener('keydown', (e) => {
      if (!modal.classList.contains('active')) return;
      if (e.key === 'Escape') {
        closeCaseModal();
        return;
      }
      if (e.key === 'Tab') {
        const focusable = modal.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])');
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          last.focus();
          e.preventDefault();
        } else if (!e.shiftKey && document.activeElement === last) {
          first.focus();
          e.preventDefault();
        }
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setup);
  } else {
    setup();
  }
})();

/* ==========================================================
 * 8. VISITOR COUNTER (Independent of GSAP/Lenis)
 * ==========================================================
 * Primary: Abacus (abacus.jasoncameron.dev) via CORS fetch + JSONP fallback.
 * Backup:  CountAPI (countapi.mileshilliard.com) via CORS fetch.
 * Increments on every live visit across all browsers & social in-app WebViews
 * (WhatsApp, Instagram, LinkedIn, Facebook, X, etc.).
 * ========================================================== */
(function initVisitorCounter() {
  const NAMESPACE = 'msaipranith';
  const KEY       = 'portfolio-visitor-count';
  const CACHE_KEY = 'portfolio_visitor_count_cache';

  function run() {
    const bannerEl = document.getElementById('banner-visitor-count');
    const footerEl = document.getElementById('footer-visitor-count');
    if (!bannerEl && !footerEl) return;

    const host = window.location.hostname;
    const isLocalhost = Boolean(
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '[::1]' ||
      window.location.protocol === 'file:'
    );

    function formatCount(n) {
      if (n >= 1000) {
        const k = n / 1000;
        return k >= 10 ? `${Math.floor(k)}K` : `${k.toFixed(1)}K`;
      }
      return n.toString();
    }

    function extractCount(data) {
      if (!data || typeof data !== 'object') return null;
      const raw = data.value !== undefined ? data.value : data.count;
      const num = typeof raw === 'number' ? raw : Number(raw);
      return Number.isFinite(num) && num >= 0 ? Math.floor(num) : null;
    }

    function readCache() {
      try {
        const raw = localStorage.getItem(CACHE_KEY);
        if (raw === null) return null;
        const num = Number(raw);
        return Number.isFinite(num) && num >= 0 ? Math.floor(num) : null;
      } catch (_) {
        return null;
      }
    }

    function writeCache(count) {
      try {
        localStorage.setItem(CACHE_KEY, String(count));
      } catch (_) {
        // Ignore storage errors in restricted WebViews / private mode
      }
    }

    function animateCount(el, targetValue) {
      if (!el) return;
      const span = document.createElement('span');
      span.className = 'visitor-number-revealed';
      el.textContent = '';
      el.appendChild(span);

      const reducedMotion = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (reducedMotion || targetValue === 0) {
        span.textContent = formatCount(targetValue);
        return;
      }

      const duration  = 1800;
      const startTime = performance.now();

      function step(now) {
        const elapsed  = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased    = 1 - Math.pow(1 - progress, 3);
        const current  = Math.round(targetValue * eased);

        span.textContent = formatCount(current);

        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          span.textContent = formatCount(targetValue);
        }
      }

      requestAnimationFrame(step);
    }

    function renderCount(count) {
      writeCache(count);
      if (bannerEl) animateCount(bannerEl, count);
      if (!footerEl) return;

      if (typeof IntersectionObserver !== 'undefined') {
        const observer = new IntersectionObserver((entries) => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              animateCount(footerEl, count);
              observer.unobserve(footerEl);
            }
          });
        }, { threshold: 0.25 });
        observer.observe(footerEl);
      } else {
        animateCount(footerEl, count);
      }
    }

    function renderFallback() {
      const cached = readCache();
      if (cached !== null) {
        renderCount(cached);
        return;
      }
      if (bannerEl) bannerEl.innerHTML = '<span style="opacity:0.4">—</span>';
      if (footerEl) footerEl.textContent = '—';
    }

    async function fetchJsonWithTimeout(url, timeoutMs = 6000) {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
      try {
        const res = await fetch(url, {
          method: 'GET',
          mode: 'cors',
          cache: 'no-store',
          signal: controller ? controller.signal : undefined
        });
        if (!res.ok) {
          const err = new Error(`HTTP ${res.status}`);
          err.status = res.status;
          throw err;
        }
        return await res.json();
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    function fetchJsonp(url, timeoutMs = 6000) {
      return new Promise((resolve, reject) => {
        const cbName = `__visitorCountCb_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
        const script = document.createElement('script');
        let settled = false;

        const cleanup = () => {
          if (script.parentNode) script.parentNode.removeChild(script);
          try { delete window[cbName]; } catch (_) { window[cbName] = undefined; }
        };

        const timer = setTimeout(() => {
          if (settled) return;
          settled = true;
          cleanup();
          reject(new Error('JSONP timeout'));
        }, timeoutMs);

        window[cbName] = (data) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          cleanup();
          resolve(data);
        };

        script.onerror = () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          cleanup();
          reject(new Error('JSONP load error'));
        };

        const sep = url.includes('?') ? '&' : '?';
        script.src = `${url}${sep}callback=${encodeURIComponent(cbName)}`;
        script.async = true;
        (document.head || document.body || document.documentElement).appendChild(script);
      });
    }

    async function queryAbacus(action) {
      const url = `https://abacus.jasoncameron.dev/${action}/${NAMESPACE}/${KEY}`;
      try {
        const data = await fetchJsonWithTimeout(url);
        const count = extractCount(data);
        if (count !== null) return count;
        throw new Error('Invalid Abacus JSON');
      } catch (err) {
        if (err && err.status === 404) throw err;
        // Fallback to JSONP if fetch/CORS is blocked in a strict WebView
        const data = await fetchJsonp(url);
        const count = extractCount(data);
        if (count !== null) return count;
        throw new Error('Invalid Abacus JSONP');
      }
    }

    async function queryMilesHilliard(action) {
      const url = `https://countapi.mileshilliard.com/api/v1/${action}/${NAMESPACE}-${KEY}`;
      const data = await fetchJsonWithTimeout(url);
      const count = extractCount(data);
      if (count !== null) return count;
      throw new Error('Invalid CountAPI JSON');
    }

    async function fetchAndRender() {
      const providers = isLocalhost
        ? [
            async () => {
              try {
                return await queryAbacus('get');
              } catch (err) {
                if (err && err.status === 404) return await queryAbacus('hit');
                throw err;
              }
            },
            async () => {
              try {
                return await queryMilesHilliard('get');
              } catch (err) {
                if (err && err.status === 404) return await queryMilesHilliard('hit');
                throw err;
              }
            }
          ]
        : [
            () => queryAbacus('hit'),
            () => queryMilesHilliard('hit')
          ];

      for (const getCount of providers) {
        try {
          const count = await getCount();
          renderCount(count);
          return;
        } catch (err) {
          console.warn('[VisitorCounter] Provider failed:', err && err.message ? err.message : err);
        }
      }

      renderFallback();
    }

    // Fire immediately so quick visits from social apps are still counted
    fetchAndRender();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();

/* ==========================================================
 * 22. RESUME PREVIEW MODAL & RELIABLE DOWNLOAD
 * Lazy-loads assets/resume.pdf, supports native/CSS fullscreen,
 * handles mobile/unsupported inline preview fallback, and ensures
 * downloads save as Mugala_Sai_Pranith_Resume.pdf.
 * ========================================================== */
(function initResumeModal() {
  const PDF_URL = 'assets/resume.pdf';
  const PDF_VIEW_URL = `${PDF_URL}#view=FitH`;
  const PDF_FILENAME = 'Mugala_Sai_Pranith_Resume.pdf';

  function setup() {
    const modal = document.getElementById('resume-modal');
    const dialog = modal ? modal.querySelector('.resume-modal-dialog') : null;
    const frame = document.getElementById('resume-pdf-frame');
    const fallback = document.getElementById('resume-preview-fallback');
    const closeBtn = document.getElementById('resume-modal-close');
    const fsBtn = document.getElementById('resume-fullscreen-btn');
    const fsEnterIcon = document.getElementById('resume-fs-enter-icon');
    const fsExitIcon = document.getElementById('resume-fs-exit-icon');
    const fsLabel = document.getElementById('resume-fs-label');
    const tryInlineBtn = document.getElementById('resume-try-inline-btn');
    const previewTriggers = document.querySelectorAll('[data-resume-preview]');
    const downloadLinks = document.querySelectorAll('[data-resume-download]');

    if (!modal || !dialog || !frame || !fallback || !closeBtn) return;

    let lastFocused = null;
    let frameLoaded = false;

    function supportsInlinePdf() {
      if (typeof navigator.pdfViewerEnabled === 'boolean' && !navigator.pdfViewerEnabled) {
        return false;
      }
      const ua = navigator.userAgent || '';
      const isTouchCoarse = Boolean(
        window.matchMedia &&
        window.matchMedia('(hover: none) and (pointer: coarse)').matches
      );
      const isMobileUA = /Android|iPhone|iPad|iPod|IEMobile|Opera Mini/i.test(ua);
      if (isMobileUA || (isTouchCoarse && window.innerWidth <= 900)) {
        return false;
      }
      return true;
    }

    function showInlinePreview() {
      fallback.hidden = true;
      frame.hidden = false;
      if (!frameLoaded) {
        frame.src = PDF_VIEW_URL;
        frameLoaded = true;
      }
    }

    function showFallbackPreview() {
      frame.hidden = true;
      fallback.hidden = false;
    }

    function syncFullscreenUI(active) {
      modal.classList.toggle('is-fullscreen', active);
      if (fsBtn) {
        fsBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
        fsBtn.setAttribute('aria-label', active ? 'Exit Fullscreen preview' : 'Fullscreen preview');
      }
      if (fsEnterIcon) fsEnterIcon.classList.toggle('hidden', active);
      if (fsExitIcon) fsExitIcon.classList.toggle('hidden', !active);
      if (fsLabel) fsLabel.textContent = active ? 'Exit Fullscreen' : 'Fullscreen';
    }

    function isNativeFullscreen() {
      return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    }

    function enterFullscreen() {
      syncFullscreenUI(true);
      if (typeof dialog.requestFullscreen === 'function') {
        dialog.requestFullscreen().catch(() => {
          // Keep CSS .is-fullscreen expanded mode
        });
      } else if (typeof dialog.webkitRequestFullscreen === 'function') {
        try { dialog.webkitRequestFullscreen(); } catch (_) {}
      }
    }

    function exitFullscreen() {
      syncFullscreenUI(false);
      if (isNativeFullscreen()) {
        if (typeof document.exitFullscreen === 'function') {
          document.exitFullscreen().catch(() => {});
        } else if (typeof document.webkitExitFullscreen === 'function') {
          try { document.webkitExitFullscreen(); } catch (_) {}
        }
      }
    }

    function openModal(triggerEl) {
      lastFocused = triggerEl || document.activeElement;

      if (supportsInlinePdf()) {
        showInlinePreview();
      } else {
        showFallbackPreview();
      }

      modal.removeAttribute('inert');
      modal.classList.add('active');
      modal.setAttribute('aria-hidden', 'false');

      if (window.__portfolioLenis && typeof window.__portfolioLenis.stop === 'function') {
        window.__portfolioLenis.stop();
      }

      requestAnimationFrame(() => {
        setTimeout(() => closeBtn.focus(), 50);
      });
    }

    function closeModal() {
      if (modal.classList.contains('is-fullscreen') || isNativeFullscreen()) {
        exitFullscreen();
      }

      modal.classList.remove('active');
      modal.setAttribute('aria-hidden', 'true');
      modal.setAttribute('inert', '');

      const cursorDot = document.getElementById('custom-cursor-dot');
      const cursorRing = document.getElementById('custom-cursor-ring');
      if (cursorDot) cursorDot.style.opacity = '';
      if (cursorRing) cursorRing.style.opacity = '';

      if (window.__portfolioLenis && typeof window.__portfolioLenis.start === 'function') {
        window.__portfolioLenis.start();
      }

      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
    }

    previewTriggers.forEach(trigger => {
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        openModal(trigger);
      });
    });

    closeBtn.addEventListener('click', closeModal);

    if (fsBtn) {
      fsBtn.addEventListener('click', () => {
        const active = modal.classList.contains('is-fullscreen') || isNativeFullscreen();
        if (active) {
          exitFullscreen();
        } else {
          enterFullscreen();
        }
      });
    }

    if (tryInlineBtn) {
      tryInlineBtn.addEventListener('click', showInlinePreview);
    }

    frame.addEventListener('error', showFallbackPreview);

    // Hide frozen custom cursor while pointer is inside embedded PDF iframe
    frame.addEventListener('mouseenter', () => {
      const cursorDot = document.getElementById('custom-cursor-dot');
      const cursorRing = document.getElementById('custom-cursor-ring');
      if (cursorDot) cursorDot.style.opacity = '0';
      if (cursorRing) cursorRing.style.opacity = '0';
    });
    frame.addEventListener('mouseleave', () => {
      const cursorDot = document.getElementById('custom-cursor-dot');
      const cursorRing = document.getElementById('custom-cursor-ring');
      if (cursorDot) cursorDot.style.opacity = '';
      if (cursorRing) cursorRing.style.opacity = '';
    });

    document.addEventListener('fullscreenchange', () => {
      if (!modal.classList.contains('active')) return;
      syncFullscreenUI(document.fullscreenElement === dialog);
    });
    document.addEventListener('webkitfullscreenchange', () => {
      if (!modal.classList.contains('active')) return;
      syncFullscreenUI(document.webkitFullscreenElement === dialog);
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (!modal.classList.contains('active')) return;

      if (e.key === 'Escape') {
        if (modal.classList.contains('is-fullscreen') && !isNativeFullscreen()) {
          exitFullscreen();
        } else {
          closeModal();
        }
        return;
      }

      if (e.key === 'Tab') {
        const focusable = Array.from(
          modal.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])')
        ).filter(el => !el.hidden && el.offsetParent !== null);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          last.focus();
          e.preventDefault();
        } else if (!e.shiftKey && document.activeElement === last) {
          first.focus();
          e.preventDefault();
        }
      }
    });

    // Enforce consistent Mugala_Sai_Pranith_Resume.pdf filename across HTTP/HTTPS hosts
    downloadLinks.forEach(link => {
      link.addEventListener('click', async (e) => {
        if (window.location.protocol === 'file:') return;
        e.preventDefault();
        try {
          const res = await fetch(PDF_URL, { cache: 'no-cache' });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const blob = await res.blob();
          const blobUrl = URL.createObjectURL(blob);
          const tempLink = document.createElement('a');
          tempLink.href = blobUrl;
          tempLink.download = PDF_FILENAME;
          tempLink.style.display = 'none';
          document.body.appendChild(tempLink);
          tempLink.click();
          setTimeout(() => {
            document.body.removeChild(tempLink);
            URL.revokeObjectURL(blobUrl);
          }, 1500);
        } catch (_) {
          // Graceful fallback: open or trigger native link target
          window.open(PDF_URL, '_blank', 'noopener,noreferrer');
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setup);
  } else {
    setup();
  }
})();

/* ==========================================================
 * 23. RECOMMENDATIONS (Hidden until genuine items exist)
 * Add verified recommendations approved for public display
 * below. Leave empty to keep #recommendations hidden.
 * ========================================================== */
(function initRecommendations() {
  /**
   * Schema for each permission-approved recommendation:
   * {
   *   name: 'Recommender Name',
   *   designation: 'Manager / Technical Lead / Colleague Title',
   *   organization: 'Company Name',
   *   relationship: 'Optional context (e.g., Managed directly)',
   *   date: 'Optional date (e.g., May 2025)',
   *   quote: 'Exact approved recommendation text.',
   *   linkedinUrl: 'https://www.linkedin.com/in/...' // optional HTTPS URL
   * }
   */
  const RECOMMENDATIONS = [];

  function getInitials(name) {
    return name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0].toUpperCase())
      .join('') || '?';
  }

  function createQuoteSvg() {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('width', '22');
    svg.setAttribute('height', '22');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'currentColor');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('rec-quote-icon');

    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute(
      'd',
      'M10 7H4C2.9 7 2 7.9 2 9v6c0 1.1.9 2 2 2h4v2c0 1.1-.9 2-2 2H5v2h1c2.2 0 4-1.8 4-4V7zm12 0h-6c-1.1 0-2 .9-2 2v6c0 1.1.9 2 2 2h4v2c0 1.1-.9 2-2 2h-1v2h1c2.2 0 4-1.8 4-4V7z'
    );
    svg.appendChild(path);
    return svg;
  }

  function createLinkedInSvg() {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'currentColor');
    svg.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS(svgNS, 'path');
    path.setAttribute(
      'd',
      'M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z'
    );
    svg.appendChild(path);
    return svg;
  }

  function buildCard(item) {
    const card = document.createElement('article');
    card.className = 'recommendation-card';

    const top = document.createElement('div');
    top.className = 'rec-card-top';
    top.appendChild(createQuoteSvg());

    const contextParts = [item.relationship, item.date]
      .map(v => (typeof v === 'string' ? v.trim() : ''))
      .filter(Boolean);
    if (contextParts.length) {
      const tag = document.createElement('span');
      tag.className = 'rec-context-tag';
      tag.textContent = contextParts.join(' · ');
      top.appendChild(tag);
    }
    card.appendChild(top);

    const quote = document.createElement('blockquote');
    quote.className = 'rec-quote-text';
    quote.textContent = `“${item.quote.trim()}”`;
    card.appendChild(quote);

    const footer = document.createElement('footer');
    footer.className = 'rec-author-footer';

    const info = document.createElement('div');
    info.className = 'rec-author-info';

    const avatar = document.createElement('span');
    avatar.className = 'rec-avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = getInitials(item.name);
    info.appendChild(avatar);

    const textWrap = document.createElement('div');
    textWrap.className = 'min-w-0';

    const nameEl = document.createElement('h3');
    nameEl.className = 'rec-author-name';
    nameEl.textContent = item.name.trim();
    textWrap.appendChild(nameEl);

    const roleEl = document.createElement('p');
    roleEl.className = 'rec-author-role';
    roleEl.appendChild(document.createTextNode(`${item.designation.trim()} · `));

    const orgEl = document.createElement('span');
    orgEl.className = 'rec-author-org';
    orgEl.textContent = item.organization.trim();
    roleEl.appendChild(orgEl);
    textWrap.appendChild(roleEl);

    info.appendChild(textWrap);
    footer.appendChild(info);

    if (typeof item.linkedinUrl === 'string' && /^https:\/\/([a-z0-9-]+\.)?linkedin\.com\//i.test(item.linkedinUrl.trim())) {
      const link = document.createElement('a');
      link.href = item.linkedinUrl.trim();
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.className = 'rec-linkedin-btn';
      link.setAttribute('aria-label', `View ${item.name.trim()}'s recommendation on LinkedIn`);
      link.appendChild(createLinkedInSvg());
      const label = document.createElement('span');
      label.textContent = 'LinkedIn';
      link.appendChild(label);
      const arrow = document.createElement('span');
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '↗';
      link.appendChild(arrow);
      footer.appendChild(link);
    }

    card.appendChild(footer);
    return card;
  }

  function setup() {
    const section = document.getElementById('recommendations');
    const grid = document.getElementById('recommendations-grid');
    if (!section || !grid) return;

    const validEntries = RECOMMENDATIONS.filter(item =>
      item &&
      typeof item.name === 'string' && item.name.trim() &&
      typeof item.designation === 'string' && item.designation.trim() &&
      typeof item.organization === 'string' && item.organization.trim() &&
      typeof item.quote === 'string' && item.quote.trim()
    );

    if (validEntries.length > 0) {
      grid.textContent = '';
      validEntries.forEach(entry => {
        grid.appendChild(buildCard(entry));
      });
    }

    const hasStaticCards = grid.querySelectorAll('.recommendation-card').length > 0;
    if (hasStaticCards) {
      section.hidden = false;
      section.querySelectorAll('.slide-reveal').forEach(el => el.classList.add('revealed'));
      if (typeof window.__refreshScrollMetrics === 'function') {
        window.__refreshScrollMetrics();
      }
    } else {
      section.hidden = true;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setup);
  } else {
    setup();
  }
})();

/* ==========================================================
 * 24. CONTACT SECTION — EMAIL COPY & WHATSAPP CLICK-TO-CHAT
 * Validates Name, Email, Subject, and Message, formats a
 * clean inquiry, and opens wa.me with encodeURIComponent across
 * desktop WhatsApp Web and mobile WhatsApp.
 * ========================================================== */
(function initContactSection() {
  const EMAIL_ADDRESS = 'saipranithsunny@gmail.com';
  const DEFAULT_WHATSAPP_NUMBER = '919052576945';
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function fallbackCopyText(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(textarea);
    return ok;
  }

  function setupCopyButton() {
    const copyBtn = document.getElementById('copy-email-btn');
    const copyIcon = document.getElementById('copy-email-icon');
    const checkIcon = document.getElementById('copy-check-icon');
    const label = document.getElementById('copy-email-label');
    const statusSr = document.getElementById('copy-email-status');
    if (!copyBtn || !label) return;

    let resetTimer = null;

    copyBtn.addEventListener('click', async () => {
      const targetEmail = copyBtn.getAttribute('data-copy-email') || EMAIL_ADDRESS;
      let copied = false;

      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(targetEmail);
          copied = true;
        } catch (_) {
          copied = fallbackCopyText(targetEmail);
        }
      } else {
        copied = fallbackCopyText(targetEmail);
      }

      if (!copied) {
        if (statusSr) statusSr.textContent = `Copy failed. Email address is ${targetEmail}`;
        return;
      }

      copyBtn.classList.add('is-copied');
      if (copyIcon) copyIcon.classList.add('hidden');
      if (checkIcon) checkIcon.classList.remove('hidden');
      label.textContent = 'Copied!';
      if (statusSr) statusSr.textContent = 'Email address copied to clipboard.';

      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        copyBtn.classList.remove('is-copied');
        if (copyIcon) copyIcon.classList.remove('hidden');
        if (checkIcon) checkIcon.classList.add('hidden');
        label.textContent = 'Copy';
      }, 2400);
    });
  }

  function setupContactForm() {
    const form = document.getElementById('contact-form');
    const nameInput = document.getElementById('contact-name');
    const emailInput = document.getElementById('contact-email');
    const subjectInput = document.getElementById('contact-subject');
    const messageInput = document.getElementById('contact-message');
    const statusBox = document.getElementById('contact-form-status');

    if (!form || !nameInput || !emailInput || !subjectInput || !messageInput || !statusBox) return;

    const rawPhone = (form.getAttribute('data-whatsapp-number') || DEFAULT_WHATSAPP_NUMBER).replace(/\D/g, '');
    const fields = [
      {
        input: nameInput,
        errorEl: document.getElementById('contact-name-error'),
        validate: (v) => {
          const clean = v.trim();
          if (clean.length < 2) return 'Please enter your name (at least 2 characters).';
          if (clean.length > 100) return 'Name must be 100 characters or fewer.';
          return '';
        }
      },
      {
        input: emailInput,
        errorEl: document.getElementById('contact-email-error'),
        validate: (v) => {
          const clean = v.trim();
          if (!EMAIL_REGEX.test(clean)) return 'Please enter a valid email address.';
          if (clean.length > 150) return 'Email must be 150 characters or fewer.';
          return '';
        }
      },
      {
        input: subjectInput,
        errorEl: document.getElementById('contact-subject-error'),
        validate: (v) => {
          const clean = v.trim();
          if (clean.length < 3) return 'Please enter a subject (at least 3 characters).';
          if (clean.length > 160) return 'Subject must be 160 characters or fewer.';
          return '';
        }
      },
      {
        input: messageInput,
        errorEl: document.getElementById('contact-message-error'),
        validate: (v) => {
          const clean = v.trim();
          if (clean.length < 10) return 'Please enter a message (at least 10 characters).';
          if (clean.length > 2000) return 'Message must be 2000 characters or fewer.';
          return '';
        }
      }
    ];

    function setFieldError(field, msg) {
      if (!field.errorEl) return;
      if (msg) {
        field.input.setAttribute('aria-invalid', 'true');
        field.errorEl.textContent = msg;
        field.errorEl.hidden = false;
      } else {
        field.input.removeAttribute('aria-invalid');
        field.errorEl.textContent = '';
        field.errorEl.hidden = true;
      }
    }

    function clearStatus() {
      statusBox.hidden = true;
      statusBox.className = 'contact-status-box';
      statusBox.textContent = '';
    }

    function showWhatsAppNotice(waUrl) {
      statusBox.className = 'contact-status-box contact-status-box--success';
      statusBox.textContent = '';

      const msgP = document.createElement('p');
      msgP.style.margin = '0';
      msgP.textContent =
        'WhatsApp has been opened with your pre-filled message. Please press Send inside WhatsApp to complete your submission.';
      statusBox.appendChild(msgP);

      const reopenLink = document.createElement('a');
      reopenLink.href = waUrl;
      reopenLink.target = '_blank';
      reopenLink.rel = 'noopener noreferrer';
      reopenLink.className = 'contact-status-fallback';
      reopenLink.textContent = 'Open WhatsApp chat again ↗';
      statusBox.appendChild(reopenLink);

      statusBox.hidden = false;
    }

    fields.forEach(field => {
      field.input.addEventListener('blur', () => {
        if (field.input.value.trim() !== '' || field.input.getAttribute('aria-invalid') === 'true') {
          setFieldError(field, field.validate(field.input.value));
        }
      });
      field.input.addEventListener('input', () => {
        if (field.input.getAttribute('aria-invalid') === 'true') {
          setFieldError(field, field.validate(field.input.value));
        }
        clearStatus();
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      clearStatus();

      let firstInvalid = null;
      fields.forEach(field => {
        const err = field.validate(field.input.value);
        setFieldError(field, err);
        if (err && !firstInvalid) firstInvalid = field.input;
      });

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      const nameVal = nameInput.value.trim();
      const emailVal = emailInput.value.trim();
      const subjectVal = subjectInput.value.trim();
      const messageVal = messageInput.value.trim();

      const formattedMessage = [
        '*📩 NEW PORTFOLIO INQUIRY*',
        '------------------------',
        '',
        'Hello Pranith,',
        '',
        `*Name:* ${nameVal}`,
        `*Email:* ${emailVal}`,
        `*Subject:* ${subjectVal}`,
        '',
        '------------------------',
        '*Message:*',
        messageVal,
        '',
        '------------------------',
        "_Sent via Mugala Sai Pranith's Professional Portfolio_"
      ].join('\n');

      const waUrl = `https://wa.me/${rawPhone}?text=${encodeURIComponent(formattedMessage)}`;

      showWhatsAppNotice(waUrl);

      const opened = window.open(waUrl, '_blank', 'noopener,noreferrer');
      if (!opened) {
        window.location.href = waUrl;
      }
    });
  }

  function setup() {
    setupCopyButton();
    setupContactForm();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setup);
  } else {
    setup();
  }
})();





