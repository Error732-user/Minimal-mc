/* 「极简 / Minimal」首页交互：导航、复制地址、滚动渐显、提示条 */
(function () {
  "use strict";

  var header = document.querySelector("[data-header]");
  var nav = document.querySelector("[data-nav]");
  var toggle = document.querySelector("[data-nav-toggle]");
  var toast = document.querySelector("[data-toast]");

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 2200);
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = !nav.classList.contains("is-open");
      nav.classList.toggle("is-open", open);
      toggle.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        nav.classList.remove("is-open");
        toggle.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  window.addEventListener("scroll", function () {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 12);
  }, { passive: true });

  function resolveAddress(raw) {
    if (raw && raw.indexOf("{") === -1) return raw;
    return "";
  }

  document.querySelectorAll("[data-copy-server]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var address = resolveAddress(btn.getAttribute("data-address"));
      if (!address) {
        fetch("data.json?v=" + Date.now())
          .then(function (r) { return r.json(); })
          .then(function (d) { copy(d.mc_address || ""); })
          .catch(function () { showToast("复制失败，请手动复制服务器地址"); });
      } else {
        copy(address);
      }
    });
  });

  function copy(address) {
    if (!address) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(address)
        .then(function () { showToast("服务器地址已复制：" + address); })
        .catch(function () { fallbackCopy(address); });
    } else {
      fallbackCopy(address);
    }
  }

  function fallbackCopy(text) {
    var input = document.createElement("textarea");
    input.value = text;
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.appendChild(input);
    input.select();
    try {
      document.execCommand("copy");
      showToast("服务器地址已复制：" + text);
    } catch (e) {
      showToast("复制失败，请手动复制服务器地址");
    }
    document.body.removeChild(input);
  }

  var backTop = document.querySelector("[data-back-top]");
  if (backTop) {
    backTop.addEventListener("click", function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  var sections = document.querySelectorAll(".section-reveal");
  if (!("IntersectionObserver" in window)) {
    sections.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06 });
    sections.forEach(function (el) { observer.observe(el); });
    // 首屏立即显示，避免出现空白
    window.setTimeout(function () {
      sections.forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-visible");
      });
    }, 60);
  }
})();
