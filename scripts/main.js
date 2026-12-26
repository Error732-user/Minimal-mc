(function () {
  const selectors = {
    header: "[data-header]",
    nav: "[data-nav]",
    navToggle: "[data-nav-toggle]",
    reveal: ".section-reveal, .reveal-left, .reveal-right, .reveal-zoom, .reveal-flip, .stagger-children, .hero-content, .tide-board, .hero-actions",
    toast: "[data-toast]"
  };

  function setupNavigation() {
    const header = document.querySelector(selectors.header);
    const nav = document.querySelector(selectors.nav);
    const toggle = document.querySelector(selectors.navToggle);
    if (!header || !nav || !toggle) return;

    const closeNav = () => {
      nav.classList.remove("is-open");
      toggle.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    };

    toggle.addEventListener("click", () => {
      const willOpen = !nav.classList.contains("is-open");
      nav.classList.toggle("is-open", willOpen);
      toggle.classList.toggle("is-open", willOpen);
      toggle.setAttribute("aria-expanded", String(willOpen));
    });

    nav.addEventListener("click", (event) => {
      if (event.target.matches("a")) closeNav();
    });

    window.addEventListener("scroll", () => {
      header.classList.toggle("is-scrolled", window.scrollY > 12);
    }, { passive: true });
  }

  function showToast(message) {
    const toast = document.querySelector(selectors.toast);
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove("is-visible"), 2200);
  }

  async function copyServerAddress() {
    const btn = document.querySelector("[data-copy-server]");
    const address = btn ? btn.dataset.address || btn.textContent.trim() : "";
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      showToast("服务器地址已复制");
    } catch (error) {
      showToast("复制失败，请手动复制服务器地址");
    }
  }

  function setupCopyButtons() {
    document.querySelectorAll("[data-copy-server]").forEach((button) => {
      button.addEventListener("click", copyServerAddress);
    });
  }

  function setupReveal() {
    const sections = document.querySelectorAll(selectors.reveal);
    if (!("IntersectionObserver" in window)) {
      sections.forEach((section) => section.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    sections.forEach((section) => observer.observe(section));
  }

  // Auto-assign reveal classes to major content blocks
  function autoAssignReveal() {
    // Route items get stagger
    document.querySelectorAll('.route-map').forEach(el => {
      el.classList.add('stagger-children', 'section-reveal');
    });

    // Card lists get stagger
    document.querySelectorAll('.card-list').forEach(el => {
      el.classList.add('stagger-children', 'section-reveal');
    });

    // Gallery grids
    document.querySelectorAll('.gallery-grid').forEach(el => {
      el.classList.add('stagger-children', 'section-reveal');
    });

    // Marina line
    document.querySelectorAll('.marina-line > div').forEach(el => {
      el.classList.add('stagger-children');
    });
    document.querySelectorAll('.marina-line').forEach(el => {
      el.classList.add('section-reveal');
    });

    // Harbor section children
    document.querySelectorAll('.harbor-copy').forEach(el => {
      el.classList.add('reveal-left');
    });

    // Dock list / video
    document.querySelectorAll('.harbor-section > div:last-child').forEach(el => {
      el.classList.add('reveal-right');
    });

    // Bottle section
    document.querySelectorAll('.bottle-section > div:first-child').forEach(el => {
      el.classList.add('reveal-left');
    });
    document.querySelectorAll('.qr-panel').forEach(el => {
      el.classList.add('reveal-right');
    });

    // Developer team container
    document.querySelectorAll('[style*="flex-wrap: wrap"][style*="justify-content: center"]').forEach(el => {
      el.classList.add('stagger-children', 'section-reveal');
    });

    // Content sections on subpages
    document.querySelectorAll('.content-section').forEach(el => {
      if (!el.classList.contains('section-reveal') && !document.body.classList.contains('no-reveal')) {
        el.classList.add('section-reveal');
      }
    });

    // Ocean forms
    document.querySelectorAll('.ocean-form').forEach(el => {
      if (!document.body.classList.contains('no-reveal')) el.classList.add('reveal-zoom');
    });

    // Form groups inside forms - stagger each field
    document.querySelectorAll('.ocean-form form').forEach(form => {
      form.classList.add('stagger-children');
    });

    // Individual card items that aren't inside a stagger parent
    document.querySelectorAll('.card-item').forEach((el, i) => {
      if (!el.parentElement.classList.contains('stagger-children')) {
        el.classList.add('section-reveal');
      }
    });

    // Page hero actions
    document.querySelectorAll('.hero-actions').forEach(el => {
      el.classList.add('reveal-zoom');
    });

    // Section titles
    document.querySelectorAll('.section-title').forEach(el => {
      el.classList.add('reveal-left');
    });

    // Subpage two-column grids (map_art page etc)
    document.querySelectorAll('.content-section > [style*="grid-template-columns"]').forEach(el => {
      // Left column
      const left = el.children[0];
      const right = el.children[1];
      if (left) left.classList.add('reveal-left');
      if (right) right.classList.add('reveal-right');
    });

    // Pagination
    document.querySelectorAll('.pagination').forEach(el => {
      el.classList.add('reveal-zoom');
    });

    // Alert messages
    document.querySelectorAll('.alert').forEach(el => {
      el.classList.add('reveal-flip');
    });
  }

  // Parallax-like effect on hero image with mouse
  function setupParallax() {
    const hero = document.querySelector('.hero');
    const heroImg = document.querySelector('.hero-media img');
    if (!hero || !heroImg) return;

    hero.addEventListener('mousemove', (e) => {
      const rect = hero.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      heroImg.style.transform = `scale(1.05) translate(${x * -15}px, ${y * -10}px)`;
    });

    hero.addEventListener('mouseleave', () => {
      heroImg.style.transform = 'scale(1.02)';
    });
  }

  // Counter animation for online numbers
  function animateCounters() {
    document.querySelectorAll('.tide-board b').forEach(el => {
      const target = parseInt(el.textContent);
      if (isNaN(target) || target === 0) return;
      
      let current = 0;
      const step = Math.max(1, Math.floor(target / 30));
      const interval = setInterval(() => {
        current += step;
        if (current >= target) {
          current = target;
          clearInterval(interval);
        }
        el.textContent = current;
      }, 30);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    autoAssignReveal();
    setupNavigation();
    setupCopyButtons();
    setupReveal();
    setupParallax();

    // Delay counter animation slightly
    setTimeout(animateCounters, 800);
  });
})();
