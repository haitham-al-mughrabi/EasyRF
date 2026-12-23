(() => {
  "use strict";

  const REPO = "haitham-al-mughrabi/Robo-H";
  const RELEASES_URL = `https://github.com/${REPO}/releases`;
  const LATEST_RELEASE_URL = `${RELEASES_URL}/latest`;
  const API_LATEST = `https://api.github.com/repos/${REPO}/releases/latest`;
  const root = document.documentElement;

  // ---------- Arabic translations ----------
  const AR_TITLE = "Robo-H — مساحة عمل Robot Framework لسطح المكتب";
  const AR_DESC =
    "Robo-H هي مساحة عمل سطح مكتب أصلية لـ Robot Framework: تحقق من طبقات Page-Object، تحرير ذكي، تشغيل الاختبارات، تشخيصات، أدوات بيانات وتحديثات موقّعة تلقائية.";

  const AR_TEXT = {
    ".skip-link": "تخطَّ إلى المحتوى",
    ".nav a[href='#features']": "المميزات",
    ".nav a[href='#workflow']": "سير العمل",
    ".nav a[href='#download']": "التنزيل",
    ".nav a[href='#faq']": "الأسئلة الشائعة",
    ".header-actions .btn.primary": "تنزيل",
    ".hero-actions .btn.ghost.btn-lg span": "عرض على GitHub",
    ".hero-meta .meta-item": ["تحديثات موقّعة داخلية", "محلي أولاً · بلا تتبّع"],
    ".hero-badge.hb-left b": "قواعد الطبقات سليمة",
    ".hero-badge.hb-left small": "0 مخالفة في Checkout.robot",
    ".hero-badge.hb-right b": "تم حلّ الاستيراد",
    ".hero-badge.hb-right small": "POM/Keywords/UI/Pages",
    ".m-item b": ["تحقق من الطبقات", "محرر يفهم RF", "تشغيل وتشخيص", "جسر المتصفح"],
    ".m-item span": [
      "Generic ← Pages ← Modules",
      "إكمال · تلميح · رموز",
      "نتائج · سجلات · نقاط توقف",
      "محددات من التبويبات الحية",
    ],
    "#features .kicker": "مصمم لمشاريع RF الحقيقية",
    "#features .section-head h2": "كل ما يحيط بمجموعتك، في نافذة واحدة.",
    "#features .section-head p":
      "Robo-H ليس مجرد محرر نصوص بتلوين قواعد. إنه يفهم ملفات Robot Framework وطبقات Page-Object والأدوات اليومية حول مشروع الاختبار.",
    ".feature-card h3": [
      "طبقات من البداية",
      "محرر يعرف Robot Framework",
      "تشغيل وتصحيح وفرز",
      "حفظ نظيف وفروقات واضحة",
      "ملفات بيانات وأدوات عملية",
      "المتصفح والذكاء الاصطناعي بظروفك",
    ],
    ".workflow-copy .kicker": "سير عمل أهدأ",
    ".workflow-copy h2": "من هيكل المشروع إلى تشغيل ناجح، بلا عمل زائد.",
    ".step h3": [
      "ابدأ من هيكلك",
      "تنقّل بسرعة أفكارك",
      "شغّل وأصلح بسرعة",
      "حافظ على صحة الكود",
    ],
    ".step p": [
      "افتح مشروع Robot Framework موجوداً أو أنشئ مشروعاً جديداً باستيرادات نسبية للجذر ومجلدات POM وملفات resource وإعدادات جاهزة.",
      "تعريفات Cmd/Ctrl+Click، المخطط، رموز مساحة العمل، الانتقال إلى اختبار/رمز، المراجع، إعادة التسمية، تسلسل النداءات واختصارات لا تعطلك.",
      "رتّب المجموعات، راقب النتائج تتحدث، راجع السجلات/التقارير وانتقل إلى الفشل. تشخيصات الطبقات وRF تشير إلى السطر بدقة قبل التشغيل.",
      "استخدم الإصلاحات السريعة، نظّم الاستيرادات، اعثر على الكلمات والمتغيرات غير المستخدمة، افحص التكرار وحافظ على تنسيق موحّد في المشروع.",
    ],
    ".floating-card.fc-one b": "قواعد الطبقات",
    ".floating-card.fc-one small": "0 مخالفة في الملف الحالي",
    ".floating-card.fc-two b": "تم حلّ الاستيراد",
    ".floating-card.fc-two small": "POM/Keywords/UI/Pages",
    "#download .kicker": "التنزيل",
    "#download .section-head h2": "احصل على Robo-H لسطح مكتبك.",
    '.download-card[data-platform="mac"] p':
      "إصدارات Apple Silicon وIntel. موقّعة توقيعاً مؤقتاً؛ قد يتطلب التشغيل الأول موافقة من الخصوصية والأمان.",
    '.download-card[data-platform="windows"] p':
      "مثبّت 64-بت (NSIS). يثبّت لكل مستخدم ويدعم تحديثات صامتة داخلية.",
    '.download-card[data-platform="linux"] p':
      "نوصي بـ AppImage للتحديثات التلقائية؛ تتوفر أيضاً حزم .deb و.rpm.",
    ".release-box > a.btn": "كل الإصدارات ↗",
    "#faq .kicker": "معلومات مفيدة",
    "#faq .section-head h2": "أسئلة قبل التثبيت.",
    ".faq-list summary": [
      "ما الذي أحتاج تثبيته لتشغيل الاختبارات في Robo-H؟",
      "هل يرسل Robo-H الكود الخاص بي إلى أي مكان؟",
      "كيف تعمل التحديثات التلقائية؟",
      "لماذا يظهر تحذير «مطوّر غير معرّف» على macOS؟",
      "أي صيغة Linux أختار؟",
      "هل Robo-H مفتوح المصدر؟",
    ],
    ".cta-card .kicker": "جاهز عندما تكون جاهزاً",
    ".cta-card h2": "وفّر وقتك في الصراع مع المحرر.",
    ".cta-card p": "نزّل Robo-H، افتح مساحة عمل Robot Framework، ودع المحرر يواكب مجموعاتك.",
    ".cta-actions .btn.primary": "تنزيل Robo-H",
    ".cta-actions .btn.ghost": "تصفّح على GitHub",
    ".footer-brand p": "مساحة عمل Robot Framework لماك وويندوز ولينكس. محلية أولاً وسريعة وعملية.",
    ".footer-col h4": ["المنتج", "المشروع", "التواصل"],
    '.footer-col a[href="#features"]': "المميزات",
    '.footer-col a[href="#workflow"]': "سير العمل",
    '.footer-col a[href="#download"]': "التنزيل",
    '.footer-col a[href*="/releases"]': "الإصدارات",
    '.footer-col a[href$="/LICENSE"]': "الترخيص",
    '.footer-col a[href$="/PRIVACY.md"]': "الخصوصية",
    '.footer-col a[href$="/TERMS.md"]': "الشروط",
    '.footer-col a[href$="/TRADEMARK.md"]': "العلامة التجارية",
    ".footer-bottom span:last-child": "Robo-H برنامج مملوك · مبني بـ Tauri + React",
  };

  const AR_HTML = {
    ".eyebrow": '<span class="pulse-dot"></span> مساحة عمل Robot Framework · macOS · Windows · Linux',
    ".hero h1": 'ابنِ مجموعات Robot Framework التي يمكنك <span class="grad">صيانتها فعلاً.</span>',
    ".lede":
      "يجمع Robo-H بين مساحة عمل Page-Object منظمة، تحريراً ذكياً لـ Robot Framework، تشغيل الاختبارات، التشخيصات وأدوات بيانات عملية في تطبيق سطح مكتب أصلي وسريع.",
    ".feature-card p": [
      "يفرض هيكل Page-Object أثناء التحرير: Generic ← Pages ← Modules، وCalls ← Actions، واختبارات تستخدم Modules/Actions فقط. تظهر المخالفات مباشرة وفي لوحة المشكلات.",
      "إكمال ذكي حسب السياق، مساعدة التوقيع، توثيق عند التحويم، مخطط، مسارات، طي، مقتطفات، Smart Enter وإصلاحات سريعة تناسب صيغة Robot Framework الحقيقية.",
      "شغّل المجموعات أو اختباراً واحداً تحت المؤشر، استخدم قائمة التشغيل، راقب الحالة والتقارير، ضع نقاط توقف، أعد تشغيل الفشل وانتقل مباشرةً إلى السطر الفاشل.",
      "تنسيق ومحاذاة وإزالة مسافات وتوحيد وتنظيم استيرادات عند الحفظ الصريح — مع تجاوزات اختيارية لكل ملف عبر <code>.editorconfig</code>. ويطبّق «حفظ الكل» القواعد نفسها.",
      "تحقق ونسّق وحوّل JSON/YAML/TOML/INI/CSV/Markdown/XML وDocker/Compose وrequirements وlockfiles ومتغيرات Python وshell والمزيد — من لوحة الأوامر أو قائمة السياق.",
      "اربط إضافة المتصفح لفحص المحددات من التبويبات الحية. استخدم مزوّد ذكاء اصطناعي تختاره (بما في ذلك Ollama المحلي) أو لا تستخدمه إطلاقاً — الذكاء الاصطناعي اختياري دائماً.",
    ],
    ".app-caption": [
      '<i class="cap-dot blue"></i> محرر يفهم RF',
      '<i class="cap-dot purple"></i> تشخيصات مباشرة',
      '<i class="cap-dot green"></i> نتائج تشغيل حية',
      '<i class="cap-dot amber"></i> أدوات بيانات مدمجة',
      '<i class="cap-dot blue"></i> عرض تجريبي تفاعلي — انقر على الملفات والتبويبات والأسطر',
    ],
    ".update-note span":
      "<b>ثبّت مرة، ثم تحديث تلقائي.</b> كل إصدار موقّع ومُتحقق منه. بعد التثبيت اليدوي الأول، يمكن للإصدارات القادمة التحديث في مكانها من <b>الإعدادات ← التحديثات</b> أو شريط بدء التشغيل.",
    ".faq-list details p": [
      "يدير Robo-H المشاريع ويشغّل الأدوات على جهازك. للتشغيل ستحتاج Python مع Robot Framework (وأي مكتبات تستخدمها مجموعتك مثل Browser). اضبط مسار Python في التطبيق أو لوحة البيئة.",
      "لا. تبقى المشاريع والملفات والإعدادات والسجل والتقارير على جهازك. لا يُستخدم الاتصال بالشبكة إلا عند فتح التوثيق أو تثبيت الحزم أو التحقق من تحديثات التطبيق أو استخدام مزوّد الذكاء الاصطناعي الذي تضبطه. راجع صفحة الخصوصية للتفاصيل.",
      "يتحقق Robo-H من أحدث إصدار منشور على GitHub ويتأكد من توقيعه قبل التثبيت. يمكنك التحقق يدوياً من <b>الإعدادات ← التحديثات</b> أو من <b>حول</b>. يجب تثبيت أول إصدار يحتوي التحديث التلقائي يدوياً مرة واحدة؛ ثم تتحدّث الإصدارات اللاحقة في مكانها.",
      "تستخدم الإصدارات الحالية توقيعاً مؤقتاً مجانياً لتعمل بشكل صحيح على Apple Silicon، لكنها ليست موثّقة بشهادة Apple Developer ID مدفوعة. عند التشغيل الأول، اسمح لـ Robo-H من <b>إعدادات النظام ← الخصوصية والأمان</b>، أو انقر بزر الفأرة الأيمن على التطبيق واختر <b>فتح</b>.",
      "استخدم <b>AppImage</b> إذا أردت التحديث التلقائي المدمج. تتوفر حزم <b>.deb</b> و<b>.rpm</b> لسير عمل مديري الحزم.",
      "Robo-H برنامج مملوك. راجع ملفات LICENSE وPRIVACY وTERMS وTRADEMARK في المستودع للشروط الدقيقة.",
    ],
  };

  const ASSET_LABELS_AR = {
    "mac-arm": "شرائح Apple · ‎.dmg",
    "mac-intel": "معالجات Intel · ‎.dmg",
    windows: "Windows x64 · Setup.exe",
    "linux-appimage": "AppImage",
    "linux-deb": ".deb",
    "linux-rpm": ".rpm",
  };

  const ORIGINAL_TITLE = document.title;
  const metaDesc = document.querySelector('meta[name="description"]');
  const ORIGINAL_DESC = metaDesc ? metaDesc.content : "";
  const LANG_KEY = "roboh-site-lang";
  let currentLang = "en";
  try {
    currentLang = localStorage.getItem(LANG_KEY) === "ar" ? "ar" : "en";
  } catch { /* ignore */ }

  // Snapshot/restore support for static translations.
  const snapshotMap = new WeakMap();
  const snapshotList = [];
  function snapshot(el) {
    let s = snapshotMap.get(el);
    if (!s) {
      s = { el, html: el.innerHTML, attrs: {} };
      snapshotMap.set(el, s);
      snapshotList.push(s);
    }
    return s;
  }
  function restoreSnapshots() {
    for (const s of snapshotList) {
      s.el.innerHTML = s.html;
      for (const [attr, val] of Object.entries(s.attrs)) {
        if (val === null) s.el.removeAttribute(attr);
        else s.el.setAttribute(attr, val);
      }
    }
  }
  function applyStaticLanguage(lang) {
    restoreSnapshots();
    if (lang !== "ar") return;
    for (const [sel, val] of Object.entries(AR_TEXT)) {
      const els = document.querySelectorAll(sel);
      els.forEach((el, i) => {
        const text = Array.isArray(val) ? val[i] : val;
        if (text == null) return;
        snapshot(el);
        el.textContent = text;
      });
    }
    for (const [sel, val] of Object.entries(AR_HTML)) {
      const els = document.querySelectorAll(sel);
      els.forEach((el, i) => {
        const html = Array.isArray(val) ? val[i] : val;
        if (html == null) return;
        snapshot(el);
        el.innerHTML = html;
      });
    }
  }

  // ---------- Theme ----------
  const THEME_KEY = "roboh-site-theme";
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const themeBtn = document.getElementById("themeToggle");

  function syncThemeMeta() {
    if (!metaTheme) return;
    const bg = getComputedStyle(root).getPropertyValue("--bg").trim();
    if (bg) metaTheme.content = bg;
  }

  function syncThemeLabels() {
    if (!themeBtn) return;
    const ar = currentLang === "ar";
    const next = root.dataset.theme === "light" ? (ar ? "الوضع الداكن" : "dark") : (ar ? "الوضع الفاتح" : "light");
    const label = ar ? `التبديل إلى ${next}` : `Switch to ${next} theme`;
    themeBtn.setAttribute("aria-label", label);
    themeBtn.title = label;
  }

  function setTheme(theme, persist = true) {
    const next = theme === "light" ? "light" : "dark";
    root.dataset.theme = next;
    if (persist) {
      try { localStorage.setItem(THEME_KEY, next); } catch { /* ignore */ }
    }
    syncThemeLabels();
    syncThemeMeta();
  }

  let savedTheme = "";
  try { savedTheme = localStorage.getItem(THEME_KEY) || ""; } catch { /* ignore */ }
  const prefersLight = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
  setTheme(savedTheme || (prefersLight ? "light" : "dark"), false);
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      setTheme(root.dataset.theme === "light" ? "dark" : "light");
    });
  }

  // ---------- Header / mobile nav ----------
  const header = document.getElementById("siteHeader");
  const nav = document.getElementById("siteNav");
  const menuToggle = document.getElementById("menuToggle");
  const heroVisual = document.querySelector(".hero-visual");

  function onScroll() {
    if (header) header.classList.toggle("scrolled", window.scrollY > 8);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function closeMenu() {
    if (!nav || !menuToggle) return;
    nav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  }
  if (menuToggle && nav) {
    menuToggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", (e) => {
      if (e.target instanceof Element && e.target.closest("a")) closeMenu();
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMenu();
    });
  }

  // ---------- Reveal on scroll ----------
  const revealEls = Array.from(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  // ---------- Platform detection ----------
  function detectPlatform() {
    const ua = navigator.userAgent || "";
    const plat = navigator.platform || "";
    if (/Win/i.test(plat) || /Windows/i.test(ua)) return { os: "windows", card: "windows" };
    if (/Mac/i.test(plat) || /Mac OS X|Macintosh/i.test(ua)) return { os: "mac", card: "mac" };
    if (/Linux|X11/i.test(`${plat} ${ua}`)) return { os: "linux", card: "linux" };
    return { os: "desktop", card: "" };
  }

  const platform = detectPlatform();
  if (platform.card) {
    const card = document.querySelector(`.download-card[data-platform="${platform.card}"]`);
    if (card) {
      card.classList.add("recommended");
      const h3 = card.querySelector("h3");
      if (h3 && !h3.querySelector(".rec-badge")) {
        const badge = document.createElement("span");
        badge.className = "rec-badge";
        badge.textContent = "Your platform";
        h3.appendChild(badge);
      }
    }
  }

  // ---------- Latest release + download links ----------
  const releasePill = document.getElementById("releasePill");
  const releaseText = document.getElementById("releaseText");
  const releaseBoxTitle = document.getElementById("releaseBoxTitle");
  const releaseBoxSub = document.getElementById("releaseBoxSub");
  const downloadSub = document.getElementById("downloadSub");
  const heroDownload = document.getElementById("heroDownload");
  const assetLinks = Array.from(document.querySelectorAll("[data-asset]"));
  assetLinks.forEach((a) => {
    a.dataset.label = a.textContent.trim();
  });

  let latestRelease = null;

  function formatBytes(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n <= 0) return "";
    if (n >= 1024 * 1024 * 1024) return `${(n / (1024 * 1024 * 1024)).toFixed(1)} GB`;
    if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
    return `${Math.max(1, Math.round(n / 1024))} KB`;
  }

  function formatDate(iso, langKey) {
    try {
      return new Intl.DateTimeFormat(langKey === "ar" ? "ar" : undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      }).format(new Date(iso));
    } catch {
      return "";
    }
  }

  function findAsset(assets, patterns) {
    for (const re of patterns) {
      const hit = assets.find((a) => a && typeof a.name === "string" && re.test(a.name));
      if (hit) return hit;
    }
    return null;
  }

  function assetMapFor(assets) {
    return {
      "mac-arm": findAsset(assets, [/macOS-Apple-Silicon.*\.dmg$/i, /aarch64.*\.dmg$/i]),
      "mac-intel": findAsset(assets, [/macOS-Intel.*\.dmg$/i, /(?:x64|x86_64).*\.dmg$/i]),
      windows: findAsset(assets, [/Windows.*Setup.*\.exe$/i, /x64-setup\.exe$/i]),
      "linux-appimage": findAsset(assets, [/Linux.*\.AppImage$/i, /amd64\.AppImage$/i]),
      "linux-deb": findAsset(assets, [/Linux.*\.deb$/i, /amd64\.deb$/i]),
      "linux-rpm": findAsset(assets, [/Linux.*\.rpm$/i, /x86_64\.rpm$/i]),
    };
  }

  function localizedOsLabel(os) {
    const ar = currentLang === "ar";
    if (os === "windows") return ar ? "ويندوز" : "Windows";
    if (os === "mac") return ar ? "ماك" : "macOS";
    if (os === "linux") return ar ? "لينكس" : "Linux";
    return ar ? "سطح المكتب" : "desktop";
  }

  function renderHeroDownload() {
    const labelEl = document.getElementById("heroDownloadLabel");
    const os = localizedOsLabel(platform.os);
    if (labelEl) {
      labelEl.innerHTML = currentLang === "ar"
        ? `تنزيل لـ <span id="osLabel">${os}</span>`
        : `Download for <span id="osLabel">${os}</span>`;
    }
    if (!heroDownload) return;
    if (platform.os === "windows" && latestRelease?.map.windows) {
      heroDownload.href = latestRelease.map.windows.browser_download_url;
    } else if (platform.os === "linux" && latestRelease?.map["linux-appimage"]) {
      heroDownload.href = latestRelease.map["linux-appimage"].browser_download_url;
    } else {
      heroDownload.href = "#download";
    }
    if (platform.os !== "desktop") {
      heroDownload.title = currentLang === "ar"
        ? `تنزيل Robo-H لـ ${localizedOsLabel(platform.os)}`
        : `Download Robo-H for ${localizedOsLabel(platform.os)}`;
    } else {
      heroDownload.removeAttribute("title");
    }
  }

  function renderAssetLinks() {
    const ar = currentLang === "ar";
    for (const a of assetLinks) {
      const key = a.dataset.asset;
      const asset = key ? latestRelease?.map[key] : null;
      const baseEn = a.dataset.label || "Download";
      const base = ar ? (ASSET_LABELS_AR[key] ?? baseEn) : baseEn;
      const size = asset ? formatBytes(asset.size) : "";
      a.textContent = size ? `${base} · ${size}` : base;
      a.title = asset?.name || "";
    }
  }

  function renderDynamicLanguage() {
    const ar = currentLang === "ar";
    renderHeroDownload();
    renderAssetLinks();

    document.querySelectorAll(".rec-badge").forEach((b) => {
      b.textContent = ar ? "جهازك" : "Your platform";
    });

    if (releaseText) {
      releaseText.textContent = latestRelease
        ? (ar ? `أحدث إصدار · ${latestRelease.tag}` : `Latest release · ${latestRelease.tag}`)
        : (ar ? "أحدث إصدار" : "Latest release");
    }
    if (releasePill) {
      releasePill.href = latestRelease?.htmlUrl || LATEST_RELEASE_URL;
    }
    if (releaseBoxTitle) {
      releaseBoxTitle.textContent = latestRelease
        ? (ar ? `إصدار Robo-H ${latestRelease.tag}` : `Robo-H ${latestRelease.tag}`)
        : (ar ? "أحدث إصدار على GitHub" : "Latest release on GitHub");
    }
    if (releaseBoxSub) {
      if (latestRelease) {
        const date = latestRelease.publishedAt ? formatDate(latestRelease.publishedAt, currentLang) : "";
        releaseBoxSub.textContent = ar
          ? `${date ? `نُشر في ${date} · ` : ""}المثبتات والملاحظات على GitHub`
          : `${date ? `Published ${date} · ` : ""}Installers, checksums and release notes on GitHub`;
      } else {
        releaseBoxSub.textContent = ar
          ? "كل المثبتات وملاحظات الإصدار وملفات التحديث على صفحة الإصدارات."
          : "All installers, release notes and update manifests live on the Releases page.";
      }
    }
    if (downloadSub) {
      downloadSub.textContent = latestRelease
        ? (ar
          ? `المثبتات الموقّعة للإصدار ${latestRelease.tag} جاهزة أدناه. تُملأ الروابط من أحدث إصدار على GitHub.`
          : `Signed installers for ${latestRelease.tag} are ready below. Links are filled from the latest GitHub release.`)
        : (ar
          ? "اختر منصتك أدناه. تشير روابط المثبتات إلى أحدث إصدار منشور على GitHub."
          : "Pick your platform below. Installer links point to the latest published release on GitHub.");
    }

    if (nav) nav.setAttribute("aria-label", ar ? "التنقل الرئيسي" : "Main navigation");
    if (menuToggle) menuToggle.setAttribute("aria-label", ar ? "فتح القائمة" : "Open menu");
    if (heroVisual) heroVisual.setAttribute("aria-label", ar ? "معاينة محرر Robo-H" : "Robo-H editor preview");
  }

  async function loadLatestRelease() {
    try {
      const res = await fetch(API_LATEST, { headers: { Accept: "application/vnd.github+json" } });
      if (!res.ok) throw new Error(`GitHub API returned ${res.status}`);
      const rel = await res.json();
      const assets = Array.isArray(rel.assets) ? rel.assets : [];
      const map = assetMapFor(assets);
      latestRelease = {
        tag: rel.tag_name || rel.name || "latest",
        htmlUrl: rel.html_url || LATEST_RELEASE_URL,
        publishedAt: rel.published_at || "",
        assets,
        map,
      };
      for (const a of assetLinks) {
        const key = a.dataset.asset;
        const asset = key ? map[key] : null;
        if (asset?.browser_download_url) {
          a.href = asset.browser_download_url;
          a.classList.add("has-asset");
        }
      }
      renderDynamicLanguage();
    } catch (err) {
      // API rate limit / offline: keep the static fallback links to /releases/latest.
      console.warn("Robo-H site: latest release lookup failed; using release page links.", err);
      latestRelease = null;
      renderDynamicLanguage();
    }
  }

  // ---------- Language ----------
  const langBtn = document.getElementById("langToggle");

  function syncLangButton() {
    if (!langBtn) return;
    const ar = currentLang === "ar";
    langBtn.textContent = ar ? "EN" : "ع";
    langBtn.lang = ar ? "en" : "ar";
    const label = ar ? "Switch to English" : "Switch to Arabic";
    langBtn.setAttribute("aria-label", label);
    langBtn.title = label;
  }

  function setLanguage(lang, persist = true) {
    currentLang = lang === "ar" ? "ar" : "en";
    const ar = currentLang === "ar";
    root.lang = currentLang;
    root.dir = ar ? "rtl" : "ltr";
    document.title = ar ? AR_TITLE : ORIGINAL_TITLE;
    if (metaDesc) metaDesc.content = ar ? AR_DESC : ORIGINAL_DESC;
    applyStaticLanguage(currentLang);
    if (persist) {
      try { localStorage.setItem(LANG_KEY, currentLang); } catch { /* ignore */ }
    }
    syncLangButton();
    syncThemeLabels();
    renderDynamicLanguage();
  }

  if (langBtn) {
    langBtn.addEventListener("click", () => {
      setLanguage(currentLang === "ar" ? "en" : "ar");
    });
  }

  // ---------- Year ----------
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // ---------- Init ----------
  setLanguage(currentLang, false);
  loadLatestRelease();
})();
