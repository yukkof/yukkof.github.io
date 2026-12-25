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
    if (window.__newsSetEdition) window.__newsSetEdition(lang === "en" ? "en" : "zh");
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

/* ---------------- 科技新闻：语言版本 / 来源筛选 / 展开更多 / 相对时间 ---------------- */
(function () {
  var sec = document.getElementById("news");
  if (!sec) return;

  var tabs = Array.prototype.slice.call(sec.querySelectorAll(".ed-tab"));
  var panels = Array.prototype.slice.call(sec.querySelectorAll(".ed"));
  if (!panels.length) return;

  var chips = Array.prototype.slice.call(sec.querySelectorAll("#news-chips .chip"));
  var PAGE = 9;
  var state = {};
  var active = "";

  panels.forEach(function (p) {
    state[p.getAttribute("data-ed")] = { src: "all", shown: PAGE };
  });

  var T = {
    zh: { justNow: "刚刚", min: "{n} 分钟前", hour: "{n} 小时前", day: "{n} 天前", more: "展开更多", left: "展开更多（还有 {n} 条）" },
    en: { justNow: "just now", min: "{n}m ago", hour: "{n}h ago", day: "{n}d ago", more: "Show more", left: "Show more ({n} left)" },
    ja: { justNow: "たった今", min: "{n}分前", hour: "{n}時間前", day: "{n}日前", more: "もっと見る", left: "もっと見る（残り {n} 件）" },
    ko: { justNow: "방금", min: "{n}분 전", hour: "{n}시간 전", day: "{n}일 전", more: "더 보기", left: "더 보기 (남은 {n}개)" },
    es: { justNow: "ahora mismo", min: "hace {n} min", hour: "hace {n} h", day: "hace {n} d", more: "Ver más", left: "Ver más (quedan {n})" },
    fr: { justNow: "à l'instant", min: "il y a {n} min", hour: "il y a {n} h", day: "il y a {n} j", more: "Afficher plus", left: "Afficher plus ({n} restants)" },
    de: { justNow: "gerade eben", min: "vor {n} Min.", hour: "vor {n} Std.", day: "vor {n} Tagen", more: "Mehr anzeigen", left: "Mehr anzeigen (noch {n})" },
    pt: { justNow: "agora mesmo", min: "há {n} min", hour: "há {n} h", day: "há {n} d", more: "Ver mais", left: "Ver mais ({n} restantes)" },
    ru: { justNow: "только что", min: "{n} мин назад", hour: "{n} ч назад", day: "{n} дн назад", more: "Показать ещё", left: "Показать ещё (осталось {n})" },
    ar: { justNow: "الآن", min: "قبل {n} دقيقة", hour: "قبل {n} ساعة", day: "قبل {n} يوم", more: "عرض المزيد", left: "عرض المزيد (بقي {n})" }
  };

  function panelOf(ed) {
    for (var i = 0; i < panels.length; i++) {
      if (panels[i].getAttribute("data-ed") === ed) return panels[i];
    }
    return null;
  }

  /* 配图加载失败（原站防盗链、图挂了）→ 露出底下的来源色块 */
  sec.querySelectorAll(".nthumb img").forEach(function (img) {
    img.addEventListener("error", function () {
      img.classList.add("is-broken");
    });
  });

  function renderTimes() {
    var now = Math.floor(Date.now() / 1000);
    sec.querySelectorAll(".news-time").forEach(function (el) {
      var ts = parseInt(el.getAttribute("data-ts") || "0", 10);
      var fallback = el.getAttribute("data-fallback") || "";
      var panel = el.closest ? el.closest(".ed") : null;
      var ed = panel ? panel.getAttribute("data-ed") : "zh";
      var d = T[ed] || T.zh;
      var diff = Math.max(0, now - ts);
      var text = fallback;
      if (ts) {
        if (diff < 60) text = d.justNow;
        else if (diff < 3600) text = d.min.replace("{n}", Math.floor(diff / 60));
        else if (diff < 86400) text = d.hour.replace("{n}", Math.floor(diff / 3600));
        else if (diff < 86400 * 7) text = d.day.replace("{n}", Math.floor(diff / 86400));
      }
      el.textContent = text;
    });
  }

  function apply(ed) {
    var panel = panelOf(ed);
    if (!panel) return;
    var st = state[ed];
    var d = T[ed] || T.zh;
    var hero = panel.querySelector(".ncard-hero");
    var cards = Array.prototype.slice.call(panel.querySelectorAll(".ed-grid .ncard"));

    if (hero) {
      hero.hidden = !(st.src === "all" || hero.getAttribute("data-source") === st.src);
    }

    var matched = cards.filter(function (c) {
      return st.src === "all" || c.getAttribute("data-source") === st.src;
    });

    cards.forEach(function (c) {
      c.hidden = true;
    });
    matched.forEach(function (c, i) {
      c.hidden = i >= st.shown;
    });

    var wrap = panel.querySelector(".ed-more-wrap");
    var btn = panel.querySelector(".ed-more");
    if (wrap && btn) {
      if (matched.length > st.shown) {
        wrap.hidden = false;
        var left = matched.length - st.shown;
        btn.textContent = left > PAGE ? d.left.replace("{n}", left) : d.more;
      } else {
        wrap.hidden = true;
      }
    }
  }

  function syncChips(ed) {
    chips.forEach(function (c) {
      var ce = c.getAttribute("data-ed");
      c.hidden = !(ce === "all" || ce === ed);
      c.setAttribute("aria-pressed", String(c.getAttribute("data-source") === state[ed].src));
    });
  }

  function setEdition(ed) {
    if (!panelOf(ed)) ed = panels[0].getAttribute("data-ed");
    if (ed !== active) {
      /* 换版本时回到「全部来源 + 第一页」 */
      state[ed].src = "all";
      state[ed].shown = PAGE;
    }
    active = ed;
    tabs.forEach(function (t) {
      var on = t.getAttribute("data-ed") === ed;
      t.setAttribute("aria-pressed", String(on));
      /* 选中的版本如果在横向滚动条外面，把它滚进可视区（只动 tab 条，不动页面） */
      if (on && t.parentElement) {
        var strip = t.parentElement;
        var tr = t.getBoundingClientRect();
        var sr = strip.getBoundingClientRect();
        if (tr.left < sr.left) strip.scrollLeft -= sr.left - tr.left + 8;
        else if (tr.right > sr.right) strip.scrollLeft += tr.right - sr.right + 8;
      }
    });
    panels.forEach(function (p) {
      p.hidden = p.getAttribute("data-ed") !== ed;
    });
    syncChips(ed);
    apply(ed);
  }

  tabs.forEach(function (t) {
    t.addEventListener("click", function () {
      setEdition(t.getAttribute("data-ed"));
    });
  });

  chips.forEach(function (c) {
    c.addEventListener("click", function () {
      var ed = active;
      if (!state[ed]) return;
      state[ed].src = c.getAttribute("data-source") || "all";
      state[ed].shown = PAGE;
      syncChips(ed);
      apply(ed);
    });
  });

  panels.forEach(function (p) {
    var ed = p.getAttribute("data-ed");
    var btn = p.querySelector(".ed-more");
    if (btn) {
      btn.addEventListener("click", function () {
        state[ed].shown += PAGE;
        apply(ed);
      });
    }
  });

  window.__newsSetEdition = function (ed) {
    setEdition(ed);
  };
  window.__newsRefresh = function () {
    renderTimes();
    if (active) apply(active);
  };

  /* 首屏：跟着站点语言走（中文界面看中文版，English 看英文版） */
  var savedLang = localStorage.getItem("lang") === "en" ? "en" : "zh";
  setEdition(savedLang === "en" && panelOf("en") ? "en" : panels[0].getAttribute("data-ed"));
  renderTimes();
})();

/* ---------------- 导航高亮：滚动到新闻 / 软件区时对应链接点亮 ---------------- */
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll(".nav-links a"));
  var pairs = [];
  links.forEach(function (a) {
    var href = a.getAttribute("href") || "";
    var m = href.match(/#(news|library)$/);
    if (!m) return;
    var sec = document.getElementById(m[1]);
    if (!sec) return;
    pairs.push({ a: a, sec: sec });
  });
  if (!pairs.length) return;

  var ticking = false;
  function update() {
    ticking = false;
    var line = 132; /* 导航下沿往下一点 */
    var current = null;
    pairs.forEach(function (p) {
      var top = p.sec.getBoundingClientRect().top;
      if (top <= line) current = p;
    });
    var doc = document.documentElement;
    if (window.innerHeight + window.scrollY >= doc.scrollHeight - 4) {
      current = pairs[pairs.length - 1];
    }
    pairs.forEach(function (p) {
      p.a.classList.toggle("is-active", p === current);
    });
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();
})();
