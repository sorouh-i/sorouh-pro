"use client";
import { useEffect, useRef, useState } from "react";
import { Reply, Info, Trash2, Copy, Forward, MoreVertical, Pin, Edit3 } from "lucide-react";

type Props<T> = {
  lookup: (id: string) => T | null;
  onReply: (m: T) => void;
  onInfo: (m: T) => void;
  onDelete: (m: T) => void;
  onCopy: (m: T) => void;
  onForward: (m: T) => void;
  onPin?: (m: T) => void;
  onEdit?: (m: T) => void;
  isOwn?: (m: T) => boolean;
  canDelete?: (m: T) => boolean;
};

const LONG_PRESS_MS = 500;

export function MessageContextMenu<T,>(props: Props<T>) {
  const [msgId, setMsgId] = useState<string | null>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [showMore, setShowMore] = useState(false);
  const timerRef = useRef<number | null>(null);
  const startRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    function findBubble(el: Element | null): HTMLElement | null {
      if (!el) return null;
      return (el as HTMLElement).closest("[data-msg-id]") as HTMLElement | null;
    }
    function open(bubble: HTMLElement, cx: number, cy: number) {
      const id = bubble.getAttribute("data-msg-id") || "";
      if (!id) return;
      const w = 280, h = 56;
      let x = cx - w / 2;
      let y = cy - h - 12;
      if (x < 8) x = 8;
      if (x + w > window.innerWidth - 8) x = window.innerWidth - w - 8;
      if (y < 8) y = cy + 20;
      setPos({ x, y });
      setMsgId(id);
      setShowMore(false);
      if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(10);
    }
    function onCtx(e: MouseEvent) {
      const b = findBubble(e.target as Element);
      if (!b) return;
      e.preventDefault();
      open(b, e.clientX, e.clientY);
    }
    function onTs(e: TouchEvent) {
      const b = findBubble(e.target as Element);
      if (!b) return;
      const t = e.touches[0];
      startRef.current = { x: t.clientX, y: t.clientY };
      timerRef.current = window.setTimeout(() => {
        open(b, t.clientX, t.clientY);
        timerRef.current = null;
      }, LONG_PRESS_MS);
    }
    function onTm(e: TouchEvent) {
      if (timerRef.current === null) return;
      const t = e.touches[0];
      if (Math.abs(t.clientX - startRef.current.x) > 10 || Math.abs(t.clientY - startRef.current.y) > 10) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    }
    function onTe() {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    }
    function onDocClick(e: MouseEvent) {
      const el = document.getElementById("msg-ctx-menu");
      if (el && el.contains(e.target as Node)) return;
      setMsgId(null);
      setShowMore(false);
    }
    document.addEventListener("contextmenu", onCtx);
    document.addEventListener("touchstart", onTs, { passive: true });
    document.addEventListener("touchmove", onTm, { passive: true });
    document.addEventListener("touchend", onTe, { passive: true });
    document.addEventListener("mousedown", onDocClick);
    return () => {
      document.removeEventListener("contextmenu", onCtx);
      document.removeEventListener("touchstart", onTs);
      document.removeEventListener("touchmove", onTm);
      document.removeEventListener("touchend", onTe);
      document.removeEventListener("mousedown", onDocClick);
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    };
  }, []);

  if (!msgId) return null;
  const msg = props.lookup(msgId);
  if (!msg) return null;
  const own = props.isOwn ? props.isOwn(msg) : true;
  const deletable = props.canDelete ? props.canDelete(msg) : own;
  const close = () => { setMsgId(null); setShowMore(false); };
  const run = (fn: (m: T) => void) => { fn(msg); close(); };

  return (
    <div
      id="msg-ctx-menu"
      className="fixed z-[9999] flex items-center gap-0.5 rounded-full bg-slate-900 px-1.5 py-1.5 shadow-xl"
      style={{ left: pos.x, top: pos.y }}
      onClick={(e) => e.stopPropagation()}
    >
      <button onClick={() => run(props.onReply)} className="rounded-full p-2 text-white hover:bg-slate-700" title="رد"><Reply className="h-4 w-4" /></button>
      <button onClick={() => run(props.onInfo)} className="rounded-full p-2 text-white hover:bg-slate-700" title="معلومات"><Info className="h-4 w-4" /></button>
      <button onClick={() => run(props.onCopy)} className="rounded-full p-2 text-white hover:bg-slate-700" title="نسخ"><Copy className="h-4 w-4" /></button>
      {deletable && (
        <button onClick={() => run(props.onDelete)} className="rounded-full p-2 text-rose-400 hover:bg-slate-700" title="حذف"><Trash2 className="h-4 w-4" /></button>
      )}
      {own && props.onEdit && (<button onClick={() => run(props.onEdit!)} className="rounded-full p-2 text-emerald-400 hover:bg-slate-700" title="تعديل"><Edit3 className="h-4 w-4" /></button>)}<button onClick={() => run(props.onForward)} className="rounded-full p-2 text-white hover:bg-slate-700" title="إعادة توجيه"><Forward className="h-4 w-4" /></button>
      <button onClick={() => setShowMore(!showMore)} className="rounded-full p-2 text-white hover:bg-slate-700" title="المزيد"><MoreVertical className="h-4 w-4" /></button>
      {showMore && (
        <div className="absolute top-full mt-2 right-0 flex flex-col rounded-lg bg-slate-800 p-1 shadow-xl min-w-[140px]">
          <button onClick={() => { props.onPin?.(msg); close(); }} className="flex items-center gap-2 rounded px-2 py-1.5 text-xs text-white hover:bg-slate-700">
            <Pin className="h-3 w-3" /> تثبيت
          </button>
        </div>
      )}
    </div>
  );
}