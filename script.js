/* =========================================================
   INKORA — Shared JavaScript
   Navigation · Animations · Forms · Interactions
   ========================================================= */

(function () {
  'use strict';

  /* ---------- A. HEADER / NAV ---------- */
  const header = document.querySelector('.site-header');
  const menuToggle = document.querySelector('.menu-toggle');
  const mobileMenu = document.querySelector('.mobile-menu');
  const heroEl = document.querySelector('.hero');

  function initHeader() {
    if (!header) return;

    const onScroll = () => {
      const y = window.scrollY;
      if (y > 60) {
        header.classList.add('is-scrolled');
        header.classList.remove('is-transparent');
      } else {
        header.classList.remove('is-scrolled');
        if (heroEl) header.classList.add('is-transparent');
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function initMobileMenu() {
    if (!menuToggle || !mobileMenu) return;

    menuToggle.addEventListener('click', () => {
      const open = menuToggle.classList.toggle('is-open');
      mobileMenu.classList.toggle('is-open', open);
      menuToggle.setAttribute('aria-expanded', String(open));
      mobileMenu.setAttribute('aria-hidden', String(!open));
      document.body.style.overflow = open ? 'hidden' : '';
    });

    // Close on link click
    mobileMenu.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        menuToggle.classList.remove('is-open');
        mobileMenu.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
        mobileMenu.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
      });
    });

    // Close on Escape
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && mobileMenu.classList.contains('is-open')) {
        menuToggle.classList.remove('is-open');
        mobileMenu.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
        mobileMenu.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        menuToggle.focus();
      }
    });
  }

  /* ---------- B. HERO LOAD ---------- */
  function initHero() {
    if (!heroEl) return;
    heroEl.classList.add('is-loaded');
  }

  /* ---------- C. SCROLL REVEALS ---------- */
  function initReveal() {
    const els = document.querySelectorAll('.reveal, .cinematic-image, .mask-reveal, .about-overlap__media, .split-cta__media');
    if (!els.length) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      els.forEach(el => {
        el.classList.add('is-visible');
        el.classList.add('is-revealed');
      });
      return;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            // For mask-reveal, also add is-revealed
            if (entry.target.classList.contains('mask-reveal')) {
              entry.target.classList.add('is-revealed');
            }
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -48px 0px' }
    );

    els.forEach(el => obs.observe(el));
  }

  /* ---------- D. PARALLAX ---------- */
  function initParallax() {
    const parallaxEls = document.querySelectorAll('[data-parallax]');
    if (!parallaxEls.length) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          parallaxEls.forEach(el => {
            // Skip parallax on elements using mask-reveal (handled by reveal animation)
            if (el.classList.contains('mask-reveal')) return;
            const speed = parseFloat(el.dataset.parallax) || 0.3;
            const rect = el.getBoundingClientRect();
            const center = rect.top + rect.height / 2;
            const offset = (center - window.innerHeight / 2) * speed;
            const img = el.querySelector('img');
            if (img) img.style.transform = `scale(1.18) translateY(${offset}px)`;
          });
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }

  /* ---------- E. CARD TILT ---------- */
  function initCardTilt() {
    const cards = document.querySelectorAll('[data-tilt]');
    if (!cards.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    cards.forEach(card => {
      card.addEventListener('mousemove', e => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(800px) rotateY(${x * 5}deg) rotateX(${-y * 3}deg) translateZ(2px)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  /* ---------- F. COUNTERS ---------- */
  function initCounters() {
    const counters = document.querySelectorAll('[data-count]');
    if (!counters.length) return;

    const obs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const el = entry.target;
          const target = parseInt(el.dataset.count, 10);
          const suffix = el.dataset.suffix || '';
          const duration = 1800;
          const start = performance.now();
          const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

          if (prefersReduced) {
            el.textContent = target + suffix;
            obs.unobserve(el);
            return;
          }

          function tick(now) {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            const ease = 1 - Math.pow(1 - progress, 3);
            el.textContent = Math.round(target * ease) + suffix;
            if (progress < 1) requestAnimationFrame(tick);
          }

          requestAnimationFrame(tick);
          obs.unobserve(el);
        }
      });
    }, { threshold: 0.5 });

    counters.forEach(c => obs.observe(c));
  }

  /* ---------- G. SMOOTH SCROLL ---------- */
  function initScrollProgress() {
    const bar = document.getElementById('scrollProgress');
    if (!bar) return;
    const update = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const pct = h > 0 ? (window.scrollY / h) * 100 : 0;
      bar.style.width = pct + '%';
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* ---------- H-1. NARRATIVE PINNED PANELS ---------- */
  function initNarrativePanels() {
    const section = document.querySelector('.narrative');
    if (!section) return;

    const panels = section.querySelectorAll('.narrative__panel');
    const dots   = section.querySelectorAll('.narrative__dot');
    const spacer = section.querySelector('.narrative__spacer');
    if (!panels.length) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const showPanel = (i) => {
      panels.forEach((p, idx) => {
        p.classList.toggle('is-active', idx === i);
        p.classList.toggle('is-out', idx < i);
      });
      dots.forEach((d, idx) => d.classList.toggle('is-active', idx === i));
    };

    dots.forEach((d, i) => d.addEventListener('click', () => {
      // Scroll to the sticky element position, offset by panel index
      const target = section.offsetTop + (spacer ? spacer.offsetHeight * ((i + 0.5) / panels.length) : 0);
      window.scrollTo({ top: target, behavior: 'smooth' });
    }));

    if (reduced) return;

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      requestAnimationFrame(() => {
        // Use the spacer height as the scrollable range
        const spacerH = spacer ? spacer.offsetHeight : (section.offsetHeight - window.innerHeight);
        const sectionTop = section.offsetTop;
        const vh = window.innerHeight;
        // Progress = how far scrolled past the section start (when section reaches top of viewport)
        const scrolled = window.scrollY - sectionTop + vh * 0.3;
        const progress  = Math.max(0, Math.min(1, scrolled / spacerH));
        const i = Math.min(panels.length - 1, Math.floor(progress * panels.length));
        showPanel(i);
        ticking = false;
      });
      ticking = true;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- H-2. PINNED PROCESS STEPPER ---------- */
  function initPinnedProcess(prefix) {
    const stepsRoot = document.getElementById(prefix + 'Steps') || document.querySelector('.pinnprocess__steps');
    if (!stepsRoot) return;
    const steps = stepsRoot.querySelectorAll('.pinnprocess__step');
    const fill  = document.getElementById(prefix + 'Fill') || stepsRoot.querySelector('.pinnprocess__fill');
    const section = stepsRoot.closest('.pinnprocess');
    const slidesRoot = section ? section.querySelector('.pinnprocess__preview') : null;
    const slides = slidesRoot ? slidesRoot.querySelectorAll('.pinnprocess__slide') : [];
    if (!steps.length) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      requestAnimationFrame(() => {
        const rect = stepsRoot.getBoundingClientRect();
        const vh = window.innerHeight;
        const start = rect.top - vh * 0.5;
        const end   = rect.bottom - vh * 0.5;
        const total = end - start;
        const scrolled = -start;
        const progress = Math.max(0, Math.min(1, scrolled / total));

        if (fill) fill.style.height = (progress * 100) + '%';

        const i = Math.min(steps.length - 1, Math.floor(progress * steps.length));
        steps.forEach((s, idx) => s.classList.toggle('is-active', idx === i));
        if (slides.length) {
          slides.forEach((s, idx) => s.classList.toggle('is-active', idx === i));
        }
        ticking = false;
      });
      ticking = true;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- H-3. EDITORIAL TESTIMONIAL SLIDER ---------- */
  function initEditorialTestimonials() {
    const track = document.getElementById('testimonialTrack');
    if (!track) return;
    const slides = track.querySelectorAll('.editorial-t__slide');
    const prev = document.getElementById('tPrev');
    const next = document.getElementById('tNext');
    const cur = document.getElementById('tCurrent');
    const total = document.getElementById('tTotal');
    if (!slides.length) return;
    if (total) total.textContent = slides.length;

    let i = 0;
    let auto;

    const show = (n) => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, idx) => s.classList.toggle('is-active', idx === i));
      if (cur) cur.textContent = i + 1;
    };
    const start = () => { stop(); auto = setInterval(() => show(i + 1), 7000); };
    const stop  = () => { if (auto) { clearInterval(auto); auto = null; } };

    if (prev) prev.addEventListener('click', () => { show(i - 1); start(); });
    if (next) next.addEventListener('click', () => { show(i + 1); start(); });

    track.addEventListener('mouseenter', stop);
    track.addEventListener('mouseleave', start);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) start();
  }

  /* ---------- H-4. SPLIT-TEXT WORD REVEAL ---------- */
  function initSplitText() {
    const els = document.querySelectorAll('.split-text');
    if (!els.length) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { els.forEach(e => e.classList.add('is-visible')); return; }

    const obs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        // Wrap each word
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
        const textNodes = [];
        let n; while ((n = walker.nextNode())) textNodes.push(n);
        textNodes.forEach(node => {
          const parts = node.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach(p => {
            if (p.match(/\s+/)) {
              frag.appendChild(document.createTextNode(p));
            } else if (p.length) {
              const w = document.createElement('span');
              w.className = 'word';
              const s = document.createElement('span');
              s.textContent = p;
              w.appendChild(s);
              frag.appendChild(w);
            }
          });
          node.parentNode.replaceChild(frag, node);
        });
        requestAnimationFrame(() => el.classList.add('is-visible'));
        obs.unobserve(el);
      });
    }, { threshold: 0.4 });

    els.forEach(e => obs.observe(e));
  }

  /* ---------- H-5. SECTION HEAD VISIBILITY (for the .is-visible text reveal) ---------- */
  function initSectionHeadVisibility() {
    const heads = document.querySelectorAll('.section-head');
    if (!heads.length) return;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) entry.target.classList.add('is-visible');
      });
    }, { threshold: 0.2 });
    heads.forEach(h => obs.observe(h));
  }
  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(a => {
      a.addEventListener('click', e => {
        const id = a.getAttribute('href').slice(1);
        if (!id) return;
        const target = document.getElementById(id);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  /* ---------- H. SHOWCASE FILTERS ---------- */
  function initShowcaseFilters() {
    const chips = document.querySelectorAll('.filter-chip');
    const cards = document.querySelectorAll('.showcase-card');
    if (!chips.length || !cards.length) return;

    chips.forEach(chip => {
      chip.addEventListener('click', () => {
        chips.forEach(c => {
          c.classList.remove('is-active');
          c.setAttribute('aria-selected', 'false');
        });
        chip.classList.add('is-active');
        chip.setAttribute('aria-selected', 'true');
        const filter = chip.dataset.filter;

        cards.forEach(card => {
          const categories = (card.dataset.categories || '').split(',').map(s => s.trim());
          const show = filter === 'all' || categories.includes(filter);
          if (show) {
            card.classList.remove('is-hidden');
            card.style.animation = 'none';
            card.offsetHeight; // reflow
            card.style.animation = '';
          } else {
            card.classList.add('is-hidden');
          }
        });
      });
    });
  }

  /* ---------- I. CONTACT FORM ---------- */
  function initContactForm() {
    const form = document.querySelector('.contact-form');
    if (!form) return;

    form.addEventListener('submit', e => {
      e.preventDefault();

      // Clear previous errors
      form.querySelectorAll('.form-field').forEach(f => f.classList.remove('has-error'));
      const formWrap = form.closest('.contact-form-wrap') || form.parentElement;
      const success = formWrap ? formWrap.querySelector('.form-success') : null;
      if (success) success.classList.remove('is-visible');

      let valid = true;
      const required = form.querySelectorAll('[required]');

      required.forEach(field => {
        const value = field.value.trim();
        const parent = field.closest('.form-field');
        if (!value) {
          valid = false;
          if (parent) parent.classList.add('has-error');
        } else if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          valid = false;
          if (parent) parent.classList.add('has-error');
        }
      });

      const phoneField = form.querySelector('input[type="tel"]');
      if (phoneField) {
        const phoneVal = phoneField.value.trim();
        if (phoneVal && !/^[+\d\s\-().]{7,20}$/.test(phoneVal)) {
          valid = false;
          const parent = phoneField.closest('.form-field');
          if (parent) parent.classList.add('has-error');
        }
      }

      if (!valid) {
        const firstError = form.querySelector('.form-field.has-error input, .form-field.has-error textarea, .form-field.has-error select');
        if (firstError) firstError.focus();
        return;
      }

      // Simulate submission
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending…';
      }

      setTimeout(() => {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Send Message';
        }
        form.style.display = 'none';
        if (success) success.classList.add('is-visible');
        form.reset();
      }, 1200);
    });
  }

  /* ---------- J. TESTIMONIALS SLIDER (auto) ---------- */
  function initTestimonialSlider() {
    const slider = document.querySelector('.testimonial-slider-track');
    if (!slider) return;
    // Simple auto-scroll logic if needed — skip for now, CSS handles it
  }

  /* ---------- K. ACTIVE NAV LINK ---------- */
  function initActiveNav() {
    const path = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-link, .mobile-menu__list a').forEach(link => {
      const href = link.getAttribute('href') || '';
      if (href === path || (path === '' && href === 'index.html') || (path === 'index.html' && href === 'index.html')) {
        link.classList.add('is-active');
      }
    });
  }

  /* ---------- L. CTA PHONE / WHATSAPP LINKS ---------- */
  function initCTALinks() {
    // Make sure all CTA buttons linking to #contact scroll properly
    document.querySelectorAll('a[href="#contact"]').forEach(a => {
      a.addEventListener('click', e => {
        const contactPage = document.getElementById('contact');
        if (!contactPage) return;
        const isContactPage = window.location.pathname.includes('contact');
        if (!isContactPage) {
          // Let default behavior happen (navigate to contact page)
        }
      });
    });
  }

  /* ---------- INIT ALL ---------- */
  function init() {
    initHeader();
    initMobileMenu();
    initHero();
    initReveal();
    initParallax();
    initCardTilt();
    initCounters();
    initSmoothScroll();
    initShowcaseFilters();
    initContactForm();
    initActiveNav();
    // Cinematic additions
    initScrollProgress();
    initNarrativePanels();
    initPinnedProcess('pinn');
    initPinnedProcess('journey');
    initEditorialTestimonials();
    initSplitText();
    initSectionHeadVisibility();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
