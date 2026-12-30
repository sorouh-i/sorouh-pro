import { localizeAssistantValue } from "@/lib/assistant/i18n";

/**
 * Verified source-level catalogue for the InvestorDesk assistant.
 * Descriptions intentionally distinguish implemented controls from disabled or external capabilities.
 * Keep this catalogue aligned with the corresponding page components and API routes.
 */
export type AssistantAction = { label: string; purpose: string; effect: string; kind?: "navigation" | "local" | "api" | "export" | "print" | "conditional" };
export type AssistantPage = {
  role: "investor" | "manager";
  path: string;
  title: string;
  summary: string;
  content: string[];
  actions: AssistantAction[];
  related: string[];
  cautions?: string[];
};

export const ASSISTANT_PAGE_CATALOG: AssistantPage[] = [
  // Investor portal
  { role:"investor", path:"/portal/dashboard", title:"لوحة المستثمر", summary:"ملخص حالة الحساب والمحفظة ومؤشرات الأداء والإجراءات السريعة.", content:["قيمة المحفظة والمؤشرات المالية المتاحة","آخر النشاطات والطلبات","مقاييس الأداء وتطور قيمة المحفظة NAV","تخصيص عناصر اللوحة"], actions:[{label:"تخصيص",purpose:"فتح إعدادات عناصر لوحة التحكم",effect:"يتيح إظهار أو إخفاء عناصر اللوحة محليًا"},{label:"استعادة الافتراضي",purpose:"إرجاع ترتيب/ظهور عناصر اللوحة الافتراضي",effect:"يعيد تفضيلات تخصيص اللوحة ولا ينفذ حركة مالية"},{label:"إظهار/إخفاء الرصيد",purpose:"التحكم في إظهار الأرقام الحساسة على الشاشة",effect:"يغيّر العرض فقط ولا يغيّر الرصيد"},{label:"إيداع",purpose:"الانتقال إلى صفحة الإيداع",effect:"يفتح /portal/deposit ولا يرسل طلبًا بذاته",kind:"navigation"},{label:"سحب",purpose:"الانتقال إلى صفحة السحب",effect:"يفتح /portal/withdraw ولا يرسل طلبًا بذاته",kind:"navigation"},{label:"كشف PDF",purpose:"فتح نسخة الطباعة للمحفظة",effect:"يفتح صفحة طباعة/حفظ PDF",kind:"print"},{label:"تثبيت التطبيق",purpose:"تثبيت InvestorDesk على الجهاز إذا كان المتصفح يدعم ذلك",effect:"يعرض مطالبة التثبيت أو التعليمات اليدوية حسب المتصفح",kind:"conditional"}], related:["/portal/portfolio","/portal/requests","/portal/deposit","/portal/withdraw"] },
  { role:"investor", path:"/portal/deposit", title:"الإيداع", summary:"اختيار طريقة الإيداع البنكي أو الرقمي وإرسال تفاصيل التحويل للمراجعة.", content:["وجهات الإيداع البنكية النشطة التي توفرها المنصة","تعليمات الإيداع الرقمي بحسب الأصل والشبكة والعنوان المعروض","تفاصيل المبلغ والعملة والمرجع وإثبات التحويل عند طلبها","نافذة تأكيد قبل إرسال الطلب"], actions:[{label:"إعادة المحاولة",purpose:"إعادة تحميل وجهات الحسابات البنكية عند تعذر التحميل",effect:"يعيد طلب بيانات الحسابات ولا ينشئ إيداعًا",kind:"api"},{label:"نسخ IBAN",purpose:"نسخ رقم الحساب البنكي المعروض",effect:"ينسخ النص إلى الحافظة فقط",kind:"local"},{label:"نسخ العنوان",purpose:"نسخ عنوان المحفظة الرقمية المعروض",effect:"ينسخ النص إلى الحافظة فقط",kind:"local"},{label:"تأكيد الإيداع",purpose:"فتح/تأكيد مراجعة بيانات طلب الإيداع",effect:"الإرسال النهائي ينشئ طلبًا للمراجعة ولا يعني إضافة الرصيد فورًا",kind:"api"},{label:"إلغاء",purpose:"إغلاق نافذة التأكيد",effect:"يلغي الإرسال قبل تقديم الطلب",kind:"local"}], related:["/portal/requests","/portal/notifications"], cautions:["لا ترسل أموالًا إلا إلى بيانات الوجهة والشبكة المعروضة حاليًا في حسابك.","إرسال الطلب لا يعني اعتماد الإيداع أو قيد الرصيد."] },
  { role:"investor", path:"/portal/withdraw", title:"السحب", summary:"تقديم طلب سحب وفق الرصيد ومتطلبات الحساب وبيانات الوجهة.", content:["الرصيد المتاح وشروط أهلية الطلب المعروضة","بيانات الحساب البنكي أو الوجهة الرقمية","ملخص المبلغ والرسوم إن كانت معروضة","نافذة تأكيد نهائي"], actions:[{label:"تأكيد طلب السحب",purpose:"مراجعة تفاصيل طلب السحب قبل الإرسال",effect:"يعرض خطوة التأكيد ولا يصرف الأموال مباشرة"},{label:"تأكيد نهائي",purpose:"إرسال طلب السحب بعد مراجعة البيانات",effect:"ينشئ طلبًا ينتظر إجراءات المراجعة والتنفيذ"},{label:"إلغاء",purpose:"إغلاق خطوة التأكيد",effect:"لا يرسل الطلب"}], related:["/portal/requests","/portal/profile?section=kyc"], cautions:["لا تضمن المنصة مدة تنفيذ غير معروضة في حالة الطلب.","اعتماد الطلب لا يساوي بالضرورة اكتمال التحويل. "] },
  { role:"investor", path:"/portal/requests/new", title:"إنشاء طلب جديد", summary:"إنشاء طلب مالي من الأنواع التي تتيحها المنصة، مع حقول ديناميكية حسب نوع الطلب والوسيلة.", content:["اختيار نوع الطلب","اختيار البنك أو المنصة/المحفظة بحسب النوع","حقول المبلغ والعملة والمرجع وبيانات التحويل بحسب الاختيار","مراجعة وإرسال الطلب"], actions:[{label:"اختيار البنك أو المحفظة",purpose:"فتح قائمة وجهات التحويل المتاحة",effect:"يحدد الوجهة ويغيّر الحقول التابعة لها"},{label:"رجوع",purpose:"العودة إلى الخطوة السابقة في النموذج",effect:"لا يرسل الطلب"},{label:"إلغاء",purpose:"إغلاق/ترك نموذج الإنشاء",effect:"لا ينشئ طلبًا"},{label:"إرسال الطلب",purpose:"إرسال البيانات المدخلة إلى الخادم",effect:"ينشئ طلبًا إذا اجتازت البيانات تحقق الخادم",kind:"api"}], related:["/portal/requests","/portal/deposit","/portal/withdraw"], cautions:["الحقول المطلوبة تتغير حسب نوع الطلب وطريقة التحويل؛ اعتمد ما يظهر في النموذج الفعلي."] },
  { role:"investor", path:"/portal/requests", title:"العمليات والطلبات", summary:"متابعة طلبات المستثمر وحالاتها وتفاصيلها وأسباب الرفض وإجراءات الإلغاء المتاحة.", content:["قائمة الطلبات والحالات","تبويبات/مرشحات الحالات","تفاصيل الحساب/تعليمات التحويل عند توفرها","سبب الرفض وتاريخ القرار عند توفرهما"], actions:[{label:"طلب جديد",purpose:"فتح نموذج إنشاء طلب",effect:"ينتقل إلى /portal/requests/new",kind:"navigation"},{label:"إلغاء",purpose:"طلب إلغاء طلب مؤهل للإلغاء",effect:"يرسل إجراء إلغاء للخادم ويعتمد على حالة الطلب" ,kind:"api"},{label:"تواصل مع الدعم",purpose:"فتح صفحة الرسائل",effect:"ينتقل إلى /portal/messages",kind:"navigation"},{label:"إغلاق",purpose:"إغلاق نافذة التفاصيل/سبب الرفض",effect:"يغلق النافذة دون تعديل حالة الطلب",kind:"local"}], related:["/portal/requests/new","/portal/messages"] , cautions:["قد لا يكون الإلغاء متاحًا بعد انتقال الطلب إلى حالة متقدمة."] },
  { role:"investor", path:"/portal/portfolio", title:"المحفظة", summary:"عرض تفاصيل رأس المال والأرباح والرصيد والسجلات المتاحة للمستثمر.", content:["تفاصيل المحفظة","سجل الأرباح المتراكمة","المستندات الرسمية ذات الصلة"], actions:[{label:"كشف PDF",purpose:"فتح نسخة قابلة للطباعة من تفاصيل المحفظة",effect:"ينتقل إلى /portal/portfolio/print",kind:"print"}], related:["/portal/dashboard","/portal/distributions","/portal/transactions"] },
  { role:"investor", path:"/portal/portfolio/print", title:"طباعة كشف المحفظة", summary:"نسخة طباعة من بيانات المستثمر وسجل الأرباح.", content:["بيانات المستثمر","تفاصيل المحفظة","سجل الأرباح"], actions:[{label:"طباعة / حفظ PDF",purpose:"فتح نافذة الطباعة أو حفظ نسخة PDF",effect:"يطبع الصفحة الحالية ولا يغير بيانات الحساب",kind:"print"},{label:"إغلاق",purpose:"إغلاق نافذة الطباعة",effect:"يغلق نافذة الطباعة",kind:"local"}], related:["/portal/portfolio"] },
  { role:"investor", path:"/portal/distributions", title:"التوزيعات", summary:"مراجعة سجل التوزيعات والفترات المتاحة وتصديرها.", content:["التوزيعات الشهرية","سجل التوزيعات","مرشحات الفترات"], actions:[{label:"CSV",purpose:"تصدير السجلات المعروضة إلى ملف CSV",effect:"ينشئ تنزيلًا محليًا للبيانات المعروضة",kind:"export"},{label:"كشف PDF",purpose:"فتح كشف التوزيعات للطباعة",effect:"ينتقل إلى صفحة طباعة التوزيعات",kind:"print"},{label:"اختيار الفترة",purpose:"تصفية التوزيعات حسب الفترة",effect:"يغير النتائج المعروضة فقط",kind:"local"}], related:["/portal/portfolio","/portal/distributions/print"] },
  { role:"investor", path:"/portal/distributions/print", title:"طباعة كشف التوزيعات", summary:"نسخة قابلة للطباعة من كشف التوزيعات للفترة المختارة.", content:["تفاصيل التوزيعات حسب النطاق المحدد"], actions:[{label:"طباعة / حفظ PDF",purpose:"طباعة الكشف أو حفظه PDF",effect:"لا يعدل بيانات التوزيعات",kind:"print"}], related:["/portal/distributions"] },
  { role:"investor", path:"/portal/calculator", title:"حاسبة العائد", summary:"إنشاء سيناريوهات تقديرية للعائد الصافي بعد الرسوم والافتراضات المحددة.", content:["مبلغ الاستثمار والفترة","أساس وطريقة الحساب","سيناريوهات تحفظي ومتوازن ومتفائل","الرسوم والتضخم والمنهجية والافتراضات","مقارنة الفترات ونطاق النتائج"], actions:[{label:"CSV",purpose:"تصدير نتائج السيناريو إلى CSV",effect:"ينشئ ملفًا من نتائج الحساب الحالية",kind:"export"},{label:"طباعة",purpose:"فتح نسخة الطباعة للسيناريو",effect:"ينقل مدخلات السيناريو إلى صفحة الطباعة",kind:"print"},{label:"تحفظي/متوازن/متفائل",purpose:"تطبيق مجموعة افتراضات جاهزة",effect:"يغير مدخلات النموذج والحساب التقديري فقط",kind:"local"},{label:"المنهجية والافتراضات والقيود",purpose:"إظهار/إخفاء شرح طريقة الحساب وحدودها",effect:"يغير عرض الشرح فقط",kind:"local"},{label:"كون الاستثمارات",purpose:"إظهار/إخفاء معلومات نطاق الاستثمارات",effect:"يغير عرض المعلومات فقط",kind:"local"}], related:["/portal/calculator/print"], cautions:["نتائج الحاسبة تقديرية وليست وعدًا أو ضمانًا لعائد مستقبلي."] },
  { role:"investor", path:"/portal/calculator/print", title:"طباعة نتائج الحاسبة", summary:"نسخة طباعة لنتائج السيناريو التقديري بعد الرسوم والتضخم.", content:["القيمة الصافية المتوقعة","القيمة الحقيقية بعد التضخم","مدخلات السيناريو"], actions:[{label:"طباعة / حفظ PDF",purpose:"طباعة النتائج أو حفظها PDF",effect:"لا ينفذ استثمارًا ولا يغير الحساب",kind:"print"}], related:["/portal/calculator"] },
  { role:"investor", path:"/portal/documents", title:"المستندات", summary:"عرض الملفات التي شاركتها الإدارة مع المستثمر وتنزيل الملفات المتاحة.", content:["قائمة المستندات","المستندات النشطة والأرشيف إن كان متاحًا","عنوان المستند وبياناته"], actions:[{label:"تحميل",purpose:"تنزيل الملف المحدد",effect:"يحمل الملف المرتبط بالمستند",kind:"export"},{label:"عرض الأرشيف/عرض النشطة",purpose:"التبديل بين المستندات النشطة والمؤرشفة",effect:"يغير القائمة المعروضة فقط",kind:"local"}], related:["/portal/profile"] },
  { role:"investor", path:"/portal/messages", title:"الرسائل", summary:"محادثة المستثمر مع فريق الإدارة/الدعم وإرسال النصوص والمرفقات والتفاعلات المتاحة.", content:["سجل المحادثة","الرسائل والردود","المرفقات والصور","الرد والاقتباس والتفاعلات وتعديل الرسائل وفق الحالة"], actions:[{label:"إرسال",purpose:"إرسال نص الرسالة أو المرفق",effect:"يحفظ الرسالة ويرسلها إلى محادثة الحساب",kind:"api"},{label:"رد",purpose:"ربط رسالة جديدة برسالة سابقة",effect:"يضيف سياق رد للمحادثة",kind:"local"},{label:"تفاعل",purpose:"إضافة أو إزالة تفاعل على رسالة",effect:"يحدّث التفاعل المرتبط بالرسالة",kind:"api"},{label:"حفظ التعديل",purpose:"حفظ تعديل الرسالة إذا كان مسموحًا",effect:"يحدّث محتوى الرسالة وفق قواعد الخادم",kind:"api"},{label:"إلغاء",purpose:"إلغاء وضع الرد/التعديل",effect:"يغلق وضع التحرير دون حفظ",kind:"local"}], related:["/portal/profile"] },
  { role:"investor", path:"/portal/notifications", title:"الإشعارات", summary:"عرض التنبيهات المرتبطة بحساب المستثمر وتحديدها كمقروءة.", content:["قائمة التنبيهات","فئات الإشعارات والعدادات","وجهة الإشعار عند توفر رابط"], actions:[{label:"تحديد الكل كمقروء",purpose:"تحديث حالة قراءة الإشعارات الظاهرة",effect:"يرسل تحديث القراءة للخادم ضمن حساب المستثمر",kind:"api"},{label:"فتح الإشعار",purpose:"فتح مصدر التنبيه",effect:"يعلّم الإشعار كمقروء ثم ينتقل إلى وجهته عند توفرها",kind:"navigation"}], related:["/portal/requests","/portal/messages"] },
  { role:"investor", path:"/portal/profile", title:"الملف الشخصي", summary:"إدارة بيانات المستثمر الشخصية والحسابات البنكية والتوثيق والأمان والجلسات.", content:["المعلومات الشخصية والصورة","التحقق من الهوية KYC","الحسابات البنكية","الأمان وكلمة المرور و2FA","الجلسات النشطة"], actions:[{label:"حفظ التغييرات",purpose:"حفظ البيانات الشخصية القابلة للتعديل",effect:"يرسل الحقول المسموح بها إلى API الملف الشخصي",kind:"api"},{label:"تفعيل 2FA",purpose:"بدء إعداد المصادقة الثنائية",effect:"يعرض خطوات تفعيل المصادقة بحسب تكامل المصادقة المتاح",kind:"conditional"},{label:"إيقاف 2FA",purpose:"طلب تعطيل المصادقة الثنائية",effect:"يتطلب تحققًا وتأكيدًا وفق تنفيذ الخادم",kind:"conditional"},{label:"إنهاء الجلسات الأخرى",purpose:"إنهاء الجلسات الأخرى المرتبطة بالحساب",effect:"يرسل طلب إبطال الجلسات الأخرى إذا كانت الخدمة مفعلة",kind:"api"},{label:"إضافة حساب بنكي",purpose:"فتح نموذج إضافة حساب بنكي",effect:"يعرض نموذجًا لإضافة حساب للمستثمر",kind:"local"}], related:["/portal/messages","/portal/requests"] , cautions:["البريد الإلكتروني للقراءة فقط في الواجهة الحالية.","لا تفصح للمساعد عن كلمات المرور أو رموز المصادقة."] },
  { role:"investor", path:"/portal/pending", title:"الحساب قيد المراجعة", summary:"صفحة حالة الحساب عندما يكون التسجيل بانتظار اعتماد الإدارة.", content:["حالة المراجعة وإرشادات الانتظار"], actions:[{label:"تسجيل الدخول",purpose:"العودة إلى شاشة الدخول",effect:"يفتح /login",kind:"navigation"}], related:["/login"] },
  { role:"investor", path:"/portal/suspended", title:"الحساب المعلق", summary:"صفحة توضح أن الحساب موقوف/معلق وتعرض سبب التعليق عند توفره.", content:["حالة التعليق وسببها إن توفر"], actions:[{label:"تسجيل الدخول",purpose:"العودة إلى شاشة الدخول",effect:"يفتح /login",kind:"navigation"}], related:["/portal/messages"] },
  // Manager workspace
  { role:"manager", path:"/app/dashboard", title:"لوحة المدير", summary:"ملخص عمليات المنصة ومؤشرات الإدارة وآخر الطلبات والأرباح.", content:["مؤشرات المنصة","آخر الطلبات المعلقة","تطور الأرباح","روابط سريعة إلى المستثمرين والحركات والأرباح والموافقات"], actions:[{label:"المستثمرون",purpose:"فتح إدارة المستثمرين",effect:"ينتقل إلى /app/investors",kind:"navigation"},{label:"الحركات",purpose:"فتح سجل الحركات المالية",effect:"ينتقل إلى /app/transactions",kind:"navigation"},{label:"الأرباح",purpose:"فتح إدارة الأرباح",effect:"ينتقل إلى /app/profits",kind:"navigation"},{label:"الموافقات",purpose:"فتح صندوق الموافقات",effect:"ينتقل إلى /app/approvals",kind:"navigation"},{label:"فتح الطلب",purpose:"عرض تفاصيل طلب محدد",effect:"ينتقل إلى صفحة تفاصيل الطلب",kind:"navigation"}], related:["/app/approvals","/app/investors","/app/transactions","/app/profits"] },
  { role:"manager", path:"/app/approvals", title:"صندوق الموافقات", summary:"مراجعة طلبات المستثمرين بحسب حالة الطلب وفتح تفاصيل كل طلب.", content:["طلبات معلقة","طلبات تمت الموافقة عليها/تنفيذها","طلبات مرفوضة","اسم المستثمر ونوع الطلب والمبلغ ووقت الإنشاء وسبب الرفض/مرجع التنفيذ عند توفره"], actions:[{label:"معلقة",purpose:"تصفية الطلبات قيد المراجعة",effect:"يغير التبويب والطلبات الظاهرة فقط",kind:"local"},{label:"تمت الموافقة",purpose:"عرض الطلبات الموافق عليها أو المنفذة",effect:"يغير التبويب فقط",kind:"local"},{label:"مرفوضة",purpose:"عرض الطلبات المرفوضة",effect:"يغير التبويب فقط",kind:"local"},{label:"مراجعة",purpose:"فتح تفاصيل الطلب لاتخاذ الإجراء المتاح",effect:"ينتقل إلى /app/approvals/[id]",kind:"navigation"},{label:"عرض",purpose:"فتح تفاصيل الطلب المرفوض",effect:"ينتقل إلى صفحة تفاصيل الطلب للقراءة",kind:"navigation"}], related:["/app/approvals/[id]"] },
  { role:"manager", path:"/app/approvals/[id]", title:"تفاصيل الموافقة", summary:"عرض تفاصيل طلب محدد وبيانات المستثمر والتحويل واتخاذ الإجراء وفق حالة الطلب وصلاحية المدير.", content:["بيانات الطلب والمستثمر","تفاصيل الإيداع/السحب والوسيلة والمرجع","سجل الحالة وسبب الرفض إن وجد"], actions:[{label:"اعتماد الطلب",purpose:"اعتماد طلب مؤهل",effect:"يحدث حالة الطلب وفق تحقق الخادم ولا يعني تنفيذ التحويل تلقائيًا إلا إذا نص الإجراء على ذلك",kind:"api"},{label:"رفض الطلب",purpose:"رفض الطلب مع سبب",effect:"يسجل قرار الرفض وسببه في الخادم",kind:"api"},{label:"تنفيذ الطلب",purpose:"تسجيل التنفيذ عند توفر الإجراء والحالة المناسبة",effect:"يحدّث حالة التنفيذ وبيانات المرجع وفق API",kind:"api"}], related:["/app/approvals","/app/transactions"], cautions:["لا تتخذ قرارًا ماليًا قبل مراجعة تفاصيل التحويل وإثباتاته."] },
  { role:"manager", path:"/app/investors", title:"إدارة المستثمرين", summary:"عرض المستثمرين وطلبات الانضمام والأرشيف والبحث والتصدير وفتح ملفات المستثمرين.", content:["قائمة المستثمرين النشطين","طلبات الانضمام المعلقة","الأرشيف","بحث بالاسم أو البريد","ملخص الحالة ورأس المال والرصيد والأرباح وKYC"], actions:[{label:"المستثمرون",purpose:"عرض المستثمرين الحاليين",effect:"يغير التبويب فقط",kind:"local"},{label:"طلبات الانضمام",purpose:"عرض طلبات التسجيل الجديدة",effect:"يغير التبويب فقط",kind:"local"},{label:"الأرشيف",purpose:"عرض المستثمرين المؤرشفين",effect:"يغير التبويب فقط",kind:"local"},{label:"تصدير CSV",purpose:"تصدير القائمة الحالية المسموح بها",effect:"ينشئ ملف CSV محليًا ولا يغير السجلات",kind:"export"},{label:"فتح الملف",purpose:"فتح ملف المستثمر المحدد",effect:"ينتقل إلى /app/investors/[id]",kind:"navigation"},{label:"أرشفة/استعادة",purpose:"تغيير حالة أرشفة المستثمر",effect:"يرسل تحديثًا إلى API مع الاحتفاظ بالسجل بدل الحذف النهائي",kind:"api"}], related:["/app/investors/[id]","/app/kyc","/app/approvals"] },
  { role:"manager", path:"/app/investors/[id]", title:"ملف المستثمر", summary:"تفاصيل حساب مستثمر محدد وسجلاته وإجراءات الإدارة المتاحة.", content:["البيانات الشخصية والحالة","المحفظة ورأس المال والأرباح","الطلبات والحركات والوثائق المرتبطة"], actions:[{label:"فتح التفاصيل",purpose:"عرض بيانات المستثمر المحدد",effect:"يعرض سجلات الحساب وفق صلاحيات المدير"},{label:"أرشفة/استعادة",purpose:"أرشفة المستثمر أو استعادته",effect:"يحدّث حالة الأرشفة دون حذف نهائي",kind:"api"}], related:["/app/investors","/app/transactions","/app/kyc"] },
  { role:"manager", path:"/app/kyc", title:"التحقق من الهوية KYC", summary:"مراجعة مستندات الهوية المرفوعة من المستثمرين وقبولها أو رفضها.", content:["قائمة وثائق KYC وحالاتها","مرشحات الحالة","معاينة ملف الوثيقة","سبب الرفض"], actions:[{label:"مراجعة",purpose:"فتح نافذة مراجعة الوثيقة",effect:"يعرض تفاصيل الوثيقة وخيارات القرار",kind:"local"},{label:"قبول الوثيقة",purpose:"اعتماد وثيقة مستوفية",effect:"يرسل قرار الاعتماد إلى API ويحدث حالة KYC",kind:"api"},{label:"رفض",purpose:"اختيار رفض الوثيقة",effect:"يفتح خطوة إدخال/تأكيد سبب الرفض",kind:"local"},{label:"تأكيد الرفض",purpose:"حفظ قرار الرفض والسبب",effect:"يرسل القرار إلى API ويحدث حالة الوثيقة",kind:"api"},{label:"تراجع/إغلاق",purpose:"إغلاق المراجعة دون اعتماد قرار جديد",effect:"يغلق النافذة فقط",kind:"local"}], related:["/app/investors","/app/documents"], cautions:["يجب فحص المستند نفسه ومطابقة البيانات قبل اتخاذ القرار."] },
  { role:"manager", path:"/app/profits", title:"إدارة الأرباح", summary:"عرض قيود الأرباح حسب المستثمر والبحث والتصدير وإضافة قيد ربح.", content:["إجمالي قيود الأرباح","تجميع الأرباح حسب المستثمر","تفاصيل التاريخ والمبلغ والملاحظة"], actions:[{label:"تصدير CSV",purpose:"تصدير قيود الأرباح المعروضة",effect:"ينشئ ملف CSV ولا يعدل القيود",kind:"export"},{label:"إضافة ربح",purpose:"فتح نموذج تسجيل قيد ربح",effect:"يفتح نموذجًا يتطلب اختيار المستثمر والمبلغ والبيانات اللازمة",kind:"local"},{label:"حفظ القيد",purpose:"إرسال قيد الربح",effect:"يسجل القيد المالي في الخادم إذا اجتاز التحقق",kind:"api"}], related:["/app/transactions","/app/reports"], cautions:["لا يمكن تعديل/حذف القيد من المستثمر؛ التصحيح المالي يجب أن يتبع آلية القيد العكسي المعتمدة."] },
  { role:"manager", path:"/app/bank-accounts", title:"حسابات الإيداع البنكية للشركة", summary:"إدارة وجهات الإيداع البنكية التي تظهر للمستثمرين.", content:["قائمة حسابات الشركة","حالة التفعيل والافتراضي","نموذج إضافة أو تعديل وجهة"], actions:[{label:"تحديث",purpose:"إعادة تحميل الحسابات البنكية",effect:"يعيد قراءة القائمة من API",kind:"api"},{label:"إضافة وجهة",purpose:"فتح نموذج إضافة حساب",effect:"يعرض نموذج إدخال الحساب"},{label:"حفظ الحساب",purpose:"حفظ حساب جديد",effect:"ينشئ وجهة إيداع عبر API",kind:"api"},{label:"حفظ التعديلات",purpose:"حفظ تغييرات الحساب المحدد",effect:"يحدث بيانات الوجهة عبر API",kind:"api"},{label:"تعديل البيانات",purpose:"تحميل بيانات الحساب إلى نموذج التحرير",effect:"يفتح وضع التعديل دون حفظ حتى التأكيد",kind:"local"},{label:"تعيين افتراضي",purpose:"جعل الحساب وجهة افتراضية",effect:"يحدث علامة الحساب الافتراضي عبر API",kind:"api"},{label:"إعادة تفعيل",purpose:"إعادة تنشيط حساب معطل",effect:"يحدث حالة الحساب عبر API",kind:"api"},{label:"تعطيل",purpose:"تعطيل وجهة الإيداع",effect:"يوقف إتاحتها وفق قواعد الخادم دون حذفها",kind:"api"},{label:"إلغاء",purpose:"إغلاق النموذج",effect:"لا يحفظ التعديلات غير المرسلة",kind:"local"}], related:["/app/approvals","/portal/deposit"] },
  { role:"manager", path:"/app/transactions", title:"الحركات المالية", summary:"مراجعة سجل الحركات المالية المسجلة والبحث والتصفية والتصدير المتاح.", content:["سجل الإيداعات والسحوبات والأرباح والتعديلات","نوع الحركة والمبلغ والعملة والحالة والتاريخ","مرشحات حسب النوع"], actions:[{label:"تصدير CSV",purpose:"تصدير الحركات المطابقة للمرشحات",effect:"ينشئ ملف CSV محليًا",kind:"export"},{label:"الكل/نوع الحركة",purpose:"تصفية سجل الحركات",effect:"يغير النتائج الظاهرة فقط",kind:"local"}], related:["/app/approvals","/app/profits","/app/reports"] },
  { role:"manager", path:"/app/documents", title:"إدارة المستندات", summary:"رفع مستندات ومشاركتها مع المستثمرين وإدارة الأرشيف.", content:["المستندات النشطة والمؤرشفة","نموذج رفع مستند وعنوانه والجمهور المستهدف","روابط تنزيل الملفات"], actions:[{label:"عرض الأرشيف/النشطة",purpose:"التبديل بين المستندات النشطة والمؤرشفة",effect:"يغير القائمة المعروضة",kind:"local"},{label:"رفع المستند",purpose:"رفع ملف ومعلوماته",effect:"يرسل الملف والبيانات إلى API التخزين",kind:"api"},{label:"تحميل",purpose:"تنزيل المستند",effect:"يحمل الملف المرتبط" ,kind:"export"},{label:"استعادة",purpose:"إرجاع مستند مؤرشف إلى النشط",effect:"يرسل تحديثًا لحالة الأرشفة",kind:"api"},{label:"أرشفة",purpose:"أرشفة المستند",effect:"يخفيه من القائمة النشطة مع الاحتفاظ به",kind:"api"}], related:["/app/kyc","/portal/documents"] },
  { role:"manager", path:"/app/messages", title:"محادثات المستثمرين", summary:"إدارة محادثات المستثمرين والرد على الرسائل والمرفقات والتفاعلات.", content:["قائمة المحادثات","الرسائل الواردة والصادرة","المرفقات والردود والتفاعلات","حالة القراءة"], actions:[{label:"إرسال",purpose:"إرسال رد للمستثمر",effect:"يحفظ الرسالة في المحادثة",kind:"api"},{label:"رد",purpose:"الرد على رسالة محددة",effect:"يربط الرسالة الجديدة برسالة سابقة",kind:"local"},{label:"تفاعل",purpose:"إضافة أو إزالة تفاعل",effect:"يحدث تفاعل الرسالة عبر API",kind:"api"},{label:"حفظ التعديل",purpose:"حفظ تعديل رسالة إذا كان مسموحًا",effect:"يحدث محتوى الرسالة وفق قيود الخادم",kind:"api"},{label:"إلغاء",purpose:"إلغاء وضع التحرير/الرد",effect:"يغلقه دون حفظ",kind:"local"}], related:["/app/investors","/portal/messages"] },
  { role:"manager", path:"/app/reports", title:"التقارير", summary:"توليد تقارير المحفظة الشهرية وتقارير أداء المستثمرين وفتح نسخة الطباعة.", content:["تقرير المحفظة الشهري","تقرير أداء مستثمر محدد","اختيار المستثمر ونطاق التقرير"], actions:[{label:"توليد التقرير",purpose:"إنشاء/عرض التقرير حسب الاختيار",effect:"يعرض بيانات التقرير المتاحة"},{label:"طباعة/عرض التقرير",purpose:"فتح تقرير المستثمر أو المحفظة للطباعة",effect:"ينتقل إلى مسار طباعة التقرير",kind:"print"}], related:["/app/reports/print/portfolio","/app/reports/print/investor/[id]","/app/transactions"] },
  { role:"manager", path:"/app/reports/print/portfolio", title:"طباعة تقرير المحفظة", summary:"نسخة طباعة لتقرير المحفظة/المستثمرين بحسب الصفحة.", content:["ملخص تفاصيل المستثمرين والمحفظة"], actions:[{label:"طباعة / حفظ PDF",purpose:"طباعة التقرير أو حفظه PDF",effect:"لا يعدل السجلات",kind:"print"},{label:"إغلاق",purpose:"إغلاق نافذة الطباعة",effect:"يغلق النافذة",kind:"local"}], related:["/app/reports"] },
  { role:"manager", path:"/app/reports/print/investor/[id]", title:"طباعة تقرير المستثمر", summary:"نسخة طباعة لبيانات مستثمر محدد وسجل الأرباح والطلبات.", content:["بيانات المستثمر","سجل الأرباح","سجل الطلبات"], actions:[{label:"طباعة / حفظ PDF",purpose:"طباعة التقرير أو حفظه PDF",effect:"لا يعدل بيانات المستثمر",kind:"print"},{label:"إغلاق",purpose:"إغلاق نافذة الطباعة",effect:"يغلق النافذة",kind:"local"}], related:["/app/reports","/app/investors/[id]"] },
  { role:"manager", path:"/app/audit-log", title:"سجل التدقيق", summary:"مراجعة سجل الإجراءات الإدارية والتغييرات المسجلة.", content:["وقت الحدث","الفاعل","نوع العملية والكيان","التفاصيل المتاحة"], actions:[{label:"تصدير CSV",purpose:"تصدير السجلات المطابقة",effect:"ينشئ ملف CSV ولا يغير السجل",kind:"export"}], related:["/app/transactions","/app/settings"] },
  { role:"manager", path:"/app/settings", title:"إعدادات المدير", summary:"إدارة التفضيلات الشخصية والواجهة والإشعارات والملف والأمان والمساعدة.", content:["الملف الشخصي","تفضيلات العرض واللون والحركة","تفضيلات فئات الإشعارات","الأمان وتغيير كلمة المرور","المساعدة والدعم والخيارات المتقدمة"], actions:[{label:"حفظ التغييرات",purpose:"حفظ البيانات/التفضيلات القابلة للتعديل",effect:"يرسل التغييرات إلى API المناسب" ,kind:"api"},{label:"إرسال الرسالة",purpose:"إرسال ملاحظة أو طلب دعم",effect:"يرسل الرسالة إلى نقطة الدعم",kind:"api"},{label:"تغيير كلمة المرور",purpose:"فتح نموذج تغيير كلمة المرور",effect:"يتطلب كلمة المرور الحالية والجديدة ثم يرسلها للتحقق",kind:"conditional"},{label:"تصدير الإعدادات",purpose:"تنزيل نسخة JSON من التفضيلات",effect:"ينشئ ملف إعدادات ولا يصدّر بيانات مالية",kind:"export"},{label:"إعادة ضبط تفضيلات الحساب",purpose:"إعادة قيم العرض والتنبيهات الافتراضية",effect:"يغير التفضيلات فقط ولا يحذف المستثمرين أو الطلبات أو الأرصدة",kind:"api"}], related:["/app/settings?section=help","/app/settings?section=advanced"] },
];

