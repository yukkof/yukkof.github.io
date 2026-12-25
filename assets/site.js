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
        ? '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
        : '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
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

  /* ---------------- 首页：10 语种整页文案（界面 + 软件介绍 + 新闻版本统一） ---------------- */
  var LANG_LABELS = {
    zh: "中文", en: "English", ja: "日本語", ko: "한국어", es: "Español",
    fr: "Français", de: "Deutsch", pt: "Português", ru: "Русский", ar: "العربية"
  };
  var LANG_HTML = {
    zh: "zh-CN", en: "en", ja: "ja", ko: "ko", es: "es",
    fr: "fr", de: "de", pt: "pt", ru: "ru", ar: "ar"
  };
  var HEAD_META = {
    zh: { title: "yukkof — 科技新鲜事，和我的小软件", desc: "每天从各家科技媒体的公开 RSS 里挑几条值得看的科技新闻，也顺便放着我做的小软件。" },
    en: { title: "yukkof — Tech news, and small apps I build.", desc: "A daily pick of tech news from public RSS feeds, plus the small apps I build for Apple Vision Pro, Windows and Android." },
    ja: { title: "yukkof — テックニュースと小さなアプリ", desc: "各メディアの公開 RSS から毎日届くテックニュースと、自作の小さなアプリ。" },
    ko: { title: "yukkof — 테크 뉴스와 작은 앱들", desc: "공개 RSS에서 매일 고른 테크 뉴스와 직접 만든 작은 앱들." },
    es: { title: "yukkof — Noticias tech y mis pequeñas apps", desc: "Cada día, una selección de noticias tech de RSS públicos y mis pequeñas apps." },
    fr: { title: "yukkof — Actu tech et mes petites apps", desc: "Chaque jour, une sélection d'actu tech tirée des RSS publics, et mes petites apps." },
    de: { title: "yukkof — Tech-News und meine kleinen Apps", desc: "Täglich ausgewählte Tech-News aus öffentlichen RSS-Feeds und meine kleinen Apps." },
    pt: { title: "yukkof — Notícias de tech e meus pequenos apps", desc: "Todos os dias, notícias de tecnologia dos RSS públicos e meus pequenos apps." },
    ru: { title: "yukkof — Технологии и мои маленькие приложения", desc: "Каждый день — подборка техноновостей из открытых RSS и мои маленькие приложения." },
    ar: { title: "yukkof — أخبار التقنية وتطبيقاتي الصغيرة", desc: "كل يوم، مختارات من أخبار التقنية من خلاصات RSS العامة وتطبيقاتي الصغيرة." }
  };
  var ALIAS = {
    footerNews: "navNews", footerApps: "navApps", footerOne: "navOne",
    footerPricing: "navPricing", footerTerms: "terms", footerPrivacy: "privacy",
    footerSources: "sources", navContact: "contact"
  };

  var I18N = {
    zh: {
      navNews: "科技新闻", navApps: "我的软件", navOne: "一件清单", navPricing: "定价",
      contact: "联系", terms: "服务条款", privacy: "隐私政策", sources: "新闻来源",
      newsTitle: "科技新鲜事", latest: "最新报道", all: "全部", more: "展开更多",
      empty: "这个版本暂时没抓到新闻，稍后再来看看。",
      note: "新闻的标题、作者、摘要、配图均来自各媒体公开的 RSS，或文章页公开的分享图（og:image），版权归原作者及来源媒体所有。配图直接引用原始图片地址，本站不下载、不转存；没有配图的条目不收录。若来源方希望下架某条，请联系 {email}，会马上处理。",
      sourcesLink: "查看全部 {m} 家来源与版权说明 →",
      sideTitle: "我的软件",       "dBack": "返回科技新闻", "dRead": "阅读原文", "dRelated": "同来源的更多报道", "dRelatedLang": "同一语种的更多报道", "dVideo": "视频", "dPlay": "播放视频",
      "dLegal": "标题、摘要、配图与视频来自原媒体公开的 RSS 与官方嵌入，版权归原作者及原媒体所有；本站只做摘要导读，全文请看原文。若来源方要求下架，请联系 {email}。", "dMiss": "没找到这条新闻", "dMissDesc": "这条可能已经过期（本站只保留最近 14 天的新闻），或者链接有误。",
      "search": "搜索","searchPh": "搜索新闻、软件、页面…","searchAll": "全部","searchApps": "软件","searchNews": "新闻","searchPages": "页面","searchEmpty": "没找到相关结果，换个关键词试试。","searchHint": "↑↓ 选择 · Enter 打开 · Esc 关闭","searchCount": "{n} 条结果","searchWeb": "网页版","searchApp": "App",
      webTitle: "网页版 · 直接登录", navWeb: "网页登录", webNote: "不用安装，点开就在浏览器里登录使用。",
      sideNote: "App 一次性买断，没有订阅、不用注册账号、不联网上传，点开看详情。",
      footerNote: "本站所有软件均为个人作品",
      "app_duskflow_name": "Duskflow", "app_duskflow_tag": "本地音乐播放器，专辑封面摆成一面可以转动的墙",
      "app_skytela_name": "Skytela Player", "app_skytela_tag": "躺着看的空间私人影院，全格式解码",
      "app_photo3dx_name": "Photo3DX", "app_photo3dx_tag": "空间看图，全景照片把你整个人包住",
      "app_isomira_name": "IsomiraCAD", "app_isomira_tag": "把三维 CAD 模型从屏幕里拿出来，摆在真实空间",
      "app_curvora_name": "Curvora Browser", "app_curvora_tag": "标签页沿着弧线展开的 visionOS 浏览器",
      "app_arcuva_name": "Arcuva Remote desktop", "app_arcuva_tag": "把 Windows 放进一块可以弯曲的带鱼屏",
      "app_onetodo-web_name": "一件清单", "app_onetodo-web_short": "一件清单", "app_onetodo-web_tag": "在线待办清单：任务、日历、记账三合一",
      "app_curvora-web_name": "Curvora 网页版", "app_curvora-web_short": "Curvora", "app_curvora-web_tag": "书签 · 收藏 · 多端同步，点开直接用",
      "app_arcuva-web_name": "Arcuva 网页版", "app_arcuva-web_short": "Arcuva", "app_arcuva-web_tag": "远程控制 · 屏幕分享 · 虚拟副屏，点开直接用"
    },
    en: {
      navNews: "Tech News", navApps: "Apps", navOne: "OneTodo", navPricing: "Pricing",
      contact: "Contact", terms: "Terms", privacy: "Privacy", sources: "News sources",
      newsTitle: "Tech news", latest: "Latest stories", all: "All", more: "Show more",
      empty: "Nothing here yet for this edition — check back soon.",
      note: "Headlines, excerpts and photos come from publishers' public RSS feeds (or the article's public share image, og:image). Copyright stays with the original authors and publishers. Photos are hot-linked straight from the original CDN — nothing is downloaded or re-hosted here; stories without an image are left out. Takedown requests: {email}.",
      sourcesLink: "See all {m} sources & copyright notes →",
      sideTitle: "My apps",       "dBack": "Back to tech news", "dRead": "Read the original", "dRelated": "More from this source", "dRelatedLang": "More in this language", "dVideo": "Video", "dPlay": "Play video",
      "dLegal": "Headline, excerpt, image and video come from the publisher's public RSS feed and official embed. All rights stay with the original author and publisher; this page is a summary that points to the original. Takedown requests: {email}.", "dMiss": "Story not found", "dMissDesc": "It may have expired (we only keep the last 14 days), or the link is wrong.",
      "search": "Search","searchPh": "Search news, apps, pages…","searchAll": "All","searchApps": "Apps","searchNews": "News","searchPages": "Pages","searchEmpty": "Nothing matched — try another keyword.","searchHint": "↑↓ to select · Enter to open · Esc to close","searchCount": "{n} results","searchWeb": "Web","searchApp": "App",
      webTitle: "Web apps · sign in", navWeb: "Web sign-in", webNote: "Nothing to install — open and sign in from the browser.",
      sideNote: "Apps are one-time purchases — no subscription, no account, nothing uploaded. Tap an app for details.",
      footerNote: "All apps here are personal projects.",
      "app_duskflow_name": "Duskflow", "app_duskflow_tag": "Local music player with a wall of album covers you can spin",
      "app_skytela_name": "Skytela Player", "app_skytela_tag": "A private spatial cinema for lying back — plays every format",
      "app_photo3dx_name": "Photo3DX", "app_photo3dx_tag": "Spatial photo viewer that wraps panoramas all around you",
      "app_isomira_name": "IsomiraCAD", "app_isomira_tag": "Pull 3D CAD models off the screen and place them in your room",
      "app_curvora_name": "Curvora Browser", "app_curvora_tag": "A visionOS browser whose tabs fan out along a curve",
      "app_arcuva_name": "Arcuva Remote desktop", "app_arcuva_tag": "Put Windows on a curved ultrawide you can bend",
      "app_onetodo-web_name": "OneTodo", "app_onetodo-web_short": "OneTodo", "app_onetodo-web_tag": "Online to-do list: tasks, calendar and expenses in one",
      "app_curvora-web_name": "Curvora Web", "app_curvora-web_short": "Curvora", "app_curvora-web_tag": "Bookmarks and favorites, synced everywhere — open and go",
      "app_arcuva-web_name": "Arcuva Web", "app_arcuva-web_short": "Arcuva", "app_arcuva-web_tag": "Remote control, screen sharing and a virtual extra display"
    },
    ja: {
      navNews: "テックニュース", navApps: "マイアプリ", navOne: "OneTodo", navPricing: "料金",
      contact: "お問い合わせ", terms: "利用規約", privacy: "プライバシー", sources: "配信元",
      newsTitle: "テックニュース", latest: "最新ニュース", all: "すべて", more: "もっと見る",
      empty: "この版はまだ記事がありません。しばらくしてからどうぞ。",
      note: "見出し・要約・画像は各メディアの公開 RSS、または記事ページの公開シェア画像（og:image）からの引用です。著作権は元の著者と媒体にあります。画像は元の配信元 URL を直接参照しており、当サイトでは保存・転載しません。画像のない記事は掲載していません。削除のご依頼は {email} まで。",
      sourcesLink: "全 {m} 社の配信元と著作権について →",
      sideTitle: "マイアプリ",       "dBack": "テックニュースに戻る", "dRead": "元の記事を読む", "dRelated": "この配信元の記事をもっと見る", "dRelatedLang": "同じ言語の記事をもっと見る", "dVideo": "動画", "dPlay": "動画を再生",
      "dLegal": "見出し・要約・画像・動画は配信元の公開 RSS と公式埋め込みによるもので、著作権は元の著者と配信元に帰属します。当サイトは要約のみを掲載し、全文は元記事でご覧ください。掲載停止のご依頼は {email} まで。", "dMiss": "記事が見つかりません", "dMissDesc": "期限切れ（当サイトは直近 14 日分のみ保持）か、リンクが間違っている可能性があります。",
      "search": "検索","searchPh": "ニュース・アプリ・ページを検索…","searchAll": "すべて","searchApps": "アプリ","searchNews": "ニュース","searchPages": "ページ","searchEmpty": "見つかりませんでした。別のキーワードをお試しください。","searchHint": "↑↓ 選択 · Enter 開く · Esc 閉じる","searchCount": "{n} 件","searchWeb": "Web 版","searchApp": "アプリ",
      webTitle: "Web 版 · すぐログイン", navWeb: "Web ログイン", webNote: "インストール不要。開けばブラウザーですぐ使えます。",
      sideNote: "アプリは買い切り。サブスクなし・アカウント登録なし・アップロードなし。タップで詳細へ。",
      footerNote: "掲載アプリはすべて個人制作です。",
      "app_duskflow_name": "Duskflow", "app_duskflow_tag": "アルバムカバーが回る壁になるローカル音楽プレーヤー",
      "app_skytela_name": "Skytela Player", "app_skytela_tag": "寝ながら観る空間プライベートシアター。全フォーマット対応",
      "app_photo3dx_name": "Photo3DX", "app_photo3dx_tag": "パノラマ写真に包まれる空間写真ビューアー",
      "app_isomira_name": "IsomiraCAD", "app_isomira_tag": "3D CAD モデルを画面から取り出して現実空間に配置",
      "app_curvora_name": "Curvora Browser", "app_curvora_tag": "タブが弧を描いて並ぶ visionOS ブラウザー",
      "app_arcuva_name": "Arcuva Remote desktop", "app_arcuva_tag": "Windows を曲がるウルトラワイドに映し出す",
      "app_onetodo-web_name": "OneTodo", "app_onetodo-web_short": "OneTodo", "app_onetodo-web_tag": "タスク・カレンダー・家計簿がひとつになったオンライン ToDo",
      "app_curvora-web_name": "Curvora Web", "app_curvora-web_short": "Curvora", "app_curvora-web_tag": "ブックマークもお気に入りも多端末同期、開くだけ",
      "app_arcuva-web_name": "Arcuva Web", "app_arcuva-web_short": "Arcuva", "app_arcuva-web_tag": "リモート操作・画面共有・仮想サブディスプレイ"
    },
    ko: {
      navNews: "테크 뉴스", navApps: "내 앱", navOne: "OneTodo", navPricing: "요금",
      contact: "문의", terms: "이용약관", privacy: "개인정보", sources: "출처",
      newsTitle: "테크 뉴스", latest: "최신 뉴스", all: "전체", more: "더 보기",
      empty: "이 버전은 아직 기사가 없습니다. 곧 다시 확인해 주세요.",
      note: "제목·요약·이미지는 각 매체의 공개 RSS 또는 기사 페이지의 공개 공유 이미지(og:image)에서 가져옵니다. 저작권은 원저자와 매체에 있습니다. 이미지는 원본 CDN 주소를 그대로 참조하며 이 사이트에 저장·재게시하지 않습니다. 이미지가 없는 기사는 싣지 않습니다. 삭제 요청: {email}.",
      sourcesLink: "전체 {m}개 출처와 저작권 안내 →",
      sideTitle: "내 앱",       "dBack": "테크 뉴스로 돌아가기", "dRead": "원문 보기", "dRelated": "같은 출처의 다른 기사", "dRelatedLang": "같은 언어의 다른 기사", "dVideo": "영상", "dPlay": "영상 재생",
      "dLegal": "제목·요약·이미지·영상은 매체의 공개 RSS와 공식 임베드에서 가져왔으며 저작권은 원저자와 매체에 있습니다. 이 페이지는 요약만 제공하며 전문은 원문에서 확인하세요. 삭제 요청: {email}.", "dMiss": "기사를 찾을 수 없습니다", "dMissDesc": "기한이 지났거나(최근 14일만 보관) 링크가 잘못되었을 수 있습니다.",
      "search": "검색","searchPh": "뉴스·앱·페이지 검색…","searchAll": "전체","searchApps": "앱","searchNews": "뉴스","searchPages": "페이지","searchEmpty": "결과가 없습니다. 다른 검색어를 입력해 보세요.","searchHint": "↑↓ 선택 · Enter 열기 · Esc 닫기","searchCount": "{n}개 결과","searchWeb": "웹 버전","searchApp": "앱",
      webTitle: "웹 버전 · 바로 로그인", navWeb: "웹 로그인", webNote: "설치 없이 열자마자 브라우저에서 로그인해 사용합니다.",
      sideNote: "앱은 일회성 구매입니다. 구독·계정 등록·업로드 없음. 눌러서 자세히 보기.",
      footerNote: "이곳의 모든 앱은 개인 제작물입니다.",
      "app_duskflow_name": "Duskflow", "app_duskflow_tag": "앨범 커버가 돌아가는 벽이 되는 로컬 뮤직 플레이어",
      "app_skytela_name": "Skytela Player", "app_skytela_tag": "누워서 보는 공간 프라이빗 시네마, 모든 포맷 재생",
      "app_photo3dx_name": "Photo3DX", "app_photo3dx_tag": "파노라마 사진에 온몸이 감기는 공간 사진 뷰어",
      "app_isomira_name": "IsomiraCAD", "app_isomira_tag": "3D CAD 모델을 화면 밖으로 꺼내 현실 공간에 배치",
      "app_curvora_name": "Curvora Browser", "app_curvora_tag": "탭이 곡선을 따라 펼쳐지는 visionOS 브라우저",
      "app_arcuva_name": "Arcuva Remote desktop", "app_arcuva_tag": "Windows를 휘어지는 울트라와이드에 담는 원격 데스크톱",
      "app_onetodo-web_name": "OneTodo", "app_onetodo-web_short": "OneTodo", "app_onetodo-web_tag": "할 일·캘린더·가계부가 하나로 합쳐진 온라인 투두",
      "app_curvora-web_name": "Curvora Web", "app_curvora-web_short": "Curvora", "app_curvora-web_tag": "북마크와 즐겨찾기를 여러 기기에서 동기화, 바로 열기",
      "app_arcuva-web_name": "Arcuva Web", "app_arcuva-web_short": "Arcuva", "app_arcuva-web_tag": "원격 제어·화면 공유·가상 보조 화면"
    },
    es: {
      navNews: "Noticias tech", navApps: "Mis apps", navOne: "OneTodo", navPricing: "Precios",
      contact: "Contacto", terms: "Términos", privacy: "Privacidad", sources: "Fuentes",
      newsTitle: "Noticias tech", latest: "Últimas noticias", all: "Todo", more: "Ver más",
      empty: "Esta edición aún no tiene noticias. Vuelve pronto.",
      note: "Los titulares, extractos e imágenes proceden de los RSS públicos de cada medio o de la imagen para compartir del artículo (og:image). Los derechos son de sus autores y medios. Las imágenes se enlazan directamente desde su CDN original; aquí no se descargan ni se alojan. Sin imagen no hay noticia. Solicitudes de retirada: {email}.",
      sourcesLink: "Ver las {m} fuentes y notas de copyright →",
      sideTitle: "Mis apps",       "dBack": "Volver a noticias", "dRead": "Leer la noticia original", "dRelated": "Más de esta fuente", "dRelatedLang": "Más en este idioma", "dVideo": "Vídeo", "dPlay": "Reproducir vídeo",
      "dLegal": "El titular, el extracto, la imagen y el vídeo proceden del RSS público y del embed oficial del medio; los derechos son de sus autores. Esta página solo resume y enlaza: lee el texto completo en la fuente. Retiradas: {email}.", "dMiss": "Noticia no encontrada", "dMissDesc": "Puede que haya caducado (solo guardamos los últimos 14 días) o que el enlace sea incorrecto.",
      "search": "Buscar","searchPh": "Busca noticias, apps y páginas…","searchAll": "Todo","searchApps": "Apps","searchNews": "Noticias","searchPages": "Páginas","searchEmpty": "Sin resultados: prueba con otra palabra.","searchHint": "↑↓ elegir · Enter abrir · Esc cerrar","searchCount": "{n} resultados","searchWeb": "Web","searchApp": "App",
      webTitle: "Apps web · iniciar sesión", navWeb: "Acceso web", webNote: "Sin instalar nada: se abre y se inicia sesión en el navegador.",
      sideNote: "Apps de pago único: sin suscripción, sin cuenta y nada se sube. Toca para ver detalles.",
      footerNote: "Todas las apps son proyectos personales.",
      "app_duskflow_name": "Duskflow", "app_duskflow_tag": "Reproductor local con un muro de portadas que gira",
      "app_skytela_name": "Skytela Player", "app_skytela_tag": "Cine espacial privado para ver tumbado, con todos los formatos",
      "app_photo3dx_name": "Photo3DX", "app_photo3dx_tag": "Visor de fotos espacial que te envuelve con panoramas",
      "app_isomira_name": "IsomiraCAD", "app_isomira_tag": "Saca modelos 3D de CAD de la pantalla y colócalos en tu espacio",
      "app_curvora_name": "Curvora Browser", "app_curvora_tag": "Navegador para visionOS con pestañas en arco",
      "app_arcuva_name": "Arcuva Remote desktop", "app_arcuva_tag": "Mete Windows en un ultrapanorámico que se curva",
      "app_onetodo-web_name": "OneTodo", "app_onetodo-web_short": "OneTodo", "app_onetodo-web_tag": "Lista de tareas online: tareas, calendario y gastos en uno",
      "app_curvora-web_name": "Curvora Web", "app_curvora-web_short": "Curvora", "app_curvora-web_tag": "Marcadores y favoritos sincronizados en todos tus dispositivos",
      "app_arcuva-web_name": "Arcuva Web", "app_arcuva-web_short": "Arcuva", "app_arcuva-web_tag": "Control remoto, compartir pantalla y monitor virtual extra"
    },
    fr: {
      navNews: "Actu tech", navApps: "Mes apps", navOne: "OneTodo", navPricing: "Tarifs",
      contact: "Contact", terms: "Conditions", privacy: "Confidentialité", sources: "Sources",
      newsTitle: "Actu tech", latest: "Dernières actus", all: "Tous", more: "Afficher plus",
      empty: "Rien pour cette édition pour l'instant. Revenez bientôt.",
      note: "Les titres, extraits et images proviennent des flux RSS publics des médias ou de l'image de partage de l'article (og:image). Les droits appartiennent aux auteurs et aux médias. Les images sont liées directement depuis leur CDN d'origine : rien n'est téléchargé ni réhébergé ici. Pas d'image, pas de brève. Demandes de retrait : {email}.",
      sourcesLink: "Voir les {m} sources et mentions de droits →",
      sideTitle: "Mes apps",       "dBack": "Retour aux actus", "dRead": "Lire l'article original", "dRelated": "Plus de cette source", "dRelatedLang": "Plus dans cette langue", "dVideo": "Vidéo", "dPlay": "Lire la vidéo",
      "dLegal": "Titre, extrait, image et vidéo proviennent du flux RSS public et de l'intégration officielle de l'éditeur ; les droits restent à leurs auteurs. Cette page ne fait que résumer et renvoie à l'original. Retraits : {email}.", "dMiss": "Article introuvable", "dMissDesc": "Il a peut-être expiré (nous ne gardons que les 14 derniers jours) ou le lien est erroné.",
      "search": "Rechercher","searchPh": "Rechercher actus, apps, pages…","searchAll": "Tout","searchApps": "Apps","searchNews": "Actus","searchPages": "Pages","searchEmpty": "Aucun résultat — essayez un autre mot-clé.","searchHint": "↑↓ choisir · Entrée ouvrir · Échap fermer","searchCount": "{n} résultats","searchWeb": "Web","searchApp": "App",
      webTitle: "Apps web · connexion directe", navWeb: "Connexion web", webNote: "Rien à installer : ça s'ouvre et on se connecte dans le navigateur.",
      sideNote: "Apps en achat unique : sans abonnement, sans compte, rien n'est envoyé. Touchez pour les détails.",
      footerNote: "Toutes les apps sont des projets personnels.",
      "app_duskflow_name": "Duskflow", "app_duskflow_tag": "Lecteur de musique local avec un mur de pochettes qui tourne",
      "app_skytela_name": "Skytela Player", "app_skytela_tag": "Cinéma spatial privé pour regarder allongé, tous formats",
      "app_photo3dx_name": "Photo3DX", "app_photo3dx_tag": "Visionneuse de photos spatiales qui enveloppe vos panoramas",
      "app_isomira_name": "IsomiraCAD", "app_isomira_tag": "Sortez vos modèles 3D CAO de l'écran pour les poser dans la pièce",
      "app_curvora_name": "Curvora Browser", "app_curvora_tag": "Navigateur visionOS dont les onglets s'ouvrent en arc",
      "app_arcuva_name": "Arcuva Remote desktop", "app_arcuva_tag": "Mettez Windows dans un ultra-large qui se courbe",
      "app_onetodo-web_name": "OneTodo", "app_onetodo-web_short": "OneTodo", "app_onetodo-web_tag": "To-do en ligne : tâches, calendrier et dépenses réunis",
      "app_curvora-web_name": "Curvora Web", "app_curvora-web_short": "Curvora", "app_curvora-web_tag": "Favoris et signets synchronisés partout, on ouvre et c'est prêt",
      "app_arcuva-web_name": "Arcuva Web", "app_arcuva-web_short": "Arcuva", "app_arcuva-web_tag": "Prise en main à distance, partage d'écran et écran virtuel"
    },
    de: {
      navNews: "Tech-News", navApps: "Meine Apps", navOne: "OneTodo", navPricing: "Preise",
      contact: "Kontakt", terms: "AGB", privacy: "Datenschutz", sources: "Quellen",
      newsTitle: "Tech-News", latest: "Neueste Meldungen", all: "Alle", more: "Mehr anzeigen",
      empty: "Für diese Ausgabe gibt es noch keine Meldungen. Schau bald wieder rein.",
      note: "Titel, Auszüge und Bilder stammen aus den öffentlichen RSS-Feeds der Medien bzw. dem öffentlichen Teilen-Bild des Artikels (og:image). Die Rechte liegen bei den Autoren und Medien. Bilder werden direkt vom ursprünglichen CDN verlinkt – hier wird nichts heruntergeladen oder gespeichert. Ohne Bild keine Meldung. Löschwünsche: {email}.",
      sourcesLink: "Alle {m} Quellen & Rechtehinweise →",
      sideTitle: "Meine Apps",       "dBack": "Zurück zu den Tech-News", "dRead": "Original lesen", "dRelated": "Mehr von dieser Quelle", "dRelatedLang": "Mehr in dieser Sprache", "dVideo": "Video", "dPlay": "Video abspielen",
      "dLegal": "Titel, Auszug, Bild und Video stammen aus dem öffentlichen RSS-Feed und der offiziellen Einbettung des Herausgebers; alle Rechte bleiben bei den Autoren. Diese Seite fasst nur zusammen und verlinkt das Original. Löschwünsche: {email}.", "dMiss": "Artikel nicht gefunden", "dMissDesc": "Vielleicht ist er abgelaufen (wir behalten nur 14 Tage) oder der Link ist falsch.",
      "search": "Suchen","searchPh": "News, Apps, Seiten suchen…","searchAll": "Alle","searchApps": "Apps","searchNews": "News","searchPages": "Seiten","searchEmpty": "Nichts gefunden – versuch es mit einem anderen Begriff.","searchHint": "↑↓ wählen · Enter öffnen · Esc schließen","searchCount": "{n} Treffer","searchWeb": "Web","searchApp": "App",
      webTitle: "Web-Apps · direkt anmelden", navWeb: "Web-Login", webNote: "Nichts zu installieren – öffnen und im Browser anmelden.",
      sideNote: "Apps sind Einmalkäufe: kein Abo, kein Konto, nichts wird hochgeladen. Tippen für Details.",
      footerNote: "Alle Apps sind persönliche Projekte.",
      "app_duskflow_name": "Duskflow", "app_duskflow_tag": "Lokaler Musikplayer mit drehbarer Wand aus Albumcovern",
      "app_skytela_name": "Skytela Player", "app_skytela_tag": "Privates Raumkino fürs Liegen – alle Formate",
      "app_photo3dx_name": "Photo3DX", "app_photo3dx_tag": "Räumlicher Fotobetrachter, der Panoramen um dich legt",
      "app_isomira_name": "IsomiraCAD", "app_isomira_tag": "3D-CAD-Modelle vom Bildschirm holen und im Raum platzieren",
      "app_curvora_name": "Curvora Browser", "app_curvora_tag": "visionOS-Browser mit Tabs entlang einer Kurve",
      "app_arcuva_name": "Arcuva Remote desktop", "app_arcuva_tag": "Windows auf einem biegsamen Ultrabreitbild",
      "app_onetodo-web_name": "OneTodo", "app_onetodo-web_short": "OneTodo", "app_onetodo-web_tag": "Online-To-do: Aufgaben, Kalender und Ausgaben in einem",
      "app_curvora-web_name": "Curvora Web", "app_curvora-web_short": "Curvora", "app_curvora-web_tag": "Lesezeichen und Favoriten auf allen Geräten synchron",
      "app_arcuva-web_name": "Arcuva Web", "app_arcuva-web_short": "Arcuva", "app_arcuva-web_tag": "Fernsteuerung, Bildschirmfreigabe und virtueller Zusatzbildschirm"
    },
    pt: {
      navNews: "Notícias de tech", navApps: "Meus apps", navOne: "OneTodo", navPricing: "Preços",
      contact: "Contato", terms: "Termos", privacy: "Privacidade", sources: "Fontes",
      newsTitle: "Notícias de tech", latest: "Últimas notícias", all: "Tudo", more: "Ver mais",
      empty: "Ainda não há notícias nesta edição. Volte em breve.",
      note: "Títulos, resumos e imagens vêm dos RSS públicos de cada veículo ou da imagem de compartilhamento do artigo (og:image). Os direitos são dos autores e veículos. As imagens são linkadas direto do CDN original; nada é baixado nem hospedado aqui. Sem imagem, sem notícia. Pedidos de remoção: {email}.",
      sourcesLink: "Ver todas as {m} fontes e notas de direitos →",
      sideTitle: "Meus apps",       "dBack": "Voltar às notícias", "dRead": "Ler a matéria original", "dRelated": "Mais desta fonte", "dRelatedLang": "Mais neste idioma", "dVideo": "Vídeo", "dPlay": "Reproduzir vídeo",
      "dLegal": "Título, resumo, imagem e vídeo vêm do RSS público e da incorporação oficial do veículo; os direitos são dos autores. Esta página apenas resume e aponta para o original. Pedidos de remoção: {email}.", "dMiss": "Notícia não encontrada", "dMissDesc": "Pode ter expirado (guardamos só os últimos 14 dias) ou o link está errado.",
      "search": "Buscar","searchPh": "Buscar notícias, apps e páginas…","searchAll": "Tudo","searchApps": "Apps","searchNews": "Notícias","searchPages": "Páginas","searchEmpty": "Nada encontrado — tente outra palavra.","searchHint": "↑↓ escolher · Enter abrir · Esc fechar","searchCount": "{n} resultados","searchWeb": "Web","searchApp": "App",
      webTitle: "Apps web · entrar direto", navWeb: "Login web", webNote: "Nada para instalar: abra e entre pelo navegador.",
      sideNote: "Apps são compra única: sem assinatura, sem conta e nada é enviado. Toque para ver detalhes.",
      footerNote: "Todos os apps são projetos pessoais.",
      "app_duskflow_name": "Duskflow", "app_duskflow_tag": "Player de música local com uma parede de capas que gira",
      "app_skytela_name": "Skytela Player", "app_skytela_tag": "Cinema espacial privado para ver deitado, em todos os formatos",
      "app_photo3dx_name": "Photo3DX", "app_photo3dx_tag": "Visualizador de fotos espacial que envolve você em panoramas",
      "app_isomira_name": "IsomiraCAD", "app_isomira_tag": "Tire modelos 3D de CAD da tela e coloque-os no seu espaço",
      "app_curvora_name": "Curvora Browser", "app_curvora_tag": "Navegador para visionOS com abas abertas em curva",
      "app_arcuva_name": "Arcuva Remote desktop", "app_arcuva_tag": "Coloque o Windows num ultrawide que se curva",
      "app_onetodo-web_name": "OneTodo", "app_onetodo-web_short": "OneTodo", "app_onetodo-web_tag": "Lista de tarefas online: tarefas, agenda e gastos num só lugar",
      "app_curvora-web_name": "Curvora Web", "app_curvora-web_short": "Curvora", "app_curvora-web_tag": "Favoritos e marcadores sincronizados em todos os aparelhos",
      "app_arcuva-web_name": "Arcuva Web", "app_arcuva-web_short": "Arcuva", "app_arcuva-web_tag": "Controle remoto, compartilhamento de tela e monitor virtual extra"
    },
    ru: {
      navNews: "Технологии", navApps: "Мои приложения", navOne: "OneTodo", navPricing: "Тарифы",
      contact: "Контакты", terms: "Условия", privacy: "Конфиденциальность", sources: "Источники",
      newsTitle: "Технологии", latest: "Последние новости", all: "Все", more: "Показать ещё",
      empty: "Для этой версии пока нет новостей. Загляните позже.",
      note: "Заголовки, фрагменты и изображения взяты из открытых RSS изданий или из публичной картинки для шеринга (og:image). Права принадлежат авторам и изданиям. Картинки подключаются напрямую с исходного CDN — здесь ничего не скачивается и не хранится. Без картинки новость не публикуется. Запросы на удаление: {email}.",
      sourcesLink: "Все {m} источников и условия прав →",
      sideTitle: "Мои приложения",       "dBack": "Назад к техноновостям", "dRead": "Читать оригинал", "dRelated": "Ещё из этого источника", "dRelatedLang": "Ещё на этом языке", "dVideo": "Видео", "dPlay": "Воспроизвести видео",
      "dLegal": "Заголовок, фрагмент, изображение и видео взяты из открытого RSS и официальной вставки издания; права принадлежат авторам. Здесь только краткий пересказ со ссылкой на оригинал. Запросы на удаление: {email}.", "dMiss": "Новость не найдена", "dMissDesc": "Возможно, она устарела (храним только 14 дней) или ссылка неверна.",
      "search": "Поиск","searchPh": "Искать новости, приложения, страницы…","searchAll": "Все","searchApps": "Приложения","searchNews": "Новости","searchPages": "Страницы","searchEmpty": "Ничего не найдено — попробуйте другое слово.","searchHint": "↑↓ выбор · Enter открыть · Esc закрыть","searchCount": "{n} результатов","searchWeb": "Веб","searchApp": "Прил.",
      webTitle: "Веб-версии · вход сразу", navWeb: "Веб-вход", webNote: "Ничего не нужно ставить: открыли и вошли в браузере.",
      sideNote: "Приложения покупаются один раз: без подписки, аккаунта и загрузок. Нажмите для подробностей.",
      footerNote: "Все приложения здесь — личные проекты.",
      "app_duskflow_name": "Duskflow", "app_duskflow_tag": "Локальный музыкальный плеер со стеной вращающихся обложек",
      "app_skytela_name": "Skytela Player", "app_skytela_tag": "Личный пространственный кинотеатр для просмотра лёжа, все форматы",
      "app_photo3dx_name": "Photo3DX", "app_photo3dx_tag": "Просмотрщик пространственных фото, обнимающий вас панорамой",
      "app_isomira_name": "IsomiraCAD", "app_isomira_tag": "Доставайте 3D-модели CAD с экрана и ставьте их в комнате",
      "app_curvora_name": "Curvora Browser", "app_curvora_tag": "Браузер для visionOS с вкладками, раскрытыми по дуге",
      "app_arcuva_name": "Arcuva Remote desktop", "app_arcuva_tag": "Windows на изогнутом сверхшироком экране",
      "app_onetodo-web_name": "OneTodo", "app_onetodo-web_short": "OneTodo", "app_onetodo-web_tag": "Онлайн-список дел: задачи, календарь и расходы в одном",
      "app_curvora-web_name": "Curvora Web", "app_curvora-web_short": "Curvora", "app_curvora-web_tag": "Закладки и избранное синхронизируются на всех устройствах",
      "app_arcuva-web_name": "Arcuva Web", "app_arcuva-web_short": "Arcuva", "app_arcuva-web_tag": "Удалённое управление, передача экрана и виртуальный монитор"
    },
    ar: {
      navNews: "أخبار التقنية", navApps: "تطبيقاتي", navOne: "OneTodo", navPricing: "الأسعار",
      contact: "تواصل", terms: "الشروط", privacy: "الخصوصية", sources: "المصادر",
      newsTitle: "أخبار التقنية", latest: "آخر الأخبار", all: "الكل", more: "عرض المزيد",
      empty: "لا أخبار بعد لهذه النسخة. عُد قريبًا.",
      note: "العناوين والمقتطفات والصور مأخوذة من خلاصات RSS العامة لكل موقع أو من صورة المشاركة العلنية للمقال (og:image). الحقوق لأصحابها والمواقع. تُربط الصور مباشرة من خادم CDN الأصلي دون تنزيل أو إعادة استضافة. لا خبر بلا صورة. لطلبات الحذف: {email}.",
      sourcesLink: "كل المصادر ({m}) وملاحظات الحقوق →",
      sideTitle: "تطبيقاتي",       "dBack": "العودة إلى أخبار التقنية", "dRead": "قراءة المقال الأصلي", "dRelated": "المزيد من هذا المصدر", "dRelatedLang": "المزيد بهذه اللغة", "dVideo": "فيديو", "dPlay": "تشغيل الفيديو",
      "dLegal": "العنوان والملخص والصورة والفيديو من خلاصة RSS العامة والتضمين الرسمي للمصدر، والحقوق لأصحابها. هذه الصفحة ملخص فقط والتفاصيل الكاملة في الأصل. لطلب الإزالة: {email}.", "dMiss": "لم يتم العثور على الخبر", "dMissDesc": "ربما انتهت صلاحيته (نحتفظ بآخر 14 يومًا فقط) أو الرابط غير صحيح.",
      "search": "بحث","searchPh": "ابحث في الأخبار والتطبيقات والصفحات…","searchAll": "الكل","searchApps": "التطبيقات","searchNews": "الأخبار","searchPages": "الصفحات","searchEmpty": "لا نتائج — جرّب كلمة أخرى.","searchHint": "↑↓ اختيار · Enter فتح · Esc إغلاق","searchCount": "{n} نتيجة","searchWeb": "ويب","searchApp": "تطبيق",
      webTitle: "تطبيقات الويب · دخول مباشر", navWeb: "دخول الويب", webNote: "بلا تثبيت: افتح وسجّل الدخول من المتصفح مباشرة.",
      sideNote: "التطبيقات شراء لمرة واحدة: بلا اشتراك، بلا حساب، ولا يُرفع أي شيء. اضغط للتفاصيل.",
      footerNote: "كل التطبيقات هنا مشاريع شخصية.",
      "app_duskflow_name": "Duskflow", "app_duskflow_tag": "مشغّل موسيقى محلي بجدار من أغلفة الألبومات يدور",
      "app_skytela_name": "Skytela Player", "app_skytela_tag": "سينما مكانية خاصة للمشاهدة مستلقيًا بجميع الصيغ",
      "app_photo3dx_name": "Photo3DX", "app_photo3dx_tag": "عارض صور مكانية يحيط بك بالصور البانورامية",
      "app_isomira_name": "IsomiraCAD", "app_isomira_tag": "أخرج نماذج CAD ثلاثية الأبعاد من الشاشة وضعها في مساحتك",
      "app_curvora_name": "Curvora Browser", "app_curvora_tag": "متصفح visionOS تنسدل علامات التبويب فيه على منحنى",
      "app_arcuva_name": "Arcuva Remote desktop", "app_arcuva_tag": "ضع Windows على شاشة عريضة منحنية",
      "app_onetodo-web_name": "OneTodo", "app_onetodo-web_short": "OneTodo", "app_onetodo-web_tag": "قائمة مهام أونلاين: مهام وتقويم ومصروفات في مكان واحد",
      "app_curvora-web_name": "Curvora Web", "app_curvora-web_short": "Curvora", "app_curvora-web_tag": "إشارات مرجعية ومفضلات متزامنة على كل الأجهزة",
      "app_arcuva-web_name": "Arcuva Web", "app_arcuva-web_short": "Arcuva", "app_arcuva-web_tag": "تحكم عن بُعد ومشاركة شاشة وشاشة افتراضية إضافية"
    }
  };

  window.__I18N = I18N;

  function pickLang() {
    var saved = "";
    try { saved = localStorage.getItem("lang") || ""; } catch (e) {}
    return I18N[saved] ? saved : "zh";
  }

  function applyHomeLang(code) {
    var d = I18N[code] || I18N.zh;
    window.__i18n = d;
    var sources = document.body.getAttribute("data-sources") || "";
    var email = document.body.getAttribute("data-email") || "";
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var k = el.getAttribute("data-i18n");
      var v = d[k];
      if (v == null && ALIAS[k]) v = d[ALIAS[k]];
      if (v == null) return;
      el.textContent = v
        .replace("{m}", sources)
        .replace("{email}", email)
        .replace("{n}", el.getAttribute("data-count") || "");
    });
    document.querySelectorAll("[data-i18n-ph]").forEach(function (el) {
      var v = d[el.getAttribute("data-i18n-ph")];
      if (v != null) el.setAttribute("placeholder", v);
    });
    document.querySelectorAll("[data-i18n-label]").forEach(function (el) {
      var v = d[el.getAttribute("data-i18n-label")];
      if (v != null) {
        el.setAttribute("aria-label", v);
        el.setAttribute("title", v + " (/)");
      }
    });
    if (window.__searchSync) window.__searchSync();
    root.setAttribute("lang", LANG_HTML[code] || code);
    root.setAttribute("dir", code === "ar" ? "rtl" : "ltr");
    var cur = document.getElementById("lang-cur");
    if (cur) cur.textContent = LANG_LABELS[code] || code;
    var hm = HEAD_META[code] || HEAD_META.zh;
    if (hm) {
      document.title = hm.title;
      var md = document.querySelector('meta[name="description"]');
      if (md) md.setAttribute("content", hm.desc);
    }
    document.querySelectorAll(".lang-opt").forEach(function (o) {
      o.setAttribute("aria-selected", String(o.getAttribute("data-lang") === code));
    });
    if (window.__afterLang) window.__afterLang(code);
  }

  /* ---------------- 非首页（文档页 / 软件详情页）：沿用中 / 英切换 ---------------- */
  var DOC_DICT = {
    zh: {
      browse: "浏览全部", onGithub: "在 GitHub 上看", statApps: "个软件",
      statPlatforms: "个平台", statSources: "个新闻源", statAds: "个广告",
      works: "作品", worksCount: "{n} 个作品", newsUpdated: "更新于 {t}",
      searchPh: "搜索软件", empty: "没有匹配的软件", back: "全部软件",
      about: "介绍", features: "功能", shots: "截图", logs: "更新记录",
      getApp: "获取这个软件", download: "下载", notYet: "暂未发布"
    },
    en: {
      browse: "Browse all", onGithub: "View on GitHub", statApps: "apps",
      statPlatforms: "platforms", statSources: "news sources", statAds: "ads",
      works: "Works", worksCount: "{n} apps", newsUpdated: "Updated {t}",
      searchPh: "Search apps", empty: "Nothing matches that search", back: "All apps",
      about: "About", features: "Features", shots: "Screenshots", logs: "Changelog",
      getApp: "Get this app", download: "Download", notYet: "Coming soon"
    }
  };

  function applyDocLang(lang) {
    var d = DOC_DICT[lang] || DOC_DICT.zh;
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
    root.setAttribute("dir", "ltr");
    var sw = document.getElementById("lang-switch");
    if (sw) {
      sw.querySelectorAll("button").forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
      });
    }
  }

  var isHome = document.body.classList.contains("home");

  /* 文档页的筛选 / 搜索（没有 #grid 就跳过） */
  var applyFilter = function () {};
  var grid = document.getElementById("grid");
  if (grid) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll(".card"));
    var fchips = Array.prototype.slice.call(document.querySelectorAll(".chip"));
    var input = document.getElementById("q");
    var empty = document.getElementById("empty");
    var state = { platform: "all", q: "" };

    applyFilter = function () {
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
    };

    fchips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        fchips.forEach(function (c) {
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
  }

  /* 顶栏语言下拉（首页、新闻详情页共用） */
  function wireLangPick(onChange) {
    var pick = document.getElementById("lang-pick");
    if (!pick) return;
    var pickBtn = pick.querySelector(".lang-pick-btn");
    var menu = document.getElementById("lang-pick-menu");
    if (!pickBtn || !menu) return;
    var setOpen = function (open) {
      pick.classList.toggle("open", open);
      pickBtn.setAttribute("aria-expanded", String(open));
      menu.hidden = !open;
    };
    setOpen(false);
    pickBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      setOpen(menu.hidden);
    });
    document.addEventListener("click", function (e) {
      if (!pick.contains(e.target)) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setOpen(false);
    });
    menu.querySelectorAll(".lang-opt").forEach(function (o) {
      o.addEventListener("click", function () {
        onChange(o.getAttribute("data-lang") || "zh");
        setOpen(false);
      });
    });
  }

  if (!isHome) {
    var savedDoc = localStorage.getItem("lang");
    var docLang = savedDoc === "en" ? "en" : "zh";
    applyDocLang(docLang);
    var sw = document.getElementById("lang-switch");
    if (sw) {
      sw.querySelectorAll("button").forEach(function (b) {
        b.addEventListener("click", function () {
          docLang = b.dataset.lang === "en" ? "en" : "zh";
          localStorage.setItem("lang", docLang);
          applyDocLang(docLang);
          applyFilter();
        });
      });
    }
    /* 带语言下拉的内页（新闻详情页）：和首页同一套 10 语种界面 */
    if (document.getElementById("lang-pick")) {
      applyHomeLang(pickLang());
      wireLangPick(function (code) {
        localStorage.setItem("lang", code);
        applyHomeLang(code);
      });
    }
  } else {
    var homeLang = pickLang();
    applyHomeLang(homeLang);

    wireLangPick(function (code) {
      homeLang = code;
      localStorage.setItem("lang", code);
      applyHomeLang(homeLang);
      if (window.__newsSetEdition) window.__newsSetEdition(homeLang);
    });
  }
})();

