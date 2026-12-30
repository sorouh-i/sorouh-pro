import { arToEn } from "@/lib/translations";

// Assistant-specific phrases supplement the shared UI dictionary. Arabic question
// patterns remain untouched so Arabic-language matching continues to work.
const assistantPhrases: Record<string, string> = {
  "لوحة المستثمر": "Investor Dashboard", "لوحة المدير": "Manager Dashboard",
  "ملخص حالة الحساب والمحفظة ومؤشرات الأداء والإجراءات السريعة": "An overview of account and portfolio status, performance metrics, and quick actions",
  "قيمة المحفظة والمؤشرات المالية المتاحة": "Portfolio value and available financial metrics",
  "آخر النشاطات والطلبات": "Recent activity and requests", "مقاييس الأداء وتطور قيمة المحفظة NAV": "Performance metrics and portfolio value trends (NAV)",
  "تخصيص عناصر اللوحة": "Customize dashboard widgets", "فتح إعدادات عناصر لوحة التحكم": "Open dashboard widget settings",
  "يتيح إظهار أو إخفاء عناصر اللوحة محليًا": "Shows or hides dashboard widgets locally",
  "إرجاع ترتيب/ظهور عناصر اللوحة الافتراضي": "Restore the default dashboard layout and visibility",
  "يعيد تفضيلات تخصيص اللوحة ولا ينفذ حركة مالية": "Restores dashboard display preferences and does not perform a financial transaction",
  "التحكم في إظهار الأرقام الحساسة على الشاشة": "Control whether sensitive figures are visible on screen",
  "يغيّر العرض فقط ولا يغيّر الرصيد": "Changes display only; it does not change the balance",
  "اختيار طريقة الإيداع البنكي أو الرقمي وإرسال تفاصيل التحويل للمراجعة": "Choose a bank or digital deposit method and submit transfer details for review",
  "وجهات الإيداع البنكية النشطة التي توفرها المنصة": "Active bank deposit destinations provided by the platform",
  "تعليمات الإيداع الرقمي بحسب الأصل والشبكة والعنوان المعروض": "Digital deposit instructions based on the asset, network, and displayed address",
  "تفاصيل المبلغ والعملة والمرجع وإثبات التحويل عند طلبها": "Amount, currency, reference, and transfer proof details when required",
  "نافذة تأكيد قبل إرسال الطلب": "A confirmation dialog before submitting the request",
  "إعادة تحميل وجهات الحسابات البنكية عند تعذر التحميل": "Reload bank account destinations if loading fails",
  "يعيد طلب بيانات الحسابات ولا ينشئ إيداعًا": "Reloads account data; it does not create a deposit",
  "نسخ رقم الحساب البنكي المعروض": "Copy the displayed bank account number", "نسخ عنوان المحفظة الرقمية المعروض": "Copy the displayed digital wallet address",
  "الإرسال النهائي ينشئ طلبًا للمراجعة ولا يعني إضافة الرصيد فورًا": "Final submission creates a request for review; it does not immediately add funds to the balance",
  "لا ترسل أموالًا إلا إلى بيانات الوجهة والشبكة المعروضة حاليًا في حسابك": "Only send funds to the destination details and network currently displayed in your account",
  "تقديم طلب سحب وفق الرصيد ومتطلبات الحساب وبيانات الوجهة": "Submit a withdrawal request based on the available balance, account requirements, and destination details",
  "الرصيد المتاح وشروط أهلية الطلب المعروضة": "Displayed available balance and request eligibility requirements",
  "بيانات الحساب البنكي أو الوجهة الرقمية": "Bank account or digital destination details",
  "ملخص المبلغ والرسوم إن كانت معروضة": "Amount and fee summary, if displayed", "نافذة تأكيد نهائي": "Final confirmation dialog",
  "ينشئ طلبًا ينتظر إجراءات المراجعة والتنفيذ": "Creates a request that awaits review and processing",
  "لا تضمن المنصة مدة تنفيذ غير معروضة في حالة الطلب": "The platform does not guarantee a processing time that is not shown in the request status",
  "اعتماد الطلب لا يساوي بالضرورة اكتمال التحويل": "Approval does not necessarily mean the transfer is complete",
  "إنشاء طلب مالي من الأنواع التي تتيحها المنصة، مع حقول ديناميكية حسب نوع الطلب والوسيلة": "Create a financial request from the types supported by the platform, with fields that vary by request type and method",
  "اختيار نوع الطلب": "Select request type", "اختيار البنك أو المنصة/المحفظة بحسب النوع": "Select the bank or platform/wallet based on the request type",
  "مراجعة وإرسال الطلب": "Review and submit the request", "قائمة الطلبات والحالات": "Request list and statuses",
  "تبويبات/مرشحات الحالات": "Status tabs and filters", "تفاصيل المحفظة": "Portfolio details",
  "سجل الأرباح المتراكمة": "Accumulated profit history", "المعلومات الشخصية والصورة": "Personal information and photo",
  "الأمان وكلمة المرور و2FA": "Security, password, and 2FA", "الجلسات النشطة": "Active sessions",
  "قائمة المستندات": "Document list", "سجل المحادثة": "Conversation history", "الرسائل والردود": "Messages and replies",
  "المرفقات والصور": "Attachments and images", "قائمة التنبيهات": "Notification list", "فئات الإشعارات والعدادات": "Notification categories and counters",
  "البيانات الشخصية": "Personal information", "الحسابات البنكية": "Bank accounts", "التحقق من الهوية": "Identity verification",
  "سجل التوزيعات": "Distribution history", "مرشحات الفترات": "Period filters", "مبلغ الاستثمار والفترة": "Investment amount and period",
  "أساس وطريقة الحساب": "Calculation basis and method", "القيمة الصافية المتوقعة": "Projected net value",
  "القيمة الحقيقية بعد التضخم": "Real value after inflation", "مدخلات السيناريو": "Scenario inputs",
  "المستندات النشطة والأرشيف إن كان متاحًا": "Active documents and archive, if available",
  "البريد الإلكتروني للقراءة فقط في الواجهة الحالية": "The email address is read-only in the current interface",
  "لا تفصح للمساعد عن كلمات المرور أو رموز المصادقة": "Do not share passwords or authentication codes with the assistant",
  "المنطقة الزمنية المعتمدة للعرض": "Display time zone", "الوقت محفوظ داخلياً بتوقيت UTC ثم يُعرض محلياً": "Time is stored internally in UTC and displayed locally",
  "لا يتم اتخاذ أي قرار تلقائياً من المساعد": "The assistant does not make decisions automatically",
  "المساعد يشرح الإجراء فقط؛ لا ينفذه نيابة عنك": "The assistant explains the action only; it does not perform it on your behalf",
  "هذه المعلومات مبنية على فهرس مصدر الواجهة، وقد تختلف العناصر الظاهرة حسب حالة الحساب والبيانات والصلاحيات": "This information is based on the source-level interface catalogue. Visible items may vary depending on account status, data, and permissions",
  "يمكنني شرح صفحات المنصة وأزرارها، لكن تعذر تحميل بيانات الحساب الحية الآن. لا أستطيع تأكيد رصيدك أو حالة طلباتك حتى يعود اتصال قاعدة البيانات": "I can explain the platform pages and controls, but live account data could not be loaded. I cannot confirm your balance or request statuses until the database connection is restored.",
  "وقت غير متاح": "Time unavailable", "موثق": "Verified", "قيد المراجعة": "Under review", "مرفوض": "Rejected", "غير موثق": "Not verified",
  "المساعد الذكي": "AI Assistant", "دليل صفحات المنصة وأزرارها": "Platform page and control guide",
  "مسح كل المحادثة؟": "Clear the entire conversation?", "مسح المحادثة": "Clear conversation",
  "تم": "Done", "نسخ": "Copy", "اكتب سؤالك بوضوح...": "Type your question clearly...",
  "عناصر الواجهة المشتركة": "Shared interface controls", "تنقل": "Navigation", "تغيير عرض محلي": "Local display change",
  "إجراء يتصل بالخادم": "Server-side action", "تصدير/تنزيل": "Export/Download", "طباعة": "Print",
  "مشروط بتكامل/تحقق": "Conditional on integration/verification", "حسب تنفيذ الصفحة": "As implemented on the page",
};

const entries = Object.entries({ ...arToEn, ...assistantPhrases })
  .filter(([ar]) => ar.length > 1)
  .sort((a, b) => b[0].length - a[0].length);

export function translateAssistantText(value: string): string {
  let result = value;
  for (const [ar, en] of entries) {
    if (result.includes(ar)) result = result.split(ar).join(en);
  }
  return result;
}

export function localizeAssistantValue<T>(value: T): T {
  if (typeof value === "string") return translateAssistantText(value) as T;
  if (Array.isArray(value)) return value.map((item) => localizeAssistantValue(item)) as T;
  if (value && typeof value === "object") {
    const next: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      next[key] = ["path", "role", "kind"].includes(key) ? item : localizeAssistantValue(item);
    }
    return next as T;
  }
  return value;
}
