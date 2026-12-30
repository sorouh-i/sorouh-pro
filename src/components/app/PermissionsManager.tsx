"use client";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";

const modules = [
  ["dashboard","لوحة التحكم"],["investors","المستثمرون"],["profits","الأرباح"],["requests","الطلبات"],["transactions","الحركات المالية"],["bankAccounts","الحسابات البنكية"],["documents","المستندات"],["kyc","التحقق من الهوية"],["reports","التقارير"],["messages","الرسائل"],["notifications","الإشعارات"],["auditLog","سجل التدقيق"],["team","إدارة الفريق"],["settings","الإعدادات"],["accountRecovery","استعادة الحساب وإلغاء الجلسات"],
] as const;
const actions = [["access","دخول"],["view","مشاهدة"],["create","إضافة"],["update","تعديل"],["delete","حذف"],["approve","اعتماد"],["reject","رفض"],["execute","تنفيذ"],["export","تصدير"],["settle","تسوية"]] as const;
type Member = { email:string; name?:string; id?:string; permissions:Record<string,Record<string,boolean>>; active?:boolean; customized?:boolean };

export function PermissionsManager() {
  const [members,setMembers] = useState<Member[]>([]);
  const [targetType,setTargetType] = useState<"manager"|"investor">("manager");
  const [selected,setSelected] = useState("");
  const [permissions,setPermissions] = useState<Record<string,Record<string,boolean>>>({});
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [inviteName,setInviteName] = useState("");
  const [inviteEmail,setInviteEmail] = useState("");
  const [inviteType] = useState<"manager">("manager");
  const [invitePermissions,setInvitePermissions] = useState<Record<string,Record<string,boolean>>>({});
  const [notice,setNotice] = useState("");
  const currentMembers = useMemo(()=>members.filter(m=>targetType==="manager" ? !m.id : Boolean(m.id)),[members,targetType]);

  async function load() {
    setLoading(true);
    try {
      const r=await fetch("/api/permissions",{cache:"no-store"}); const d=await r.json();
      if(!r.ok) throw new Error(d.error||"تعذر تحميل الصلاحيات");
      const list:Member[]=[...(d.managers||[]).map((x:any)=>({...x})),...(d.investors||[]).map((x:any)=>({...x}))];
      setMembers(list);
      const active=list.find(m=>targetType==="manager"?!m.id:Boolean(m.id));
      if(active){setSelected(active.email);setPermissions(active.permissions||{});} else {setSelected("");setPermissions({});}
    } catch(e){setNotice(e instanceof Error?e.message:"تعذر تحميل الصلاحيات");} finally{setLoading(false);}
  }
  useEffect(()=>{void load();},[]);
  useEffect(()=>{const m=currentMembers.find(x=>x.email===selected);setPermissions(m?.permissions||{});},[selected,targetType]);

  function toggle(module:string,action:string,value:boolean){setPermissions(p=>({...p,[module]:{...p[module],[action]:value}}));}
  async function save(){
    setSaving(true);setNotice("");
    try{const r=await fetch("/api/permissions",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:selected,targetType,permissions})});const d=await r.json();if(!r.ok)throw new Error(d.error||"تعذر حفظ الصلاحيات");setNotice("تم حفظ الصلاحيات وتطبيقها على طلبات الخادم.");await load();}
    catch(e){setNotice(e instanceof Error?e.message:"تعذر الحفظ");}finally{setSaving(false);}
  }
  async function invite(){
    setNotice("");
    try{const r=await fetch("/api/invite",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:inviteName,email:inviteEmail,accountType:inviteType,permissions:inviteType==="manager"?invitePermissions:undefined})});const d=await r.json();if(!r.ok)throw new Error(d.error||"تعذر إنشاء الدعوة");const url=`${window.location.origin}${d.inviteUrl}`;try{await navigator.clipboard.writeText(url);}catch{}setNotice(`تم إنشاء رابط دعوة المدير ونسخه: ${url}`);setInviteName("");setInviteEmail("");setInvitePermissions({});await load();}
    catch(e){setNotice(e instanceof Error?e.message:"تعذر إنشاء الدعوة");}
  }
  return <section className="space-y-5">
    <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3">
      <h3 className="font-bold">دعوة مدير جديد</h3>
      <div className="grid gap-3 md:grid-cols-3">
        <input className="rounded-lg border bg-transparent px-3 py-2 text-sm" placeholder="اسم العضو" value={inviteName} onChange={e=>setInviteName(e.target.value)}/>
        <input className="rounded-lg border bg-transparent px-3 py-2 text-sm" placeholder="البريد الإلكتروني" type="email" value={inviteEmail} onChange={e=>setInviteEmail(e.target.value)}/>
        <div className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm">مدير بصلاحيات مخصصة</div>
      </div>
      <div className="max-h-56 overflow-auto rounded-xl border border-slate-200 dark:border-slate-700 p-3 space-y-2"><p className="text-xs font-semibold">صلاحيات المدير الجديد</p>{modules.map(([module,title])=><div key={module} className="border-b border-slate-100 dark:border-slate-700 py-2"><p className="text-xs font-semibold mb-1">{title}</p><div className="flex flex-wrap gap-x-3 gap-y-1">{actions.map(([action,label])=><label key={action} className="flex items-center gap-1 text-[11px]"><input type="checkbox" checked={invitePermissions[module]?.[action]===true} onChange={e=>setInvitePermissions(p=>({...p,[module]:{...p[module],[action]:e.target.checked}}))}/>{label}</label>)}</div></div>)}</div>
      <p className="text-xs text-slate-500">روابط هذا القسم مخصصة لدعوة المديرين فقط. إنشاء المستثمرين وإصدار روابط دخولهم يتم من قسم المستثمرين.</p>
      <Button onClick={invite} disabled={!inviteName.trim()||!/^\S+@\S+\.\S+$/.test(inviteEmail)}>إنشاء رابط دعوة المدير ونسخه</Button>
    </div>
    <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-bold">إدارة صلاحيات الحسابات</h3><select className="rounded-lg border bg-transparent px-3 py-2 text-sm" value={targetType} onChange={e=>{setTargetType(e.target.value as any);setSelected("");}}><option value="manager">المديرون</option><option value="investor">المستثمرون</option></select></div>
      {loading?<p className="text-sm text-slate-500">جارٍ تحميل الحسابات...</p>:<>
        <select className="w-full rounded-lg border bg-transparent px-3 py-2 text-sm" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">اختر الحساب</option>{currentMembers.map(m=><option key={m.email} value={m.email}>{m.name||m.email} — {m.email}</option>)}</select>
        {selected&&<div className="max-h-[520px] overflow-auto rounded-xl border border-slate-200 dark:border-slate-700">
          {modules.map(([module,title])=><div key={module} className="border-b border-slate-100 dark:border-slate-700 p-3"><div className="font-semibold text-sm mb-2">{title}</div><div className="flex flex-wrap gap-x-4 gap-y-2">{actions.map(([action,label])=><label key={action} className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={permissions[module]?.[action]===true} onChange={e=>toggle(module,action,e.target.checked)}/>{label}</label>)}</div></div>)}
        </div>}
        <Button onClick={save} disabled={!selected||saving}>{saving?"جارٍ الحفظ...":"حفظ الصلاحيات"}</Button>
      </>}
      {notice&&<p className="break-all rounded-lg bg-slate-100 dark:bg-slate-800 p-3 text-xs">{notice}</p>}
    </div>
  </section>;
}