/* ---------------- 科技新闻：来源筛选 / 展开更多 / 相对时间 ---------------- */
(function () {
  var sec = document.getElementById("news");
  if (!sec) return;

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
    var src = st.src;
    var hero = panel.querySelector(".ncard-lead");
    var sideCards = Array.prototype.slice.call(panel.querySelectorAll(".ed-side .ncard"));
    var cards = Array.prototype.slice.call(panel.querySelectorAll(".ed-grid .ncard"));

    var hit = function (c) {
      return src === "all" || c.getAttribute("data-source") === src;
    };
    if (hero) hero.hidden = !hit(hero);
    var sideShown = 0;
    sideCards.forEach(function (c) {
      var ok = hit(c);
      c.hidden = !ok;
      if (ok) sideShown++;
    });
    var leadWrap = panel.querySelector(".ed-lead");
    if (leadWrap) leadWrap.hidden = !(sideShown || (hero && !hero.hidden));

    var matched = cards.filter(hit);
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
    if (!state[ed]) return;
    if (ed !== active) {
      /* 换版本时回到「全部来源 + 第一页」 */
      state[ed].src = "all";
      state[ed].shown = PAGE;
    }
    active = ed;
    panels.forEach(function (p) {
      p.hidden = p.getAttribute("data-ed") !== ed;
    });
    syncChips(ed);
    apply(ed);
  }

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

  /* 首屏：跟着整站语言走（页面语言 = 新闻版本） */
  var savedLang = "";
  try { savedLang = localStorage.getItem("lang") || ""; } catch (e) {}
  var startEd = T[savedLang] && panelOf(savedLang) ? savedLang : panels[0].getAttribute("data-ed");
  setEdition(startEd);
  renderTimes();
})();

