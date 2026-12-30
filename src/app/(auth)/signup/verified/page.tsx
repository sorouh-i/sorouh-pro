export default function VerifiedSignupPage() {
  return (
    <main dir="rtl" style={{ minHeight: "70vh", display: "grid", placeItems: "center", padding: 24 }}>
      <section style={{ maxWidth: 520, textAlign: "center", padding: 28, borderRadius: 20, border: "1px solid #dce9e3", background: "rgb(var(--panel))" }}>
        <div aria-hidden="true" style={{ fontSize: 48, marginBottom: 12 }}>✓</div>
        <h1 style={{ fontSize: 24, fontWeight: 800 }}>تم تأكيد البريد الإلكتروني</h1>
        <p style={{ lineHeight: 1.9, color: "rgb(var(--text-secondary))" }}>تم تأكيد بريدك بنجاح. طلب التسجيل الآن بانتظار مراجعة وموافقة المدير. ستتمكن من تسجيل الدخول بعد استكمال اعتماد حسابك.</p>
        <a href="/login" style={{ display: "inline-block", marginTop: 18, color: "rgb(var(--brand-600))", fontWeight: 700 }}>الانتقال إلى تسجيل الدخول</a>
      </section>
    </main>
  );
}
