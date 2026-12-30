const fs = require('fs');

const FILES = {
  layout: 'src/app/layout.tsx',
  signup: 'src/app/api/auth/signup/route.ts',
  form:   'src/app/(auth)/signup/SignupForm.tsx',
};

function countSubstr(s, sub) { return s.split(sub).length - 1; }

const CHANGES = [
  // ---------- layout.tsx: (1) add Script import ----------
  {
    file: 'layout', label: 'L-A-import',
    marker: 'import Script from "next/script";',
    before: 'import { PreferencesProvider } from "@/lib/preferences-context";',
    after: [
      'import { PreferencesProvider } from "@/lib/preferences-context";',
      'import Script from "next/script";',
    ].join('\n'),
  },

  // ---------- layout.tsx: (2) replace raw <script> with next/script ----------
  {
    file: 'layout', label: 'L-B-sw-script',
    marker: '<Script id="sw-register" strategy="afterInteractive">',
    before: [
      '        <script',
      '          dangerouslySetInnerHTML={{',
      '            __html: `',
      '              if ("serviceWorker" in navigator) {',
      '                window.addEventListener("load", function() {',
      '                  navigator.serviceWorker.register("/sw.js").catch(function(e) {',
      '                    console.warn("SW registration failed:", e);',
      '                  });',
      '                });',
      '              }',
      '            `,',
      '          }}',
      '        />',
    ].join('\n'),
    after: [
      '        <Script id="sw-register" strategy="afterInteractive">',
      '          {`if ("serviceWorker" in navigator) {',
      '            const register = function() {',
      '              navigator.serviceWorker.register("/sw.js").catch(function(e) {',
      '                console.warn("SW registration failed:", e);',
      '              });',
      '            };',
      '            if (document.readyState === "complete") register();',
      '            else window.addEventListener("load", register);',
      '          }`}',
      '        </Script>',
    ].join('\n'),
  },

  // ---------- signup/route.ts: (3) try/catch around readDb ----------
  {
    file: 'signup', label: 'S-A-read',
    marker: '[auth/signup] Database read failed',
    before: [
      '  const db = await readDb();',
      '  const exists = (db.investors || []).some((item: any) => String(item.email || "").toLowerCase() === email);',
    ].join('\n'),
    after: [
      '  let db;',
      '  try {',
      '    db = await readDb();',
      '  } catch (error) {',
      '    console.error("[auth/signup] Database read failed:", error);',
      '    return NextResponse.json(',
      '      { error: "تعذر الاتصال بقاعدة البيانات. حاول مرة أخرى." },',
      '      { status: 503 }',
      '    );',
      '  }',
      '  const exists = (db.investors || []).some((item: any) => String(item.email || "").toLowerCase() === email);',
    ].join('\n'),
  },

  // ---------- signup/route.ts: (4) try/catch around writeDb ----------
  {
    file: 'signup', label: 'S-B-write',
    marker: '[auth/signup] Database write failed',
    before: [
      '  await writeDb(db);',
      '  const res = NextResponse.json({ ok: true, redirect: "/portal/dashboard", role, pendingApproval: true });',
    ].join('\n'),
    after: [
      '  try {',
      '    await writeDb(db);',
      '  } catch (error) {',
      '    console.error("[auth/signup] Database write failed:", error);',
      '    return NextResponse.json(',
      '      { error: "تعذر حفظ بيانات التسجيل. لم يتم إنشاء الحساب. حاول مرة أخرى." },',
      '      { status: 503 }',
      '    );',
      '  }',
      '  const res = NextResponse.json({ ok: true, redirect: "/portal/dashboard", role, pendingApproval: true });',
    ].join('\n'),
  },

  // ---------- SignupForm.tsx: (5) safe fetch + safe JSON parsing ----------
  {
    file: 'form', label: 'F-A-safe',
    marker: 'استجابة الخادم غير صالحة',
    before: [
      '    const fd = new FormData(e.currentTarget);',
      '    const params = new URLSearchParams(window.location.search);',
      '    const res = await fetch("/api/auth/signup", {',
      '      method: "POST",',
      '      headers: { "Content-Type": "application/json" },',
      '      body: JSON.stringify({ name: fd.get("name"), email: fd.get("email"), password: fd.get("password"), inviteToken: params.get("token") || "" }),',
      '    });',
      '    const data = await res.json();',
      '    setLoading(false);',
      '    if (!res.ok) {',
      '      setError(data.error || "حدث خطأ");',
      '      return;',
      '    }',
      '    router.push(data.redirect);',
      '    router.refresh();',
    ].join('\n'),
    after: [
      '    try {',
      '      const fd = new FormData(e.currentTarget);',
      '      const params = new URLSearchParams(window.location.search);',
      '      const res = await fetch("/api/auth/signup", {',
      '        method: "POST",',
      '        headers: { "Content-Type": "application/json" },',
      '        body: JSON.stringify({ name: fd.get("name"), email: fd.get("email"), password: fd.get("password"), inviteToken: params.get("token") || "" }),',
      '      });',
      '',
      '      const text = await res.text();',
      '      let data: { error?: string; redirect?: string; ok?: boolean } = {};',
      '      try {',
      '        data = text ? JSON.parse(text) : {};',
      '      } catch {',
      '        // جسم غير JSON - سنستخدم رسالة احتياطية',
      '      }',
      '',
      '      if (!res.ok) {',
      '        setError(data.error || `تعذر إنشاء الحساب (رمز ${res.status}). حاول مرة أخرى.`);',
      '        return;',
      '      }',
      '',
      '      if (typeof data.redirect !== "string" || !data.redirect) {',
      '        setError("استجابة الخادم غير صالحة. حاول مرة أخرى.");',
      '        return;',
      '      }',
      '',
      '      router.push(data.redirect);',
      '      router.refresh();',
      '    } catch (err) {',
      '      const msg = err instanceof Error ? err.message : "تعذر الاتصال بالخادم. تحقق من اتصالك وحاول مرة أخرى.";',
      '      setError(msg);',
      '    } finally {',
      '      setLoading(false);',
      '    }',
    ].join('\n'),
  },
];

