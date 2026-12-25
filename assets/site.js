(function () {
  var root = document.documentElement;

  /* ---------------- 主题 ---------------- */
  var stored = localStorage.getItem("theme");
  if (stored === "light" || stored === "dark") {
    root.setAttribute("data-theme", stored);
  } else {
    root.setAttribute(
      "data-theme",
      window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"
    );
  }

  var btn = document.getElementById("theme-toggle");
  if (btn) {
    var syncTheme = function () {
      var dark = root.getAttribute("data-theme") !== "light";
      btn.innerHTML = dark
        ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
        : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
      btn.setAttribute("aria-label", dark ? "切换到浅色模式" : "切换到深色模式");
    };
    syncTheme();
    btn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      localStorage.setItem("theme", next);
      syncTheme();
    });
  }

  /* ---------------- 语言 ---------------- */
  var DICT = {
    zh: {
      eyebrow: "{n} 个作品 · {m} 个新闻源 · 持续更新",
      browse: "浏览全部",
      onGithub: "在 GitHub 上看",
      statApps: "个软件",
      statPlatforms: "个平台",
      statSources: "个新闻源",
      statAds: "个广告",
      works: "作品",
      worksCount: "{n} 个作品",
      newsUpdated: "更新于 {t}",
      searchPh: "搜索软件",
      empty: "没有匹配的软件",
      back: "全部软件",
      about: "介绍",
      features: "功能",
      shots: "截图",
      logs: "更新记录",
      getApp: "获取这个软件",
      download: "下载",
      notYet: "暂未发布"
    },
    en: {
      eyebrow: "{n} apps · {m} news sources · always fresh",
      browse: "Browse all",
      onGithub: "View on GitHub",
      statApps: "apps",
      statPlatforms: "platforms",
      statSources: "news sources",
      statAds: "ads",
      works: "Works",
      worksCount: "{n} apps",
      newsUpdated: "Updated {t}",
      searchPh: "Search apps",
      empty: "Nothing matches that search",
      back: "All apps",
      about: "About",
      features: "Features",
      shots: "Screenshots",
      logs: "Changelog",
      getApp: "Get this app",
      download: "Download",
      notYet: "Coming soon"
    }
  };

  function applyLang(lang) {
    var d = DICT[lang] || DICT.zh;

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (!d[key]) return;
      el.textContent = d[key]
        .replace("{n}", el.getAttribute("data-count") || "")
        .replace("{m}", el.getAttribute("data-count2") || "")
        .replace("{t}", el.getAttribute("data-time") || "");
    });

    document.querySelectorAll("[data-i18n-ph]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-ph");
      if (d[key]) el.setAttribute("placeholder", d[key]);
    });

    document.querySelectorAll("[data-zh]").forEach(function (el) {
      var v = el.getAttribute("data-" + lang) || el.getAttribute("data-zh");
      if (v) el.textContent = v;
    });

    root.setAttribute("lang", lang === "en" ? "en" : "zh-CN");

    var sw = document.getElementById("lang-switch");
    if (sw) {
      sw.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
      });
    }

    if (window.__newsRefresh) window.__newsRefresh();
  }

  var savedLang = localStorage.getItem("lang");
  var lang = savedLang === "en" || savedLang === "zh" ? savedLang : "zh";
  applyLang(lang);

  var sw = document.getElementById("lang-switch");
  if (sw) {
    sw.querySelectorAll("button").forEach(function (b) {
      b.addEventListener("click", function () {
        lang = b.dataset.lang === "en" ? "en" : "zh";
        localStorage.setItem("lang", lang);
        applyLang(lang);
        applyFilter();
      });
    });
  }

  /* ---------------- 筛选与搜索 ---------------- */
  var grid = document.getElementById("grid");
  if (!grid) return;

  var cards = Array.prototype.slice.call(grid.querySelectorAll(".card"));
  var chips = Array.prototype.slice.call(document.querySelectorAll(".chip"));
  var input = document.getElementById("q");
  var empty = document.getElementById("empty");
  var state = { platform: "all", q: "" };

  function applyFilter() {
    if (!cards) return;
    var shown = 0;
    cards.forEach(function (card) {
      var plats = (card.dataset.platforms || "").toLowerCase();
      var text = ((card.dataset.text || "") + " " + (card.dataset.textEn || "")).toLowerCase();
      var okPlat =
        state.platform === "all" || plats.indexOf(state.platform.toLowerCase()) > -1;
      var okText = !state.q || text.indexOf(state.q) > -1;
      var ok = okPlat && okText;
      card.style.display = ok ? "" : "none";
      if (ok) shown++;
    });
    if (empty) empty.style.display = shown ? "none" : "";
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      chips.forEach(function (c) {
        c.setAttribute("aria-pressed", String(c === chip));
      });
      state.platform = chip.dataset.platform || "all";
      applyFilter();
    });
  });

  if (input) {
    input.addEventListener("input", function () {
      state.q = input.value.trim().toLowerCase();
      applyFilter();
    });
  }
})();

