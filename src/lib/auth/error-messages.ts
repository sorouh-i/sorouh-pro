export function mapAuthError(code: string | undefined, email: string): string {
  const e = (email || "").toLowerCase().trim();
  const MANAGERS = ["manager@test.com", "admmn@gmail.com"];
  const hint = MANAGERS.includes(e)
    ? " هذا بريد مدير — تأكد من كلمة المرور أو أعد تعيينها من لوحة الإدارة."
    : "";
  switch (code) {
    case "invalid_credentials":
      return "البريد الإلكتروني أو كلمة المرور غير صحيحة." + hint;
    case "email_not_confirmed":
      return "بريدك مسجّل لكنه غير مُفعّل. تحقق من صندوق الوارد لرسالة التفعيل.";
    case "over_request_rate_limit":
    case "too_many_requests":
      return "محاولات كثيرة. انتظر دقيقة ثم أعد المحاولة.";
    case "user_not_found":
      return "لا يوجد حساب بهذا البريد. تأكد من البريد أو سجّل حساباً جديداً.";
    case "weak_password":
      return "كلمة المرور ضعيفة. استخدم 6 أحرف على الأقل.";
    case "signup_disabled":
      return "التسجيل متوقف مؤقتاً. تواصل مع الدعم.";
    case "same_password":
      return "كلمة المرور الجديدة مطابقة للقديمة. اختر كلمة مختلفة.";
    case "session_expired":
      return "انتهت الجلسة. أعد تسجيل الدخول.";
    default:
      if (!code) return "تعذّر تسجيل الدخول. تحقق من اتصالك وأعد المحاولة." + hint;
      return "تعذّر تسجيل الدخول (" + code + "). أعد المحاولة أو تواصل مع الدعم.";
  }
}