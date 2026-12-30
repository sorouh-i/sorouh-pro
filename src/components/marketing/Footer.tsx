import Link from "next/link";

const cols = [
  { title: "المنتج", links: [{ label: "الميزات", href: "/features" }, { label: "الأسعار", href: "/pricing" }, { label: "الأمان", href: "/security" }] },
  { title: "الحلول", links: [{ label: "لمديري الاستثمار", href: "/solutions/independent-managers" }, { label: "لمكاتب العائلات", href: "/solutions/family-offices" }, { label: "للصناديق الناشئة", href: "/solutions/emerging-funds" }] },
  { title: "المصادر", links: [{ label: "المدونة", href: "/blog" },{ label: "دليل البدء", href: "/blog/how-to-manage-investors-without-excel" }, { label: "الأسئلة الشائعة", href: "/pricing#faq" }] },
  { title: "الشركة", links: [{ label: "عن المنصة", href: "/about" }, { label: "تواصل", href: "/contact" }, { label: "الخصوصية", href: "/privacy" }, { label: "الشروط", href: "/terms" }] },
];

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50 px-6 py-12">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-8 md:grid-cols-5">
          <div className="md:col-span-1">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-md bg-blue-600" />
              <span className="font-bold text-slate-900">صروح الاستثمار</span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              أداة إدارة علاقات المستثمرين. لا نقدم استشارات استثمارية ولا نحتفظ بالأموال.
            </p>
          </div>
          {cols.map((c, i) => (
            <div key={i}>
              <h4 className="text-sm font-semibold text-slate-900">{c.title}</h4>
              <ul className="mt-3 space-y-2">
                {c.links.map((l, j) => (
                  <li key={j}>
                    <Link href={l.href} className="text-xs text-slate-600 hover:text-slate-900">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 border-t border-slate-200 pt-6 text-center text-xs text-slate-500">
          © 2026 صروح الاستثمار. جميع الحقوق محفوظة.
        </div>
      </div>
    </footer>
  );
}