// ===== Files exist =====
for (const k of Object.keys(FILES)) {
  if (!fs.existsSync(FILES[k])) {
    console.error('MISSING FILE:', FILES[k]);
    process.exit(1);
  }
}

// ===== PASS 1: state verify (no modifications) =====
console.log('=== PASS 1: STATE VERIFY ===');
const states = [];
for (const ch of CHANGES) {
  const content = fs.readFileSync(FILES[ch.file], 'utf8');
  const mc = countSubstr(content, ch.marker);
  if (mc === 1) { console.log('SKIP    [' + ch.label + ']'); states.push('skip'); continue; }
  if (mc > 1) { console.error('BUG     [' + ch.label + '] marker count=' + mc); process.exit(1); }
  const bc = countSubstr(content, ch.before);
  if (bc === 1) { console.log('PENDING [' + ch.label + ']'); states.push('pending'); continue; }
  console.error('FAIL    [' + ch.label + '] before count=' + bc);
  process.exit(1);
}

// ===== Backup (current state) =====
const ts = new Date().toISOString().replace(/[:.]/g, '-');
const bdir = '.backup_auth_fix_' + ts;
fs.mkdirSync(bdir);
const bnames = { layout: 'layout.tsx', signup: 'signup_route.ts', form: 'SignupForm.tsx' };
console.log('');
console.log('=== BACKUP ===');
for (const k of Object.keys(FILES)) {
  fs.copyFileSync(FILES[k], bdir + '/' + bnames[k]);
  console.log('BACKUP', FILES[k], '->', bdir + '/' + bnames[k]);
}

// ===== PASS 2: apply pending =====
console.log('');
console.log('=== PASS 2: APPLY PENDING ===');
let appliedCount = 0;
for (let i = 0; i < CHANGES.length; i++) {
  if (states[i] !== 'pending') continue;
  const ch = CHANGES[i];
  const content = fs.readFileSync(FILES[ch.file], 'utf8');
  if (countSubstr(content, ch.marker) !== 0) { console.error('FATAL [' + ch.label + '] marker appeared'); process.exit(1); }
  if (countSubstr(content, ch.before) !== 1) { console.error('FATAL [' + ch.label + '] before changed'); process.exit(1); }
  fs.writeFileSync(FILES[ch.file], content.replace(ch.before, ch.after), 'utf8');
  console.log('APPLIED [' + ch.label + ']');
  appliedCount++;
}

// ===== PASS 3: final verify =====
console.log('');
console.log('=== PASS 3: FINAL VERIFY ===');
let allOk = true;
for (const ch of CHANGES) {
  const c = fs.readFileSync(FILES[ch.file], 'utf8');
  const mc = countSubstr(c, ch.marker);
  if (mc === 1) console.log('OK   [' + ch.label + ']');
  else { console.error('FAIL [' + ch.label + '] marker=' + mc); allOk = false; }
}

console.log('');
if (allOk) {
  console.log('=== SUCCESS: applied ' + appliedCount + ' new, skipped ' + (CHANGES.length - appliedCount) + ' ===');
  console.log('Backup dir: ' + bdir);
} else process.exit(1);