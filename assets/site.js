/* STORAGE-SAFE-1226（12-26 晚）：Edge / Chrome 设了「阻止所有 Cookie（和网站数据）」或禁用站点数据时，
   访问 localStorage 会直接抛 SecurityError（Access is denied for this document）。
   以前 site.js 第 5 行就读 localStorage("theme")，一报错整份 site.js 当场停摆——
   表现为：Edge 里点新闻小喇叭没声、直接打开文章（点击拦截没绑上），领域筛选 / 切语言 / 主题也都不动。
   这里统一包一层永不抛错的存储壳：能用就照常用，不能用就当「没有记忆」，其它功能全部照常跑。 */
var __ykStore = (function () {
  try {
    var s = window.localStorage;
    var k = "__yk_probe__";
    s.setItem(k, "1");
    s.removeItem(k);
    return {
      get: function (key) { try { return s.getItem(key); } catch (e) { return null; } },
      set: function (key, val) { try { s.setItem(key, val); } catch (e) {} },
      remove: function (key) { try { s.removeItem(key); } catch (e) {} }
    };
  } catch (e) {
    return {
      get: function () { return null; },
      set: function () {},
      remove: function () {}
    };
  }
})();
(function () {
  var root = document.documentElement;

  /* ---------------- 主题 ---------------- */
  var stored = __ykStore.get("theme");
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
      __ykStore.set("theme", next);
      syncTheme();
    });
  }

  /* ---------------- 首页：10 语种整页文案（界面 + 软件介绍 + 新闻版本统一） ---------------- */
  var LANG_LABELS = {
    zh: "中文", "zh-hans": "简体中文", "zh-hant": "繁體中文", en: "English", ja: "日本語", ko: "한국어", es: "Español",
    fr: "Français", de: "Deutsch", pt: "Português", ru: "Русский", ar: "العربية"
  };
  var LANG_HTML = {
    zh: "zh-CN", "zh-hans": "zh-CN", "zh-hant": "zh-TW", en: "en", ja: "ja", ko: "ko", es: "es",
    fr: "fr", de: "de", pt: "pt", ru: "ru", ar: "ar"
  };
  var HEAD_META = {
    zh: { title: "yukkof — 每日新鲜事，和我的小软件", desc: "每天从各家媒体公开 RSS 里挑值得看的新闻，也顺便放着我做的小软件。" },
    "zh-hans": { title: "yukkof — 每日新鲜事，和我的小软件", desc: "每天从各家媒体公开 RSS 里挑值得看的新闻，也顺便放着我做的小软件。" },
    "zh-hant": { title: "yukkof — 每日新鮮事，和我的小軟體", desc: "每天從各家媒體公開 RSS 裡挑值得看的新聞，也順便放著我做的小軟體。" },
    en: { title: "yukkof — Daily news, and small apps I build.", desc: "A daily pick of news from public RSS feeds, plus the small apps I build for Apple Vision Pro, Windows and Android." },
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
      ttsPlayAll: "朗读新闻", ttsListen: "朗读这条新闻", ttsPause: "暂停", ttsPlay: "继续",
      ttsPrev: "上一条", ttsNext: "下一条", ttsStop: "停止朗读", ttsReading: "朗读中", ttsPaused: "已暂停",
      ttsDone: "已读完", ttsReplay: "重听", ttsMode: "播放", ttsModeAll: "自动下一条", ttsModeOne: "只播这一条", ttsVoice: "声音", ttsRate: "语速", ttsVoiceAuto: "自动（优先在线）", ttsOnline: "在线", ttsLocal: "本地",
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
      "app_arcuva-web_name": "Arcuva 网页版", "app_arcuva-web_short": "Arcuva", "app_arcuva-web_tag": "远程控制 · 屏幕分享 · 虚拟副屏，点开直接用",
      "app_curvora-bookmarks_name": "Curvora 书签", "app_curvora-bookmarks_tag": "新标签页书签桌面 + 多端同步的浏览器插件",
      "app_smart-web-reader_name": "智能网页朗读助手", "app_smart-web-reader_tag": "双击段落就能朗读的网页朗读插件",
      "uAria": "登录 / 账号",
      "uTitle": "登录 yukkof 账号",
      "uSub": "一个账号通用全部网页版。在这里登录后，点下面三个软件直接进，不用再登。",
      "uTabPwd": "密码登录",
      "uTabCode": "验证码登录",
      "uEmail": "邮箱",
      "uPwd": "密码",
      "uCode": "6 位验证码",
      "uSend": "发送验证码",
      "uSending": "发送中…",
      "uResend": "{n} 秒后可重发",
      "uLogin": "登录",
      "uLogging": "登录中…",
      "uLoginCode": "登录 / 自动注册",
      "uNewHint": "还没有账号？用验证码登录会自动创建。",
      "uForgot": "忘记密码",
      "uCenter": "账号中心",
      "uLogout": "退出登录",
      "uWebTitle": "网页版免登录直达",
      "uOpening": "正在免登录打开…",
      "uErrNet": "连不上服务器，检查网络后重试",
      "uErrBad": "邮箱或密码不对",
      "uErrMany": "试太多次了，等一会儿再试",
      "uErrCode": "验证码不对或已过期",
      "uEmailBad": "邮箱格式不对",
      "uCodeLen": "验证码是 6 位数字",
      "uFill": "请填邮箱和密码",
      "uSent": "验证码已发到 {email}，10 分钟内有效",
      "uSigned": "已登录"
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
      "app_arcuva-web_name": "Arcuva Web", "app_arcuva-web_short": "Arcuva", "app_arcuva-web_tag": "Remote control, screen sharing and a virtual extra display",
      "app_curvora-bookmarks_name": "Curvora Bookmarks", "app_curvora-bookmarks_tag": "A new-tab bookmark desk with sync, as a Chrome / Edge extension",
      "app_smart-web-reader_name": "Smart Web Reader", "app_smart-web-reader_tag": "Read any web page aloud — double-click a paragraph to start",
      "uAria": "Sign in / Account",
      "uTitle": "Sign in to yukkof",
      "uSub": "One account works across every web app. Sign in here, then open any of the three below without signing in again.",
      "uTabPwd": "Password",
      "uTabCode": "Email code",
      "uEmail": "Email",
      "uPwd": "Password",
      "uCode": "6-digit code",
      "uSend": "Send code",
      "uSending": "Sending…",
      "uResend": "Resend in {n}s",
      "uLogin": "Sign in",
      "uLogging": "Signing in…",
      "uLoginCode": "Sign in / Sign up",
      "uNewHint": "No account yet? Signing in with a code creates one automatically.",
      "uForgot": "Forgot password",
      "uCenter": "Account center",
      "uLogout": "Sign out",
      "uWebTitle": "Web apps — no second sign-in",
      "uOpening": "Opening with your account…",
      "uErrNet": "Can't reach the server. Check your connection and try again.",
      "uErrBad": "Wrong email or password",
      "uErrMany": "Too many attempts. Try again a bit later.",
      "uErrCode": "The code is wrong or has expired",
      "uEmailBad": "That email doesn't look right",
      "uCodeLen": "The code is 6 digits",
      "uFill": "Enter your email and password",
      "uSent": "Code sent to {email}. It is valid for 10 minutes.",
      "uSigned": "Signed in"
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
      "app_arcuva-web_name": "Arcuva Web", "app_arcuva-web_short": "Arcuva", "app_arcuva-web_tag": "リモート操作・画面共有・仮想サブディスプレイ",
      "app_curvora-bookmarks_name": "Curvora ブックマーク", "app_curvora-bookmarks_tag": "新しいタブがブックマークデスクになる拡張機能（同期対応）",
      "app_smart-web-reader_name": "スマート Web リーダー", "app_smart-web-reader_tag": "段落をダブルクリックするだけで読み上げる拡張機能",
      "uAria": "ログイン / アカウント",
      "uTitle": "yukkof アカウントでログイン",
      "uSub": "1 つのアカウントで全てのウェブ版を使えます。ここでログインすれば、下の 3 つはそのまま開けます。",
      "uTabPwd": "パスワード",
      "uTabCode": "認証コード",
      "uEmail": "メールアドレス",
      "uPwd": "パスワード",
      "uCode": "6 桁のコード",
      "uSend": "コードを送信",
      "uSending": "送信中…",
      "uResend": "あと {n} 秒で再送信",
      "uLogin": "ログイン",
      "uLogging": "ログイン中…",
      "uLoginCode": "ログイン / 新規登録",
      "uNewHint": "アカウントがなくても、コードでログインすると自動で作成されます。",
      "uForgot": "パスワードを忘れた",
      "uCenter": "アカウントセンター",
      "uLogout": "ログアウト",
      "uWebTitle": "ウェブ版へはログイン不要",
      "uOpening": "ログイン済みのまま開いています…",
      "uErrNet": "サーバーに接続できません。通信を確認して再試行してください",
      "uErrBad": "メールアドレスかパスワードが違います",
      "uErrMany": "試行回数が多すぎます。しばらくしてからお試しください",
      "uErrCode": "コードが違うか期限切れです",
      "uEmailBad": "メールアドレスの形式が正しくありません",
      "uCodeLen": "コードは 6 桁の数字です",
      "uFill": "メールアドレスとパスワードを入力してください",
      "uSent": "{email} にコードを送信しました（10 分間有効）",
      "uSigned": "ログイン済み"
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
      "app_arcuva-web_name": "Arcuva Web", "app_arcuva-web_short": "Arcuva", "app_arcuva-web_tag": "원격 제어·화면 공유·가상 보조 화면",
      "app_curvora-bookmarks_name": "Curvora 북마크", "app_curvora-bookmarks_tag": "새 탭이 북마크 데스크가 되는 동기화 지원 확장 프로그램",
      "app_smart-web-reader_name": "스마트 웹 리더", "app_smart-web-reader_tag": "문단을 더블클릭하면 바로 읽어 주는 확장 프로그램",
      "uAria": "로그인 / 계정",
      "uTitle": "yukkof 계정으로 로그인",
      "uSub": "계정 하나로 모든 웹 버전을 씁니다. 여기서 로그인하면 아래 세 개는 다시 로그인 없이 바로 열립니다.",
      "uTabPwd": "비밀번호",
      "uTabCode": "인증 코드",
      "uEmail": "이메일",
      "uPwd": "비밀번호",
      "uCode": "6자리 코드",
      "uSend": "코드 보내기",
      "uSending": "보내는 중…",
      "uResend": "{n}초 후 재전송",
      "uLogin": "로그인",
      "uLogging": "로그인 중…",
      "uLoginCode": "로그인 / 자동 가입",
      "uNewHint": "계정이 없나요? 코드로 로그인하면 자동으로 만들어집니다.",
      "uForgot": "비밀번호 찾기",
      "uCenter": "계정 센터",
      "uLogout": "로그아웃",
      "uWebTitle": "웹 버전 바로 열기 (재로그인 없음)",
      "uOpening": "로그인 상태로 여는 중…",
      "uErrNet": "서버에 연결할 수 없습니다. 네트워크를 확인 후 다시 시도하세요",
      "uErrBad": "이메일 또는 비밀번호가 맞지 않습니다",
      "uErrMany": "시도가 너무 많습니다. 잠시 후 다시 시도하세요",
      "uErrCode": "코드가 틀렸거나 만료되었습니다",
      "uEmailBad": "이메일 형식이 올바르지 않습니다",
      "uCodeLen": "코드는 6자리 숫자입니다",
      "uFill": "이메일과 비밀번호를 입력하세요",
      "uSent": "{email}로 코드를 보냈습니다. 10분간 유효합니다",
      "uSigned": "로그인됨"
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
      "app_arcuva-web_name": "Arcuva Web", "app_arcuva-web_short": "Arcuva", "app_arcuva-web_tag": "Control remoto, compartir pantalla y monitor virtual extra",
      "app_curvora-bookmarks_name": "Curvora Marcadores", "app_curvora-bookmarks_tag": "Escritorio de marcadores en la nueva pestaña, con sincronización",
      "app_smart-web-reader_name": "Lector Web Inteligente", "app_smart-web-reader_tag": "Lee cualquier página en voz alta: doble clic en un párrafo",
      "uAria": "Iniciar sesión / Cuenta",
      "uTitle": "Inicia sesión en yukkof",
      "uSub": "Una sola cuenta vale para todas las versiones web. Entra aquí y abre las tres de abajo sin volver a iniciar sesión.",
      "uTabPwd": "Contraseña",
      "uTabCode": "Código por correo",
      "uEmail": "Correo",
      "uPwd": "Contraseña",
      "uCode": "Código de 6 dígitos",
      "uSend": "Enviar código",
      "uSending": "Enviando…",
      "uResend": "Reenviar en {n} s",
      "uLogin": "Entrar",
      "uLogging": "Entrando…",
      "uLoginCode": "Entrar / Registrarse",
      "uNewHint": "¿Aún no tienes cuenta? Al entrar con código se crea sola.",
      "uForgot": "Olvidé mi contraseña",
      "uCenter": "Centro de cuenta",
      "uLogout": "Cerrar sesión",
      "uWebTitle": "Versiones web sin volver a entrar",
      "uOpening": "Abriendo con tu sesión…",
      "uErrNet": "No se puede conectar al servidor. Revisa la red e inténtalo de nuevo",
      "uErrBad": "Correo o contraseña incorrectos",
      "uErrMany": "Demasiados intentos. Espera un poco y vuelve a probar",
      "uErrCode": "El código es incorrecto o ha caducado",
      "uEmailBad": "El correo no tiene un formato válido",
      "uCodeLen": "El código son 6 dígitos",
      "uFill": "Escribe tu correo y contraseña",
      "uSent": "Código enviado a {email}. Vale 10 minutos.",
      "uSigned": "Sesión iniciada"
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
      "app_arcuva-web_name": "Arcuva Web", "app_arcuva-web_short": "Arcuva", "app_arcuva-web_tag": "Prise en main à distance, partage d'écran et écran virtuel",
      "app_curvora-bookmarks_name": "Curvora Marque-pages", "app_curvora-bookmarks_tag": "Un bureau de favoris dans le nouvel onglet, avec synchronisation",
      "app_smart-web-reader_name": "Lecteur Web Intelligent", "app_smart-web-reader_tag": "Lisez n'importe quelle page à voix haute : double-cliquez un paragraphe",
      "uAria": "Connexion / Compte",
      "uTitle": "Connexion au compte yukkof",
      "uSub": "Un seul compte pour toutes les versions web. Connectez-vous ici, puis ouvrez les trois ci-dessous sans vous reconnecter.",
      "uTabPwd": "Mot de passe",
      "uTabCode": "Code par e-mail",
      "uEmail": "E-mail",
      "uPwd": "Mot de passe",
      "uCode": "Code à 6 chiffres",
      "uSend": "Envoyer le code",
      "uSending": "Envoi…",
      "uResend": "Renvoyer dans {n} s",
      "uLogin": "Se connecter",
      "uLogging": "Connexion…",
      "uLoginCode": "Connexion / Inscription",
      "uNewHint": "Pas encore de compte ? La connexion par code en crée un automatiquement.",
      "uForgot": "Mot de passe oublié",
      "uCenter": "Espace compte",
      "uLogout": "Se déconnecter",
      "uWebTitle": "Versions web sans reconnexion",
      "uOpening": "Ouverture avec votre session…",
      "uErrNet": "Serveur injoignable. Vérifiez votre réseau et réessayez",
      "uErrBad": "E-mail ou mot de passe incorrect",
      "uErrMany": "Trop de tentatives. Réessayez un peu plus tard",
      "uErrCode": "Code incorrect ou expiré",
      "uEmailBad": "Format d'e-mail invalide",
      "uCodeLen": "Le code comporte 6 chiffres",
      "uFill": "Saisissez votre e-mail et votre mot de passe",
      "uSent": "Code envoyé à {email}. Valable 10 minutes.",
      "uSigned": "Connecté"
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
      "app_arcuva-web_name": "Arcuva Web", "app_arcuva-web_short": "Arcuva", "app_arcuva-web_tag": "Fernsteuerung, Bildschirmfreigabe und virtueller Zusatzbildschirm",
      "app_curvora-bookmarks_name": "Curvora Lesezeichen", "app_curvora-bookmarks_tag": "Lesezeichen-Schreibtisch im neuen Tab, mit Synchronisierung",
      "app_smart-web-reader_name": "Intelligenter Web-Vorleser", "app_smart-web-reader_tag": "Jede Webseite vorlesen – Doppelklick auf einen Absatz genügt",
      "uAria": "Anmelden / Konto",
      "uTitle": "Bei yukkof anmelden",
      "uSub": "Ein Konto gilt für alle Web-Versionen. Hier anmelden, dann lassen sich die drei unten ohne weitere Anmeldung öffnen.",
      "uTabPwd": "Passwort",
      "uTabCode": "E-Mail-Code",
      "uEmail": "E-Mail",
      "uPwd": "Passwort",
      "uCode": "6-stelliger Code",
      "uSend": "Code senden",
      "uSending": "Wird gesendet…",
      "uResend": "Erneut senden in {n} s",
      "uLogin": "Anmelden",
      "uLogging": "Anmeldung…",
      "uLoginCode": "Anmelden / Registrieren",
      "uNewHint": "Noch kein Konto? Mit dem Code-Login wird automatisch eines angelegt.",
      "uForgot": "Passwort vergessen",
      "uCenter": "Kontocenter",
      "uLogout": "Abmelden",
      "uWebTitle": "Web-Versionen ohne erneute Anmeldung",
      "uOpening": "Wird mit deiner Anmeldung geöffnet…",
      "uErrNet": "Server nicht erreichbar. Verbindung prüfen und erneut versuchen",
      "uErrBad": "E-Mail oder Passwort falsch",
      "uErrMany": "Zu viele Versuche. Bitte später noch mal",
      "uErrCode": "Code falsch oder abgelaufen",
      "uEmailBad": "Ungültiges E-Mail-Format",
      "uCodeLen": "Der Code hat 6 Ziffern",
      "uFill": "E-Mail und Passwort eingeben",
      "uSent": "Code an {email} gesendet. 10 Minuten gültig.",
      "uSigned": "Angemeldet"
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
      "app_arcuva-web_name": "Arcuva Web", "app_arcuva-web_short": "Arcuva", "app_arcuva-web_tag": "Controle remoto, compartilhamento de tela e monitor virtual extra",
      "app_curvora-bookmarks_name": "Curvora Favoritos", "app_curvora-bookmarks_tag": "Mesa de favoritos na nova aba, com sincronização",
      "app_smart-web-reader_name": "Leitor Web Inteligente", "app_smart-web-reader_tag": "Leia qualquer página em voz alta: clique duplo num parágrafo",
      "uAria": "Entrar / Conta",
      "uTitle": "Entrar na conta yukkof",
      "uSub": "Uma conta vale para todas as versões web. Entre aqui e abra as três abaixo sem precisar entrar de novo.",
      "uTabPwd": "Senha",
      "uTabCode": "Código por e-mail",
      "uEmail": "E-mail",
      "uPwd": "Senha",
      "uCode": "Código de 6 dígitos",
      "uSend": "Enviar código",
      "uSending": "Enviando…",
      "uResend": "Reenviar em {n} s",
      "uLogin": "Entrar",
      "uLogging": "Entrando…",
      "uLoginCode": "Entrar / Cadastrar",
      "uNewHint": "Ainda não tem conta? Entrar com código cria uma automaticamente.",
      "uForgot": "Esqueci a senha",
      "uCenter": "Central da conta",
      "uLogout": "Sair",
      "uWebTitle": "Versões web sem novo login",
      "uOpening": "Abrindo com sua sessão…",
      "uErrNet": "Não foi possível falar com o servidor. Verifique a rede e tente de novo",
      "uErrBad": "E-mail ou senha incorretos",
      "uErrMany": "Tentativas demais. Tente de novo daqui a pouco",
      "uErrCode": "Código incorreto ou expirado",
      "uEmailBad": "Formato de e-mail inválido",
      "uCodeLen": "O código tem 6 dígitos",
      "uFill": "Preencha e-mail e senha",
      "uSent": "Código enviado para {email}. Vale por 10 minutos.",
      "uSigned": "Conectado"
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
      "app_arcuva-web_name": "Arcuva Web", "app_arcuva-web_short": "Arcuva", "app_arcuva-web_tag": "Удалённое управление, передача экрана и виртуальный монитор",
      "app_curvora-bookmarks_name": "Curvora Закладки", "app_curvora-bookmarks_tag": "Стол закладок на новой вкладке с синхронизацией",
      "app_smart-web-reader_name": "Умный веб-чтец", "app_smart-web-reader_tag": "Читает любую страницу вслух — двойной клик по абзацу",
      "uAria": "Вход / Аккаунт",
      "uTitle": "Вход в аккаунт yukkof",
      "uSub": "Один аккаунт для всех веб-версий. Войдите здесь — и три приложения ниже откроются без повторного входа.",
      "uTabPwd": "Пароль",
      "uTabCode": "Код на почту",
      "uEmail": "Почта",
      "uPwd": "Пароль",
      "uCode": "Код из 6 цифр",
      "uSend": "Отправить код",
      "uSending": "Отправка…",
      "uResend": "Повторить через {n} с",
      "uLogin": "Войти",
      "uLogging": "Вход…",
      "uLoginCode": "Войти / Регистрация",
      "uNewHint": "Нет аккаунта? При входе по коду он создастся автоматически.",
      "uForgot": "Забыли пароль",
      "uCenter": "Центр аккаунта",
      "uLogout": "Выйти",
      "uWebTitle": "Веб-версии без повторного входа",
      "uOpening": "Открываем с вашим входом…",
      "uErrNet": "Сервер недоступен. Проверьте сеть и попробуйте снова",
      "uErrBad": "Неверная почта или пароль",
      "uErrMany": "Слишком много попыток. Попробуйте позже",
      "uErrCode": "Код неверный или истёк",
      "uEmailBad": "Неверный формат почты",
      "uCodeLen": "Код состоит из 6 цифр",
      "uFill": "Введите почту и пароль",
      "uSent": "Код отправлен на {email}. Действует 10 минут.",
      "uSigned": "Вы вошли"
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
      "app_arcuva-web_name": "Arcuva Web", "app_arcuva-web_short": "Arcuva", "app_arcuva-web_tag": "تحكم عن بُعد ومشاركة شاشة وشاشة افتراضية إضافية",
      "app_curvora-bookmarks_name": "Curvora الإشارات المرجعية", "app_curvora-bookmarks_tag": "مكتب إشارات مرجعية في التبويب الجديد مع المزامنة",
      "app_smart-web-reader_name": "قارئ الويب الذكي", "app_smart-web-reader_tag": "اقرأ أي صفحة بصوت عالٍ — انقر نقرًا مزدوجًا على فقرة",
      "uAria": "تسجيل الدخول / الحساب",
      "uTitle": "تسجيل الدخول إلى حساب yukkof",
      "uSub": "حساب واحد يكفي لكل إصدارات الويب. سجّل الدخول هنا ثم افتح الثلاثة أدناه دون تسجيل دخول آخر.",
      "uTabPwd": "كلمة المرور",
      "uTabCode": "رمز بالبريد",
      "uEmail": "البريد الإلكتروني",
      "uPwd": "كلمة المرور",
      "uCode": "رمز من 6 أرقام",
      "uSend": "إرسال الرمز",
      "uSending": "جارٍ الإرسال…",
      "uResend": "إعادة الإرسال بعد {n} ث",
      "uLogin": "تسجيل الدخول",
      "uLogging": "جارٍ الدخول…",
      "uLoginCode": "دخول / تسجيل تلقائي",
      "uNewHint": "ليس لديك حساب؟ الدخول بالرمز ينشئ حسابًا تلقائيًا.",
      "uForgot": "نسيت كلمة المرور",
      "uCenter": "مركز الحساب",
      "uLogout": "تسجيل الخروج",
      "uWebTitle": "إصدارات الويب دون إعادة دخول",
      "uOpening": "جارٍ الفتح بحسابك…",
      "uErrNet": "تعذّر الاتصال بالخادم. تحقق من الشبكة وحاول مجددًا",
      "uErrBad": "البريد أو كلمة المرور غير صحيحة",
      "uErrMany": "محاولات كثيرة جدًا. حاول بعد قليل",
      "uErrCode": "الرمز غير صحيح أو منتهي الصلاحية",
      "uEmailBad": "صيغة البريد غير صحيحة",
      "uCodeLen": "الرمز يتكوّن من 6 أرقام",
      "uFill": "أدخل البريد وكلمة المرور",
      "uSent": "أُرسل الرمز إلى {email}، صالح 10 دقائق.",
      "uSigned": "تم تسجيل الدخول"
    }
  };

  /* 1225 新闻多领域 + 右栏快讯：覆盖/补充文案（不改上面每个语种的大字典） */
  var EXTRA_I18N = {
    zh: { newsTitle: "今日新鲜事", navNews: "新闻", footerNews: "新闻", "dBack": "返回新闻", sideNews: "更多快讯", srcAll: "全部来源",
      topicTech: "科技", topicBiz: "财经", topicSci: "科学", topicAuto: "汽车", topicGame: "游戏", topicHealth: "健康", topicSport: "体育", topicCulture: "文化", topicSociety: "社会" },
    en: { newsTitle: "Latest news", navNews: "News", footerNews: "News", "dBack": "Back to news", sideNews: "More stories", srcAll: "All sources",
      topicTech: "Tech", topicBiz: "Business", topicSci: "Science", topicAuto: "Auto", topicGame: "Gaming", topicHealth: "Health", topicSport: "Sports", topicCulture: "Culture", topicSociety: "Society" },
    ja: { newsTitle: "最新ニュース", navNews: "ニュース", footerNews: "ニュース", sideNews: "もっと読む", srcAll: "すべての配信元",
      topicTech: "テック", topicBiz: "経済", topicSci: "科学", topicAuto: "自動車", topicGame: "ゲーム", topicHealth: "健康", topicSport: "スポーツ", topicCulture: "カルチャー", topicSociety: "社会" },
    ko: { newsTitle: "오늘의 뉴스", navNews: "뉴스", footerNews: "뉴스", sideNews: "더 많은 소식", srcAll: "전체 출처",
      topicTech: "기술", topicBiz: "경제", topicSci: "과학", topicAuto: "자동차", topicGame: "게임", topicHealth: "건강", topicSport: "스포츠", topicCulture: "문화", topicSociety: "사회" },
    es: { newsTitle: "Últimas noticias", navNews: "Noticias", footerNews: "Noticias", sideNews: "Más noticias", srcAll: "Todas las fuentes",
      topicTech: "Tecnología", topicBiz: "Economía", topicSci: "Ciencia", topicAuto: "Motor", topicGame: "Videojuegos", topicHealth: "Salud", topicSport: "Deportes", topicCulture: "Cultura", topicSociety: "Sociedad" },
    fr: { newsTitle: "À la une", navNews: "Actus", footerNews: "Actus", sideNews: "Plus d'actus", srcAll: "Toutes les sources",
      topicTech: "Tech", topicBiz: "Économie", topicSci: "Science", topicAuto: "Auto", topicGame: "Jeux", topicHealth: "Santé", topicSport: "Sport", topicCulture: "Culture", topicSociety: "Société" },
    de: { newsTitle: "Aktuelle News", navNews: "News", footerNews: "News", sideNews: "Mehr Meldungen", srcAll: "Alle Quellen",
      topicTech: "Tech", topicBiz: "Wirtschaft", topicSci: "Wissenschaft", topicAuto: "Auto", topicGame: "Gaming", topicHealth: "Gesundheit", topicSport: "Sport", topicCulture: "Kultur", topicSociety: "Gesellschaft" },
    pt: { newsTitle: "Últimas notícias", navNews: "Notícias", footerNews: "Notícias", sideNews: "Mais notícias", srcAll: "Todas as fontes",
      topicTech: "Tecnologia", topicBiz: "Economia", topicSci: "Ciência", topicAuto: "Carros", topicGame: "Games", topicHealth: "Saúde", topicSport: "Esportes", topicCulture: "Cultura", topicSociety: "Sociedade" },
    ru: { newsTitle: "Свежие новости", navNews: "Новости", footerNews: "Новости", sideNews: "Ещё новости", srcAll: "Все источники",
      topicTech: "Технологии", topicBiz: "Экономика", topicSci: "Наука", topicAuto: "Авто", topicGame: "Игры", topicHealth: "Здоровье", topicSport: "Спорт", topicCulture: "Культура", topicSociety: "Общество" },
    ar: { newsTitle: "أحدث الأخبار", navNews: "الأخبار", footerNews: "الأخبار", sideNews: "المزيد من الأخبار", srcAll: "كل المصادر",
      topicTech: "تقنية", topicBiz: "اقتصاد", topicSci: "علوم", topicAuto: "سيارات", topicGame: "ألعاب", topicHealth: "صحة", topicSport: "رياضة", topicCulture: "ثقافة", topicSociety: "مجتمع" }
  };
  Object.keys(EXTRA_I18N).forEach(function (c) {
    if (!I18N[c]) return;
    Object.keys(EXTRA_I18N[c]).forEach(function (k) { I18N[c][k] = EXTRA_I18N[c][k]; });
  });

  /* 中文分简体 / 繁体（2026-12-25 用户要求）：简体沿用 zh 字典；繁体由 zh 转出（OpenCC s2twp） */
  I18N["zh-hans"] = I18N.zh;
  I18N["zh-hant"] = {
        "navNews": "新聞",
        "navApps": "我的軟體",
        "navOne": "一件清單",
        "navPricing": "定價",
        "contact": "聯絡",
        "terms": "服務條款",
        "privacy": "隱私政策",
        "sources": "新聞來源",
        "newsTitle": "今日新鮮事",
        "latest": "最新報道",
        "all": "全部",
        "more": "展開更多",
        "empty": "這個版本暫時沒抓到新聞，稍後再來看看。",
        "note": "新聞的標題、作者、摘要、配圖均來自各媒體公開的 RSS，或文章頁公開的分享圖（og:image），版權歸原作者及來源媒體所有。配圖直接引用原始圖片地址，本站不下載、不轉存；沒有配圖的條目不收錄。若來源方希望下架某條，請聯絡 {email}，會馬上處理。",
        "sourcesLink": "檢視全部 {m} 家來源與版權說明 →",
        "sideTitle": "我的軟體",
        "dBack": "返回新聞",
        "dRead": "閱讀原文",
        "dRelated": "同來源的更多報道",
        "dRelatedLang": "同一語種的更多報道",
        "dVideo": "影片",
        "dPlay": "播放影片",
        "dLegal": "標題、摘要、配圖與影片來自原媒體公開的 RSS 與官方嵌入，版權歸原作者及原媒體所有；本站只做摘要導讀，全文請看原文。若來源方要求下架，請聯絡 {email}。",
        "dMiss": "沒找到這條新聞",
        "dMissDesc": "這條可能已經過期（本站只保留最近 14 天的新聞），或者連結有誤。",
        "search": "搜尋",
        "searchPh": "搜尋新聞、軟體、頁面…",
        "searchAll": "全部",
        "searchApps": "軟體",
        "searchNews": "新聞",
        "searchPages": "頁面",
        "searchEmpty": "沒找到相關結果，換個關鍵詞試試。",
        "searchHint": "↑↓ 選擇 · Enter 開啟 · Esc 關閉",
        "searchCount": "{n} 條結果",
        "searchWeb": "網頁版",
        "searchApp": "App",
        "webTitle": "網頁版 · 直接登入",
        "navWeb": "網頁登入",
        "webNote": "不用安裝，點開就在瀏覽器裡登入使用。",
        "sideNote": "App 一次性買斷，沒有訂閱、不用註冊帳號、不聯網上傳，點開看詳情。",
        "footerNote": "本站所有軟體均為個人作品",
        "app_duskflow_name": "Duskflow",
        "app_duskflow_tag": "本地音樂播放器，專輯封面擺成一面可以轉動的牆",
        "app_skytela_name": "Skytela Player",
        "app_skytela_tag": "躺著看的空間私人影院，全格式解碼",
        "app_photo3dx_name": "Photo3DX",
        "app_photo3dx_tag": "空間看圖，全景照片把你整個人包住",
        "app_isomira_name": "IsomiraCAD",
        "app_isomira_tag": "把三維 CAD 模型從螢幕裡拿出來，擺在真實空間",
        "app_curvora_name": "Curvora Browser",
        "app_curvora_tag": "標籤頁沿著弧線展開的 visionOS 瀏覽器",
        "app_arcuva_name": "Arcuva Remote desktop",
        "app_arcuva_tag": "把 Windows 放進一塊可以彎曲的帶魚屏",
        "app_onetodo-web_name": "一件清單",
        "app_onetodo-web_short": "一件清單",
        "app_onetodo-web_tag": "線上待辦清單：任務、日曆、記帳三合一",
        "app_curvora-web_name": "Curvora 網頁版",
        "app_curvora-web_short": "Curvora",
        "app_curvora-web_tag": "書籤 · 收藏 · 多端同步，點開直接用",
        "app_arcuva-web_name": "Arcuva 網頁版",
        "app_arcuva-web_short": "Arcuva",
        "app_arcuva-web_tag": "遠端控制 · 螢幕分享 · 虛擬副屏，點開直接用",
        "app_curvora-bookmarks_name": "Curvora 書籤",
        "app_curvora-bookmarks_tag": "新分頁書籤桌面 + 多端同步的瀏覽器擴充功能",
        "app_smart-web-reader_name": "智慧網頁朗讀助手",
        "app_smart-web-reader_tag": "雙擊段落就能朗讀的網頁朗讀擴充功能",
        "uAria": "登入 / 帳號",
        "uTitle": "登入 yukkof 帳號",
        "uSub": "一個帳號通用全部網頁版。在這裡登入後，點下面三個軟體直接進，不用再登。",
        "uTabPwd": "密碼登入",
        "uTabCode": "驗證碼登入",
        "uEmail": "郵箱",
        "uPwd": "密碼",
        "uCode": "6 位驗證碼",
        "uSend": "傳送驗證碼",
        "uSending": "傳送中…",
        "uResend": "{n} 秒後可重發",
        "uLogin": "登入",
        "uLogging": "登入中…",
        "uLoginCode": "登入 / 自動註冊",
        "uNewHint": "還沒有帳號？用驗證碼登入會自動建立。",
        "uForgot": "忘記密碼",
        "uCenter": "帳號中心",
        "uLogout": "退出登入",
        "uWebTitle": "網頁版免登入直達",
        "uOpening": "正在免登入開啟…",
        "uErrNet": "連不上伺服器，檢查網路後重試",
        "uErrBad": "郵箱或密碼不對",
        "uErrMany": "試太多次了，等一會兒再試",
        "uErrCode": "驗證碼不對或已過期",
        "uEmailBad": "郵箱格式不對",
        "uCodeLen": "驗證碼是 6 位數字",
        "uFill": "請填郵箱和密碼",
        "uSent": "驗證碼已發到 {email}，10 分鐘內有效",
        "uSigned": "已登入",
        "footerNews": "新聞",
        "sideNews": "更多快訊",
        "srcAll": "全部來源",
        "topicTech": "科技",
        "topicBiz": "財經",
        "topicSci": "科學",
        "topicAuto": "汽車",
        "topicGame": "遊戲",
        "topicHealth": "健康",
        "topicSport": "體育",
        "topicCulture": "文化",
        "topicSociety": "社會"
  };
  /* MORE-SRC-1226：新增领域（旅游/美食/时尚/猎奇/生活/文学/历史/艺术/设计/音乐/自然/萌宠）10 语种文案 + 已选计数 */
  var TOPICS_I18N = {
    zh: {
      topicTravel: "旅游", topicFood: "美食", topicFashion: "时尚", topicCurious: "猎奇", topicLife: "生活",
      topicBooks: "文学", topicHistory: "历史", topicArt: "艺术", topicDesign: "设计", topicMusic: "音乐",
      topicNature: "自然", topicPets: "萌宠", topicsPicked: "已选 {n}/{m}", invert: "反选", pick: "自选", pickTitle: "自选领域", selectAll: "全选", ok: "确定", cancel: "取消"
    },
    "zh-hant": {
      topicTravel: "旅遊", topicFood: "美食", topicFashion: "時尚", topicCurious: "獵奇", topicLife: "生活",
      topicBooks: "文學", topicHistory: "歷史", topicArt: "藝術", topicDesign: "設計", topicMusic: "音樂",
      topicNature: "自然", topicPets: "萌寵", topicsPicked: "已選 {n}/{m}", invert: "反選", pick: "自選", pickTitle: "自選領域", selectAll: "全選", ok: "確定", cancel: "取消"
    },
    en: {
      topicTravel: "Travel", topicFood: "Food", topicFashion: "Fashion", topicCurious: "Curious", topicLife: "Life",
      topicBooks: "Books", topicHistory: "History", topicArt: "Art", topicDesign: "Design", topicMusic: "Music",
      topicNature: "Nature", topicPets: "Pets", topicsPicked: "{n} of {m} selected", invert: "Invert", pick: "Custom", pickTitle: "Choose topics", selectAll: "Select all", ok: "Apply", cancel: "Cancel"
    },
    ja: {
      topicTravel: "旅行", topicFood: "グルメ", topicFashion: "ファッション", topicCurious: "珍奇", topicLife: "ライフ",
      topicBooks: "読書", topicHistory: "歴史", topicArt: "アート", topicDesign: "デザイン", topicMusic: "音楽",
      topicNature: "自然", topicPets: "ペット", topicsPicked: "{m}件中{n}件を選択", invert: "反選択", pick: "カスタム", pickTitle: "分野を選ぶ", selectAll: "すべて選択", ok: "決定", cancel: "キャンセル"
    },
    ko: {
      topicTravel: "여행", topicFood: "미식", topicFashion: "패션", topicCurious: "별난 세상", topicLife: "생활",
      topicBooks: "문학", topicHistory: "역사", topicArt: "예술", topicDesign: "디자인", topicMusic: "음악",
      topicNature: "자연", topicPets: "반려동물", topicsPicked: "{m}개 중 {n}개 선택", invert: "반전", pick: "맞춤", pickTitle: "분야 선택", selectAll: "전체 선택", ok: "확인", cancel: "취소"
    },
    es: {
      topicTravel: "Viajes", topicFood: "Gastronomía", topicFashion: "Moda", topicCurious: "Curiosidades", topicLife: "Vida",
      topicBooks: "Libros", topicHistory: "Historia", topicArt: "Arte", topicDesign: "Diseño", topicMusic: "Música",
      topicNature: "Naturaleza", topicPets: "Mascotas", topicsPicked: "{n} de {m} seleccionados", invert: "Invertir", pick: "A medida", pickTitle: "Elige temas", selectAll: "Seleccionar todo", ok: "Aplicar", cancel: "Cancelar"
    },
    fr: {
      topicTravel: "Voyage", topicFood: "Cuisine", topicFashion: "Mode", topicCurious: "Insolite", topicLife: "Quotidien",
      topicBooks: "Livres", topicHistory: "Histoire", topicArt: "Art", topicDesign: "Design", topicMusic: "Musique",
      topicNature: "Nature", topicPets: "Animaux", topicsPicked: "{n} sur {m} sélectionnés", invert: "Inverser", pick: "Sur mesure", pickTitle: "Choisir des thèmes", selectAll: "Tout sélectionner", ok: "Valider", cancel: "Annuler"
    },
    de: {
      topicTravel: "Reisen", topicFood: "Kulinarik", topicFashion: "Mode", topicCurious: "Kurioses", topicLife: "Leben",
      topicBooks: "Bücher", topicHistory: "Geschichte", topicArt: "Kunst", topicDesign: "Design", topicMusic: "Musik",
      topicNature: "Natur", topicPets: "Haustiere", topicsPicked: "{n} von {m} ausgewählt", invert: "Umkehren", pick: "Eigene", pickTitle: "Themen wählen", selectAll: "Alle auswählen", ok: "Übernehmen", cancel: "Abbrechen"
    },
    pt: {
      topicTravel: "Viagens", topicFood: "Gastronomia", topicFashion: "Moda", topicCurious: "Curiosidades", topicLife: "Vida",
      topicBooks: "Livros", topicHistory: "História", topicArt: "Arte", topicDesign: "Design", topicMusic: "Música",
      topicNature: "Natureza", topicPets: "Pets", topicsPicked: "{n} de {m} selecionados", invert: "Inverter", pick: "Escolha", pickTitle: "Escolher temas", selectAll: "Selecionar tudo", ok: "Aplicar", cancel: "Cancelar"
    },
    ru: {
      topicTravel: "Путешествия", topicFood: "Еда", topicFashion: "Мода", topicCurious: "Курьёзы", topicLife: "Жизнь",
      topicBooks: "Книги", topicHistory: "История", topicArt: "Искусство", topicDesign: "Дизайн", topicMusic: "Музыка",
      topicNature: "Природа", topicPets: "Питомцы", topicsPicked: "Выбрано {n} из {m}", invert: "Инверсия", pick: "Выбор", pickTitle: "Выберите темы", selectAll: "Выбрать все", ok: "Готово", cancel: "Отмена"
    },
    ar: {
      topicTravel: "سفر", topicFood: "طعام", topicFashion: "أزياء", topicCurious: "غرائب", topicLife: "حياة",
      topicBooks: "كتب", topicHistory: "تاريخ", topicArt: "فن", topicDesign: "تصميم", topicMusic: "موسيقى",
      topicNature: "طبيعة", topicPets: "حيوانات أليفة", topicsPicked: "تم اختيار {n} من {m}", invert: "عكس", pick: "مخصص", pickTitle: "اختر المجالات", selectAll: "تحديد الكل", ok: "تأكيد", cancel: "إلغاء"
    }
  };
  Object.keys(TOPICS_I18N).forEach(function (c) {
    if (!I18N[c]) return;
    Object.keys(TOPICS_I18N[c]).forEach(function (k) { I18N[c][k] = TOPICS_I18N[c][k]; });
  });
  /* TTS-1225：朗读按钮 / 播放器文案（各语种）；zh / zh-hans 已写在上面字典里 */
  var TTS_I18N = {
    "zh-hant": {
      ttsPlayAll: "朗讀新聞", ttsListen: "朗讀這條新聞", ttsPause: "暫停", ttsPlay: "繼續",
      ttsPrev: "上一條", ttsNext: "下一條", ttsStop: "停止朗讀", ttsReading: "朗讀中", ttsPaused: "已暫停",
      ttsDone: "已讀完", ttsReplay: "重聽", ttsMode: "播放", ttsModeAll: "自動下一條", ttsModeOne: "只播這一條", ttsVoice: "聲音", ttsRate: "語速", ttsVoiceAuto: "自動（優先線上）", ttsOnline: "線上", ttsLocal: "本機"
    },
    en: {
      ttsPlayAll: "Listen to news", ttsListen: "Listen to this story", ttsPause: "Pause", ttsPlay: "Resume",
      ttsPrev: "Previous", ttsNext: "Next", ttsStop: "Stop reading", ttsReading: "Reading", ttsPaused: "Paused",
      ttsDone: "Finished", ttsReplay: "Replay", ttsMode: "Play", ttsModeAll: "Auto next", ttsModeOne: "This one only", ttsVoice: "Voice", ttsRate: "Speed", ttsVoiceAuto: "Auto (online first)", ttsOnline: "Online", ttsLocal: "Local"
    },
    ja: {
      ttsPlayAll: "ニュースを読み上げ", ttsListen: "この記事を読み上げ", ttsPause: "一時停止", ttsPlay: "再開",
      ttsPrev: "前の記事", ttsNext: "次の記事", ttsStop: "停止", ttsReading: "読み上げ中", ttsPaused: "一時停止中",
      ttsDone: "読み終わりました", ttsReplay: "もう一度", ttsMode: "再生", ttsModeAll: "次の記事へ", ttsModeOne: "この記事だけ", ttsVoice: "声", ttsRate: "速さ", ttsVoiceAuto: "自動（システム既定）", ttsOnline: "オンライン", ttsLocal: "ローカル"
    },
    ko: {
      ttsPlayAll: "뉴스 듣기", ttsListen: "이 기사 듣기", ttsPause: "일시정지", ttsPlay: "계속",
      ttsPrev: "이전 기사", ttsNext: "다음 기사", ttsStop: "정지", ttsReading: "읽는 중", ttsPaused: "일시정지됨",
      ttsDone: "다 읽었습니다", ttsReplay: "다시 듣기", ttsMode: "재생", ttsModeAll: "자동 다음 기사", ttsModeOne: "이 기사만", ttsVoice: "목소리", ttsRate: "속도", ttsVoiceAuto: "자동(시스템 기본)", ttsOnline: "온라인", ttsLocal: "로컬"
    },
    es: {
      ttsPlayAll: "Escuchar noticias", ttsListen: "Escuchar esta noticia", ttsPause: "Pausar", ttsPlay: "Reanudar",
      ttsPrev: "Anterior", ttsNext: "Siguiente", ttsStop: "Detener", ttsReading: "Leyendo", ttsPaused: "En pausa",
      ttsDone: "Terminado", ttsReplay: "Repetir", ttsMode: "Reproducir", ttsModeAll: "Siguiente auto", ttsModeOne: "Solo esta", ttsVoice: "Voz", ttsRate: "Velocidad", ttsVoiceAuto: "Auto (voz del sistema)", ttsOnline: "En línea", ttsLocal: "Local"
    },
    fr: {
      ttsPlayAll: "Écouter les actus", ttsListen: "Écouter cet article", ttsPause: "Pause", ttsPlay: "Reprendre",
      ttsPrev: "Précédent", ttsNext: "Suivant", ttsStop: "Arrêter", ttsReading: "Lecture", ttsPaused: "En pause",
      ttsDone: "Terminé", ttsReplay: "Réécouter", ttsMode: "Lecture", ttsModeAll: "Suivante auto", ttsModeOne: "Celle-ci seulement", ttsVoice: "Voix", ttsRate: "Vitesse", ttsVoiceAuto: "Auto (voix du système)", ttsOnline: "En ligne", ttsLocal: "Local"
    },
    de: {
      ttsPlayAll: "News vorlesen", ttsListen: "Artikel vorlesen", ttsPause: "Pause", ttsPlay: "Weiter",
      ttsPrev: "Zurück", ttsNext: "Weiter", ttsStop: "Stopp", ttsReading: "Liest vor", ttsPaused: "Pausiert",
      ttsDone: "Fertig", ttsReplay: "Nochmal", ttsMode: "Wiedergabe", ttsModeAll: "Auto weiter", ttsModeOne: "Nur diese", ttsVoice: "Stimme", ttsRate: "Tempo", ttsVoiceAuto: "Auto (Systemstimme)", ttsOnline: "Online", ttsLocal: "Lokal"
    },
    pt: {
      ttsPlayAll: "Ouvir notícias", ttsListen: "Ouvir esta notícia", ttsPause: "Pausar", ttsPlay: "Continuar",
      ttsPrev: "Anterior", ttsNext: "Próxima", ttsStop: "Parar", ttsReading: "Lendo", ttsPaused: "Pausado",
      ttsDone: "Concluído", ttsReplay: "Ouvir de novo", ttsMode: "Reproduzir", ttsModeAll: "Próxima auto", ttsModeOne: "Só esta", ttsVoice: "Voz", ttsRate: "Velocidade", ttsVoiceAuto: "Auto (voz do sistema)", ttsOnline: "Online", ttsLocal: "Local"
    },
    ru: {
      ttsPlayAll: "Слушать новости", ttsListen: "Слушать эту новость", ttsPause: "Пауза", ttsPlay: "Продолжить",
      ttsPrev: "Предыдущая", ttsNext: "Следующая", ttsStop: "Остановить", ttsReading: "Чтение", ttsPaused: "Пауза",
      ttsDone: "Готово", ttsReplay: "Ещё раз", ttsMode: "Воспроизведение", ttsModeAll: "Авто: следующая", ttsModeOne: "Только эта", ttsVoice: "Голос", ttsRate: "Скорость", ttsVoiceAuto: "Авто (голос системы)", ttsOnline: "Онлайн", ttsLocal: "Локальный"
    },
    ar: {
      ttsPlayAll: "استمع إلى الأخبار", ttsListen: "استمع إلى هذا الخبر", ttsPause: "إيقاف مؤقت", ttsPlay: "متابعة",
      ttsPrev: "السابق", ttsNext: "التالي", ttsStop: "إيقاف", ttsReading: "جارٍ القراءة", ttsPaused: "متوقف مؤقتًا",
      ttsDone: "انتهى", ttsReplay: "إعادة", ttsMode: "التشغيل", ttsModeAll: "التالي تلقائيًا", ttsModeOne: "هذا فقط", ttsVoice: "الصوت", ttsRate: "السرعة", ttsVoiceAuto: "تلقائي (صوت النظام)", ttsOnline: "عبر الإنترنت", ttsLocal: "محلي"
    }
  };
  Object.keys(TTS_I18N).forEach(function (c) {
    if (!I18N[c]) return;
    Object.keys(TTS_I18N[c]).forEach(function (k) { I18N[c][k] = TTS_I18N[c][k]; });
  });

  /* TTS-EDGE-1226：所有语音都试过还不出声时的播放条提示（10 语种 + 繁中） */
  var TTS_FAIL_I18N = {
    zh: "朗读失败，点重试", "zh-hant": "朗讀失敗，點重試", en: "Couldn't play audio — tap to retry",
    ja: "読み上げできません・再試行", ko: "읽어주기 실패 · 다시 시도", es: "No se pudo reproducir · reintentar",
    fr: "Lecture impossible · réessayer", de: "Wiedergabe fehlgeschlagen · erneut", pt: "Não foi possível · tentar de novo",
    ru: "Не удалось озвучить · повтор", ar: "تعذّر التشغيل · إعادة المحاولة"
  };
  Object.keys(TTS_FAIL_I18N).forEach(function (c) {
    if (!I18N[c]) return;
    I18N[c].ttsFail = TTS_FAIL_I18N[c];
  });
  window.__I18N = I18N;
  /* APPS-OVERVIEW-1225（2026-12-25 晚）：「我的软件」总览页 apps.html 的 10 语种文案 */
  var APPS_PAGE_I18N = {
    zh: {
      appsPageTitle: "我的软件",
      appsPageLede: "这里放着自己做的小软件：visionOS、Windows、Android 上的原生 App，不用安装、打开浏览器就能用的网页版，还有装进 Chrome / Edge 的浏览器扩展。点开任意一个看详细介绍。",
      appsStoreTitle: "原生 App",
      appsExtTitle: "浏览器扩展",
      appsExtNote: "装到 Chrome 或 Microsoft Edge 里就能用，免费；点开看介绍和商店入口。",
      appMore: "查看详情",
      appOpen: "打开"
    },
    "zh-hant": {
      appsPageTitle: "我的軟體",
      appsPageLede: "這裡放著自己做的小軟體：visionOS、Windows、Android 上的原生 App，不用安裝、打開瀏覽器就能用的網頁版，還有裝進 Chrome / Edge 的瀏覽器擴充功能。點開任意一個看詳細介紹。",
      appsStoreTitle: "原生 App",
      appsExtTitle: "瀏覽器擴充功能",
      appsExtNote: "裝到 Chrome 或 Microsoft Edge 裡就能用，免費；點開看介紹和商店入口。",
      appMore: "查看詳情",
      appOpen: "開啟"
    },
    en: {
      appsPageTitle: "My apps",
      appsPageLede: "Small apps I build myself: native apps for visionOS, Windows and Android, web versions that open right in your browser, and browser extensions for Chrome and Edge. Open any one for details.",
      appsStoreTitle: "Native apps",
      appsExtTitle: "Browser extensions",
      appsExtNote: "Install in Chrome or Microsoft Edge — free. Open one for details and store links.",
      appMore: "Details",
      appOpen: "Open"
    },
    ja: {
      appsPageTitle: "マイアプリ",
      appsPageLede: "ここにあるのは自分で作った小さなアプリ。visionOS・Windows・Android のネイティブアプリと、インストール不要でブラウザから使えるウェブ版があります。気になるものを開いてみてください。",
      appsStoreTitle: "ネイティブアプリ",
      appsExtTitle: "ブラウザー拡張機能",
      appsExtNote: "Chrome や Microsoft Edge に追加してすぐ使えます（無料）。開くと紹介とストアへのリンクがあります。",
      appMore: "詳細を見る",
      appOpen: "開く"
    },
    ko: {
      appsPageTitle: "내 앱",
      appsPageLede: "제가 직접 만든 작은 앱들입니다. visionOS·Windows·Android 네이티브 앱과 설치 없이 브라우저에서 바로 쓰는 웹 버전이 있습니다. 아무거나 눌러 자세히 보세요.",
      appsStoreTitle: "네이티브 앱",
      appsExtTitle: "브라우저 확장 프로그램",
      appsExtNote: "Chrome 또는 Microsoft Edge에 설치해 바로 쓸 수 있습니다(무료). 눌러서 소개와 스토어 링크를 확인하세요.",
      appMore: "자세히 보기",
      appOpen: "열기"
    },
    es: {
      appsPageTitle: "Mis apps",
      appsPageLede: "Pequeñas apps hechas por mí: apps nativas para visionOS, Windows y Android, y versiones web que se abren en el navegador. Abre cualquiera para ver los detalles.",
      appsStoreTitle: "Apps nativas",
      appsExtTitle: "Extensiones de navegador",
      appsExtNote: "Instálalas en Chrome o Microsoft Edge, gratis. Abre una para ver detalles y enlaces a la tienda.",
      appMore: "Ver detalles",
      appOpen: "Abrir"
    },
    fr: {
      appsPageTitle: "Mes apps",
      appsPageLede: "De petites apps que je fais moi-même : natives pour visionOS, Windows et Android, et des versions web qui s'ouvrent dans le navigateur. Ouvrez-en une pour les détails.",
      appsStoreTitle: "Apps natives",
      appsExtTitle: "Extensions de navigateur",
      appsExtNote: "À installer dans Chrome ou Microsoft Edge, gratuitement. Ouvrez-en une pour les détails et les liens vers les boutiques.",
      appMore: "Voir les détails",
      appOpen: "Ouvrir"
    },
    de: {
      appsPageTitle: "Meine Apps",
      appsPageLede: "Kleine Apps, die ich selbst baue: native Apps für visionOS, Windows und Android, dazu Web-Versionen, die direkt im Browser laufen. Einfach eine öffnen für Details.",
      appsStoreTitle: "Native Apps",
      appsExtTitle: "Browser-Erweiterungen",
      appsExtNote: "In Chrome oder Microsoft Edge installieren – kostenlos. Öffnen für Details und Store-Links.",
      appMore: "Details ansehen",
      appOpen: "Öffnen"
    },
    pt: {
      appsPageTitle: "Meus apps",
      appsPageLede: "Pequenos apps que eu mesmo faço: apps nativos para visionOS, Windows e Android, e versões web que abrem no navegador. Abra qualquer um para ver os detalhes.",
      appsStoreTitle: "Apps nativos",
      appsExtTitle: "Extensões de navegador",
      appsExtNote: "Instale no Chrome ou Microsoft Edge, grátis. Abra uma para ver detalhes e links das lojas.",
      appMore: "Ver detalhes",
      appOpen: "Abrir"
    },
    ru: {
      appsPageTitle: "Мои приложения",
      appsPageLede: "Небольшие приложения, которые я делаю сам: нативные для visionOS, Windows и Android, а также веб-версии, открывающиеся прямо в браузере. Откройте любое, чтобы узнать подробности.",
      appsStoreTitle: "Нативные приложения",
      appsExtTitle: "Расширения для браузера",
      appsExtNote: "Устанавливаются в Chrome или Microsoft Edge — бесплатно. Откройте, чтобы увидеть описание и ссылки на магазины.",
      appMore: "Подробнее",
      appOpen: "Открыть"
    },
    ar: {
      appsPageTitle: "تطبيقاتي",
      appsPageLede: "تطبيقات صغيرة أصنعها بنفسي: تطبيقات أصلية لـ visionOS وWindows وAndroid، ونسخ ويب تعمل مباشرة في المتصفح. افتح أيًّا منها لمعرفة التفاصيل.",
      appsStoreTitle: "تطبيقات أصلية",
      appsExtTitle: "إضافات المتصفح",
      appsExtNote: "ثبّتها في Chrome أو Microsoft Edge مجانًا. افتح أيًّا منها لعرض الوصف وروابط المتاجر.",
      appMore: "التفاصيل",
      appOpen: "فتح"
    }
  };
  Object.keys(APPS_PAGE_I18N).forEach(function (c) {
    if (!I18N[c]) return;
    Object.keys(APPS_PAGE_I18N[c]).forEach(function (k) { I18N[c][k] = APPS_PAGE_I18N[c][k]; });
  });

  function pickLang() {
    var saved = "";
    try { saved = __ykStore.get("lang") || ""; } catch (e) {}
    if (saved === "zh") saved = "zh-hans";
    return I18N[saved] ? saved : "zh-hans";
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
    /* 简体 / 繁體：带 data-zh-hant 的简介跟着版本换字（英文由 applyDocLang 处理，其它语种保留原文） */
    document.querySelectorAll("[data-zh-hant]").forEach(function (el) {
      var v = code === "zh-hant" ? el.getAttribute("data-zh-hant") : (code === "zh" || code === "zh-hans" ? el.getAttribute("data-zh") : null);
      if (v) el.textContent = v;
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
    /* 内页（我的软件总览页）：标题 / 描述换成这一页自己的，不沿用首页标题 */
    if (document.body && document.body.classList.contains("apps-page")) {
      var bw = document.querySelector(".brand-word");
      var sn = (bw && bw.textContent.trim()) || "yukkof";
      document.title = sn + " — " + (d.navApps || "我的软件");
      var md2 = document.querySelector('meta[name="description"]');
      if (md2 && d.appsPageLede) md2.setAttribute("content", d.appsPageLede);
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
    if (window.__userSync) window.__userSync();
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
        /* LANG-POP-1226：先关菜单再换语言——就算换语言时哪段脚本报错，菜单也不会留在页面上 */
        setOpen(false);
        try {
          onChange(o.getAttribute("data-lang") || "zh-hans");
        } catch (err) {
          setTimeout(function () { throw err; }, 0);
        }
      });
    });
  }

  if (!isHome) {
    var savedDoc = __ykStore.get("lang");
    var docLang = savedDoc === "en" ? "en" : "zh";
    applyDocLang(docLang);
    var sw = document.getElementById("lang-switch");
    if (sw) {
      sw.querySelectorAll("button").forEach(function (b) {
        b.addEventListener("click", function () {
          docLang = b.dataset.lang === "en" ? "en" : "zh";
          __ykStore.set("lang", docLang);
          applyDocLang(docLang);
          applyFilter();
        });
      });
    }
    /* 带语言下拉的内页（新闻详情页）：和首页同一套 10 语种界面 */
    if (document.getElementById("lang-pick")) {
      /* LANG-POP-1226：先把下拉接好（初始一定关着），再套语言，避免开头出错时菜单一直挂着 */
      wireLangPick(function (code) {
        __ykStore.set("lang", code);
        applyDocLang(code === "en" ? "en" : "zh");
        applyHomeLang(code);
      });
      try { applyHomeLang(pickLang()); } catch (e1) {}
    }
  } else {
    var homeLang = pickLang();
    /* LANG-POP-1226：先接好下拉（初始一定关着），再套语言，避免开头出错时菜单一直挂着 */
    wireLangPick(function (code) {
      homeLang = code;
      __ykStore.set("lang", code);
      applyHomeLang(homeLang);
      if (window.__newsSetEdition) window.__newsSetEdition(homeLang);
    });
    try { applyHomeLang(homeLang); } catch (e2) {}
  }
})();