/* ---------------- 导航高亮：在新闻 / 软件栏之间切换 ---------------- */
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll(".nav-links a"));
  var news = null, lib = null, newsLink = null, libLink = null;
  links.forEach(function (a) {
    var href = a.getAttribute("href") || "";
    if (/#news$/.test(href)) { news = document.getElementById("news"); newsLink = a; }
    if (/#library$/.test(href)) { lib = document.getElementById("library"); libLink = a; }
  });
  if (!newsLink) return;

  var prefer = location.hash === "#library" ? "library" : "";
  (function () {
    links.forEach(function (a) {
      a.addEventListener("click", function () {
        var href = a.getAttribute("href") || "";
        if (/#news$/.test(href)) prefer = "news";
        if (/#library$/.test(href)) prefer = "library";
        setTimeout(update, 0);
      });
    });
  })();

  var ticking = false;
  function update() {
    ticking = false;
    var doc = document.documentElement;
    var atBottom = window.innerHeight + window.scrollY >= doc.scrollHeight - 4;
    var y = window.scrollY;
    var show = "";
    if (atBottom && libLink) show = "library";
    else if (prefer === "library" && y < 160) show = "library";
    else if (y > 90 || prefer === "news") show = "news";
    if (newsLink) newsLink.classList.toggle("is-active", show === "news");
    if (libLink) libLink.classList.toggle("is-active", show === "library");
  }
  function onScroll() {
    if (window.scrollY > 160 && prefer === "library") prefer = "";
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  window.addEventListener("hashchange", function () {
    prefer = location.hash === "#library" ? "library" : "";
    update();
  });
  update();
})();


/* ---------------- 站内搜索：顶栏放大镜点开，搜软件 / 网页版 / 新闻（10 个语种）/ 页面 ---------------- */
(function () {
  var root = document.documentElement;
  var layer = document.getElementById("search-layer");
  if (!layer) return;
  var openBtn = document.getElementById("search-btn");
  var input = document.getElementById("search-input");
  var results = document.getElementById("search-results");
  var countEl = document.getElementById("search-count");
  var tabs = Array.prototype.slice.call(document.querySelectorAll("#search-tabs .stab"));
  var scope = "all";
  var rowEls = [];
  var lastRows = [];
  var sel = -1;

  function dict() { return window.__i18n || {}; }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function norm(s) { return String(s || "").toLowerCase(); }

  function hl(text, tokens) {
    var out = esc(text);
    tokens.forEach(function (tk) {
      if (!tk) return;
      var safe = tk.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      try {
        out = out.replace(new RegExp(safe, "gi"), function (m) { return "<mark>" + m + "</mark>"; });
      } catch (e) {}
    });
    return out;
  }

  function matches(tokens, hay) {
    for (var i = 0; i < tokens.length; i++) {
      if (hay.indexOf(tokens[i]) === -1) return false;
    }
    return true;
  }

  /* 索引：软件（右栏 9 个：3 个网页版 + 6 个 App） */
  var apps = [];
  Array.prototype.forEach.call(document.querySelectorAll(".home-side .sapp"), function (a) {
    var b = a.querySelector(".sapp-txt b");
    var tg = a.querySelector(".sapp-tag");
    var ic = a.querySelector(".app-icon");
    apps.push({
      href: a.getAttribute("href") || "#",
      name: b ? b.textContent.trim() : "",
      tag: tg ? tg.textContent.trim() : "",
      icon: ic ? ic.getAttribute("src") || "" : "",
      blank: a.getAttribute("target") === "_blank",
      web: !!a.closest(".side-web")
    });
  });

  /* 索引：新闻（10 个语种版本的全部卡片，共 ~479 条） */
  var news = [];
  Array.prototype.forEach.call(document.querySelectorAll("#news .ed"), function (ed) {
    var code = ed.getAttribute("data-ed") || "zh";
    var opt = document.querySelector('#lang-pick-menu .lang-opt[data-lang="' + code + '"]');
    var langLabel = opt ? opt.textContent.trim() : code;
    Array.prototype.forEach.call(ed.querySelectorAll("a.ncard"), function (a) {
      var t = a.querySelector(".ntitle");
      var s = a.querySelector(".ntag");
      var by = a.querySelector(".nby");
      var tm = a.querySelector("time");
      var fig = a.querySelector(".nthumb");
      news.push({
        href: a.getAttribute("href") || "#",
        title: t ? t.textContent.trim() : "",
        src: s ? s.textContent.trim() : "",
        author: by ? by.textContent.trim() : "",
        time: tm ? tm.getAttribute("data-fallback") || tm.textContent.trim() : "",
        langLabel: langLabel,
        tint: fig ? (fig.style.getPropertyValue("--tint") || "").trim() : ""
      });
    });
  });

  /* 索引：固定页面（关键词中英双语都收，换界面语言也能搜到） */
  var PAGES = [
    { key: "navPricing", href: "pricing.html", kw: "定价 pricing 价格 购买 price 买断" },
    { key: "terms", href: "terms.html", kw: "服务条款 terms 协议 条款" },
    { key: "privacy", href: "privacy.html", kw: "隐私政策 privacy 隐私 数据" },
    { key: "sources", href: "sources.html", kw: "新闻来源 sources rss 版权 来源" },
    { key: "navOne", href: "potato/index.html", kw: "一件清单 onetodo todo 待办 清单 任务 日历 记账" }
  ];

  function rowHtml(kind, item, tokens) {
    if (kind === "app") {
      return (
        '<a class="sr" role="option" href="' + esc(item.href) + '"' +
        (item.blank ? ' target="_blank" rel="noopener"' : "") + ">" +
        (item.icon
          ? '<img class="sr-ic" src="' + esc(item.icon) + '" alt="">'
          : '<span class="sr-src">' + esc(item.name.slice(0, 1)) + "</span>") +
        '<span class="sr-main"><span class="sr-t">' + hl(item.name, tokens) + "</span>" +
        '<span class="sr-sub">' + hl(item.tag, tokens) + "</span></span>" +
        '<span class="sr-badge">' + esc(item.web ? dict().searchWeb || "Web" : dict().searchApp || "App") + "</span>" +
        '<span class="sr-go" aria-hidden="true">' + (item.blank ? "↗" : "→") + "</span></a>"
      );
    }
    if (kind === "news") {
      return (
        '<a class="sr" role="option" href="' + esc(item.href) + '">' +
        '<span class="sr-src"' + (item.tint ? ' style="--tint:' + esc(item.tint) + '"' : "") + ">" +
        esc(item.src.slice(0, 2)) + "</span>" +
        '<span class="sr-main"><span class="sr-t">' + hl(item.title, tokens) + "</span>" +
        '<span class="sr-sub">' + esc(item.src) + " · " + esc(item.langLabel) +
        (item.time ? " · " + esc(item.time) : "") + "</span></span>" +
        '<span class="sr-go" aria-hidden="true">→</span></a>'
      );
    }
    return (
      '<a class="sr" role="option" href="' + esc(item.href) + '">' +
      '<span class="sr-src" style="--tint:#6c3b80">' + esc(item.label.slice(0, 1)) + "</span>" +
      '<span class="sr-main"><span class="sr-t">' + hl(item.label, tokens) + "</span>" +
      '<span class="sr-sub">' + esc(item.href) + "</span></span>" +
      '<span class="sr-go" aria-hidden="true">→</span></a>'
    );
  }

  function render() {
    var q = input.value.trim();
    var tokens = q ? norm(q).split(/\s+/).filter(Boolean) : [];
    var d = dict();
    var pages = PAGES.map(function (p) {
      return { label: d[p.key] || p.key, href: p.href, kw: p.kw };
    });
    var appHits = [], pageHits = [], newsHits = [];

    if (!tokens.length) {
      appHits = apps.slice();
      pageHits = pages.slice();
    } else {
      apps.forEach(function (a) {
        if (matches(tokens, norm(a.name + " " + a.tag + " " + a.href))) appHits.push(a);
      });
      pages.forEach(function (p) {
        if (matches(tokens, norm(p.label + " " + p.kw + " " + p.href))) pageHits.push(p);
      });
      for (var i = 0; i < news.length; i++) {
        var n = news[i];
        if (matches(tokens, norm(n.title + " " + n.src + " " + n.author))) newsHits.push(n);
      }
    }

    var lim = scope === "all" ? { app: 6, page: 4, news: 8 } : { app: 40, page: 40, news: 40 };
    var out = [];
    lastRows = [];

    function group(title, kind, arr, max) {
      if (scope !== "all" && scope !== kind + "s") return;
      if (!arr.length) return;
      out.push('<div class="sr-group">' + esc(title) + "</div>");
      arr.slice(0, max).forEach(function (it) {
        out.push(rowHtml(kind, it, tokens));
        lastRows.push({ blank: kind === "app" && it.blank });
      });
    }
    group(d.searchApps || "Apps", "app", appHits, lim.app);
    group(d.searchPages || "Pages", "page", pageHits, lim.page);
    group(d.searchNews || "News", "news", newsHits, lim.news);

    if (!out.length) {
      results.innerHTML = '<p class="search-empty">' + esc(d.searchEmpty || "No results") + "</p>";
      countEl.textContent = "";
    } else {
      results.innerHTML = out.join("");
      var total = appHits.length + pageHits.length + newsHits.length;
      countEl.textContent = tokens.length ? (d.searchCount || "{n}").replace("{n}", total) : "";
    }
    results.scrollTop = 0;
    rowEls = Array.prototype.slice.call(results.querySelectorAll(".sr"));
    sel = -1;
    if (rowEls.length) setSel(0, true);
  }

  function setSel(i, quiet) {
    if (!rowEls.length) return;
    if (i < 0) i = rowEls.length - 1;
    if (i >= rowEls.length) i = 0;
    if (sel >= 0 && rowEls[sel]) rowEls[sel].classList.remove("is-sel");
    sel = i;
    rowEls[sel].classList.add("is-sel");
    if (!quiet) rowEls[sel].scrollIntoView({ block: "nearest" });
  }

  function setScope(next) {
    scope = next;
    tabs.forEach(function (t) {
      var on = t.getAttribute("data-scope") === next;
      t.classList.toggle("is-on", on);
      t.setAttribute("aria-selected", String(on));
    });
  }

  function openSearch() {
    layer.hidden = false;
    root.classList.add("search-open");
    input.value = "";
    setScope("all");
    render();
    setTimeout(function () { input.focus(); }, 20);
  }

  function closeSearch() {
    if (layer.hidden) return;
    layer.hidden = true;
    root.classList.remove("search-open");
    if (openBtn) openBtn.focus();
  }

  if (openBtn) openBtn.addEventListener("click", openSearch);
  layer.addEventListener("click", function (e) {
    if (e.target.closest("[data-search-close]") || e.target.closest("#search-close")) {
      closeSearch();
    }
  });
  input.addEventListener("input", render);
  tabs.forEach(function (t) {
    t.addEventListener("click", function () {
      setScope(t.getAttribute("data-scope") || "all");
      render();
      input.focus();
    });
  });
  results.addEventListener("click", function (e) {
    var row = e.target.closest(".sr");
    if (row && row.getAttribute("target") !== "_blank") closeSearch();
  });
  document.addEventListener("keydown", function (e) {
    if (layer.hidden) {
      var t = e.target;
      var typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && !e.altKey && (e.key === "k" || e.key === "K")) {
        e.preventDefault();
        openSearch();
        return;
      }
      if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        openSearch();
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      closeSearch();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSel(sel + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSel(sel - 1);
    } else if (e.key === "Enter") {
      if (sel >= 0 && rowEls[sel]) {
        e.preventDefault();
        rowEls[sel].click();
      }
    }
  });

  window.__searchSync = function () {
    if (!layer.hidden) render();
  };
})();

/* ---------------- 新闻详情页（news.html?id=xxx）：站内摘要 + 视频 + 阅读原文 ---------------- */
(function () {
  if (!document.body.classList.contains("news-page")) return;
  var loadingEl = document.getElementById("nd-loading");
  var nd = document.getElementById("nd");
  var miss = document.getElementById("nd-miss");
  var relSec = document.getElementById("nd-rel");
  var relTitle = document.getElementById("nd-rel-title");
  var relGrid = document.getElementById("nd-rel-grid");
  var elSource = document.getElementById("nd-source");
  var elDot = document.getElementById("nd-dot");
  var elAuthor = document.getElementById("nd-author");
  var elTime = document.getElementById("nd-time");
  var elTitle = document.getElementById("nd-title");
  var elExc = document.getElementById("nd-exc");
  var elFig = document.getElementById("nd-fig");
  var elImg = document.getElementById("nd-img");
  var elVid = document.getElementById("nd-video");
  var elVbox = document.getElementById("nd-vbox");
  var elOrig = document.getElementById("nd-orig");
  var elHost = document.getElementById("nd-host");
  if (!nd) return;

  var DATA = null;
  var current = null;

  function dict() { return window.__i18n || {}; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function idFromUrl() {
    var m = /[?&]id=([^&#]+)/.exec(location.search || "");
    return m ? decodeURIComponent(m[1]) : "";
  }
  function hostOf(u) {
    try { return new URL(u, location.href).hostname.replace(/^www\./, ""); } catch (e) { return ""; }
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function fmtTime(ts) {
    var d = new Date(ts * 1000);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }
  function srcOf(item) {
    var srcs = (DATA && DATA.sources) || [];
    for (var i = 0; i < srcs.length; i++) {
      if (srcs[i].id === item.source) return srcs[i];
    }
    return {};
  }
  function tintOf(item) { return srcOf(item).tint || "#5b6472"; }
  function shortOf(item) { return srcOf(item).short || (item.sourceName || "?").slice(0, 2); }

  /* 视频：YouTube / Vimeo / Bilibili 用官方嵌入；mp4/webm 直链用 <video> */
  function embedFor(v) {
    if (!v) return null;
    if (v.kind === "youtube" && v.vid) {
      return { type: "iframe", src: "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(v.vid) + "?autoplay=1&rel=0&modestbranding=1",
        allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" };
    }
    if (v.kind === "vimeo" && v.vid) {
      return { type: "iframe", src: "https://player.vimeo.com/video/" + encodeURIComponent(v.vid) + "?autoplay=1",
        allow: "autoplay; fullscreen; picture-in-picture" };
    }
    if (v.kind === "bilibili" && v.vid) {
      return { type: "iframe", src: "https://player.bilibili.com/player.html?bvid=" + encodeURIComponent(v.vid) + "&autoplay=1&high_quality=1&danmaku=0",
        allow: "autoplay; fullscreen; picture-in-picture", scrolling: "no" };
    }
    if (v.kind === "file" && v.url) return { type: "video", src: v.url };
    return null;
  }

  function renderVideo(item) {
    elVbox.innerHTML = "";
    elVid.hidden = true;
    var v = item.video;
    var em = v && embedFor(v);
    if (!em) return;
    elVid.hidden = false;
    if (em.type === "video") {
      var poster = v.poster || item.image || "";
      var vid = document.createElement("video");
      vid.controls = true;
      vid.playsInline = true;
      vid.setAttribute("playsinline", "");
      vid.preload = "metadata";
      if (poster) vid.setAttribute("poster", poster);
      var src = document.createElement("source");
      src.src = em.src;
      vid.appendChild(src);
      elVbox.appendChild(vid);
      return;
    }
    /* 嵌入：先放封面 + 播放按钮，点了才加载 iframe（不提前给外站发请求，也省流量） */
    var facade = document.createElement("button");
    facade.type = "button";
    facade.className = "nd-vfacade";
    facade.setAttribute("aria-label", dict().dPlay || "播放视频");
    /* 封面优先用视频自己的缩略图（YouTube 官方 i.ytimg 图），挂了几级再退回文章配图 */
    var posters = [];
    if (v.kind === "youtube" && v.vid) {
      posters.push("https://i.ytimg.com/vi/" + v.vid + "/maxresdefault.jpg");
      posters.push("https://i.ytimg.com/vi/" + v.vid + "/hqdefault.jpg");
    }
    if (v.poster) posters.push(v.poster);
    if (item.image) posters.push(item.image);
    if (posters.length) {
      var im = document.createElement("img");
      im.alt = "";
      im.referrerPolicy = "no-referrer";
      var pIdx = 0;
      im.src = posters[0];
      im.addEventListener("error", function () {
        pIdx += 1;
        if (pIdx < posters.length) im.src = posters[pIdx];
        else im.remove();
      });
      facade.appendChild(im);
    }
    var play = document.createElement("span");
    play.className = "nd-vplay";
    play.setAttribute("aria-hidden", "true");
    play.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>';
    facade.appendChild(play);
    facade.addEventListener("click", function () {
      var box = document.createElement("div");
      box.className = "nd-vframe";
      var fr = document.createElement("iframe");
      fr.src = em.src;
      fr.setAttribute("allow", em.allow || "autoplay; fullscreen; picture-in-picture");
      fr.setAttribute("allowfullscreen", "");
      fr.setAttribute("referrerpolicy", "no-referrer");
      fr.setAttribute("title", (dict().dVideo || "视频") + " · " + (item.sourceName || ""));
      if (em.scrolling) fr.setAttribute("scrolling", em.scrolling);
      box.appendChild(fr);
      elVbox.innerHTML = "";
      elVbox.appendChild(box);
    });
    elVbox.appendChild(facade);
  }

  function renderRelated(item) {
    var items = (DATA && DATA.items) || [];
    var same = [];
    var other = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it || it.id === item.id || it.lang !== item.lang) continue;
      if (it.source === item.source) same.push(it); else other.push(it);
    }
    if (!same.length && !other.length) { relSec.hidden = true; return; }
    var list, titleKey;
    if (same.length >= 4) { list = same.slice(0, 6); titleKey = "dRelated"; }
    else { list = same.concat(other.slice(0, 6 - same.length)); titleKey = "dRelatedLang"; }
    var d = dict();
    relTitle.textContent = d[titleKey] || (titleKey === "dRelated" ? "同来源的更多报道" : "同一语种的更多报道");
    relGrid.innerHTML = list.map(function (it) {
      return (
        '<a class="nd-rel-card" href="news.html?id=' + esc(it.id) + '" data-id="' + esc(it.id) + '">' +
        '<figure class="nd-rel-thumb" style="--tint:' + esc(tintOf(it)) + '">' +
        (it.image
          ? '<img src="' + esc(it.image) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">'
          : "<span>" + esc(shortOf(it)) + "</span>") +
        (it.video ? '<span class="nvid" aria-hidden="true">▶</span>' : "") +
        "</figure>" +
        '<h3 class="nd-rel-t" dir="auto">' + esc(it.title) + "</h3>" +
        '<span class="nd-rel-m">' + esc(it.sourceName || "") + " · " + esc(fmtTime(it.ts)) + "</span></a>"
      );
    }).join("");
    relSec.hidden = false;
    Array.prototype.forEach.call(relGrid.querySelectorAll(".nd-rel-card"), function (a) {
      a.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
        e.preventDefault();
        var id = a.getAttribute("data-id");
        history.pushState({ id: id }, "", "news.html?id=" + encodeURIComponent(id));
        loadItem(id);
      });
    });
    Array.prototype.forEach.call(relGrid.querySelectorAll("img"), function (im) {
      im.addEventListener("error", function () { im.classList.add("is-broken"); });
    });
  }

  function renderItem(item) {
    current = item;
    loadingEl.hidden = true;
    miss.hidden = true;
    nd.hidden = false;
    relSec.hidden = true;
    elVbox.innerHTML = "";
    elVid.hidden = true;

    elSource.textContent = item.sourceName || item.source || "";
    elDot.style.setProperty("--tint", tintOf(item));
    if (item.author) {
      elAuthor.hidden = false;
      elAuthor.textContent = item.author;
    } else {
      elAuthor.hidden = true;
      elAuthor.textContent = "";
    }
    elTime.textContent = fmtTime(item.ts);
    elTime.setAttribute("datetime", new Date(item.ts * 1000).toISOString());
    elTitle.textContent = item.title;
    elTitle.setAttribute("lang", item.lang || "zh");
    var exc = item.excerpt || item.summary || "";
    if (exc) {
      elExc.hidden = false;
      elExc.textContent = exc;
      elExc.setAttribute("lang", item.lang || "zh");
    } else {
      elExc.hidden = true;
      elExc.textContent = "";
    }
    if (item.image) {
      elFig.hidden = false;
      elFig.classList.remove("is-broken");
      elFig.style.setProperty("--tint", tintOf(item));
      elFig.setAttribute("data-short", shortOf(item));
      elImg.onerror = function () { elFig.classList.add("is-broken"); };
      elImg.src = item.image;
      elImg.alt = "";
    } else {
      elFig.hidden = true;
      elImg.removeAttribute("src");
    }
    renderVideo(item);
    elOrig.href = item.url || "#";
    elHost.textContent = hostOf(item.url);
    renderRelated(item);
    updateDocTitle();
    window.scrollTo(0, 0);
  }

  function updateDocTitle() {
    if (!current) return;
    document.title = current.title + " · yukkof";
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute("content", (current.excerpt || current.summary || current.title).slice(0, 150));
  }

  function findItem(id) {
    var items = (DATA && DATA.items) || [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === id) return items[i];
    }
    return null;
  }

  function showMissing() {
    loadingEl.hidden = true;
    nd.hidden = true;
    relSec.hidden = true;
    miss.hidden = false;
    document.title = (dict().dMiss || "没找到这条新闻") + " · yukkof";
  }

  function loadItem(id) {
    var item = id ? findItem(id) : null;
    if (!item) { current = null; showMissing(); return; }
    renderItem(item);
  }

  /* 切换界面语言时：补回被首页文案覆盖的标题，并把相关新闻标题换掉 */
  window.__afterLang = function () {
    if (!current) return;
    updateDocTitle();
    renderRelated(current);
    var fac = elVbox.querySelector(".nd-vfacade");
    if (fac) fac.setAttribute("aria-label", dict().dPlay || "播放视频");
  };

  window.addEventListener("popstate", function () { loadItem(idFromUrl()); });

  /* 顶栏高亮「科技新闻」 */
  var navNews = document.querySelector('.nav-links a[data-i18n="navNews"]');
  if (navNews) navNews.classList.add("is-active");

  Promise.all([
    fetch("data/news.json", { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("news " + r.status);
      return r.json();
    }),
    fetch("data/news_sources.json", { cache: "no-cache" }).then(function (r) {
      return r.ok ? r.json() : { sources: [] };
    }).catch(function () { return { sources: [] }; })
  ]).then(function (res) {
    DATA = { items: res[0].items || [], sources: (res[1] && res[1].sources) || [] };
    loadItem(idFromUrl());
  }).catch(function () {
    showMissing();
  });
})();