const SUPPLEMENTAL_ACTIONS: Record<string, AssistantAction[]> = {
  "/portal/profile": [
    { label:"المعلومات الشخصية", purpose:"فتح قسم الاسم والبريد والنبذة والصورة", effect:"يبدل القسم المعروض داخل الملف الشخصي", kind:"local" },
    { label:"الخصوصية والأمان", purpose:"فتح إعدادات كلمة المرور و2FA والجلسات", effect:"يبدل القسم المعروض ولا يغير إعدادًا حتى تنفيذ الإجراء", kind:"local" },
    { label:"الحسابات البنكية", purpose:"فتح الحسابات البنكية المرتبطة بالمستثمر", effect:"يعرض الحسابات وخيارات الإضافة والتعيين الافتراضي والأرشفة", kind:"local" },
    { label:"التحقق من الهوية KYC", purpose:"فتح وثائق الهوية وحالتها", effect:"يعرض مستندات التوثيق والتفاصيل المتاحة", kind:"local" },
    { label:"العملة المفضلة", purpose:"اختيار عملة عرض المحفظة", effect:"يغير عملة العرض/التنسيق ولا يحول الأصول فعليًا", kind:"local" },
    { label:"المظهر والواجهة", purpose:"فتح خيارات الثيم وحجم النص واللون والخلفية", effect:"يغير تفضيلات العرض", kind:"local" },
    { label:"المساعدة والدعم", purpose:"فتح الأسئلة الشائعة والتواصل وإرسال الملاحظات", effect:"يعرض وسائل المساعدة المتاحة", kind:"local" },
    { label:"خيارات متقدمة", purpose:"فتح تصدير البيانات وخيارات الحساب المتقدمة", effect:"يعرض إجراءات التصدير وطلب إيقاف/أرشفة الحساب", kind:"local" },
    { label:"تعديل الغلاف", purpose:"اختيار صورة غلاف للحساب", effect:"يفتح منتقي الملفات ويحدث الغلاف وفق المعالجة المحلية الحالية", kind:"local" },
    { label:"رفع وثيقة KYC", purpose:"اختيار وثيقة هوية لرفعها للمراجعة", effect:"يفتح منتقي الملفات ويرسل المستند إلى مسار الرفع عند التأكيد", kind:"api" },
    { label:"تثبيت التطبيق", purpose:"تثبيت InvestorDesk كتطبيق ويب تقدمي إذا كان المتصفح يدعم ذلك", effect:"يعرض مطالبة التثبيت أو تعليمات التثبيت اليدوي حسب الجهاز والمتصفح", kind:"conditional" },
    { label:"رفع المستوى", purpose:"الانتقال إلى قسم الخصوصية والأمان", effect:"يفتح قسم الأمان داخل الملف الشخصي", kind:"local" },
    { label:"حفظ التغييرات", purpose:"حفظ الاسم والبيانات الشخصية القابلة للتعديل", effect:"يرسل البيانات إلى API الملف الشخصي", kind:"api" },
    { label:"تغيير كلمة المرور", purpose:"فتح نموذج تغيير كلمة المرور", effect:"يطلب كلمة المرور الحالية والجديدة ثم يتحقق الخادم منها", kind:"conditional" },
    { label:"تغيير", purpose:"إرسال تغيير كلمة المرور بعد التحقق من الحقول", effect:"يرسل طلب تغيير كلمة المرور إلى API المصادقة", kind:"api" },
    { label:"إنهاء هذه الجلسة", purpose:"إنهاء جلسة جهاز محدد", effect:"يرسل طلب إنهاء الجلسة المختارة", kind:"api" },
    { label:"إضافة حساب", purpose:"فتح/إغلاق نموذج الحساب البنكي", effect:"يظهر حقول البنك والآيبان واسم صاحب الحساب", kind:"local" },
    { label:"حفظ الحساب", purpose:"إضافة الحساب البنكي للمستثمر", effect:"يرسل بيانات الحساب إلى API بعد التحقق", kind:"api" },
    { label:"تعيين كافتراضي", purpose:"تحديد الحساب البنكي الافتراضي", effect:"يحدث الحساب الافتراضي عبر API", kind:"api" },
    { label:"نسخ الآيبان", purpose:"نسخ الآيبان إلى الحافظة", effect:"ينسخ النص فقط", kind:"local" },
    { label:"أرشفة الحساب البنكي", purpose:"أرشفة حساب بنكي محفوظ", effect:"يرسل إجراء الأرشفة إلى API مع الاحتفاظ بالسجل", kind:"api" },
    { label:"تفاصيل الوثيقة", purpose:"عرض بيانات وثيقة KYC المحددة", effect:"يفتح نافذة التفاصيل دون اتخاذ قرار قبول/رفض", kind:"local" },
    { label:"تغيير العملة", purpose:"اختيار رمز عملة العرض", effect:"يحدث إعداد العملة المفضلة محليًا/في سياق العملة ولا ينفذ تحويلًا ماليًا", kind:"local" },
    { label:"تغيير لون التمييز", purpose:"اختيار لون الواجهة", effect:"يغير تفضيل اللون", kind:"local" },
    { label:"خلفية الدردشة", purpose:"فتح إعداد خلفية المحادثة", effect:"يفتح خيارات تخصيص خلفية الدردشة", kind:"local" },
    { label:"الأسئلة الشائعة", purpose:"فتح الأسئلة الشائعة", effect:"يعرض أسئلة وأجوبة قابلة للفتح والإغلاق", kind:"local" },
    { label:"اتصل بالدعم", purpose:"عرض طرق التواصل مع الدعم", effect:"يفتح روابط الرسائل والبريد المتاحة", kind:"local" },
    { label:"إرسال ملاحظات", purpose:"فتح نموذج إرسال ملاحظة", effect:"يعرض حقل الرسالة ثم يرسلها عند التأكيد", kind:"local" },
    { label:"إرسال", purpose:"إرسال الملاحظة المكتوبة", effect:"يرسل الملاحظة إلى الخادم", kind:"api" },
    { label:"تصدير البيانات", purpose:"تنزيل نسخة JSON من بيانات المستثمر والحسابات البنكية ووثائق KYC", effect:"ينشئ ملفًا للتنزيل ولا يعدل البيانات", kind:"export" },
    { label:"أرشفة الحساب", purpose:"فتح تأكيد طلب أرشفة/إيقاف الحساب", effect:"يفتح نافذة توضيح ثم يستدعي DELETE API عند المتابعة؛ النتيجة النهائية يحددها الخادم", kind:"conditional" },
    { label:"عرض سبب المنع", purpose:"إرسال طلب الحساب المتقدم وعرض رد الخادم", effect:"يعرض رسالة الخادم؛ لا يفترض أن الحساب حُذف أو أُرشف", kind:"api" },
    { label:"إزالة", purpose:"إزالة خلفية الدردشة المخصصة", effect:"يمسح تفضيل الخلفية المخصصة", kind:"local" },
    { label:"تفعيل/إخفاء حالة الاتصال", purpose:"التحكم في ظهور حالة الاتصال", effect:"يرسل تفضيل hideOnline إلى API ويعيد تحميل بيانات الملف", kind:"api" },
  ],
  "/portal/messages": [
    { label:"رد", purpose:"بدء رد مرتبط برسالة محددة", effect:"يضع الرسالة في سياق الرد قبل الإرسال", kind:"local" },
    { label:"تفاعل", purpose:"فتح قائمة التفاعلات لرسالة", effect:"يعرض خيارات التفاعل", kind:"local" },
    { label:"إضافة تفاعل", purpose:"إضافة أو إزالة رمز تفاعل", effect:"يرسل تحديث التفاعل إلى API", kind:"api" },
    { label:"حفظ", purpose:"حفظ تعديل الرسالة", effect:"يرسل محتوى الرسالة المعدل إلى API", kind:"api" },
    { label:"إلغاء", purpose:"إلغاء تعديل/رد جارٍ", effect:"يخرج من وضع التحرير دون حفظ", kind:"local" },
    { label:"للأسفل/رسائل جديدة", purpose:"الانتقال إلى آخر المحادثة", effect:"يحرك موضع التمرير إلى أحدث الرسائل", kind:"local" },
    { label:"ملف", purpose:"اختيار مرفق لإرساله", effect:"يفتح منتقي الملفات", kind:"local" },
    { label:"الرموز", purpose:"فتح لوحة الرموز التعبيرية", effect:"يعرض منتقي الرموز", kind:"local" },
    { label:"رسائل مختفية", purpose:"فتح إعدادات مدة اختفاء الرسائل", effect:"يعرض خيارات مدة الاختفاء؛ الاختيار يغير إعداد المحادثة وفق API", kind:"conditional" },
    { label:"إرسال رسالة", purpose:"إرسال نص أو مرفق المحادثة", effect:"يرسل الرسالة إلى الخادم ويحدث سجل المحادثة", kind:"api" },
    { label:"معاينة صورة/ملف", purpose:"فتح معاينة المرفق", effect:"يعرض المرفق دون تغيير محتوى الرسالة", kind:"local" },
  ],
  "/portal/requests": [
    { label:"نسخ رقم الحساب", purpose:"نسخ معرف/رقم الحساب المعروض", effect:"ينسخ القيمة إلى الحافظة فقط", kind:"local" },
    { label:"فتح منصة الاستقبال", purpose:"فتح رابط منصة الاستقبال الخاص بطلب الإيداع", effect:"يفتح الرابط الخارجي المرتبط بتعليمات الطلب", kind:"navigation" },
    { label:"عرض سبب الرفض", purpose:"فتح نافذة توضح سبب رفض الطلب", effect:"يعرض السبب المسجل دون تغيير حالة الطلب", kind:"local" },
    { label:"حذف الطلب نهائيًا", purpose:"فتح تأكيد إزالة الطلب من عرض الحساب", effect:"يتطلب تأكيدًا ثم يرسل طلب الحذف/الإزالة إلى API بحسب قواعد الخادم", kind:"conditional" },
    { label:"تأكيد الحذف", purpose:"تأكيد الإجراء على الطلب المحدد", effect:"يرسل الإجراء إلى API ولا يمكن افتراض نجاحه قبل استجابة الخادم", kind:"api" },
    { label:"نسخ بيانات التحويل", purpose:"نسخ رقم الحساب أو المرجع المعروض", effect:"ينسخ القيمة المحددة فقط", kind:"local" },
  ],
  "/app/approvals/[id]": [
    { label:"اعتماد", purpose:"فتح خطوة تأكيد اعتماد الطلب", effect:"يعرض ملخصًا/تأكيدًا قبل تسجيل الموافقة", kind:"conditional" },
    { label:"تأكيد الموافقة", purpose:"إرسال قرار الموافقة", effect:"يرسل القرار إلى API ويحدث حالة الطلب وفق قواعده", kind:"api" },
    { label:"رفض", purpose:"فتح نموذج رفض الطلب", effect:"يعرض حقل سبب الرفض قبل الإرسال", kind:"local" },
    { label:"تأكيد الرفض", purpose:"إرسال قرار الرفض والسبب", effect:"يسجل الرفض وسببه عبر API", kind:"api" },
    { label:"تأكيد التنفيذ", purpose:"فتح خطوة تسجيل تنفيذ الطلب أو إرسال مرجع التحويل", effect:"يعرض نموذج التنفيذ ولا يسجل التنفيذ حتى التأكيد النهائي", kind:"conditional" },
    { label:"حفظ مرجع التنفيذ", purpose:"تسجيل مرجع التحويل عند توفره", effect:"يرسل أمر التنفيذ ومرجع البنك إلى API", kind:"api" },
    { label:"عرض الملف الكامل", purpose:"فتح ملف المستثمر المرتبط بالطلب", effect:"ينتقل إلى /app/investors/[id]", kind:"navigation" },
    { label:"نسخ", purpose:"نسخ قيمة الحقل المعروض", effect:"ينسخ النص إلى الحافظة", kind:"local" },
  ],
  "/app/investors": [
    { label:"قبول طلب الانضمام", purpose:"قبول تسجيل مستثمر معلق", effect:"يرسل قرار الاعتماد إلى API", kind:"api" },
    { label:"رفض طلب الانضمام", purpose:"رفض تسجيل مستثمر معلق", effect:"يرسل قرار الرفض إلى API", kind:"api" },
    { label:"أرشفة المستثمر", purpose:"أرشفة سجل المستثمر", effect:"يحدث حالة الأرشفة دون حذف السجل نهائيًا", kind:"api" },
    { label:"استعادة المستثمر", purpose:"إرجاع مستثمر من الأرشيف", effect:"يعيد السجل إلى قائمة المستثمرين النشطين إذا سمح الخادم", kind:"api" },
  ],
  "/app/investors/[id]": [
    { label:"رأس المال", purpose:"فتح نموذج إضافة/تعديل رأس المال للمستثمر", effect:"يفتح نافذة تتطلب مبلغًا وتأكيدًا قبل إنشاء قيد", kind:"local" },
    { label:"إضافة رأس المال", purpose:"تسجيل حركة رأس مال للمستثمر", effect:"يرسل قيدًا إلى API مع مفتاح منع التكرار", kind:"api" },
    { label:"تعديل", purpose:"فتح نموذج تعديل بيانات المستثمر القابلة للتعديل", effect:"لا يحفظ حتى الضغط على حفظ", kind:"local" },
    { label:"حفظ", purpose:"حفظ بيانات المستثمر المعدلة", effect:"يرسل التعديلات إلى API", kind:"api" },
    { label:"تعليق/إعادة تفعيل", purpose:"تبديل حالة المستثمر بين نشط ومعلق", effect:"يحدث الحالة عبر API وفق صلاحية المدير", kind:"api" },
    { label:"عرض", purpose:"فتح طلب مرتبط بالمستثمر", effect:"ينتقل إلى تفاصيل الموافقة للطلب", kind:"navigation" },
  ],
  "/app/kyc": [
    { label:"عرض الوثيقة", purpose:"فتح ملف KYC المرفوع", effect:"يعرض الملف في المتصفح/تبويب جديد", kind:"navigation" },
    { label:"فتح الملف في تبويب جديد", purpose:"فتح مستند الهوية في تبويب مستقل", effect:"يعرض الملف ولا يغير حالة KYC", kind:"navigation" },
    { label:"تأكيد الرفض", purpose:"حفظ رفض وثيقة KYC مع السبب", effect:"يرسل حالة rejected إلى API", kind:"api" },
    { label:"قبول الوثيقة", purpose:"اعتماد وثيقة KYC", effect:"يرسل حالة verified إلى API", kind:"api" },
  ],
  "/app/documents": [
    { label:"اختيار المستثمر", purpose:"تحديد مستثمر أو أكثر لمشاركة المستند معهم", effect:"يحدث قائمة المستلمين المختارين في النموذج", kind:"local" },
    { label:"رفع المستند", purpose:"رفع الملف بعد اختيار العنوان والجمهور", effect:"يرسل الملف والبيانات إلى API", kind:"api" },
    { label:"تحميل", purpose:"تنزيل المستند المحدد", effect:"يحمل الملف المرتبط", kind:"export" },
    { label:"استعادة", purpose:"إلغاء أرشفة المستند", effect:"يرسل PATCH لتغيير archived إلى false", kind:"api" },
    { label:"أرشفة", purpose:"أرشفة المستند النشط", effect:"يرسل إجراء الأرشفة إلى API دون حذف نهائي", kind:"api" },
  ],
  "/app/messages": [
    { label:"اختيار المستثمر", purpose:"فتح محادثة المستثمر المحدد", effect:"يحمّل محادثة ذلك المستثمر", kind:"local" },
    { label:"رد", purpose:"ربط الرد برسالة سابقة", effect:"يضع الرسالة في سياق الرد", kind:"local" },
    { label:"تفاعل", purpose:"فتح خيارات التفاعل على الرسالة", effect:"يعرض خيارات التفاعل", kind:"local" },
    { label:"حفظ", purpose:"حفظ تعديل رسالة", effect:"يرسل تعديل المحتوى إلى API", kind:"api" },
    { label:"ملف", purpose:"اختيار مرفق للمحادثة", effect:"يفتح منتقي الملفات", kind:"local" },
    { label:"رموز", purpose:"فتح لوحة الرموز التعبيرية", effect:"يعرض الرموز للاختيار", kind:"local" },
    { label:"رسائل مختفية", purpose:"فتح خيارات اختفاء الرسائل", effect:"يعرض مدد الاختفاء المتاحة ويحدث الإعداد عند الاختيار", kind:"conditional" },
    { label:"للأسفل/رسائل جديدة", purpose:"الانتقال إلى آخر الرسائل", effect:"يحرك موضع التمرير", kind:"local" },
    { label:"إرسال رسالة", purpose:"إرسال رد/مرفق للمستثمر", effect:"يحفظ الرسالة عبر API", kind:"api" },
  ],
  "/app/reports": [
    { label:"توليد التقرير", purpose:"فتح/إنشاء تقرير المحفظة للطباعة", effect:"ينقل بيانات التقرير إلى صفحة طباعة المحفظة", kind:"print" },
    { label:"توليد", purpose:"إنشاء تقرير أداء المستثمر المحدد", effect:"يفتح صفحة التقرير للمستثمر المحدد", kind:"print" },
    { label:"تقرير سريع", purpose:"فتح تقرير المستثمر مباشرة من صف القائمة", effect:"يفتح صفحة طباعة التقرير", kind:"print" },
  ],
  "/app/bank-accounts": [
    { label:"إضافة حساب", purpose:"فتح نموذج إنشاء وجهة بنكية", effect:"يعرض الحقول ولا يحفظ حتى التأكيد", kind:"local" },
    { label:"أرشفة", purpose:"أرشفة وجهة بنكية", effect:"يحدث حالة الأرشفة عبر API مع الاحتفاظ بالسجل", kind:"api" },
  ],
};

