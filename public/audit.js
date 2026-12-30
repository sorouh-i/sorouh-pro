/**
 * InvestorDesk UI Audit Tool
 * Usage: Open DevTools (F12) → Console → Paste this file content → Enter
 * Or: Add <script src="/audit.js"></script> temporarily to any page
 */

(function () {
  const report = {
    page: window.location.pathname,
    timestamp: new Date().toISOString(),
    viewport: { w: window.innerWidth, h: window.innerHeight },
    sections: {},
    errors: [],
    warnings: [],
    passed: [],
  };

  const add = (section, level, message, data = null) => {
    if (!report.sections[section]) report.sections[section] = { errors: [], warnings: [], passed: [] };
    report.sections[section][level].push({ message, data });
    if (level === "errors") report.errors.push({ section, message, data });
    if (level === "warnings") report.warnings.push({ section, message, data });
    if (level === "passed") report.passed.push({ section, message });
  };

  // ============ 1. TYPOGRAPHY ============
  const validTextSizes = ["xs", "sm", "base", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl"];
  const textSizeUsage = {};
  const arbitrarySizes = [];

  document.querySelectorAll("[class*='text-']").forEach((el) => {
    const classes = el.className.split(/\s+/);
    classes.forEach((c) => {
      const m = c.match(/^text-(\[[^\]]+\]|xs|sm|base|lg|xl|2xl|3xl|4xl|5xl|6xl)$/);
      if (m) {
        const size = m[1];
        textSizeUsage[size] = (textSizeUsage[size] || 0) + 1;
        if (size.startsWith("[")) {
          arbitrarySizes.push({ tag: el.tagName, classes: c, text: (el.textContent || "").slice(0, 40) });
        }
      }
    });
  });

  if (arbitrarySizes.length === 0) {
    add("Typography", "passed", "لا توجد أحجام خطوط عشوائية [Npx]");
  } else {
    add("Typography", "warnings", `${arbitrarySizes.length} عنصر يستخدم أحجام عشوائية`, arbitrarySizes.slice(0, 5));
  }

  // Arabic-Indic numerals (should be Latin in financial apps)
  const arabicNumerals = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const t = walker.currentNode.textContent;
    if (t && /[\u0660-\u0669]/.test(t)) {
      arabicNumerals.push(t.trim().slice(0, 40));
    }
  }
  if (arabicNumerals.length === 0) {
    add("Typography", "passed", "كل الأرقام لاتينية (1234) — صحيح مالياً");
  } else {
    add("Typography", "errors", `${arabicNumerals.length} نص يحتوي أرقام عربية (٠١٢٣) — قد تنكسر`, arabicNumerals.slice(0, 5));
  }

  // ============ 2. LAYOUT & OVERFLOW ============
  const overflows = [];
  document.querySelectorAll("*").forEach((el) => {
    if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0) {
      if (el.tagName !== "HTML" && el.tagName !== "BODY") {
        overflows.push({
          tag: el.tagName,
          class: (el.className || "").toString().slice(0, 60),
          scrollW: el.scrollWidth,
          clientW: el.clientWidth,
        });
      }
    }
  });
  if (overflows.length === 0) {
    add("Layout", "passed", "لا يوجد overflow أفقي");
  } else {
    add("Layout", "warnings", `${overflows.length} عنصر به overflow أفقي`, overflows.slice(0, 10));
  }

  // Tables without table-standard
  const badTables = [];
  document.querySelectorAll("table").forEach((t) => {
    if (!t.classList.contains("table-standard")) {
      badTables.push((t.className || "(no class)").slice(0, 60));
    }
  });
  if (badTables.length === 0) {
    add("Layout", "passed", "كل الجداول تستخدم table-standard");
  } else {
    add("Layout", "warnings", `${badTables.length} جدول لا يستخدم table-standard`, badTables);
  }

  // ============ 3. TOUCH TARGETS ============
  const smallTargets = [];
  document.querySelectorAll("button, a[href], [role='button']").forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && r.height < 32) {
      smallTargets.push({
        tag: el.tagName,
        h: Math.round(r.height),
        text: (el.textContent || "").trim().slice(0, 30),
      });
    }
  });
  if (smallTargets.length === 0) {
    add("TouchTargets", "passed", "كل الأزرار ≥ 32px ارتفاع");
  } else {
    add("TouchTargets", "warnings", `${smallTargets.length} زر أقل من 32px`, smallTargets.slice(0, 10));
  }

  // ============ 4. COLORS ============
  const allowedColorPrefixes = ["slate", "gray", "blue", "emerald", "amber", "red", "indigo", "green", "yellow", "white", "black", "transparent"];
  const nonSystemColors = new Set();
  document.querySelectorAll("*").forEach((el) => {
    if (typeof el.className !== "string") return;
    const tokens = el.className.split(/\s+/);
    tokens.forEach((c) => {
      const m = c.match(/^(bg|text|border|ring|from|to|via)-([a-z]+)(-\d+)?(\/\d+)?$/);
      if (m) {
        const colorName = m[2];
        if (!allowedColorPrefixes.includes(colorName) && !colorName.startsWith("[")) {
          nonSystemColors.add(c);
        }
      }
    });
  });
  if (nonSystemColors.size === 0) {
    add("Colors", "passed", "كل الألوان من نظام Tailwind");
  } else {
    add("Colors", "warnings", `${nonSystemColors.size} لون خارج النظام`, Array.from(nonSystemColors).slice(0, 10));
  }

  // ============ 5. ANIMATIONS ============
  const durations = new Set();
  document.querySelectorAll("[class*='transition'], [class*='duration']").forEach((el) => {
    const d = getComputedStyle(el).transitionDuration;
    if (d && d !== "0s") durations.add(d);
  });
  const allowedDurations = ["0.15s", "0.2s", "0.3s", "150ms", "200ms", "300ms"];
  const badDurations = Array.from(durations).filter((d) => !allowedDurations.includes(d));
  if (badDurations.length === 0) {
    add("Animations", "passed", "مدد الحركة موحدة (150/200/300ms)");
  } else {
    add("Animations", "warnings", `${badDurations.length} مدة غير قياسية`, badDurations);
  }

  // prefers-reduced-motion
  const hasReducedMotion = document.querySelector("style, link[rel='stylesheet']");
  if (!document.documentElement.outerHTML.includes("prefers-reduced-motion")) {
    add("Animations", "warnings", "لا يوجد دعم prefers-reduced-motion (إتاحة)");
  } else {
    add("Animations", "passed", "يدعم prefers-reduced-motion");
  }

  // ============ 6. ACCESSIBILITY ============
  const imgsNoAlt = [];
  document.querySelectorAll("img").forEach((img) => {
    if (!img.alt && img.alt !== "") imgsNoAlt.push(img.src.slice(-40));
  });
  if (imgsNoAlt.length === 0) {
    add("A11y", "passed", "كل الصور لها alt");
  } else {
    add("A11y", "warnings", `${imgsNoAlt.length} صورة بدون alt`, imgsNoAlt);
  }

  const inputsNoLabel = [];
  document.querySelectorAll("input:not([type='hidden']), textarea, select").forEach((el) => {
    const id = el.id;
    const hasLabel = id && document.querySelector(`label[for='${id}']`);
    const hasAria = el.getAttribute("aria-label") || el.getAttribute("aria-labelledby");
    const wrapped = el.closest("label");
    if (!hasLabel && !hasAria && !wrapped) {
      inputsNoLabel.push(el.name || el.type || el.tagName);
    }
  });
  if (inputsNoLabel.length === 0) {
    add("A11y", "passed", "كل الحقول لها label");
  } else {
    add("A11y", "warnings", `${inputsNoLabel.length} حقل بدون label`, inputsNoLabel);
  }

  // Buttons without accessible name
  const badButtons = [];
  document.querySelectorAll("button").forEach((b) => {
    const name = (b.textContent || "").trim() || b.getAttribute("aria-label");
    if (!name) badButtons.push("(زر بدون نص)");
  });
  if (badButtons.length === 0) {
    add("A11y", "passed", "كل الأزرار لها نص أو aria-label");
  } else {
    add("A11y", "errors", `${badButtons.length} زر بدون اسم`, badButtons);
  }

  // ============ 7. RTL/LTR ============
  const htmlDir = document.documentElement.getAttribute("dir");
  if (htmlDir === "rtl") {
    add("RTL", "passed", "dir=rtl مضبوط");
  } else {
    add("RTL", "errors", "dir=rtl غير مضبوط على <html>");
  }
  const lang = document.documentElement.getAttribute("lang");
  if (lang === "ar") {
    add("RTL", "passed", "lang=ar مضبوط");
  } else {
    add("RTL", "warnings", "lang=ar غير مضبوط");
  }

  // Numbers in tables (should have tabular-nums)
  const tablesWithoutNums = [];
  document.querySelectorAll(".table-standard tbody td").forEach((td) => {
    if (/^[\d,.]+/.test(td.textContent || "") || /ر\.س/.test(td.textContent || "")) {
      if (!td.classList.contains("tabular-nums") && !td.querySelector(".tabular-nums")) {
        tablesWithoutNums.push(td.textContent?.slice(0, 25));
      }
    }
  });
  if (tablesWithoutNums.length === 0) {
    add("RTL", "passed", "كل الأرقام في الجداول بـ tabular-nums");
  } else {
    add("RTL", "warnings", `${tablesWithoutNums.length} خلية رقمية بدون tabular-nums`, tablesWithoutNums.slice(0, 5));
  }

  // ============ 8. META & SEO ============
  const title = document.title;
  if (!title) {
    add("SEO", "errors", "لا يوجد <title>");
  } else if (title.length < 30 || title.length > 65) {
    add("SEO", "warnings", `طول <title> غير مثالي (${title.length} حرف)`);
  } else {
    add("SEO", "passed", `عنوان SEO مثالي (${title.length} حرف)`);
  }
  const desc = document.querySelector("meta[name='description']");
  if (!desc) {
    add("SEO", "warnings", "لا يوجد meta description");
  } else {
    add("SEO", "passed", "meta description موجود");
  }

  // ============ 9. FONTS ============
  const fonts = new Set();
  document.querySelectorAll("h1, h2, h3, h4, p, span, button").forEach((el) => {
    const f = getComputedStyle(el).fontFamily;
    if (f) fonts.add(f.split(",")[0].trim());
  });
  if (fonts.size <= 2) {
    add("Fonts", "passed", `خطوط موحدة (${fonts.size} خط)`);
  } else {
    add("Fonts", "warnings", `${fonts.size} خطوط مختلفة`, Array.from(fonts));
  }

  // ============ OUTPUT ============
  console.clear();
  console.log(
    `%c🔍 InvestorDesk Audit — ${report.page}`,
    "background:#2563EB;color:white;padding:6px 12px;border-radius:6px;font-weight:bold;font-size:14px"
  );
  console.log(`📅 ${new Date().toLocaleString("ar-SA")}`);
  console.log(`📐 Viewport: ${report.viewport.w}${report.viewport.h}`);
  console.log("");

  const totalErrors = report.errors.length;
  const totalWarnings = report.warnings.length;
  const totalPassed = report.passed.length;

  if (totalErrors === 0 && totalWarnings === 0) {
    console.log("%c✅ المنصة سليمة 100% — لا أخطاء ولا تحذيرات", "color:#059669;font-weight:bold;font-size:14px");
  } else {
    console.log(
      `%c📊 النتيجة: ${totalErrors} خطأ ❌ | ${totalWarnings} تحذير ⚠️ | ${totalPassed} نجاح ✅`,
      "font-weight:bold;font-size:13px"
    );
  }
  console.log("");

  Object.entries(report.sections).forEach(([section, data]) => {
    if (data.errors.length || data.warnings.length) {
      console.group(`%c${section}`, "font-weight:bold;color:#0f172a");
      data.errors.forEach((e) => console.log("%c❌ " + e.message, "color:#dc2626", e.data || ""));
      data.warnings.forEach((w) => console.log("%c⚠️ " + w.message, "color:#d97706", w.data || ""));
      console.groupEnd();
    }
  });

  // Export JSON button
  const btn = document.createElement("button");
  btn.textContent = "💾 تنزيل التقرير JSON";
  btn.style.cssText = "position:fixed;bottom:20px;left:20px;z-index:99999;background:#2563EB;color:white;padding:12px 20px;border-radius:8px;border:none;font-weight:bold;cursor:pointer;box-shadow:0 4px 12px rgba(37,99,235,0.4)";
  btn.onclick = () => {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-${report.page.replace(/\//g, "_")}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    btn.remove();
  };
  document.body.appendChild(btn);
  setTimeout(() => btn.remove(), 15000);

  // Expose globally
  window.__auditReport = report;
  return report;
})();
