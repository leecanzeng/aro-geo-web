const experienceData = window.demoContentData || {};

const state = {
  activeTab: "report",
  loaded: {
    report: false,
    strategy: false,
    matrix: false,
    dashboard: false,
  },
};

const tabIds = ["report", "strategy", "matrix", "dashboard"];
const fallbackCompLabels = ["\u672c\u54c1", "\u7ade\u54c1A", "\u7ade\u54c1B"];
let menuCloseTimer = null;

function toggleMenu(forceOpen) {
  const layer = document.getElementById("menuLayer");
  const toggle = document.getElementById("menuToggle");
  if (!layer || !toggle) return;

  const currentlyOpen = toggle.getAttribute("aria-expanded") === "true";
  const open = typeof forceOpen === "boolean" ? forceOpen : !currentlyOpen;

  if (menuCloseTimer) {
    window.clearTimeout(menuCloseTimer);
    menuCloseTimer = null;
  }

  if (open) {
    layer.hidden = false;
    document.body.classList.add("menu-open");
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => {
      layer.classList.add("is-open");
      toggle.setAttribute("aria-expanded", "true");
    });
    return;
  }

  layer.classList.remove("is-open");
  toggle.setAttribute("aria-expanded", "false");
  document.body.classList.remove("menu-open");
  document.body.style.overflow = "";
  menuCloseTimer = window.setTimeout(() => {
    layer.hidden = true;
  }, 260);
}

function setupScrollProgress() {
  const progress = document.getElementById("scrollProgress");
  if (!progress) return;

  const update = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
    progress.style.width = `${Math.min(100, Math.max(0, ratio))}%`;
  };

  update();
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
}

function setupReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("in-view"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in-view");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.18, rootMargin: "0px 0px -10% 0px" }
  );

  items.forEach((item, index) => {
    item.style.transitionDelay = `${Math.min(index * 35, 180)}ms`;
    observer.observe(item);
  });
}

function animateCount(el, target) {
  const duration = 1400;
  const start = performance.now();

  const tick = (now) => {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = (target * eased).toFixed(2);
    if (progress < 1) requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
}

function setupCountups() {
  const counters = document.querySelectorAll(".countup");
  if (!("IntersectionObserver" in window)) {
    counters.forEach((counter) => animateCount(counter, Number(counter.dataset.target || 0)));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateCount(entry.target, Number(entry.target.dataset.target || 0));
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.65 }
  );

  counters.forEach((counter) => observer.observe(counter));
}

function setupHeroMeterCarousel() {
  const rail = document.querySelector(".hero-meter");
  if (!rail) return;

  const cards = Array.from(rail.querySelectorAll(".meter-card"));
  if (cards.length < 2) return;

  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  if (reducedMotion) return;

  let activeIndex = 0;
  let autoplayTimer = null;
  let resumeTimer = null;
  let scrollTimer = null;

  const isScrollable = () => rail.scrollWidth - rail.clientWidth > 24;

  const syncActiveIndex = () => {
    const currentLeft = rail.scrollLeft;
    let nearestIndex = 0;
    let nearestDistance = Number.POSITIVE_INFINITY;

    cards.forEach((card, index) => {
      const distance = Math.abs(card.offsetLeft - currentLeft);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = index;
      }
    });

    activeIndex = nearestIndex;
  };

  const scrollToCard = (index, behavior = "smooth") => {
    const target = cards[index];
    if (!target) return;

    rail.scrollTo({
      left: target.offsetLeft,
      behavior,
    });
  };

  const stopAutoplay = () => {
    if (autoplayTimer) {
      window.clearInterval(autoplayTimer);
      autoplayTimer = null;
    }

    if (resumeTimer) {
      window.clearTimeout(resumeTimer);
      resumeTimer = null;
    }
  };

  const startAutoplay = () => {
    stopAutoplay();
    if (!isScrollable() || document.visibilityState === "hidden") return;

    autoplayTimer = window.setInterval(() => {
      activeIndex = (activeIndex + 1) % cards.length;
      scrollToCard(activeIndex);
    }, 2800);
  };

  const queueResume = () => {
    stopAutoplay();
    resumeTimer = window.setTimeout(() => {
      syncActiveIndex();
      startAutoplay();
    }, 2200);
  };

  rail.addEventListener(
    "scroll",
    () => {
      if (scrollTimer) window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        syncActiveIndex();
      }, 120);
    },
    { passive: true }
  );

  rail.addEventListener("pointerdown", stopAutoplay);
  rail.addEventListener("pointerup", queueResume);
  rail.addEventListener("touchstart", stopAutoplay, { passive: true });
  rail.addEventListener("touchend", queueResume, { passive: true });
  rail.addEventListener("mouseenter", stopAutoplay);
  rail.addEventListener("mouseleave", queueResume);

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      stopAutoplay();
      return;
    }

    syncActiveIndex();
    startAutoplay();
  });

  window.addEventListener("resize", () => {
    syncActiveIndex();
    startAutoplay();
  });

  syncActiveIndex();
  startAutoplay();
}

function switchTab(tabId) {
  state.activeTab = tabId;

  document.querySelectorAll(".exp-tab").forEach((button) => {
    const active = button.dataset.tab === tabId;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });

  tabIds.forEach((id) => {
    const panel = document.getElementById(`panel-${id}`);
    if (panel) panel.classList.toggle("active", id === tabId);
  });

  if (tabId === "dashboard" && !state.loaded.dashboard) {
    updateDashboard("finance");
    state.loaded.dashboard = true;
  }
}

function normalizeSourceString(value) {
  if (!value) return "";

  return String(value)
    .replace(/\uad76\ud2d4/g, "\u672c\u54c1")
    .replace(/\uc50c\ud2d4A/g, "\u7ade\u54c1A")
    .replace(/\uc50c\ud2d4B/g, "\u7ade\u54c1B");
}