/* ---------------- 科技新闻：来源筛选 / 展开更多 / 相对时间 ---------------- */
(function () {
  var sec = document.getElementById("news");
  if (!sec) return;

  var panels = Array.prototype.slice.call(sec.querySelectorAll(".ed"));
  if (!panels.length) return;

  var topicChips = Array.prototype.slice.call(sec.querySelectorAll("#news-topics .chip"));
  var pickBtn = document.getElementById("topic-pick-btn");
  var pickBadge = document.getElementById("chip-pick-n");
  var srcChips = Array.prototype.slice.call(sec.querySelectorAll("#news-sources .chip"));
  var chips = topicChips.concat(srcChips);
  var PAGE = 40;
  var state = {};
  var active = "";

  /* TOPIC-PICK-1226：领域筛选恢复「全部 / 单个领域」单选 + 「自选」子集。
     · 平时主行显示全部领域，点哪个只看哪个；再点一下 / 点「全部」回到全部。
     · 点「自选」在面板里勾几个领域按确定 → 存 customTopics（localStorage: yukkofTopicsPick），
       主行只留选中的领域，列表也只显示这些领域。
     · 某个语言版本里自选领域一个都没有时，自动按「全部领域」处理，绝不白屏。 */
  var PICK_KEY = "yukkofTopicsPick";
  var customTopics = null;
  try { __ykStore.remove("yukkofTopicsOff"); } catch (e0) {}   /* 上一版多选留下的旧键，清掉 */
  try {
    var savedPick = JSON.parse(__ykStore.get(PICK_KEY) || "null");
    if (Object.prototype.toString.call(savedPick) === "[object Array]") {
      var arrPick = [];
      savedPick.forEach(function (id) {
        id = String(id || "");
        if (id && arrPick.indexOf(id) < 0) arrPick.push(id);
      });
      if (arrPick.length) customTopics = arrPick;
    }
  } catch (e2) { customTopics = null; }
  function savePick() {
    try {
      if (customTopics && customTopics.length) __ykStore.set(PICK_KEY, JSON.stringify(customTopics));
      else __ykStore.remove(PICK_KEY);
    } catch (e3) {}
  }
  function panelTopics(panel) {
    var avail = {};
    if (!panel) return avail;
    Array.prototype.forEach.call(panel.querySelectorAll(".ncard"), function (c) {
      if (c.getAttribute("data-noimg")) return;
      avail[c.getAttribute("data-topic") || "tech"] = 1;
    });
    return avail;
  }
  /* 当前版本有效的自选子集：null = 没开自选 / 这一版里选的领域一个都没有（或等于全选）→ 按全部领域 */
  function scopeOf(ed) {
    if (!customTopics || !customTopics.length) return null;
    var avail = Object.keys(panelTopics(panelOf(ed)));
    var sel = avail.filter(function (t) { return customTopics.indexOf(t) >= 0; });
    if (!sel.length || sel.length >= avail.length) return null;
    return sel;
  }

  panels.forEach(function (p) {
    state[p.getAttribute("data-ed")] = { src: "all", shown: PAGE, topic: "all" };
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
    ar: { justNow: "الآن", min: "قبل {n} دقيقة", hour: "قبل {n} ساعة", day: "قبل {n} يوم", more: "عرض المزيد", left: "عرض المزيد (بقي {n})" },
    "zh-hant": { justNow: "剛剛", min: "{n} 分鐘前", hour: "{n} 小時前", day: "{n} 天前", more: "展開更多", left: "展開更多（還有 {n} 條）" }
  };
  T["zh-hans"] = T.zh;

  function panelOf(ed) {
    for (var i = 0; i < panels.length; i++) {
      if (panels[i].getAttribute("data-ed") === ed) return panels[i];
    }
    return null;
  }

  /* 配图加载失败（原站防盗链、图挂了）→ 先换个地址重试一次；还失败就整张卡片撤掉（没图的新闻不摆出来） */
  function dropCard(img) {
    img.classList.add("is-broken");
    var card = img.closest ? img.closest(".ncard") : null;
    if (!card) return;
    card.setAttribute("data-noimg", "1");
    card.hidden = true;
    card.style.display = "none";
    var panel = card.closest ? card.closest(".ed") : null;
    if (panel) apply(panel.getAttribute("data-ed"));
  }
  function imgRetry(img) {
    if (img.getAttribute("data-retry")) return false;
    var src = img.getAttribute("src") || "";
    if (!src) return false;
    img.setAttribute("data-retry", "1");
    img.src = src + (src.indexOf("?") >= 0 ? "&" : "?") + "ykr=1";
    return true;
  }
  sec.querySelectorAll(".nthumb img").forEach(function (img) {
    img.addEventListener("error", function () {
      if (!imgRetry(img)) dropCard(img);
    });
  });  /* _fix_site_news */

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

  function hitCard(c, st, ed) {
    if (c.getAttribute("data-noimg")) return false;
    var tid = c.getAttribute("data-topic") || "tech";
    if (st.topic && st.topic !== "all" && tid !== st.topic) return false;
    var sc = scopeOf(ed);
    if (sc && sc.indexOf(tid) < 0) return false;
    return st.src === "all" || c.getAttribute("data-source") === st.src;
  }

  function apply(ed) {
    var panel = panelOf(ed);
    if (!panel) return;
    var st = state[ed];
    var d = T[ed] || T.zh;
    var hero = panel.querySelector(".ncard-lead");
    var sideCards = Array.prototype.slice.call(panel.querySelectorAll(".ed-side .ncard"));
    var cards = Array.prototype.slice.call(panel.querySelectorAll(".ed-grid .ncard"));

    var hit = function (c) { return hitCard(c, st, ed); };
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
    layoutStoreAds(ed);
  }

  function syncChips(ed) {
    var st = state[ed];
    if (!st) return;
    /* TOPIC-PICK-1226：只显示当前版本真有新闻的领域；开了自选只留选中的那几个（「全部」仍在）。
       「全部」按下 = 当前范围内全部领域；领域按钮按下 = 只看这一个；「自选」按下 = 自选了子集，带数量小标。 */
    var panel = panelOf(ed);
    var avail = panelTopics(panel);
    var ids = Object.keys(avail);
    var sc = scopeOf(ed);
    if (st.topic !== "all" && (!avail[st.topic] || (sc && sc.indexOf(st.topic) < 0))) st.topic = "all";
    topicChips.forEach(function (c) {
      var tf = c.getAttribute("data-topic-filter") || "all";
      if (tf === "all") {
        c.hidden = !ids.length;
        c.setAttribute("aria-pressed", String(ids.length > 0 && st.topic === "all"));
      } else if (tf === "pick") {
        c.hidden = !ids.length;
        c.setAttribute("aria-pressed", String(!!sc));
        if (pickBadge) {
          pickBadge.textContent = sc ? String(sc.length) : "";
          pickBadge.hidden = !sc;
        }
      } else {
        var inScope = !!avail[tf] && (!sc || sc.indexOf(tf) >= 0);
        c.hidden = !inScope;
        c.setAttribute("aria-pressed", String(inScope && st.topic === tf));
      }
    });
    var srcRow = document.getElementById("news-sources");
    if (srcRow) srcRow.hidden = true;
    srcChips.forEach(function (c) { c.hidden = true; });
    if (pickOpen) placePick();
  }

  function setEdition(ed) {
    if (!panelOf(ed)) ed = panels[0].getAttribute("data-ed");
    if (!state[ed]) return;
    if (ed !== active && window.__ttsStop) window.__ttsStop();
    if (ed !== active) {
      /* 换版本时回到「全部领域」+ 第一页（自选子集是全局的，不跟着版本清空；这一版里没有自选领域时自动按全部） */
      state[ed].topic = "all";
      state[ed].src = "all";
      state[ed].shown = PAGE;
      if (pickOpen) closePick();
    }
    active = ed;
    panels.forEach(function (p) {
      p.hidden = p.getAttribute("data-ed") !== ed;
    });
    syncChips(ed);
    apply(ed);
    placeStore();
    if (typeof autoMore === "function") autoMore(350);
  }

  /* 手机端（<=760px）：「我的软件」穿插进新闻流，和新闻交替往下排
     —— 头条区（5 条）之后放一块；最新报道里每 6 条新闻再插一块（.mob-ad 克隆块）；
     桌面端（>760px）全部收回右栏。窗口缩放 / 切语言 / 切领域 / 展开更多都会自动重排。 */
  var sideStore = document.querySelector(".home-side .side-store");
  var sideWeb = document.querySelector(".home-side .side-web");
  var homeSide = document.querySelector(".home-side");
  var mqMobile = window.matchMedia("(max-width: 760px)");
  var ADS_EVERY = 6;

  /* MOBILE-TOPCLEAN-1226：手机端顶部不再单列「网页版」3 个胶囊；
     改成把网页版入口折进每一块「我的软件」卡片底部（网页版 · 一件清单 / Curvora / Arcuva），
     桌面端右栏的网页版卡片保持原样。 */
  function makeWebRow() {
    if (!sideWeb) return null;
    var links = sideWeb.querySelectorAll(".side-apps a.sapp");
    if (!links.length) return null;
    var wrap = document.createElement("div");
    wrap.className = "mob-web";
    var lab = document.createElement("span");
    lab.className = "mob-web-k";
    lab.setAttribute("data-i18n", "webTitle");
    lab.textContent = (window.__i18n && window.__i18n.webTitle) || "网页版 · 直接登录";
    wrap.appendChild(lab);
    Array.prototype.forEach.call(links, function (a) {
      var c = a.cloneNode(true);
      c.classList.add("mob-web-a");
      c.removeAttribute("id");
      Array.prototype.forEach.call(c.querySelectorAll("[id]"), function (el) { el.removeAttribute("id"); });
      wrap.appendChild(c);
    });
    return wrap;
  }

  function decorateStoreBlock(block, wantWeb) {
    if (!block) return;
    Array.prototype.forEach.call(block.querySelectorAll(".mob-web"), function (n) {
      if (n.parentNode) n.parentNode.removeChild(n);
    });
    if (!wantWeb) return;
    var row = makeWebRow();
    if (!row) return;
    var note = block.querySelector(".side-note");
    if (note) block.insertBefore(row, note);
    else block.appendChild(row);
  }

  function makeAdSlot() {
    var slot = sideStore.cloneNode(true);
    slot.className = ((sideStore.className || "").replace(/\bmob-ad\b/g, "").trim() + " mob-ad").trim();
    slot.removeAttribute("id");
    slot.removeAttribute("aria-labelledby");
    Array.prototype.forEach.call(slot.querySelectorAll("[id]"), function (el) {
      el.removeAttribute("id");
    });
    Array.prototype.forEach.call(slot.querySelectorAll("[aria-labelledby]"), function (el) {
      el.removeAttribute("aria-labelledby");
    });
    return slot;
  }

  function layoutStoreAds(ed) {
    if (!sideStore || !homeSide) return;
    var id = ed || active || (panels[0] && panels[0].getAttribute("data-ed"));
    var panel = panelOf(id);
    if (!panel) return;
    var mobile = mqMobile.matches;

    /* 原块先按屏幕宽度归位：手机放进新闻里（最新报道之前），桌面收回右栏 */
    if (mobile) {
      sideStore.classList.add("in-flow");
      var latest = panel.querySelector(".ed-latest");
      if (latest && sideStore.parentNode !== panel) panel.insertBefore(sideStore, latest);
      decorateStoreBlock(sideStore, false); /* MOBILE-WEB-BACK-1227：顶部胶囊已恢复，卡片底部不再重复列网页版 */
    } else {
      sideStore.classList.remove("in-flow");
      if (sideStore.parentNode !== homeSide) homeSide.appendChild(sideStore);
      decorateStoreBlock(sideStore, false);
    }

    var grid = panel.querySelector(".ed-grid");
    var vis = grid
      ? Array.prototype.slice.call(grid.querySelectorAll(".ncard")).filter(function (c) { return !c.hidden; })
      : [];
    /* 签名：版本 + 手机/桌面 + 每个广告位前面那张卡片的链接；没变就不重建（滚动时 resize 不抖） */
    var sig = id + "|" + (mobile ? "m" : "d") + "|" + vis.length;
    var want = 0;
    var stops = [];
    if (mobile && grid) {
      for (var k = ADS_EVERY - 1; k < vis.length - 1; k += ADS_EVERY) {
        var a = vis[k].querySelector("a[href]");
        sig += "|" + (a ? a.getAttribute("href") : k);
        stops.push(vis[k]);
        want++;
      }
    }
    /* 别的版本面板里残留的旧广告位清掉；当前面板签名没变、块数也对就直接保留 */
    Array.prototype.forEach.call(document.querySelectorAll(".side-store.mob-ad"), function (n) {
      var home = n.closest ? n.closest(".ed") : null;
      if (home !== panel && n.parentNode) n.parentNode.removeChild(n);
    });
    var have = panel.querySelectorAll(".side-store.mob-ad").length;
    if (panel.__adSig === sig && have === want) return;
    panel.__adSig = sig;
    Array.prototype.forEach.call(panel.querySelectorAll(".side-store.mob-ad"), function (n) {
      if (n.parentNode) n.parentNode.removeChild(n);
    });
    for (var j = 0; j < stops.length; j++) {
      grid.insertBefore(makeAdSlot(), stops[j].nextSibling);
    }
    Array.prototype.forEach.call(panel.querySelectorAll(".side-store.mob-ad"), function (n) {
      decorateStoreBlock(n, false);
    });
  }

  function placeStore() {
    layoutStoreAds(active);
  }
  if (mqMobile.addEventListener) mqMobile.addEventListener("change", placeStore);
  else if (mqMobile.addListener) mqMobile.addListener(placeStore);
  window.addEventListener("resize", placeStore);

  topicChips.forEach(function (c) {
    c.addEventListener("click", function (e) {
      var ed = active;
      if (!state[ed]) return;
      var tf = c.getAttribute("data-topic-filter") || "all";
      if (tf === "pick") {
        /* 「自选」：点开 / 收起自选面板（面板里的「确定 / 取消」才真正改筛选） */
        e.stopPropagation();
        if (pickOpen) closePick(); else openPick();
        return;
      }
      if (window.__ttsStop) window.__ttsStop();
      if (!Object.keys(panelTopics(panelOf(ed))).length) return;
      if (tf === "all") {
        state[ed].topic = "all";
      } else {
        /* 点领域 = 只看这一个；再点一下已经选中的领域 = 回到「全部」 */
        state[ed].topic = state[ed].topic === tf ? "all" : tf;
      }
      if (pickOpen) closePick();
      state[ed].src = "all";
      state[ed].shown = PAGE;
      syncChips(ed);
      apply(ed);
      pingAutoMore();
    });
  });

  /* ---------- TOPIC-PICK-1226：「自选领域」面板（勾选领域 / 全选 / 反选 / 确定） ---------- */
  var pickWrap = document.getElementById("topic-pick");
  var pickGrid = document.getElementById("tp-grid");
  var pickCount = document.getElementById("tp-count");
  var pickOk = document.getElementById("tp-ok");
  var pickAllBtn = document.getElementById("tp-all");
  var pickInvBtn = document.getElementById("tp-inv");
  var pickCancelBtn = document.getElementById("tp-cancel");
  var pickCloseBtn = document.getElementById("tp-close");
  var pickOpen = false;
  var pickDraft = {};
  var pickAvail = [];
  var mqSheet = window.matchMedia ? window.matchMedia("(max-width: 640px)") : { matches: false };

  function pickLabel(tid) {
    for (var i = 0; i < topicChips.length; i++) {
      if (topicChips[i].getAttribute("data-topic-filter") === tid) {
        var k = topicChips[i].querySelector(".chip-k");
        return k ? k.textContent.trim() : tid;
      }
    }
    return tid;
  }
  function pickCountNow() {
    var n = 0;
    pickAvail.forEach(function (tid) { if (pickDraft[tid]) n++; });
    return n;
  }
  function renderPick() {
    var n = pickCountNow();
    Array.prototype.forEach.call(pickGrid.querySelectorAll(".tp-opt"), function (b) {
      var tid = b.getAttribute("data-topic");
      b.setAttribute("aria-pressed", pickDraft[tid] ? "true" : "false");
    });
    var d = window.__i18n || I18N[active] || I18N.zh || {};
    var tpl = d.topicsPicked || "{n}/{m}";
    pickCount.textContent = tpl.replace("{n}", n).replace("{m}", pickAvail.length);
    pickOk.disabled = n === 0;
  }
  function buildPick() {
    var ed = active;
    var avail = Object.keys(panelTopics(panelOf(ed)));
    var sc = scopeOf(ed);
    pickAvail = avail;
    pickDraft = {};
    avail.forEach(function (tid) { if (!sc || sc.indexOf(tid) >= 0) pickDraft[tid] = 1; });
    pickGrid.innerHTML = "";
    avail.forEach(function (tid) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "tp-opt";
      b.setAttribute("data-topic", tid);
      b.setAttribute("aria-pressed", pickDraft[tid] ? "true" : "false");
      var tk = document.createElement("span");
      tk.className = "tp-tick";
      tk.setAttribute("aria-hidden", "true");
      var kl = document.createElement("span");
      kl.className = "tp-k";
      kl.textContent = pickLabel(tid);
      b.appendChild(tk);
      b.appendChild(kl);
      b.addEventListener("click", function () {
        if (pickDraft[tid]) delete pickDraft[tid]; else pickDraft[tid] = 1;
        renderPick();
      });
      pickGrid.appendChild(b);
    });
    renderPick();
  }
  function placePick() {
    if (!pickOpen || !pickWrap || !pickBtn) return;
    if (mqSheet.matches) {
      /* 手机：底部抽屉，由 CSS 接管位置 */
      pickWrap.classList.add("is-sheet");
      pickWrap.style.left = pickWrap.style.top = pickWrap.style.right = pickWrap.style.bottom = "";
      return;
    }
    pickWrap.classList.remove("is-sheet");
    var r = pickBtn.getBoundingClientRect();
    var pw = pickWrap.offsetWidth, ph = pickWrap.offsetHeight;
    var vw = window.innerWidth, vh = window.innerHeight, pad = 12;
    var left = Math.min(Math.max(pad, r.left), Math.max(pad, vw - pw - pad));
    var top = r.bottom + 10;
    if (top + ph > vh - pad) {
      if (r.top - 10 - ph >= pad) top = r.top - 10 - ph;   /* 下面放不下 → 翻到按钮上面 */
      else top = Math.max(pad, vh - ph - pad);
    }
    pickWrap.style.left = Math.round(left) + "px";
    pickWrap.style.top = Math.round(Math.max(pad, top)) + "px";
  }
  function openPick() {
    if (!pickWrap || !pickBtn) return;
    pickOpen = true;
    buildPick();
    pickWrap.hidden = false;
    pickBtn.classList.add("is-open");
    pickBtn.setAttribute("aria-expanded", "true");
    placePick();
    if (window.requestAnimationFrame) window.requestAnimationFrame(placePick);
  }
  function closePick() {
    if (!pickWrap) return;
    pickOpen = false;
    pickWrap.hidden = true;
    pickWrap.classList.remove("is-sheet");
    if (pickBtn) {
      pickBtn.classList.remove("is-open");
      pickBtn.setAttribute("aria-expanded", "false");
    }
  }
  function applyPick() {
    var ed = active;
    if (!state[ed] || !pickAvail.length) return;
    var avail = pickAvail.slice();
    var sel = avail.filter(function (tid) { return !!pickDraft[tid]; });
    if (!sel.length) return;
    /* 全选 = 不启用自选（恢复默认：主行显示全部领域）；否则只留选中的这几个 */
    customTopics = sel.length >= avail.length ? null : sel;
    savePick();
    state[ed].topic = "all";
    state[ed].src = "all";
    state[ed].shown = PAGE;
    closePick();
    syncChips(ed);
    apply(ed);
    pingAutoMore();
  }
  if (pickWrap && pickBtn && pickGrid) {
    pickAllBtn.addEventListener("click", function () {
      pickDraft = {};
      pickAvail.forEach(function (tid) { pickDraft[tid] = 1; });
      renderPick();
    });
    pickInvBtn.addEventListener("click", function () {
      var next = {};
      pickAvail.forEach(function (tid) { if (!pickDraft[tid]) next[tid] = 1; });
      pickDraft = next;
      renderPick();
    });
    pickOk.addEventListener("click", applyPick);
    pickCancelBtn.addEventListener("click", closePick);
    if (pickCloseBtn) pickCloseBtn.addEventListener("click", closePick);
    document.addEventListener("click", function (e) {
      if (!pickOpen) return;
      if (pickWrap.contains(e.target) || pickBtn.contains(e.target)) return;
      closePick();
    });
    document.addEventListener("keydown", function (e) {
      if (pickOpen && (e.key === "Escape" || e.key === "Esc")) closePick();
    });
    window.addEventListener("resize", function () { if (pickOpen) placePick(); });
    window.addEventListener("scroll", function () { if (pickOpen) placePick(); }, { passive: true, capture: true });
  }

  srcChips.forEach(function (c) {
    c.addEventListener("click", function () {
      var ed = active;
      if (!state[ed]) return;
      if (window.__ttsStop) window.__ttsStop();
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

  /* INFINITE-SCROLL-1226：滚到底部自动接着加载下一批新闻（不用点「展开更多」）；
     「展开更多」按钮保留作兜底。离底部还有 900px 就开始预载，滚到底时新卡片已经在了。 */
  var autoMoreTimer = 0;
  function matchedMore(ed) {
    var panel = panelOf(ed), st = state[ed];
    if (!panel || !st) return 0;
    var cards = panel.querySelectorAll(".ed-grid .ncard"), n = 0;
    for (var i = 0; i < cards.length; i++) if (hitCard(cards[i], st, ed)) n++;
    return Math.max(0, n - st.shown);
  }
  function nearPageBottom() {
    var doc = document.documentElement;
    var y = window.pageYOffset || doc.scrollTop || (document.body && document.body.scrollTop) || 0;
    var total = Math.max(doc.scrollHeight || 0, (document.body && document.body.scrollHeight) || 0);
    return window.innerHeight + y >= total - 900;
  }
  function autoMore(delay) {
    clearTimeout(autoMoreTimer);
    autoMoreTimer = setTimeout(function () {
      if (!active || !state[active]) return;
      var panel = panelOf(active);
      if (!panel || panel.hidden) return;
      if (!nearPageBottom()) return;
      if (matchedMore(active) <= 0) return;
      state[active].shown += PAGE;
      apply(active);
      /* 屏幕很高 / 刚换完筛选列表变短：加完一批还在底部附近就再补一批（直到撑出滚动条或加载完） */
      if (matchedMore(active) > 0 && nearPageBottom()) autoMore(180);
    }, delay == null ? 0 : delay);
  }
  function pingAutoMore() { autoMore(0); }
  window.addEventListener("scroll", function () { autoMore(120); }, { passive: true });
  window.addEventListener("resize", function () { autoMore(220); });

  /* TTS-1225：给朗读模块用 —— 当前版本 / 当前筛选下的卡片顺序（含「展开更多」里还没显示的） */
  window.__ttsList = function () {
    var panel = panelOf(active);
    var st = state[active];
    if (!panel || !st) return [];
    return Array.prototype.slice.call(panel.querySelectorAll(".ncard"))
      .filter(function (c) { return hitCard(c, st, active); });
  };
  window.__ttsEnsure = function (card) {
    var panel = panelOf(active);
    var st = state[active];
    if (!panel || !st || !card) return;
    var grid = Array.prototype.slice.call(panel.querySelectorAll(".ed-grid .ncard"));
    var gi = grid.indexOf(card);
    if (gi >= 0 && gi >= st.shown) {
      st.shown = gi + 1;
      apply(active);
    }
  };
  window.__ttsEdition = function () { return active; };

  window.__newsSetEdition = function (ed) {
    setEdition(ed);
  };
  window.__newsRefresh = function () {
    renderTimes();
    if (active) apply(active);
  };

  /* 首屏：跟着整站语言走（页面语言 = 新闻版本） */
  var savedLang = "";
  try { savedLang = __ykStore.get("lang") || ""; } catch (e) {}
  if (savedLang === "zh") savedLang = "zh-hans";
  var startEd = T[savedLang] && panelOf(savedLang) ? savedLang : panels[0].getAttribute("data-ed");
  setEdition(startEd);
  renderTimes();
  autoMore(350);   /* INFINITE-SCROLL-1226：首屏若一屏就到底，也自动接着加载 */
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
    { key: "terms", href: "terms.html", kw: "服务条款 terms 协议 条款" },
    { key: "privacy", href: "privacy.html", kw: "隐私政策 privacy 隐私 数据" },
    { key: "sources", href: "sources.html", kw: "新闻来源 sources rss 版权 来源" },
    { key: "contact", href: "contact.html", kw: "合作 联系 广告 招租 投放 商务 投稿 观点 专栏 版权 下架 支持 contact ads partnership" },
    { key: "navApps", href: "apps.html", kw: "我的软件 软件 apps 作品 产品 下载 买断 总览 全部软件" },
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
      var ext = /^https?:/i.test(item.href || "");
      return (
        '<a class="sr" role="option" href="' + esc(item.href) + '"' +
        (ext ? ' target="_blank" rel="noopener nofollow"' : "") + ">" +
        '<span class="sr-src"' + (item.tint ? ' style="--tint:' + esc(item.tint) + '"' : "") + ">" +
        esc(item.src.slice(0, 2)) + "</span>" +
        '<span class="sr-main"><span class="sr-t">' + hl(item.title, tokens) + "</span>" +
        '<span class="sr-sub">' + esc(item.src) + " · " + esc(item.langLabel) +
        (item.time ? " · " + esc(item.time) : "") + "</span></span>" +
        '<span class="sr-go" aria-hidden="true">' + (ext ? "↗" : "→") + "</span></a>"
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
  var ARCHIVE = null;
  var archiveTried = false;

  /* ZH-MERGE-CONVERT-V1：中文新闻按当前所选语言统一文字（简体版全简体、繁體版全繁體）。
     news.py 在构建时给每条中文新闻另存了一份另一种文字的 title_alt / summary_alt / excerpt_alt /
     sourceName_alt（OpenCC 只转字、不改内容）；这里按 localStorage 里的 lang 决定显示哪一份。
     非中文新闻、或界面选的是其它语种时不转，原样显示。 */
  function uiLang() {
    var saved = "";
    try { saved = __ykStore.get("lang") || ""; } catch (e) {}
    if (saved === "zh") saved = "zh-hans";
    return saved || "zh-hans";
  }
  function scriptOf(lang) {
    var s = String(lang || "").toLowerCase();
    if (s.indexOf("zh") !== 0) return "";
    return s === "zh-hant" ? "hant" : "hans";
  }
  function wantScript() { return scriptOf(uiLang()); }
  function loc(it, key) {
    if (!it) return "";
    var v = it[key] || "";
    var w = wantScript(), s = scriptOf(it.lang);
    if (!w || !s || w === s) return v;
    return it[key + "_alt"] || v;
  }
  function locExcerpt(it) {
    if (!it) return "";
    var v = it.excerpt || it.summary || "";
    var w = wantScript(), s = scriptOf(it.lang);
    if (!w || !s || w === s) return v;
    return it.excerpt_alt || it.summary_alt || v;
  }
  function langAttr(it) {
    var w = wantScript(), s = scriptOf(it.lang);
    if (s && w) return w === "hant" ? "zh-TW" : "zh-CN";
    return (it && it.lang) || "zh";
  }
  function langGroup(lg) { return scriptOf(lg) ? "zh" : (lg || ""); }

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
      if (!it || it.id === item.id || langGroup(it.lang) !== langGroup(item.lang)) continue;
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
        '<h3 class="nd-rel-t" dir="auto">' + esc(loc(it, "title")) + "</h3>" +
        '<span class="nd-rel-m">' + esc(loc(it, "sourceName") || "") + " · " + esc(fmtTime(it.ts)) + "</span></a>"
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
      im.addEventListener("error", function () {
        im.classList.add("is-broken");
        var card = im.closest ? im.closest(".nd-rel-card") : null;
        if (card) card.style.display = "none";
      });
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

    elSource.textContent = loc(item, "sourceName") || item.source || "";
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
    elTitle.textContent = loc(item, "title");
    elTitle.setAttribute("lang", langAttr(item));
    var exc = locExcerpt(item);
    if (exc) {
      elExc.hidden = false;
      elExc.textContent = exc;
      elExc.setAttribute("lang", langAttr(item));
    } else {
      elExc.hidden = true;
      elExc.textContent = "";
    }
    if (item.image) {
      elFig.hidden = false;
      elFig.classList.remove("is-broken");
      elFig.style.setProperty("--tint", tintOf(item));
      elFig.setAttribute("data-short", shortOf(item));
      elImg.onerror = function () { elFig.hidden = true; };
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
    document.title = loc(current, "title") + " · yukkof";
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute("content", locExcerpt(current).slice(0, 150) || loc(current, "title"));
  }

  function findItem(id) {
    var items = (DATA && DATA.items) || [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === id) return items[i];
    }
    if (ARCHIVE && ARCHIVE.length) {
      for (var j = 0; j < ARCHIVE.length; j++) {
        if (ARCHIVE[j].id === id) return ARCHIVE[j];
      }
    }
    return null;
  }

  function showMissing() {
    loadingEl.hidden = true;
    nd.hidden = true;
    relSec.hidden = true;
    miss.hidden = false;
    /* 本地双击 index.html（file://）打开时浏览器不让读 data/news.json，不是新闻没了 —— 说清楚 */
    if (location.protocol === "file:") { /* _fix_local_preview */
      var fh = miss.querySelector("h1"), fp = miss.querySelector("p");
      if (fh) fh.textContent = "本地预览打不开新闻详情";
      if (fp) fp.textContent = "直接双击 index.html 时，浏览器不允许网页读取本地的新闻数据。请双击「更新网站.bat」，用它打开的本地预览地址（窗口里会显示，一般是 http://127.0.0.1:8788/）查看；线上 https://yukkof.com/ 不受影响。";
      document.title = "本地预览打不开新闻详情 · yukkof";
      return;
    }
    document.title = (dict().dMiss || "没找到这条新闻") + " · yukkof";
  }

  /* ARCHIVE-SHARD-V2：归档按月分片（data/archive/index.json 查月份 → 只下那一个月），一年内的旧闻都能兜底打开 */
  function archiveLookup(id, done) {
    fetch("data/archive/index.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("index " + r.status); return r.json(); })
      .then(function (idx) {
        var months = (idx && idx.months) || {};
        var hit = "";
        for (var m in months) {
          if (Object.prototype.hasOwnProperty.call(months, m) && ("," + months[m] + ",").indexOf("," + id + ",") >= 0) { hit = m; break; }
        }
        if (!hit) return null;
        return fetch("data/archive/news-" + hit + ".json", { cache: "no-cache" })
          .then(function (r) { if (!r.ok) throw new Error("shard " + r.status); return r.json(); })
          .then(function (j) {
            var arr = (j && j.items) || [];
            for (var i = 0; i < arr.length; i++) { if (arr[i].id === id) return arr[i]; }
            return null;
          });
      })
      .then(function (it) { done(it || null); })
      .catch(function () { done(null); });
  }

  function loadItem(id) {
    var item = id ? findItem(id) : null;
    if (item) { current = item; renderItem(item); return; }
    /* 首页是构建时烤死的静态卡片，news.json 只留每来源最新若干条 —— 掉出窗口的旧闻去归档里找 */
    if (id && !archiveTried) {
      archiveTried = true;
      loadingEl.hidden = false;
      nd.hidden = true;
      miss.hidden = true;
      relSec.hidden = true;
      archiveLookup(id, function (it) { ARCHIVE = it ? [it] : []; loadItem(id); });
      return;
    }
    current = null;
    showMissing();
  }

  /* 切换界面语言时：来源、标题、摘要、标签、相关新闻全部按新语言重刷，正文滚动位置不动 */
  window.__afterLang = function () {
    if (!current) return;
    elSource.textContent = loc(current, "sourceName") || current.source || "";
    elTitle.textContent = loc(current, "title");
    elTitle.setAttribute("lang", langAttr(current));
    var exc = locExcerpt(current);
    if (exc) {
      elExc.hidden = false;
      elExc.textContent = exc;
      elExc.setAttribute("lang", langAttr(current));
    } else {
      elExc.hidden = true;
      elExc.textContent = "";
    }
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

/* ---------------- 第九轮 · 右上角账号头像：一个 yukkof 账号，网页版免登录直达 ----------------
   未登录：细线人像圆钮，点开是登录卡（密码 / 邮箱验证码两种方式；接口就是一件清单那套 /api/auth/*）。
   已登录：渐变圆形头像（首字母）+ 绿点，点开是账号卡（免登录直达三个网页版 / 账号中心 / 退出）。
   免登录直达：点网页版链接时先拿当前账号换一张一次性登录码（POST /api/auth/sso/code），
   再以 ?oauth=<48位hex> 打开对方网页版 —— 对方本来就会拿这个码换会话（和 Google 登录那条路同一套），
   所以不用再登一次。码 3 分钟有效、只能用一次。 */
(function () {
  var API = "https://todo.yukkof.com";
  var host = document.getElementById("nav-user");
  if (!host) return;
  var btn = document.getElementById("user-btn");
  var av = document.getElementById("user-av");
  var K_TOK = "yk_token", K_USR = "yk_user";
  var WEB = [];
  try { WEB = JSON.parse(host.getAttribute("data-web") || "[]") || []; } catch (e) {}
  var state = { token: "", user: null, tab: "pwd", email: "", msg: "", ok: "", left: 0, timer: 0 };
  var pop = null, view = "form";

  function load() {
    try { state.token = __ykStore.get(K_TOK) || ""; } catch (e) {}
    try { state.user = JSON.parse(__ykStore.get(K_USR) || "null"); } catch (e) {}
    if (!state.token) state.user = null;
  }
  function save() {
    try {
      if (state.token) {
        __ykStore.set(K_TOK, state.token);
        __ykStore.set(K_USR, JSON.stringify(state.user || {}));
      } else {
        __ykStore.remove(K_TOK);
        __ykStore.remove(K_USR);
      }
    } catch (e) {}
  }
  function cleared() { state.token = ""; state.user = null; save(); }

  function D() {
    if (window.__i18n) return window.__i18n;
    var m = window.__I18N || {}, l = "zh";
    try { l = __ykStore.get("lang") || "zh"; } catch (e) {}
    return m[l] || m.zh || {};
  }
  function T(k, fb) { var v = D()[k]; return v == null ? fb : v; }
  function isZh() { return /^zh/i.test(document.documentElement.getAttribute("lang") || "zh"); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function $(sel) { return pop ? pop.querySelector(sel) : null; }

  function api(method, path, body, token) {
    var opt = { method: method, headers: {} };
    if (body !== undefined) {
      opt.headers["Content-Type"] = "application/json";
      opt.body = JSON.stringify(body);
    }
    if (token) opt.headers["Authorization"] = "Bearer " + token;
    return fetch(API + path, opt).then(function (r) {
      return r.text().then(function (t) {
        var j = {};
        try { j = t ? JSON.parse(t) : {}; } catch (e) {}
        return { status: r.status, body: j };
      });
    }).catch(function () { return { status: 0, body: {} }; });
  }

  function initial(u) {
    var s = String((u && (u.name || u.email)) || "?").trim();
    return (s.charAt(0) || "?").toUpperCase();
  }

  function paint() {
    var on = !!(state.token && state.user);
    host.classList.toggle("is-in", on);
    if (av) { av.hidden = !on; av.textContent = on ? initial(state.user) : ""; }
    if (btn) {
      var lb = on
        ? ((state.user.name || state.user.email || "yukkof") + " · " + T("uSigned", "已登录"))
        : T("uAria", "登录 / 账号");
      btn.setAttribute("aria-label", lb);
      btn.setAttribute("title", lb);
      btn.setAttribute("aria-expanded", String(!!pop && !pop.hidden));
    }
  }

  function iconHTML(w) {
    if (w.icon) return '<img class="app-icon up-ic" src="' + esc(w.icon) + '" alt="">';
    return '<span class="app-icon up-ic up-ic-ph">' + esc((w.name || "?").charAt(0)) + '</span>';
  }
  function appsHTML() {
    if (!WEB.length) return "";
    return '<div class="up-apps">' + WEB.map(function (w) {
      var nm = T("app_" + w.slug + "_short", w.name || w.slug);
      return '<a class="up-app" href="' + esc(w.href || w.sso) + '" data-sso="' + esc(w.sso || "") + '" target="_blank" rel="noopener">'
        + iconHTML(w) + '<span class="up-app-n">' + esc(nm) + '</span><span class="up-app-go" aria-hidden="true">→</span></a>';
    }).join("") + "</div>";
  }

  function meHTML() {
    var u = state.user || {};
    return '<div class="up-head">'
      + '<div class="up-av" aria-hidden="true">' + esc(initial(u)) + '</div>'
      + '<div class="up-who"><b>' + esc(u.name || u.email || "yukkof") + '</b><span>' + esc(u.email || "") + '</span></div>'
      + '<span class="up-badge">' + esc(T("uSigned", "已登录")) + '</span>'
      + '</div>'
      + '<div class="up-sec">' + esc(T("uWebTitle", "网页版免登录直达")) + '</div>'
      + appsHTML()
      + '<div class="up-acts">'
      + '<a class="up-ghost" href="' + esc(API + "/") + '" target="_blank" rel="noopener">' + esc(T("uCenter", "账号中心")) + '</a>'
      + '<button class="up-ghost up-out" type="button" data-up="logout">' + esc(T("uLogout", "退出登录")) + '</button>'
      + '</div>';
  }

  function formHTML() {
    var tab = state.tab === "code" ? "code" : "pwd";
    var head = '<div class="up-head up-head-l">'
      + '<div class="up-title">' + esc(T("uTitle", "登录 yukkof 账号")) + '</div>'
      + '<p class="up-sub">' + esc(T("uSub", "")) + '</p></div>';
    var tabs = '<div class="up-tabs" role="tablist">'
      + '<button class="up-tab' + (tab === "pwd" ? " is-on" : "") + '" type="button" role="tab" aria-selected="' + (tab === "pwd") + '" data-up="tab" data-tab="pwd">' + esc(T("uTabPwd", "密码登录")) + '</button>'
      + '<button class="up-tab' + (tab === "code" ? " is-on" : "") + '" type="button" role="tab" aria-selected="' + (tab === "code") + '" data-up="tab" data-tab="code">' + esc(T("uTabCode", "验证码登录")) + '</button>'
      + '</div>';
    var emailField = '<label class="up-f"><span>' + esc(T("uEmail", "邮箱")) + '</span>'
      + '<input class="up-in" id="up-email" type="email" inputmode="email" autocomplete="username" spellcheck="false" autocapitalize="off" placeholder="you@example.com" value="' + esc(state.email) + '"></label>';
    var body;
    if (tab === "pwd") {
      body = emailField
        + '<label class="up-f"><span>' + esc(T("uPwd", "密码")) + '</span>'
        + '<input class="up-in" id="up-pwd" type="password" autocomplete="current-password" placeholder="••••••••"></label>';
    } else {
      body = emailField
        + '<div class="up-f"><span>' + esc(T("uCode", "6 位验证码")) + '</span><div class="up-row">'
        + '<input class="up-in" id="up-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="123456">'
        + '<button class="up-btn up-send" type="button" data-up="send">' + esc(T("uSend", "发送验证码")) + '</button>'
        + '</div></div>';
    }
    var msg = '<p class="up-msg' + (state.msg ? " is-err" : state.ok ? " is-ok" : "") + '" role="status" aria-live="polite">' + esc(state.msg || state.ok || "") + '</p>';
    return head + tabs + '<form class="up-form" id="up-form" novalidate>' + body
      + '<button class="up-btn up-go" type="submit">' + esc(tab === "code" ? T("uLoginCode", "登录 / 自动注册") : T("uLogin", "登录")) + '</button>'
      + msg + '</form>'
      + '<div class="up-foot"><span>' + esc(T("uNewHint", "还没有账号？用验证码登录会自动创建。")) + '</span>'
      + '<a href="' + esc(API + "/") + '" target="_blank" rel="noopener">' + esc(T("uForgot", "忘记密码")) + '</a></div>';
  }

  function panelHTML() {
    return (view === "me" && state.token && state.user) ? meHTML() : formHTML();
  }

  function render() {
    if (!pop || pop.hidden) return;
    var keepId = null, keepPos = null, a = document.activeElement;
    if (a && pop.contains(a) && a.id) {
      keepId = a.id;
      try { keepPos = a.selectionStart; } catch (e) {}
    }
    pop.innerHTML = panelHTML();
    pop.setAttribute("aria-label", (view === "me" && state.token && state.user) ? T("uWebTitle", "网页版免登录直达") : T("uTitle", "登录 yukkof 账号"));
    if (keepId) {
      var el = document.getElementById(keepId);
      if (el && pop.contains(el)) {
        try {
          el.focus({ preventScroll: true });
          if (keepPos != null && el.setSelectionRange) el.setSelectionRange(keepPos, keepPos);
        } catch (e) {}
      }
    }
    tick();
  }

  function startCount() {
    if (state.timer) clearInterval(state.timer);
    state.left = 60;
    tick();
    state.timer = setInterval(function () {
      state.left -= 1;
      if (state.left <= 0) { state.left = 0; clearInterval(state.timer); state.timer = 0; }
      tick();
    }, 1000);
  }
  function tick() {
    var b = $('[data-up="send"]');
    if (!b) return;
    if (state.left > 0) {
      b.disabled = true;
      b.textContent = T("uResend", "{n} 秒后可重发").replace("{n}", state.left);
    } else {
      b.disabled = false;
      b.textContent = T("uSend", "发送验证码");
    }
  }

  function errText(r, kind) {
    var b = r.body || {};
    if (r.status === 0) return T("uErrNet", "连不上服务器，检查网络后重试");
    if (isZh()) {
      if (b.message) return b.message;
      if (b.error && b.error !== "too_many_tries") return b.error;
    }
    if (r.status === 429) return T("uErrMany", "试太多次了，等一会儿再试");
    if (r.status === 401) return T("uErrBad", "邮箱或密码不对");
    if (kind === "code") return T("uErrCode", "验证码不对或已过期");
    if (kind === "email") return T("uEmailBad", "邮箱格式不对");
    return T("uErrBad", "邮箱或密码不对");
  }

  function refreshMe() {
    if (!state.token) return;
    api("GET", "/api/auth/me", null, state.token).then(function (r) {
      if (r.status === 200 && r.body && r.body.user) {
        state.user = r.body.user;
        save();
        paint();
        if (pop && !pop.hidden && view === "me") render();
      } else if (r.status === 401) {
        cleared();
        view = "form";
        paint();
        if (pop && !pop.hidden) render();
      }
    });
  }

  function sendCode() {
    var emEl = $("#up-email");
    var em = (emEl ? emEl.value : state.email || "").trim();
    state.email = em;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
      state.ok = ""; state.msg = T("uEmailBad", "邮箱格式不对");
      render();
      return;
    }
    var b = $('[data-up="send"]');
    if (b) { b.disabled = true; b.textContent = T("uSending", "发送中…"); }
    api("POST", "/api/auth/email/send", { email: em }).then(function (r) {
      if (r.status === 200) {
        state.msg = "";
        state.ok = T("uSent", "验证码已发到 {email}，10 分钟内有效").replace("{email}", em);
        render();
        startCount();
        var c = $("#up-code");
        if (c) c.focus();
      } else {
        state.ok = ""; state.msg = errText(r, "email");
        render();
      }
    });
  }

  function submitForm(e) {
    if (e) e.preventDefault();
    var isCode = state.tab === "code";
    var emEl = $("#up-email");
    var em = (emEl ? emEl.value : state.email || "").trim();
    state.email = em;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
      state.ok = ""; state.msg = T("uEmailBad", "邮箱格式不对");
      render();
      var f = $("#up-email"); if (f) f.focus();
      return;
    }
    var path, body, kind;
    if (isCode) {
      var cdEl = $("#up-code");
      var code = String((cdEl && cdEl.value) || "").replace(/\D/g, "");
      if (code.length !== 6) {
        state.ok = ""; state.msg = T("uCodeLen", "验证码是 6 位数字");
        render();
        return;
      }
      path = "/api/auth/email/verify"; body = { email: em, code: code }; kind = "code";
    } else {
      var pwEl = $("#up-pwd");
      var pw = pwEl ? pwEl.value : "";
      if (!pw) {
        state.ok = ""; state.msg = T("uFill", "请填邮箱和密码");
        render();
        return;
      }
      path = "/api/auth/login"; body = { email: em, password: pw }; kind = "pwd";
    }
    state.msg = ""; state.ok = "";
    var sb = $(".up-go");
    if (sb) { sb.disabled = true; sb.textContent = T("uLogging", "登录中…"); }
    api("POST", path, body).then(function (r) {
      if (r.status === 200 && r.body && r.body.token) {
        state.token = r.body.token;
        state.user = r.body.user || { email: em };
        save();
        view = "me";
        state.msg = ""; state.ok = "";
        paint();
        render();
        refreshMe();
        return;
      }
      state.ok = ""; state.msg = errText(r, kind);
      render();
    });
  }

  function doLogout() {
    var t = state.token;
    cleared();
    view = "form"; state.tab = "pwd"; state.msg = ""; state.ok = ""; state.left = 0;
    if (state.timer) { clearInterval(state.timer); state.timer = 0; }
    tick();
    paint();
    render();
    if (t) api("POST", "/api/auth/logout", {}, t);
  }

  function mergeCode(base, code) {
    return base + (base.indexOf("?") >= 0 ? "&" : "?") + "oauth=" + encodeURIComponent(code);
  }
  function loadingPage(w) {
    try {
      w.opener = null;
    } catch (e) {}
    try {
      var cs = getComputedStyle(document.body);
      w.document.title = "yukkof";
      w.document.body.style.cssText = "margin:0;font:15px/1.6 -apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif";
      w.document.body.style.background = cs.backgroundColor || "";
      w.document.body.style.color = cs.color || "";
      w.document.body.innerHTML = '<p style="padding:42px 32px;margin:0">' + esc(T("uOpening", "正在免登录打开…")) + '</p>';
    } catch (e) {}
  }
  function openWithSSO(a) {
    var href = a.getAttribute("href") || "";
    var sso = a.getAttribute("data-sso") || "";
    var w = null;
    try { w = window.open("about:blank", "_blank"); } catch (e) {}
    if (w) loadingPage(w);
    api("POST", "/api/auth/sso/code", {}, state.token).then(function (r) {
      if (r.status === 200 && r.body && r.body.code) {
        var target = mergeCode(sso || href, r.body.code);
        if (w) { try { w.location.replace(target); } catch (e) { location.href = target; } }
        else location.href = target;
        return;
      }
      if (r.status === 401) { cleared(); view = "form"; paint(); }
      if (w) { try { w.location.replace(href || sso); } catch (e) { location.href = href || sso; } }
      else location.href = (href || sso);
    });
  }

  function ensurePop() {
    if (pop) return;
    pop = document.createElement("div");
    pop.className = "user-pop";
    pop.id = "user-pop";
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-label", T("uTitle", "登录 yukkof 账号"));
    pop.hidden = true;
    host.appendChild(pop);
    pop.addEventListener("click", function (e) {
      var el = e.target && e.target.closest ? e.target.closest("[data-up]") : null;
      if (!el) return;
      var act = el.getAttribute("data-up");
      if (act === "tab") {
        state.tab = el.getAttribute("data-tab") === "code" ? "code" : "pwd";
        state.msg = ""; state.ok = "";
        render();
        var f = $("#up-email");
        if (f) { try { f.focus({ preventScroll: true }); } catch (e2) {} }
      } else if (act === "send") {
        sendCode();
      } else if (act === "logout") {
        doLogout();
      }
    });
    pop.addEventListener("submit", submitForm);
    pop.addEventListener("input", function (e) {
      if (e.target && e.target.id === "up-email") state.email = e.target.value;
    });
  }
  function openPop() {
    ensurePop();
    view = (state.token && state.user) ? "me" : "form";
    state.msg = ""; state.ok = "";
    pop.hidden = false;
    host.classList.add("open");
    render();
    paint();
    if (view === "form" && window.innerWidth > 700) {
      var f = $("#up-email");
      if (f) setTimeout(function () { try { f.focus({ preventScroll: true }); } catch (e) {} }, 30);
    }
  }
  function closePop() {
    if (!pop || pop.hidden) return;
    pop.hidden = true;
    host.classList.remove("open");
    paint();
  }

  load();
  paint();
  if (state.token) refreshMe();

  if (btn) {
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (pop && !pop.hidden) closePop(); else openPop();
    });
  }
  document.addEventListener("click", function (e) {
    if (!pop || pop.hidden) return;
    /* 用 composedPath：点了弹层里的按钮后可能已经把 innerHTML 重画过，e.target 已脱离文档 */
    var path = e.composedPath ? e.composedPath() : [];
    if (path.indexOf(host) >= 0 || host.contains(e.target)) return;
    var lp = document.getElementById("lang-pick");
    if (lp && path.indexOf(lp) >= 0) return; /* 在语言下拉里点选不算“点外面”，弹层留着并跟着换语言 */
    closePop();
  });
  document.addEventListener("keydown", function (e) {
    if ((e.key === "Escape" || e.key === "Esc") && pop && !pop.hidden) {
      closePop();
      if (btn) { try { btn.focus(); } catch (e2) {} }
    }
  });
  /* 网页版链接（顶栏 nw / 右栏 sapp-direct / 账号卡里的行）已登录时走一次性码免登录；没登录就按原链接打开 */
  document.addEventListener("click", function (e) {
    if (!(state.token && state.user)) return;
    var a = e.target && e.target.closest ? e.target.closest("a[data-sso]") : null;
    if (!a) return;
    e.preventDefault();
    if (pop && !pop.hidden) closePop();
    openWithSSO(a);
  });
  window.addEventListener("storage", function (e) {
    if (e.key === K_TOK || e.key === K_USR) {
      load();
      paint();
      if (pop && !pop.hidden) render();
    }
  });

  window.__userSync = function () {
    paint();
    if (pop && !pop.hidden) render();
  };
  var prevAfter = window.__afterLang;
  window.__afterLang = function (code) {
    if (prevAfter) { try { prevAfter(code); } catch (e) {} }
    window.__userSync();
  };
})();

/* SITE-TRACK-V1（2026-12-25）：主站匿名访问计数（给监控台「yukkof 主站」看 PV / UV / 热门页面 / 来源）。
   · 只在正式域名 yukkof.com 下发；本地预览、自动化测试不发
   · 不设 Cookie、不存 IP、不存浏览器标识（服务端只留按天汇总的数字 + 当天有效的去重号）
   · sendBeacon + text/plain，不触发跨域预检；用户开了 Do Not Track 就不发 */
(function () {
  try {
    if (navigator.webdriver) return;
    if (navigator.doNotTrack === "1" || window.doNotTrack === "1") return;
    var host = (location.hostname || "").toLowerCase();
    if (!/(^|\.)yukkof\.com$/.test(host)) return;
    var p = location.pathname || "/";
    if (p === "/index.html") p = "/";
    var id = "";
    try {
      if (/\/news\.html$/i.test(p)) {
        id = new URLSearchParams(location.search).get("id") || "";
      }
    } catch (e) {}
    if (id) p = p + "?id=" + encodeURIComponent(id);
    var ref = "_direct";
    try {
      if (document.referrer) {
        var rh = new URL(document.referrer).hostname.toLowerCase().replace(/^www\./, "");
        var self = host.replace(/^www\./, "");
        ref = (!rh || rh === self) ? "_internal" : rh;
      }
    } catch (e) {}
    var lang = "";
    try { lang = __ykStore.get("lang") || ""; } catch (e) {}
    if (!lang) {
      var dl = (document.documentElement.getAttribute("lang") || "").slice(0, 2).toLowerCase();
      if (dl) lang = dl;
    }
    var body = JSON.stringify({ p: p, r: ref, l: lang });
    var url = "https://todo.yukkof.com/api/track";
    if (navigator.sendBeacon) {
      navigator.sendBeacon(url, new Blob([body], { type: "text/plain;charset=UTF-8" }));
    } else {
      fetch(url, { method: "POST", mode: "no-cors", keepalive: true,
        headers: { "Content-Type": "text/plain;charset=UTF-8" }, body: body }).catch(function () {});
    }
  } catch (e) {}
})();

/* ============================================================
   TTS-1225：首页新闻朗读（浏览器自带 Web Speech API，完全免费，不联网服务、不花一分钱）
   · 每张卡片左下角一个单独朗读按钮（`.nspk`）：只读这一条，读完自动停
   · 新闻标题旁「朗读新闻」总按钮（#tts-all）：按当前版本 / 当前领域筛选，把卡片一条条读下去
   · 底部播放条：上一条 / 暂停继续 / 下一条 / 停止 + 当前第几条 + 进度条（拖动按句跳转）
   · 语音用系统 / 浏览器自带的语音（Windows 中文环境一般有 Microsoft Huihui / Xiaoxiao 等），
     离线也可用；找不到对应语种语音就用默认语音。
   ============================================================ */
(function () {
  var sec = document.getElementById("news");
  var synth = window.speechSynthesis;
  var Utter = window.SpeechSynthesisUtterance;
  var allBtn = document.getElementById("tts-all");
  if (!sec || !document.body.classList.contains("home")) return;
  if (!synth || !Utter || !allBtn) {
    if (allBtn) allBtn.hidden = true;
    Array.prototype.forEach.call(sec.querySelectorAll(".nspk"), function (b) { b.hidden = true; });
    return;
  }

  var SPEECH_LANG = {
    "zh-hans": "zh-CN", "zh-hant": "zh-TW", "zh": "zh-CN",
    en: "en-US", ja: "ja-JP", ko: "ko-KR", es: "es-ES", fr: "fr-FR",
    de: "de-DE", pt: "pt-BR", ru: "ru-RU", ar: "ar-SA"
  };
  var SVG_PREV = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="6" width="2.4" height="12" rx="1"/><path d="M19 6.8v10.4L9.5 12z"/></svg>';
  var SVG_NEXT = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="16.6" y="6" width="2.4" height="12" rx="1"/><path d="M5 6.8v10.4L14.5 12z"/></svg>';
  var SVG_PLAY = '<svg class="ic-play" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
  var SVG_PAUSE = '<svg class="ic-pause" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>';
  var SVG_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  function dict() { return window.__i18n || (window.__I18N && window.__I18N["zh-hans"]) || {}; }
  function t(key, fallback) {
    var d = dict();
    return d[key] || (window.__I18N && window.__I18N["zh-hans"] && window.__I18N["zh-hans"][key]) || fallback || key;
  }

  /* ---------- 语音列表 ---------- */
  var voices = [];
  /* TTS-META-1225：声音 / 语速偏好（localStorage 记住）；默认语速 1×，声音默认「自动」
     自动 = 优先挑该语种的在线语音（Edge 的 Online Natural / Chrome 的 Google 语音，音色明显好于本地），
     没有再退回本地语音（离线也能读）。 */
  var prefRate = 1;
  var prefVoice = "";
  var prefMode = "one"; /* TTS-MODE-1226：默认单条（播完停住），可在播放条里切成「自动下一条」 */
  try {
    var sr = parseFloat(__ykStore.get("ttsRate") || "1");
    if (isFinite(sr) && sr > 0) prefRate = sr;
    prefVoice = __ykStore.get("ttsVoice") || "";
    prefMode = __ykStore.get("ttsMode") === "all" ? "all" : "one";
  } catch (e) {}
  var RATES = [0.75, 1, 1.25, 1.5, 1.75, 2];

  function loadVoices() {
    try { voices = synth.getVoices() || []; } catch (e) { voices = []; }
  }
  loadVoices();
  if (synth.addEventListener) synth.addEventListener("voiceschanged", onVoicesChanged);
  else synth.onvoiceschanged = onVoicesChanged;
  function onVoicesChanged() {
    loadVoices();
    if (barEl) fillVoiceSel(active ? active.bcp : "zh-CN", true);
  }

  /* TTS-AUTO-ONLINE-1226（12-26 晚）：自动 = 优先在线语音（Edge Online Natural / Chrome Google 语音），
     没有在线才退回本地；用户手动选定的语音永远第一个用、下拉框也永远显示他选的那个（不再跳回「自动」）。
     某个声音这次没出声（onerror / 看门狗超时）只在本轮朗读里临时排到最后，下次重新开读 / 重新选它会再试。 */
  var badVoices = [];
  function voiceBase(v) {
    return String((v && v.lang) || "").replace("_", "-").toLowerCase();
  }
  function voiceOnline(v) { return v && v.localService === false; }
  function findVoice(uri) {
    if (!uri) return null;
    if (!voices.length) loadVoices();
    for (var i = 0; i < voices.length; i++) {
      if (voices[i].voiceURI === uri) return voices[i];
    }
    return null;
  }
  function isBadVoice(v) { return !!(v && badVoices.indexOf(v.voiceURI) >= 0); }
  function pickVoice(bcp) {
    if (!voices.length) loadVoices();
    var pv = findVoice(prefVoice);
    if (pv && !isBadVoice(pv)) return pv;
    return voiceChoices(bcp)[0] || null;
  }

  /* TTS-AUTO-ONLINE-1226：这个语种能用的语音顺序（去重）：
     用户选定的 → 在线精确 → 在线同语族 → 本地精确 → 本地同语族 → 其它任何语音 → null（系统默认）。
     自动就是「优先在线，没有在线才本地」；前一个不出声（onerror / 看门狗超时）就自动换下一个，保证点了喇叭一定读得出来。 */
  function voiceChoices(bcp) {
    if (!voices.length) loadVoices();
    var want = String(bcp || "zh-CN").toLowerCase(), base = want.split("-")[0];
    var out = [];
    function push(v) { if (v && out.indexOf(v) < 0) out.push(v); }
    var i, v, vl;
    var pv = findVoice(prefVoice);
    if (pv && !isBadVoice(pv)) push(pv);
    for (i = 0; i < voices.length; i++) { v = voices[i]; if (!isBadVoice(v) && voiceOnline(v) && voiceBase(v) === want) push(v); }
    for (i = 0; i < voices.length; i++) { v = voices[i]; vl = voiceBase(v); if (!isBadVoice(v) && voiceOnline(v) && vl !== want && vl.split("-")[0] === base) push(v); }
    for (i = 0; i < voices.length; i++) { v = voices[i]; if (!isBadVoice(v) && !voiceOnline(v) && voiceBase(v) === want) push(v); }
    for (i = 0; i < voices.length; i++) { v = voices[i]; vl = voiceBase(v); if (!isBadVoice(v) && !voiceOnline(v) && vl !== want && vl.split("-")[0] === base) push(v); }
    if (!out.length) {
      for (i = 0; i < voices.length; i++) { v = voices[i]; if (!isBadVoice(v)) push(v); }
    }
    out.push(null);
    return out;
  }

  function voiceList(bcp) {
    if (!voices.length) loadVoices();
    bcp = bcp || "zh-CN";
    var want = String(bcp).toLowerCase();
    var base = want.split("-")[0];
    var same = [], other = [];
    var arr = voices.slice().sort(function (a, b) {
      /* TTS-AUTO-ONLINE-1226：同语种精确匹配排最前 → 在线语音 → 本地语音 → 名字 */
      var ae = voiceBase(a) === want ? 0 : 1, be = voiceBase(b) === want ? 0 : 1;
      if (ae !== be) return ae - be;
      var ao = voiceOnline(a) ? 0 : 1, bo = voiceOnline(b) ? 0 : 1;
      if (ao !== bo) return ao - bo;
      return String(a.name || "").localeCompare(String(b.name || ""));
    });
    arr.forEach(function (v) {
      if (voiceBase(v).split("-")[0] === base) same.push(v);
      else other.push(v);
    });
    return same.length ? same : other;
  }

  function fillVoiceSel(bcp, force) {
    if (!els.voice) return;
    bcp = bcp || "zh-CN";
    if (!force && fillVoiceSel._bcp === bcp && fillVoiceSel._n === voices.length) return;
    fillVoiceSel._bcp = bcp;
    fillVoiceSel._n = voices.length;
    var sel = els.voice;
    while (sel.firstChild) sel.removeChild(sel.firstChild);
    var o0 = document.createElement("option");
    o0.value = "";
    o0.textContent = t("ttsVoiceAuto", "自动（优先在线）");
    sel.appendChild(o0);
    var list = voiceList(bcp);
    var has = false;
    function addVoiceOpt(v) {
      var o = document.createElement("option");
      o.value = v.voiceURI;
      o.textContent = String(v.name || v.voiceURI) + (voiceOnline(v) ? " · " + t("ttsOnline", "在线") : " · " + t("ttsLocal", "本地"));
      if (v.voiceURI === prefVoice) has = true;
      sel.appendChild(o);
    }
    list.forEach(addVoiceOpt);
    /* TTS-AUTO-ONLINE-1226：已选语音即使不在当前语种列表里也固定补进下拉并选中——绝不跳回「自动」 */
    var pvSel = findVoice(prefVoice);
    if (pvSel && !has) addVoiceOpt(pvSel);
    sel.value = has ? prefVoice : "";
  }

  /* ---------- 取卡片的朗读文本 ---------- */
  function cardEd(card) {
    var ed = card.closest ? card.closest(".ed") : null;
    var k = ed ? ed.getAttribute("data-ed") : "";
    if (!k && window.__ttsEdition) k = window.__ttsEdition();
    return k || "zh-hans";
  }
  function cardBcp(card) { return SPEECH_LANG[cardEd(card)] || "zh-CN"; }
  function cardTitle(card) {
    var el = card.querySelector(".ntitle");
    return el ? String(el.textContent || "").replace(/\s+/g, " ").trim() : "";
  }
  function cardText(card) {
    var title = cardTitle(card);
    var exc = String(card.getAttribute("data-exc") || "").replace(/\s+/g, " ").trim();
    if (!title && !exc) return "";
    var bcp = cardBcp(card);
    var cjk = /^(zh|ja)/.test(bcp);
    if (!exc || exc === title || (title && title.indexOf(exc) >= 0)) return title;
    return title + (cjk ? "。" : ". ") + exc;
  }
  function splitSentences(text, bcp) {
    var cjk = /^(zh|ja)/.test(bcp || "");
    var out = [], buf = "";
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      buf += ch;
      var end = false;
      if (cjk) {
        end = "。！？!?…؟\n".indexOf(ch) >= 0;
        if (!end && ch === "." && (i + 1 >= text.length || /\s/.test(text.charAt(i + 1)))) end = true;
      } else {
        end = ".!?…؟\n".indexOf(ch) >= 0;
        if (end && ch === "." && i + 1 < text.length && !/\s/.test(text.charAt(i + 1))) end = false;
      }
      if (end) {
        while (i + 1 < text.length && /["”’」』）)\]】]/.test(text.charAt(i + 1))) {
          i++;
          buf += text.charAt(i);
        }
        if (buf.trim()) out.push(buf.trim());
        buf = "";
      }
    }
    if (buf.trim()) out.push(buf.trim());
    if (!out.length && text.trim()) out.push(text.trim());
    return out;
  }
  function buildStory(card) {
    var bcp = cardBcp(card);
    var text = cardText(card);
    var chunks = splitSentences(text, bcp);
    var cum = [], acc = 0;
    for (var i = 0; i < chunks.length; i++) {
      cum.push(acc);
      acc += chunks[i].length;
    }
    return {
      card: card, bcp: bcp, title: cardTitle(card), text: text,
      chunks: chunks, cum: cum, total: Math.max(1, acc)
    };
  }

  /* ---------- 状态 ---------- */
  var active = null;       /* { playlist, index, mode:"all"|"one", card, bcp, title, chunks, cum, total, chunkIndex } */
  var token = 0;
  var utter = null;
  var playing = false;
  var paused = false;
  var ended = false;       /* 单条模式读完这一条：停住但留着播放条，可点上一条 / 下一条 / 重听 */
  var failed = false;      /* TTS-EDGE-1226：所有语音都试过还是不出声 → 播放条留着，显示「朗读失败」，可点重试 */
  var dragging = false;
  var barEl = null;
  var els = {};

  function savePref(k, v) {
    try { __ykStore.set(k, v); } catch (e) {}
  }

  function ensureBar() {
    if (barEl) return;
    barEl = document.createElement("div");
    barEl.className = "tts-bar";
    barEl.id = "tts-bar";
    barEl.hidden = true;
    barEl.setAttribute("role", "region");
    barEl.setAttribute("aria-label", t("ttsPlayAll", "朗读新闻"));
    var rateOpts = RATES.map(function (r) {
      return '<option value="' + r + '">' + r + "×</option>";
    }).join("");
    barEl.innerHTML =
      '<div class="tts-row">' +
        '<div class="tts-ctl">' +
          '<button class="tts-btn" type="button" data-act="prev">' + SVG_PREV + '</button>' +
          '<button class="tts-btn tts-main" type="button" data-act="toggle">' + SVG_PLAY + SVG_PAUSE + '</button>' +
          '<button class="tts-btn" type="button" data-act="next">' + SVG_NEXT + '</button>' +
        '</div>' +
        '<div class="tts-info"><div class="tts-title"></div><div class="tts-sub">' +
          '<span class="tts-count"></span><span class="tts-sep" aria-hidden="true">·</span><span class="tts-status"></span>' +
        '</div></div>' +
        '<button class="tts-btn tts-close" type="button" data-act="stop">' + SVG_X + '</button>' +
      '</div>' +
      '<div class="tts-bottom">' +
        '<input class="tts-progress" type="range" min="0" max="1000" step="1" value="0">' +
        '<div class="tts-opts">' +
          '<label class="tts-opt"><span class="tts-opt-k tts-voice-k"></span>' +
            '<select class="tts-sel tts-voice" aria-label="Voice"></select></label>' +
          '<label class="tts-opt"><span class="tts-opt-k tts-rate-k"></span>' +
            '<select class="tts-sel tts-rate" aria-label="Speed">' + rateOpts + '</select></label>' +
          '<label class="tts-opt"><span class="tts-opt-k tts-mode-k"></span>' +
            '<select class="tts-sel tts-mode" aria-label="Play mode">' +
              '<option value="all"></option><option value="one"></option>' +
            '</select></label>' +
        '</div>' +
      '</div>';
    document.body.appendChild(barEl);
    els.title = barEl.querySelector(".tts-title");
    els.count = barEl.querySelector(".tts-count");
    els.status = barEl.querySelector(".tts-status");
    els.prog = barEl.querySelector(".tts-progress");
    els.prev = barEl.querySelector('[data-act="prev"]');
    els.next = barEl.querySelector('[data-act="next"]');
    els.toggle = barEl.querySelector('[data-act="toggle"]');
    els.stop = barEl.querySelector('[data-act="stop"]');
    els.voice = barEl.querySelector(".tts-voice");
    els.rate = barEl.querySelector(".tts-rate");
    els.voiceK = barEl.querySelector(".tts-voice-k");
    els.rateK = barEl.querySelector(".tts-rate-k");
    els.mode = barEl.querySelector(".tts-mode");
    els.modeK = barEl.querySelector(".tts-mode-k");
    els.stop.setAttribute("aria-label", t("ttsStop", "停止朗读"));
    els.stop.setAttribute("title", t("ttsStop", "停止朗读"));

    /* 语速：先还原上次选的，再监听改动 */
    var rateVal = String(prefRate);
    var hasRate = false;
    Array.prototype.forEach.call(els.rate.options, function (o) {
      if (o.value === rateVal) hasRate = true;
    });
    if (!hasRate) {
      var extra = document.createElement("option");
      extra.value = rateVal;
      extra.textContent = prefRate + "×";
      els.rate.appendChild(extra);
    }
    els.rate.value = rateVal;
    els.rate.addEventListener("change", function () {
      prefRate = parseFloat(this.value) || 1;
      savePref("ttsRate", String(prefRate));
      reapplyLive();
    });
    /* 播放方式：自动下一条（连播）/ 只播这一条（播完停住，可手动上/下一条） */
    els.mode.value = prefMode;
    els.mode.addEventListener("change", function () {
      prefMode = this.value === "all" ? "all" : "one";
      savePref("ttsMode", prefMode);
      if (active) {
        active.mode = prefMode;
        updateUi();
      }
    });
    /* 声音：列出当前语种的系统语音（在线语音排前），选了记住 */
    els.voice.addEventListener("change", function () {
      prefVoice = this.value || "";
      savePref("ttsVoice", prefVoice);
      if (prefVoice) {
        var bi = badVoices.indexOf(prefVoice);
        if (bi >= 0) badVoices.splice(bi, 1);
      }
      reapplyLive();
    });

    barEl.addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-act]") : null;
      if (!b) return;
      var act = b.getAttribute("data-act");
      if (act === "toggle") togglePause();
      else if (act === "prev") prevStory();
      else if (act === "next") nextStory();
      else if (act === "stop") stopPlayback();
    });
    els.prog.addEventListener("input", function () {
      dragging = true;
      var v = parseInt(this.value, 10) || 0;
      this.style.setProperty("--p", (v / 10).toFixed(1) + "%");
    });
    els.prog.addEventListener("change", function () {
      var v = parseInt(this.value, 10) || 0;
      dragging = false;
      seekTo(v / 1000);
    });
  }

  /* 改了语速 / 换了声音：正在读的话从这一句开头用新参数重读（暂停 / 已读完状态只记偏好） */
  function reapplyLive() {
    if (!active || !playing || paused || ended) return;
    cancelCurrent();
    speakChunk(40);
  }

  function setProgress(frac) {
    if (!els.prog) return;
    frac = Math.max(0, Math.min(1, isFinite(frac) ? frac : 0));
    if (!dragging) {
      els.prog.value = String(Math.round(frac * 1000));
      els.prog.style.setProperty("--p", (frac * 100).toFixed(1) + "%");
    }
    els.prog.setAttribute("aria-valuetext", Math.round(frac * 100) + "%");
  }

  function cancelCurrent() {
    token++;
    if (utter) {
      utter.onend = null;
      utter.onboundary = null;
      utter.onerror = null;
      utter = null;
    }
    try { synth.cancel(); } catch (e) {}
    playing = false;
  }

  function cardSpeaker(card) {
    return card ? card.querySelector(".nspk") : null;
  }

  function updateUi() {
    if (!barEl) return;
    var on = !!active;
    var isPlaying = !!(on && playing && !paused);
    if (on) {
      if (els.title) els.title.textContent = active.title || "";
      if (els.count) els.count.textContent = (active.index + 1) + " / " + active.playlist.length;
      if (els.status) {
        els.status.textContent = failed ? t("ttsFail", "朗读失败，点重试") : ended ? t("ttsDone", "已读完") : paused ? t("ttsPaused", "已暂停") : t("ttsReading", "朗读中");
      }
      barEl.classList.toggle("is-playing", isPlaying);
      /* 朗读失败时先把卡片上的「朗读中」小标摘掉（重试成功再挂回去） */
      if (active.card) {
        if (failed) active.card.removeAttribute("data-tts-badge");
        else active.card.setAttribute("data-tts-badge", t("ttsReading", "朗读中"));
      }
      if (els.toggle) {
        var tl = (failed || ended) ? t("ttsReplay", "重听") : paused ? t("ttsPlay", "继续") : t("ttsPause", "暂停");
        els.toggle.setAttribute("aria-label", tl);
        els.toggle.setAttribute("title", tl);
      }
      if (els.prev) {
        els.prev.disabled = active.index <= 0;
        var pl = t("ttsPrev", "上一条");
        els.prev.setAttribute("aria-label", pl);
        els.prev.setAttribute("title", pl);
      }
      if (els.next) {
        els.next.disabled = active.index >= active.playlist.length - 1;
        var nl = t("ttsNext", "下一条");
        els.next.setAttribute("aria-label", nl);
        els.next.setAttribute("title", nl);
      }
    }
    /* 单条按钮状态 */
    Array.prototype.forEach.call(sec.querySelectorAll(".nspk"), function (b) {
      var card = b.closest ? b.closest(".ncard") : null;
      var cur = !!(active && active.card === card);
      b.classList.toggle("is-playing", cur && isPlaying);
      b.setAttribute("aria-pressed", String(cur && !paused && !ended));
    });
    /* 总按钮状态 */
    var allOn = !!(active && active.mode === "all" && playing && !paused);
    allBtn.classList.toggle("is-on", !!active && active.mode === "all");
    allBtn.classList.toggle("is-playing", allOn);
    allBtn.setAttribute("aria-pressed", String(allOn));
  }
  function markReading(card) {
    var lab = t("ttsReading", "朗读中");
    Array.prototype.forEach.call(sec.querySelectorAll(".ncard.is-reading"), function (c) {
      if (c !== card) {
        c.classList.remove("is-reading");
        c.removeAttribute("data-tts-badge");
      }
    });
    if (card) {
      card.classList.add("is-reading");
      card.setAttribute("data-tts-badge", lab);
    }
  }

  function showBar() {
    ensureBar();
    barEl.hidden = false;
    document.body.classList.add("tts-open");
    barEl.setAttribute("aria-label", t("ttsPlayAll", "朗读新闻"));
    var sl = t("ttsStop", "停止朗读");
    if (els.stop) { els.stop.setAttribute("aria-label", sl); els.stop.setAttribute("title", sl); }
    refreshOptLabels();
    fillVoiceSel(active ? active.bcp : "zh-CN");
  }

  /* 「声音 / 语速」两个下拉的标题与无障碍文案（随语种切换） */
  function refreshOptLabels() {
    if (!barEl) return;
    var vk = t("ttsVoice", "声音"), rk = t("ttsRate", "语速");
    if (els.voiceK) els.voiceK.textContent = vk;
    if (els.rateK) els.rateK.textContent = rk;
    if (els.voice) els.voice.setAttribute("aria-label", vk);
    if (els.rate) els.rate.setAttribute("aria-label", rk);
    var mk = t("ttsMode", "播放");
    if (els.modeK) els.modeK.textContent = mk;
    if (els.mode) {
      els.mode.setAttribute("aria-label", mk);
      var cur = active ? active.mode : prefMode;
      Array.prototype.forEach.call(els.mode.options, function (o) {
        o.textContent = o.value === "all" ? t("ttsModeAll", "自动下一条") : t("ttsModeOne", "只播这一条");
      });
      els.mode.value = cur === "all" ? "all" : "one";
    }
  }

  /* TTS-EDGE-1226：所有候选语音都试过仍不出声 → 不静悄悄关掉播放条，留着显示「朗读失败」
     （再点播放键 = 重试；关掉 = 停止）。 */
  function ttsFail() {
    cancelCurrent();
    paused = false;
    ended = false;
    failed = true;
    updateUi();
  }

  /* 读当前这一句：语音按 voiceChoices 顺序一个个试，前一个没出声（onerror / 看门狗超时）自动换下一个 */
  function speakAttempt(delay) {
    if (!active) return;
    var myToken = token;
    var chunk = active.chunks[active.chunkIndex];
    var cands = voiceChoices(active.bcp);
    /* TTS-AUTO-ONLINE-1226：按「这一句试过哪些声音」挑下一个候选，而不是拿会变的列表下标去推
       （坏声音被移出候选列表后下标会错位、跳过下一个在线语音） */
    var tried = active.tried || (active.tried = []);
    var v = null, vkey = "__default__";
    var idx = 0;
    for (; idx < cands.length; idx++) {
      var cv = cands[idx];
      var ck = cv ? (cv.voiceURI || cv.name) : "__default__";
      if (tried.indexOf(ck) < 0) { v = cv; vkey = ck; break; }
    }
    if (idx >= cands.length) { ttsFail(); return; }
    var u = new Utter(chunk);
    u.lang = active.bcp;
    if (v) u.voice = v;
    u.rate = prefRate || 1;
    u.pitch = 1;
    u.volume = 1;
    setProgress(active.cum[active.chunkIndex] / active.total);
    var started = false, done = false, watch = 0;
    function clearWatch() { if (watch) { clearTimeout(watch); watch = 0; } }
    function retryNext() {
      if (done || myToken !== token || !active) return;
      done = true;
      clearWatch();
      u.onstart = u.onend = u.onerror = u.onboundary = null;
      if (utter === u) utter = null;
      try { synth.cancel(); } catch (e) {}
      if (tried.indexOf(vkey) < 0) tried.push(vkey);
      /* 这个声音本轮不出声：临时记坏（下次重读 / 手动重选会再试），本句换下一个候选 */
      if (v && v.voiceURI && badVoices.indexOf(v.voiceURI) < 0) badVoices.push(v.voiceURI);
      var more = false;
      for (var ci = 0; ci < cands.length; ci++) {
        var ck2 = cands[ci] ? (cands[ci].voiceURI || cands[ci].name) : "__default__";
        if (tried.indexOf(ck2) < 0) { more = true; break; }
      }
      if (more) {
        /* 给引擎一点时间清场再开口（Edge 连续 cancel→speak 太快会吞掉第一句） */
        setTimeout(function () { if (myToken === token && active) speakAttempt(40); }, 90);
      } else {
        ttsFail();
      }
    }
    u.onstart = function () {
      if (myToken !== token || done) return;
      started = true;
      clearWatch();
    };
    u.onboundary = function (e) {
      if (myToken !== token || !active || done) return;
      if (typeof e.charIndex === "number" && e.charIndex >= 0) {
        var frac = (active.cum[active.chunkIndex] + Math.min(e.charIndex, chunk.length)) / active.total;
        setProgress(frac);
      }
    };
    u.onend = function () {
      if (myToken !== token || !active || done) return;
      done = true;
      clearWatch();
      utter = null;
      active.chunkIndex++;
      if (active.chunkIndex >= active.chunks.length) {
        setProgress(1);
        playing = false;
        if (active.mode === "one") finishSingle();
        else nextStory();
      } else {
        setProgress(active.cum[active.chunkIndex] / active.total);
        speakChunk(0);
      }
    };
    u.onerror = function (e) {
      if (myToken !== token || done) return;
      var err = e && e.error ? e.error : "";
      if (err === "interrupted" || err === "canceled") return;  /* 我们自己 cancel 的，不算失败 */
      retryNext();
    };
    utter = u;
    playing = true;
    paused = false;
    failed = false;
    updateUi();
    var go = function () {
      if (myToken !== token || done) return;
      try { synth.speak(u); } catch (e) { retryNext(); return; }
      /* 看门狗：等太久还没开口（在线语音断网 / 引擎卡住）→ 当这个语音不出声，换下一个 */
      clearWatch();
      watch = setTimeout(function () {
        if (myToken !== token || done || started) return;
        retryNext();
      }, voiceOnline(v) ? 6000 : 3400);
    };
    if (delay) setTimeout(go, delay);
    else go();
  }

  function speakChunk(delay) {
    if (!active) return;
    if (active.chunkIndex >= active.chunks.length) {
      if (active.mode === "one") finishSingle();
      else nextStory();
      return;
    }
    active.voiceTry = 0;   /* 新的一句：从头按候选顺序试 */
    active.tried = [];     /* TTS-AUTO-ONLINE-1226：新的一句清空「这一句试过的声音」 */
    speakAttempt(delay || 0);
  }

  function loadStory(idx, startChunk, delay) {
    if (!active) return;
    if (idx < 0 || idx >= active.playlist.length) {
      stopPlayback();
      return;
    }
    active.index = idx;
    var card = active.playlist[idx];
    if (window.__ttsEnsure) window.__ttsEnsure(card);
    var st = buildStory(card);
    if (!st.chunks.length) {
      if (idx + 1 < active.playlist.length) {
        active.index = idx + 1;
        loadStory(idx + 1, 0, 0);
      } else {
        stopPlayback();
      }
      return;
    }
    active.card = card;
    active.bcp = st.bcp;
    active.title = st.title;
    active.chunks = st.chunks;
    active.cum = st.cum;
    active.total = st.total;
    active.chunkIndex = Math.max(0, Math.min(startChunk || 0, st.chunks.length - 1));
    failed = false;
    markReading(card);
    showBar();
    setProgress(active.cum[active.chunkIndex] / active.total);
    /* TTS-EDGE-1226：卡片本来就在视野里（点了它自己的小喇叭）就别滚屏，免得像「跳去打开文章」；
       只有读的卡片在屏幕外（自动下一条）才滚到中间 */
    var inView = false;
    try {
      var rc = card.getBoundingClientRect();
      inView = rc.top >= 84 && rc.bottom <= window.innerHeight - 110;
    } catch (e) {}
    if (!inView) {
      try {
        card.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch (e2) {
        try { card.scrollIntoView(); } catch (e3) {}
      }
    }
    speakChunk(delay || 0);
  }

  function startPlaylist(cards, startIdx, mode) {
    var list = (cards || []).filter(function (c) {
      return c && (cardTitle(c) || String(c.getAttribute("data-exc") || "").trim());
    });
    if (!list.length) return;
    cancelCurrent();
    badVoices = [];   /* TTS-AUTO-ONLINE-1226：每次重新开读都从头按「选定的 → 在线 → 本地」再试 */
    paused = false;
    ended = false;
    failed = false;
    var useMode = mode === "all" || mode === "one" ? mode : prefMode;
    prefMode = useMode;
    savePref("ttsMode", prefMode);
    active = {
      playlist: list,
      index: Math.max(0, Math.min(startIdx || 0, list.length - 1)),
      mode: useMode,
      card: null, bcp: "zh-CN", title: "", chunks: [], cum: [], total: 1, chunkIndex: 0
    };
    /* 给 Chrome 一点时间处理 cancel，再开口（否则偶尔第一句不出声） */
    loadStory(active.index, 0, 60);
  }

  /* 单条模式读完这一条：停住但留着播放条，可手动点上一条 / 下一条 / 重听 */
  function finishSingle() {
    if (!active) return;
    setProgress(1);
    cancelCurrent();
    ended = true;
    paused = false;
    updateUi();
  }

  function nextStory() {
    if (!active) return;
    if (active.index + 1 < active.playlist.length) {
      cancelCurrent();
      paused = false;
      ended = false;
      failed = false;
      loadStory(active.index + 1, 0, 40);
    } else {
      stopPlayback();
    }
  }

  function prevStory() {
    if (!active) return;
    cancelCurrent();
    paused = false;
    ended = false;
    failed = false;
    if (active.index > 0) loadStory(active.index - 1, 0, 40);
    else loadStory(0, 0, 40);
  }

  function seekTo(frac) {
    if (!active) return;
    frac = Math.max(0, Math.min(1, frac || 0));
    var pos = frac * active.total;
    var idx = 0;
    for (var i = 0; i < active.cum.length; i++) {
      if (active.cum[i] <= pos) idx = i;
      else break;
    }
    var wasPaused = paused;
    cancelCurrent();
    ended = false;
    failed = false;
    active.chunkIndex = idx;
    setProgress(active.cum[idx] / active.total);
    if (wasPaused) {
      paused = true;
      playing = false;
      updateUi();
    } else {
      paused = false;
      speakChunk(40);
    }
  }

  function togglePause() {
    if (!active) return;
    if (ended || failed) {
      /* 读完这一条后按「重听」：本条从头再读；朗读失败后按「重试」：从这一句再试 */
      if (ended) { active.chunkIndex = 0; setProgress(0); }
      ended = false;
      failed = false;
      paused = false;
      active.voiceTry = 0;
      active.tried = [];
      speakChunk(60);
      return;
    }
    if (paused) {
      paused = false;
      speakChunk(60);
    } else {
      cancelCurrent();
      paused = true;
      playing = false;
      updateUi();
    }
  }

  function stopPlayback() {
    cancelCurrent();
    active = null;
    paused = false;
    playing = false;
    ended = false;
    failed = false;
    Array.prototype.forEach.call(sec.querySelectorAll(".ncard.is-reading"), function (c) {
      c.classList.remove("is-reading");
      c.removeAttribute("data-tts-badge");
    });
    if (barEl) {
      barEl.hidden = true;
      barEl.classList.remove("is-playing");
    }
    document.body.classList.remove("tts-open");
    if (els.prog) {
      els.prog.value = "0";
      els.prog.style.setProperty("--p", "0%");
    }
    updateUi();
  }
  window.__ttsStop = stopPlayback;

  function refreshLabels() {
    var al = t("ttsPlayAll", "朗读新闻");
    allBtn.setAttribute("aria-label", al);
    allBtn.setAttribute("title", al);
    var ll = t("ttsListen", "朗读这条新闻");
    Array.prototype.forEach.call(sec.querySelectorAll(".nspk"), function (b) {
      b.setAttribute("aria-label", ll);
      b.setAttribute("title", ll);
    });
    if (barEl) {
      barEl.setAttribute("aria-label", al);
      var sl = t("ttsStop", "停止朗读");
      if (els.stop) { els.stop.setAttribute("aria-label", sl); els.stop.setAttribute("title", sl); }
      refreshOptLabels();
      var bcp = active ? active.bcp : (window.__ttsEdition ? (SPEECH_LANG[window.__ttsEdition()] || "zh-CN") : "zh-CN");
      fillVoiceSel(bcp, true);
      if (active && active.card) active.card.setAttribute("data-tts-badge", t("ttsReading", "朗读中"));
      updateUi();
    }
  }

  /* 总按钮：按当前筛选 / 版本把卡片一条条读下去；再点一次暂停 / 继续 */
  allBtn.addEventListener("click", function () {
    if (active && active.mode === "all") {
      togglePause();
      return;
    }
    var list = window.__ttsList ? window.__ttsList() : [];
    startPlaylist(list, 0, "all");
  });

  /* 单条按钮（事件委托，卡片都是链接，必须拦住默认跳转）
     TTS-EDGE-1226：小喇叭是圆角圆点，点在圆点边角 / 旁边几像素在 Edge 里会漏到外层 <a> 上直接打开文章
     → 这里把「鼠标点在喇叭图标外圈 8px 以内」也算点喇叭，一律拦住不跳转、直接朗读。 */
  function speakTarget(e) {
    var t = e.target;
    var b = t && t.closest ? t.closest(".nspk") : null;
    if (b) return b;
    if (e.type !== "click") return null;
    if (typeof e.clientX !== "number" || typeof e.clientY !== "number") return null;
    var card = t && t.closest ? t.closest(".ncard") : null;
    if (!card) return null;
    var s = card.querySelector(".nspk");
    if (!s) return null;
    var r = s.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    /* 左边是「时间」文字（隔 5px），左边只放宽 3px，其余方向放宽 8px */
    if (e.clientX >= r.left - 3 && e.clientX <= r.right + 8 &&
        e.clientY >= r.top - 8 && e.clientY <= r.bottom + 8) return s;
    return null;
  }
  function onSpeakActivate(e) {
    var b = e.type === "keydown" ? (e.target && e.target.closest ? e.target.closest(".nspk") : null) : speakTarget(e);
    if (!b) return;
    if (e.type === "keydown" && !(e.key === "Enter" || e.key === " " || e.key === "Spacebar")) return;
    e.preventDefault();
    e.stopPropagation();
    var card = b.closest ? b.closest(".ncard") : null;
    if (!card) return;
    if (active && active.card === card) {
      togglePause();
      return;
    }
    /* 从某条卡片开始读：是否继续下一条由播放条里的「播放方式」决定（默认只播这一条） */
    var list = window.__ttsList ? window.__ttsList() : [card];
    var idx = list.indexOf(card);
    if (idx < 0) { list = [card]; idx = 0; }
    startPlaylist(list, idx, prefMode);
  }
  sec.addEventListener("click", onSpeakActivate, true);
  sec.addEventListener("keydown", onSpeakActivate, true);

  /* 语言切换时刷新按钮文案 */
  var prevAfter = window.__afterLang;
  window.__afterLang = function (code) {
    if (prevAfter) prevAfter(code);
    refreshLabels();
  };
  refreshLabels();

  window.addEventListener("beforeunload", function () {
    try { synth.cancel(); } catch (e) {}
  });
})();

/* APPS-OVERVIEW-1225：我的软件总览页（apps.html）顶栏高亮「我的软件」 */
(function () {
  if (!document.body || !document.body.classList.contains("apps-page")) return;
  var a = document.querySelector('.nav-links a[data-i18n="navApps"]');
  if (a) a.classList.add("is-active");
})();


/* ---------------- 详情页 · 宣传视频：国内自动哔哩哔哩 / 国外自动 YouTube（可手动切换） ---------------- */
(function () {
  var box = document.querySelector("[data-pv]");
  if (!box) return;
  var tabs = Array.prototype.slice.call(box.querySelectorAll("[data-pv-tab]"));
  var panels = Array.prototype.slice.call(box.querySelectorAll("[data-pv-panel]"));
  var cur = "";

  function guessPlat() {
    var tz = "", lang = "";
    try { tz = String(Intl.DateTimeFormat().resolvedOptions().timeZone || ""); } catch (e) {}
    try { lang = String((navigator.language || (navigator.languages && navigator.languages[0]) || "")).toLowerCase(); } catch (e) {}
    /* 中国大陆时区 → 哔哩哔哩；港澳台及其它地区 → YouTube */
    if (/^(asia\/(shanghai|chongqing|harbin|urumqi|kashgar|kaxgar)|prc)$/i.test(tz)) return "bilibili";
    if (!tz && /^zh(-|$)/.test(lang)) {
      try { if (new Date().getTimezoneOffset() === -480) return "bilibili"; } catch (e) {}
    }
    return "youtube";
  }

  function show(plat) {
    if (plat === cur) return;
    cur = plat;
    tabs.forEach(function (t) {
      var on = t.getAttribute("data-pv-tab") === plat;
      t.setAttribute("aria-selected", String(on));
      t.setAttribute("tabindex", on ? "0" : "-1");
    });
    panels.forEach(function (p) {
      p.hidden = p.getAttribute("data-pv-panel") !== plat;
    });
  }

  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () {
      show(t.getAttribute("data-pv-tab"));
    });
    t.addEventListener("keydown", function (ev) {
      if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") return;
      ev.preventDefault();
      var n = (i + (ev.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
      tabs[n].focus();
      show(tabs[n].getAttribute("data-pv-tab"));
    });
  });

  function play(frame) {
    if (!frame || frame.classList.contains("pv-on")) return;
    var yt = frame.getAttribute("data-pv-yt") || "";
    var bv = frame.getAttribute("data-pv-bv") || "";
    var src = "";
    if (yt) {
      src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(yt) +
        "?autoplay=1&rel=0&modestbranding=1&playsinline=1";
    } else if (bv) {
      src = "https://player.bilibili.com/player.html?bvid=" + encodeURIComponent(bv) +
        "&page=1&autoplay=1&high_quality=1&danmaku=0";
    }
    if (!src) return;
    var f = document.createElement("iframe");
    f.className = "pv-iframe";
    f.src = src;
    f.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen");
    f.setAttribute("allowfullscreen", "");
    f.setAttribute("frameborder", "0");
    f.setAttribute("title", frame.getAttribute("aria-label") || "Video");
    frame.classList.add("pv-on");
    frame.appendChild(f);
  }

  box.addEventListener("click", function (ev) {
    var el = ev.target;
    while (el && el !== box && !(el.classList && el.classList.contains("pv-frame"))) el = el.parentNode;
    if (!el || el === box) return;
    play(el);
  });
  box.addEventListener("keydown", function (ev) {
    if (ev.key !== "Enter" && ev.key !== " ") return;
    var el = ev.target;
    if (el && el.classList && el.classList.contains("pv-frame")) {
      ev.preventDefault();
      play(el);
    }
  });

  show(guessPlat());
})();