/* ---------------- 科技新闻：来源筛选 / 展开更多 / 相对时间 ---------------- */
(function () {
  var grid = document.getElementById("news-grid");
  if (!grid) return;

  var items = Array.prototype.slice.call(grid.querySelectorAll(".news-item"));
  if (!items.length) return;

  var chips = Array.prototype.slice.call(
    document.querySelectorAll("#news-chips .chip")
  );
  var moreWrap = document.getElementById("news-more-wrap");
  var moreBtn = document.getElementById("news-more");
  var PAGE = 12;
  var shown = PAGE;
  var src = "all";

  var TIME_DICT = {
    zh: {
      justNow: "刚刚",
      min: "{n} 分钟前",
      hour: "{n} 小时前",
      day: "{n} 天前",
      more: "展开更多",
      left: "展开更多（还有 {n} 条）"
    },
    en: {
      justNow: "just now",
      min: "{n}m ago",
      hour: "{n}h ago",
      day: "{n}d ago",
      more: "Show more",
      left: "Show more ({n} left)"
    }
  };

  function currentLang() {
    return localStorage.getItem("lang") === "en" ? "en" : "zh";
  }

  function renderTimes() {
    var d = TIME_DICT[currentLang()];
    var now = Math.floor(Date.now() / 1000);
    grid.querySelectorAll(".news-time").forEach(function (el) {
      var ts = parseInt(el.getAttribute("data-ts") || "0", 10);
      var fallback = el.getAttribute("data-fallback") || "";
      var diff = Math.max(0, now - ts);
      var text = fallback;
      if (!ts) {
        text = fallback;
      } else if (diff < 60) {
        text = d.justNow;
      } else if (diff < 3600) {
        text = d.min.replace("{n}", Math.floor(diff / 60));
      } else if (diff < 86400) {
        text = d.hour.replace("{n}", Math.floor(diff / 3600));
      } else if (diff < 86400 * 7) {
        text = d.day.replace("{n}", Math.floor(diff / 86400));
      }
      el.textContent = text;
    });
  }

  function list() {
    return items.filter(function (it) {
      return src === "all" || it.getAttribute("data-source") === src;
    });
  }

  function apply() {
    var matched = list();
    items.forEach(function (it) {
      it.hidden = true;
    });
    matched.forEach(function (it, i) {
      it.hidden = i >= shown;
    });
    if (moreWrap && moreBtn) {
      if (shown >= matched.length) {
        moreWrap.hidden = true;
      } else {
        moreWrap.hidden = false;
        var left = matched.length - shown;
        var d = TIME_DICT[currentLang()];
        moreBtn.textContent = left > PAGE ? d.left.replace("{n}", left) : d.more;
      }
    }
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      chips.forEach(function (c) {
        c.setAttribute("aria-pressed", String(c === chip));
      });
      src = chip.getAttribute("data-source") || "all";
      shown = PAGE;
      apply();
    });
  });

  if (moreBtn) {
    moreBtn.addEventListener("click", function () {
      shown += PAGE;
      apply();
    });
  }

  window.__newsRefresh = function () {
    renderTimes();
    apply();
  };

  renderTimes();
  apply();
})();