function decorateTables(container) {
  const tables = container.querySelectorAll("table");

  tables.forEach((table) => {
    const headerCells = Array.from(table.querySelectorAll("thead th"));
    const headers =
      headerCells.length > 0
        ? headerCells.map((cell) => cell.textContent.trim())
        : Array.from(table.querySelectorAll("tr:first-child th, tr:first-child td")).map((cell) =>
            cell.textContent.trim()
          );

    const bodyRows =
      table.querySelectorAll("tbody tr").length > 0
        ? Array.from(table.querySelectorAll("tbody tr"))
        : Array.from(table.querySelectorAll("tr")).slice(1);

    bodyRows.forEach((row) => {
      Array.from(row.children).forEach((cell, index) => {
        if (cell.tagName !== "TD") return;
        cell.dataset.label = headers[index] || `Field ${index + 1}`;
      });
    });

    if (table.parentElement && table.parentElement.classList.contains("table-wrap")) return;

    const wrap = document.createElement("div");
    wrap.className = "table-wrap";
    table.parentNode.insertBefore(wrap, table);
    wrap.appendChild(table);
  });
}

function revealContent(baseId, html) {
  const idle = document.getElementById(`${baseId}-output-idle`);
  const content = document.getElementById(`${baseId}-output-content`);
  if (!content) return;

  if (idle) idle.hidden = true;

  content.innerHTML = normalizeSourceString(html);
  decorateTables(content);
  content.hidden = false;
  content.scrollTop = 0;
}

function runPredictionReport() {
  revealContent("report", experienceData.reportContent || "<p>\u6682\u65e0\u62a5\u544a\u5185\u5bb9\u3002</p>");
  state.loaded.report = true;
}

function runStrategyReport() {
  const engine = document.getElementById("strategy-engine")?.value || "doubao";
  const content =
    experienceData.strategyContent?.[engine] ||
    experienceData.strategyContent?.doubao ||
    "<p>\u6682\u65e0\u7b56\u7565\u5185\u5bb9\u3002</p>";

  revealContent("strategy", content);
  state.loaded.strategy = true;
}

function runMatrixGeneration() {
  const engine = document.getElementById("matrix-engine")?.value || "doubao";
  const content =
    experienceData.matrixContent?.[engine] ||
    experienceData.matrixContent?.doubao ||
    "<p>\u6682\u65e0\u77e9\u9635\u5185\u5bb9\u3002</p>";

  revealContent("matrix", content);
  state.loaded.matrix = true;
}

function updateDashboard(industryKey) {
  const data = experienceData.geoData?.[industryKey];
  if (!data) return;

  document.querySelectorAll(".industry-btn").forEach((button) => {
    button.classList.toggle("active", button.dataset.industry === industryKey);
  });

  const vis = normalizeSourceString(data.metrics?.vis || "--");
  const top = normalizeSourceString(data.metrics?.top || "--");
  const mind = normalizeSourceString(data.metrics?.mind || "--");
  const sent = normalizeSourceString(data.metrics?.sent || "--");

  document.getElementById("val-vis").textContent = vis;
  document.getElementById("val-top").textContent = top;
  document.getElementById("val-mind").textContent = mind;
  document.getElementById("val-sent").textContent = sent;

  const sentValue = Number.parseFloat(sent) || 0;
  const donut = document.getElementById("sent-donut");
  const donutValue = document.getElementById("sent-donut-val");

  if (donut) {
    donut.style.background = `conic-gradient(#10b981 0% ${sentValue}%, rgba(255,255,255,0.08) ${sentValue}% 100%)`;
  }

  if (donutValue) {
    donutValue.textContent = `${Math.floor(sentValue)}%`;
  }

  const compBars = document.getElementById("comp-bars");
  if (!compBars) return;
  compBars.innerHTML = "";

  (data.competitors || []).forEach((item, index) => {
    const label = fallbackCompLabels[index] || normalizeSourceString(item.n) || `\u7ade\u54c1${index}`;
    const isMe = index === 0;
    const row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML = `
      <span class="bar-name ${isMe ? "me" : ""}">${label}</span>
      <div class="bar-track">
        <div class="bar-fill ${isMe ? "me" : ""}" style="width:${item.v}%"></div>
      </div>
      <span class="bar-value">${item.v}%</span>
    `;
    compBars.appendChild(row);
  });
}

function bindEvents() {
  document.getElementById("menuToggle")?.addEventListener("click", () => toggleMenu());
  document.getElementById("menuClose")?.addEventListener("click", () => toggleMenu(false));
  document.getElementById("menuBackdrop")?.addEventListener("click", () => toggleMenu(false));
  document.querySelectorAll(".menu-link").forEach((link) => {
    link.addEventListener("click", () => toggleMenu(false));
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") toggleMenu(false);
  });

  document.querySelectorAll(".exp-tab").forEach((button) => {
    button.addEventListener("click", () => switchTab(button.dataset.tab));
  });

  document.getElementById("runPrediction")?.addEventListener("click", runPredictionReport);
  document.getElementById("runStrategy")?.addEventListener("click", runStrategyReport);
  document.getElementById("runMatrix")?.addEventListener("click", runMatrixGeneration);

  document.querySelectorAll(".industry-btn").forEach((button) => {
    button.addEventListener("click", () => updateDashboard(button.dataset.industry));
  });
}

function init() {
  setupScrollProgress();
  setupReveal();
  setupCountups();
  setupHeroMeterCarousel();
  bindEvents();
  switchTab(state.activeTab);
}

document.addEventListener("DOMContentLoaded", init);