export function getAssistantPages(role: "investor" | "manager", language: "ar" | "en" = "ar") {
  const pages = ASSISTANT_PAGE_CATALOG.filter((page) => page.role === role).map((page) => {
    const additions = SUPPLEMENTAL_ACTIONS[page.path] || [];
    const seen = new Set(page.actions.map((action) => action.label));
    return { ...page, actions: [...page.actions, ...additions.filter((action) => !seen.has(action.label))] };
  });

  return language === "en" ? localizeAssistantValue(pages) : pages;
}

export function findAssistantPage(role: "investor" | "manager", pathname: string) {
  const pages = getAssistantPages(role).sort((a, b) => b.path.length - a.path.length);
  return pages.find((page) => pathname === page.path || pathname.startsWith(page.path + "/")) || null;
}

export function getAssistantSharedControls(role: "investor" | "manager") {
  const navigation = role === "manager"
    ? [
        { label: "لوحة التحكم", purpose: "فتح لوحة المدير", effect: "ينتقل إلى /app/dashboard", kind: "navigation" },
        { label: "المستثمرون", purpose: "فتح إدارة المستثمرين", effect: "ينتقل إلى /app/investors", kind: "navigation" },
        { label: "التحقق من الهوية", purpose: "فتح مراجعة KYC", effect: "ينتقل إلى /app/kyc", kind: "navigation" },
        { label: "الأرباح", purpose: "فتح إدارة الأرباح", effect: "ينتقل إلى /app/profits", kind: "navigation" },
        { label: "الموافقات", purpose: "فتح صندوق الموافقات", effect: "ينتقل إلى /app/approvals", kind: "navigation" },
        { label: "حسابات الإيداع البنكية", purpose: "فتح حسابات الشركة البنكية", effect: "ينتقل إلى /app/bank-accounts", kind: "navigation" },
        { label: "الحركات", purpose: "فتح الحركات المالية", effect: "ينتقل إلى /app/transactions", kind: "navigation" },
        { label: "المستندات", purpose: "فتح إدارة المستندات", effect: "ينتقل إلى /app/documents", kind: "navigation" },
        { label: "الرسائل", purpose: "فتح محادثات المستثمرين", effect: "ينتقل إلى /app/messages", kind: "navigation" },
        { label: "التقارير", purpose: "فتح التقارير", effect: "ينتقل إلى /app/reports", kind: "navigation" },
        { label: "سجل التدقيق", purpose: "فتح سجل التدقيق", effect: "ينتقل إلى /app/audit-log", kind: "navigation" },
        { label: "الإعدادات", purpose: "فتح إعدادات المدير", effect: "ينتقل إلى /app/settings", kind: "navigation" },
      ]
    : [
        { label: "نظرة عامة", purpose: "فتح لوحة المستثمر", effect: "ينتقل إلى /portal/dashboard", kind: "navigation" },
        { label: "محفظتي", purpose: "فتح تفاصيل المحفظة", effect: "ينتقل إلى /portal/portfolio", kind: "navigation" },
        { label: "التوزيعات", purpose: "فتح سجل التوزيعات", effect: "ينتقل إلى /portal/distributions", kind: "navigation" },
        { label: "الحاسبة", purpose: "فتح حاسبة العائد التقديري", effect: "ينتقل إلى /portal/calculator", kind: "navigation" },
        { label: "طلباتي", purpose: "فتح قائمة العمليات والطلبات", effect: "ينتقل إلى /portal/requests", kind: "navigation" },
        { label: "المستندات", purpose: "فتح المستندات المشتركة", effect: "ينتقل إلى /portal/documents", kind: "navigation" },
        { label: "الرسائل", purpose: "فتح محادثة الدعم", effect: "ينتقل إلى /portal/messages", kind: "navigation" },
        { label: "الإشعارات", purpose: "فتح قائمة الإشعارات", effect: "ينتقل إلى /portal/notifications", kind: "navigation" },
        { label: "الملف الشخصي", purpose: "فتح بيانات الحساب والأمان", effect: "ينتقل إلى /portal/profile", kind: "navigation" },
      ];
  return [
    ...navigation,
    { label: "تبديل الثيم", purpose: "التبديل بين الوضع الفاتح والداكن", effect: "يحفظ تفضيل المظهر ويغير العرض دون تعديل بيانات المنصة", kind: "local" },
    { label: "جرس الإشعارات", purpose: "فتح قائمة مختصرة بآخر الإشعارات غير المقروءة", effect: "يعرض الإشعارات؛ اختيار تنبيه يعلّمه كمقروء ثم يفتح وجهته إن وجدت", kind: "api" },
    { label: "قائمة المستخدم", purpose: "فتح قائمة الحساب وإظهار الاسم والبريد والدور ورابط الملف/الإعدادات", effect: "تعرض بيانات الحساب وتوفر رابط الملف الشخصي أو إعدادات المدير", kind: "local" },
    { label: "تسجيل الخروج", purpose: "إنهاء جلسة المستخدم", effect: "يرسل طلب تسجيل الخروج ثم يوقف التحديثات الحية ويوجه إلى /login", kind: "api" },
    { label: "المساعد الذكي", purpose: "فتح نافذة المساعدة السياقية", effect: "يشرح صفحات المنصة وأزرارها ويعرض سياق الحساب المصرح به؛ لا ينفذ إجراءات مالية", kind: "local" },
  ];
}
