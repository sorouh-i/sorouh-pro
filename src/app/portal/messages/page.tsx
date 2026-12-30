"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import {
  Send,
  Loader2,
  Check,
  CheckCheck,
  Headset,
  ArrowDown,
  MessageCircle,
  ChevronRight,
  Image as ImageIcon,
  X,
  AlertCircle,
  AlertTriangle,
  Smile,
  Clock,
  Reply,
  Plus,
  CornerUpLeft,
  FileText,
  Download,
} from "lucide-react";
import { useLiveData } from "@/lib/use-live-data";
import { MessageContextMenu } from "@/components/chat/message-context-menu";
import { MessageInfoSheet } from "@/components/chat/message-info-sheet";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { EmojiKeyboard } from "@/components/ui/emoji-keyboard";
import { usePreferences } from "@/lib/preferences-context";
import Link from "next/link";

type Msg = {
  id: string;
  text: string;
  senderRole: "investor" | "manager";
  senderName?: string;
  timestamp: string;
  readByInvestor?: boolean;
  readByManager?: boolean;
  readAt?: string;
  deliveredAt?: string;
  replyToId?: string | null;
  reactions?: Record<string, Record<string, boolean>>;
  expiresAt?: string | null;
  editedAt?: string;
};

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_OUTPUT_BYTES = 150 * 1024;
const MAX_DIMENSION = 1000;

const DISAPPEARING_OPTIONS = [
  { labelAr: "إيقاف", labelEn: "Off", value: 0 },
  { labelAr: "١ دقيقة", labelEn: "1 minute", value: 60 },
  { labelAr: "١ ساعة", labelEn: "1 hour", value: 3600 },
  { labelAr: "٢٤ ساعة", labelEn: "24 hours", value: 86400 },
  { labelAr: "٧ أيام", labelEn: "7 days", value: 604800 },
];

const QUICK_PROMPTS_AR = [
  "كيف أحدّث بياناتي البنكية؟",
  "متى تُوزَّع الأرباح؟",
  "أحتاج إلى كشف حساب",
];

const QUICK_PROMPTS_EN = [
  "How do I update my bank details?",
  "When are profits distributed?",
  "I need an account statement",
];

function extractImage(text: string): string | null {
  if (!text) return null;
  const m = text.match(
    /\[image:(data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=\s]+?)\]/
  );
  return m ? m[1].replace(/\s+/g, "") : null;
}

function extractFile(
  text: string
): { name: string; url: string; type: string } | null {
  if (!text) return null;
  const m = text.match(
    /\[file:([^:\]]+):(data:[^,\]]+;base64,[A-Za-z0-9+/=\s]+?)\]/
  );
  if (!m) return null;

  return {
    name: m[1],
    url: m[2].replace(/\s+/g, ""),
    type: m[2].split(";")[0].replace("data:", ""),
  };
}

function isImageMessage(text: string): boolean {
  return extractImage(text) !== null;
}

async function compressImage(file: File, isAr: boolean): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();

      img.onload = () => {
        try {
          let { width, height } = img;

          if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
            const ratio = Math.min(
              MAX_DIMENSION / width,
              MAX_DIMENSION / height
            );

            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");

          if (!ctx) {
            return reject(
              new Error(isAr ? "تعذر إنشاء canvas" : "Unable to create canvas")
            );
          }

          ctx.drawImage(img, 0, 0, width, height);

          let quality = 0.75;
          let dataUrl = canvas.toDataURL("image/jpeg", quality);

          while (
            dataUrl.length > MAX_OUTPUT_BYTES * 1.37 &&
            quality > 0.3
          ) {
            quality -= 0.1;
            dataUrl = canvas.toDataURL("image/jpeg", quality);
          }

          resolve(dataUrl);
        } catch (err) {
          reject(err);
        }
      };

      img.onerror = () =>
        reject(new Error(isAr ? "تعذر قراءة الصورة" : "Unable to read image"));
      img.src = e.target?.result as string;
    };

    reader.onerror = () =>
      reject(new Error(isAr ? "تعذر قراءة الملف" : "Unable to read file"));
    reader.readAsDataURL(file);
  });
}

function readFileAsBase64(file: File, isAr: boolean): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = () =>
      reject(new Error(isAr ? "تعذر قراءة الملف" : "Unable to read file"));

    reader.readAsDataURL(file);
  });
}

function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function dayLabel(key: string, isAr: boolean, locale: string): string {
  const now = new Date();
  const todayKey = localDateKey(now);

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);

  const yesterdayKey = localDateKey(yesterday);

  if (key === todayKey) return isAr ? "اليوم" : "Today";
  if (key === yesterdayKey) return isAr ? "أمس" : "Yesterday";

  const d = new Date(key + "T00:00:00");

  return d.toLocaleDateString(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function timeLabel(iso: string, locale: string): string {
  return new Date(iso).toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function groupByDay(messages: Msg[], isAr: boolean, locale: string) {
  const map = new Map<string, Msg[]>();

  for (const m of messages) {
    const d = new Date(m.timestamp);
    const key = localDateKey(d);

    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(m);
  }

  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, msgs]) => ({
      key,
      label: dayLabel(key, isAr, locale),
      messages: msgs,
    }));
}

function isSameSenderGroup(a: Msg, b: Msg): boolean {
  if (a.senderRole !== b.senderRole) return false;

  return (
    Math.abs(
      new Date(a.timestamp).getTime() -
        new Date(b.timestamp).getTime()
    ) < 2 * 60 * 1000
  );
}

function formatCountdown(expiresAt: string, isAr: boolean): string | null {
  const diff = new Date(expiresAt).getTime() - Date.now();

  if (diff <= 0) return null;

  const sec = Math.floor(diff / 1000);

  if (sec < 60) return `${sec}${isAr ? "ث" : "s"}`;

  const min = Math.floor(sec / 60);

  if (min < 60) return `${min}${isAr ? "د" : "m"}`;

  const hours = Math.floor(min / 60);

  if (hours < 24) return `${hours}${isAr ? "س" : "h"}`;

  return `${Math.floor(hours / 24)}${isAr ? "ي" : "d"}`;
}

export default function InvestorChatPage() {
  const { data, loading, reload } = useLiveData<any>("/api/chat", 1000);
  const { chatBackground, language } = usePreferences();

  const isAr = language === "ar";
  const locale = isAr ? "ar-SA" : "en-US";

  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [localAvatar, setLocalAvatar] = useState<string | null>(null);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const [newCount, setNewCount] = useState(0);

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [filePreview, setFilePreview] = useState<{
    name: string;
    url: string;
  } | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const [showEmoji, setShowEmoji] = useState(false);
  const [replyTo, setReplyTo] = useState<Msg | null>(null);
  const [infoMsg, setInfoMsg] = useState<Msg | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  const copyMsg = (m: Msg) => {
    const t = m.text
      .replace(/\[image:[^\]]+\]/g, "[image]")
      .replace(/\[file:[^\]]+\]/g, "[file]");

    navigator.clipboard.writeText(t);
  };

  async function deleteMessage(message: Msg) {
    if (
      !window.confirm(
        isAr
          ? "هل تريد حذف هذه الرسالة نهائياً؟"
          : "Delete this message permanently?"
      )
    )
      return;
    try {
      const response = await fetch("/api/chat", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId: message.id }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok)
        throw new Error(
          result.error ||
            (isAr ? "تعذر حذف الرسالة" : "Failed to delete message")
        );
      await reload();
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : isAr
            ? "تعذر حذف الرسالة"
            : "Failed to delete message"
      );
    }
  }

  const [disappearing, setDisappearing] = useState(0);
  const [showDisappearingMenu, setShowDisappearingMenu] = useState(false);
  const [reactingTo, setReactingTo] = useState<string | null>(null);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const lastMarkedCountRef = useRef(0);
  const lastMessageCountRef = useRef(0);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [, forceTick] = useState(0);

  const chatBgStyle: React.CSSProperties | undefined = chatBackground
    ? {
        backgroundImage: `url(${chatBackground})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }
    : undefined;

  const messages: Msg[] = data?.messages || [];
  const investorName =
    data?.investor?.name || (isAr ? "مستثمر" : "Investor");
  const warning = data?.warning as string | undefined;

  const quickPrompts = isAr ? QUICK_PROMPTS_AR : QUICK_PROMPTS_EN;

  const grouped = useMemo(
    () => groupByDay(messages, isAr, locale),
    [messages, isAr, locale]
  );

  const investorAvatar = data?.investor?.avatar || localAvatar;

  const managerPresence =
    data?.presence?.["manager@test.com"] ||
    data?.presence?.["admmn@gmail.com"] ||
    null;

  const managerOnline = managerPresence?.online || false;
  const managerTyping = managerPresence?.typing || false;

  useEffect(() => {
    if (loading) return;

    const beat = () => {
      fetch("/api/chat/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "heartbeat" }),
      }).catch(() => {});
    };

    beat();

    const t = setInterval(beat, 30000);

    return () => clearInterval(t);
  }, [loading]);

  useEffect(() => {
    const t = setInterval(() => forceTick((x) => x + 1), 1000);

    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setLocalAvatar(localStorage.getItem("demo_avatar"));
    }
  }, []);

  useEffect(() => {
    if (messages.length === 0) return;

    const hasUnread = messages.some(
      (m) => m.senderRole === "manager" && !m.readByInvestor
    );

    if (!hasUnread) return;
    if (messages.length === lastMarkedCountRef.current) return;

    lastMarkedCountRef.current = messages.length;

    fetch("/api/chat", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    })
      .then(() => reload())
      .catch(() => {});
  }, [messages, reload]);

  useEffect(() => {
    if (messages.length === 0) return;

    if (lastMessageCountRef.current === 0) {
      requestAnimationFrame(() => {
        const c = messagesContainerRef.current;

        if (c) c.scrollTop = c.scrollHeight;
      });
    } else if (messages.length > lastMessageCountRef.current) {
      const c = messagesContainerRef.current;

      const nearBottom = c
        ? c.scrollHeight - c.scrollTop - c.clientHeight < 150
        : true;

      if (nearBottom) {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      } else {
        setNewCount(messages.length - lastMessageCountRef.current);
      }
    }

    lastMessageCountRef.current = messages.length;
  }, [messages.length]);

  useEffect(() => {
    if (imagePreview) setShowEmoji(false);
  }, [imagePreview]);

  function handleScroll() {
    const c = messagesContainerRef.current;

    if (!c) return;

    const distance = c.scrollHeight - c.scrollTop - c.clientHeight;

    setShowScrollDown(distance > 200);

    if (distance < 50 && newCount > 0) {
      setNewCount(0);
    }
  }

  function scrollToBottom() {
    const c = messagesContainerRef.current;

    if (c) c.scrollTop = c.scrollHeight;

    setNewCount(0);
    setShowScrollDown(false);
  }

  function autoResize(el: HTMLTextAreaElement) {
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 128) + "px";
  }

  function notifyTyping() {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    fetch("/api/chat/presence", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "typing" }),
    }).catch(() => {});

    typingTimeoutRef.current = setTimeout(() => {}, 3000);
  }

  async function handleFileSelect(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];

    e.target.value = "";

    if (!file) return;

    setImageError(null);
    setProcessing(true);

    try {
      if (file.type.startsWith("image/")) {
        if (file.size > MAX_FILE_BYTES) {
          throw new Error(
            isAr ? "حجم الصورة أكبر من 5MB" : "Image size exceeds 5MB"
          );
        }

        const compressed = await compressImage(file, isAr);

        setImagePreview(compressed);
        setFilePreview(null);
      } else if (
        file.type === "application/pdf" ||
        file.type.startsWith("video/")
      ) {
        if (file.size > 2 * 1024 * 1024) {
          throw new Error(
            isAr ? "حجم الملف أكبر من 2MB" : "File size exceeds 2MB"
          );
        }

        const dataUrl = await readFileAsBase64(file, isAr);

        setFilePreview({
          name: file.name,
          url: dataUrl,
        });

        setImagePreview(null);
      } else {
        throw new Error(
          isAr
            ? "نوع الملف غير مدعوم (صور، PDF، فيديو فقط)"
            : "Unsupported file type (images, PDF, video only)"
        );
      }
    } catch (err: any) {
      setImageError(
        err?.message || (isAr ? "تعذر معالجة الملف" : "Unable to process file")
      );
    } finally {
      setProcessing(false);
    }
  }

  function insertEmoji(emoji: string) {
    setText((prev) => prev + emoji);
    inputRef.current?.focus();
  }

  async function sendMessage(content?: string) {
    const finalText = content ?? text.trim();

    if (
      (!finalText && !imagePreview && !filePreview) ||
      sending ||
      processing
    ) {
      return;
    }

    setSending(true);

    try {
      const body: any = {
        expiresIn: disappearing,
      };

      if (imagePreview) {
        body.text = `[image:${imagePreview}]`;
      } else if (filePreview) {
        body.text = `[file:${filePreview.name}:${filePreview.url}]`;
      } else {
        body.text = finalText;
      }

      if (replyTo) {
        body.replyToId = replyTo.id;
      }

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        let msg = isAr
          ? `فشل الإرسال (${res.status})`
          : `Failed to send (${res.status})`;

        try {
          const d = await res.json();

          if (d?.error) msg = d.error;
        } catch {}

        throw new Error(msg);
      }

      setText("");
      setImagePreview(null);
      setFilePreview(null);
      setImageError(null);
      setReplyTo(null);

      if (inputRef.current) {
        inputRef.current.style.height = "auto";
      }

      await reload();

      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({
          behavior: "smooth",
        });
      }, 50);
    } catch (err: any) {
      alert(err?.message || (isAr ? "فشل الإرسال" : "Failed to send"));

      if (!imagePreview && !filePreview) {
        setText(finalText);
      }
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  async function toggleReaction(msgId: string, emoji: string) {
    setReactingTo(null);

    try {
      const res = await fetch("/api/chat", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "react",
          messageId: msgId,
          emoji,
        }),
      });

      if (res.ok) await reload();
    } catch {}
  }

  function handleKeyDown(
    e: React.KeyboardEvent<HTMLTextAreaElement>
  ) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function renderMessageContent(msgText: string) {
    const img = extractImage(msgText);

    if (img) {
      return (
        <button
          onClick={() => {
            const bg =
              (typeof document !== "undefined" &&
                getComputedStyle(document.documentElement)
                  .getPropertyValue("--app-bg")
                  .trim()) ||
              "#0F1E33";
            window
              .open("", "_blank")
              ?.document.write(
                `<!doctype html><html><body style="margin:0;background:${bg};display:flex;align-items:center;justify-content:center;min-height:100vh"><img src="${img}" style="max-width:100%;max-height:100vh" /></body></html>`
              );
          }}
          className="block overflow-hidden rounded-xl"
          aria-label={isAr ? "عرض الصورة" : "View image"}
        >
          <img
            src={img}
            alt={isAr ? "صورة" : "Image"}
            className="max-w-[260px] max-h-[300px] rounded-xl object-cover transition-transform hover:scale-[1.02]"
            loading="lazy"
          />
        </button>
      );
    }

    const file = extractFile(msgText);

    if (file) {
      return (
        <a
          href={file.url}
          download={file.name}
          className="flex items-center gap-3 rounded-xl border border-on-brand/10 bg-on-brand/10 p-3 transition hover:bg-on-brand/15"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-on-brand/15">
            {file.type.startsWith("video/") ? (
              <ImageIcon className="h-5 w-5 text-on-brand" />
            ) : (
              <FileText className="h-5 w-5 text-on-brand" />
            )}
          </div>

          <div className="flex-1 min-w-0 text-left" dir="ltr">
            <p className="text-sm font-semibold text-on-brand truncate">
              {file.name}
            </p>

            <p className="mt-0.5 text-[11px] text-on-brand/60">
              {file.type}
            </p>
          </div>

          <Download className="h-4 w-4 shrink-0 text-on-brand/75" />
        </a>
      );
    }

    return (
      <p className="whitespace-pre-wrap break-words leading-[1.85] text-[14px] md:text-[14.5px]">
        {msgText}
      </p>
    );
  }

  async function saveEdit(id: string) {
    const text = editText.trim();

    if (!text) return;

    const res = await fetch("/api/chat", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        action: "edit",
        messageId: id,
        text,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));

      alert(err.error || (isAr ? "تعذّر حفظ التعديل" : "Failed to save edit"));
      return;
    }

    setEditingId(null);
    setEditText("");
    reload();
  }

  function cancelEdit() {
    setEditingId(null);
    setEditText("");
  }

  function findMessageById(id: string): Msg | undefined {
    return messages.find((m) => m.id === id);
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
      </div>
    );
  }

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      lang={language}
      className="mx-auto flex h-[calc(100dvh-6rem)] max-w-4xl flex-col pb-2 md:h-[calc(100dvh-8rem)]"
    >
      {/* Breadcrumb */}
      <div className="mb-3 flex shrink-0 items-center px-2 text-xs text-ink-tertiary">
        <Link
          href="/portal/dashboard"
          className="flex items-center gap-1.5 rounded-lg py-1.5 transition hover:text-brand-600 dark:hover:text-brand-400"
        >
          <ChevronRight
            className={cn("h-4 w-4", !isAr && "rotate-180")}
          />
          {isAr ? "العودة للوحة" : "Back to dashboard"}
        </Link>
      </div>

      {/* Warning */}
      {warning && (
        <div className="mb-3 flex shrink-0 items-start gap-2.5 rounded-xl border border-warning/30 bg-warning/10 px-3.5 py-3 text-xs text-warning">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="leading-relaxed">{warning}</p>
        </div>
      )}

      {/* Chat Card */}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line/80 bg-surface shadow-float md:rounded-3xl">
        {/* Header */}
        <div className="z-10 flex shrink-0 items-center justify-between border-b border-line/60 bg-surface/95 px-3 py-3 backdrop-blur-xl sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            {/* Support Avatar */}
            <div className="relative shrink-0">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-on-brand shadow-md shadow-brand-600/15">
                <Headset className="h-5 w-5" />
              </div>

              <span
                className={cn(
                  "absolute -bottom-0.5 -end-0.5 h-3.5 w-3.5 rounded-full border-[2.5px] border-surface",
                  managerOnline ? "bg-brand-500" : "bg-ink-muted"
                )}
              />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink">
                {isAr ? "الدعم الفني" : "Technical Support"}
              </p>

              <p className="mt-0.5 flex items-center gap-1.5 text-[11px]">
                {managerTyping ? (
                  <span className="flex items-center gap-1.5 text-brand-600 dark:text-brand-400">
                    <span className="flex gap-0.5">
                      <span className="h-1 w-1 animate-bounce rounded-full bg-brand-500" />
                      <span className="h-1 w-1 animate-bounce rounded-full bg-brand-500 [animation-delay:100ms]" />
                      <span className="h-1 w-1 animate-bounce rounded-full bg-brand-500 [animation-delay:200ms]" />
                    </span>
                    {isAr ? "يكتب الآن..." : "Typing..."}
                  </span>
                ) : managerOnline ? (
                  <span className="flex items-center gap-1.5 text-brand-600 dark:text-brand-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
                    {isAr ? "متصل الآن" : "Online now"}
                  </span>
                ) : (
                  <span className="text-ink-muted">
                    {isAr ? "غير متصل" : "Offline"}
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Investor identity */}
          <div className="flex shrink-0 items-center gap-2.5">
            <span className="hidden max-w-[120px] truncate text-xs font-medium text-ink-secondary sm:block">
              {investorName}
            </span>

            {investorAvatar ? (
              <img
                src={investorAvatar}
                alt=""
                className="h-9 w-9 rounded-full border border-line object-cover ring-2 ring-surface-muted"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-500/10 text-xs font-bold text-brand-600 dark:text-brand-400 ring-2 ring-brand-500/20">
                {investorName[0]}
              </div>
            )}
          </div>
        </div>

        {/* Messages */}
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div
            ref={messagesContainerRef}
            onScroll={handleScroll}
            className={cn(
              "flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-5 sm:py-5",
              !chatBackground &&
                "bg-gradient-to-b from-surface-muted via-surface-muted to-surface-muted/70"
            )}
            style={chatBgStyle}
          >
            {messages.length === 0 ? (
              /* Empty State */
              <div className="flex h-full min-h-[300px] flex-col items-center justify-center px-4 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-500/10 to-brand-500/20 shadow-sm">
                  <MessageCircle className="h-8 w-8 text-brand-600 dark:text-brand-400" />
                </div>

                <p className="text-base font-bold text-ink">
                  {isAr
                    ? "مرحباً بك في الدعم الفني"
                    : "Welcome to technical support"}
                </p>

                <p className="mt-2 max-w-xs text-sm leading-relaxed text-ink-tertiary">
                  {isAr
                    ? "نحن هنا لمساعدتك. أرسل رسالتك وسنجيبك في أقرب وقت."
                    : "We are here to help. Send your message and we will reply as soon as possible."}
                </p>

                <div className="mt-5 flex max-w-sm flex-wrap justify-center gap-2">
                  {quickPrompts.map((p) => (
                    <button
                      key={p}
                      onClick={() => {
                        setText(p);
                        inputRef.current?.focus();
                      }}
                      className="rounded-xl border border-line/80 bg-surface/90 px-3 py-2 text-xs text-ink-secondary shadow-sm transition hover:border-brand-500/40 hover:bg-brand-500/10 hover:text-brand-600 dark:hover:text-brand-400"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div>
                {grouped.map((group) => (
                  <div key={group.key}>
                    {/* Date separator */}
                    <div className="sticky top-0 z-10 my-4 flex justify-center">
                      <span className="rounded-full border border-line/60 bg-surface-muted/75 px-3 py-1 text-[10px] font-semibold tracking-wide text-ink-tertiary shadow-sm backdrop-blur-md">
                        {group.label}
                      </span>
                    </div>

                    {group.messages.map((m, i) => {
                      const isInvestor = m.senderRole === "investor";

                      const prev =
                        i > 0 ? group.messages[i - 1] : null;

                      const next =
                        i < group.messages.length - 1
                          ? group.messages[i + 1]
                          : null;

                      const groupedWithPrev = prev
                        ? isSameSenderGroup(prev, m)
                        : false;

                      const groupedWithNext = next
                        ? isSameSenderGroup(m, next)
                        : false;

                      const isLastInGroup = !groupedWithNext;

                      const isImg = isImageMessage(m.text);

                      const repliedMsg = m.replyToId
                        ? findMessageById(m.replyToId)
                        : null;

                      const countdown = m.expiresAt
                        ? formatCountdown(m.expiresAt, isAr)
                        : null;

                      const reactions = m.reactions || {};

                      const hasReactions =
                        Object.keys(reactions).length > 0;

                      return (
                        <div
                          key={m.id}
                          className={cn(
                            "group/msg flex items-end gap-2",
                            isInvestor ? "justify-end" : "justify-start",
                            groupedWithPrev ? "mt-1" : "mt-3"
                          )}
                        >
                          {/* Support Avatar */}
                          {!isInvestor && isLastInGroup && (
                            <div className="mb-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500/20 to-brand-500/30 text-brand-600 dark:text-brand-400">
                              <Headset className="h-4 w-4" />
                            </div>
                          )}

                          <div
                            className={cn(
                              "flex min-w-0 max-w-[82%] flex-col sm:max-w-[76%] md:max-w-[68%]",
                              isInvestor ? "items-start" : "items-end"
                            )}
                          >
                            {/* Reply Action */}
                            <div className="mb-1 flex w-fit items-center gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover/msg:opacity-100 md:group-focus-within/msg:opacity-100">
                              <button
                                onClick={() => setReplyTo(m)}
                                className="rounded-full border border-line/80 bg-surface/90 p-1.5 text-ink-tertiary shadow-sm transition hover:border-brand-500/40 hover:bg-brand-500/10 hover:text-brand-600 dark:hover:text-brand-400"
                                title={
                                  isAr ? "رد على الرسالة" : "Reply to message"
                                }
                                aria-label={
                                  isAr ? "رد على الرسالة" : "Reply to message"
                                }
                              >
                                <Reply className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            {/* Message Bubble */}
                            <div
                              data-msg-id={m.id}
                              onDoubleClick={(e) => {
                                if (window.getSelection()?.toString()) return;
                                e.preventDefault();
                                toggleReaction(m.id, "👍");
                              }}
                              className={cn(
                                "relative min-w-0 overflow-hidden px-3.5 py-2.5 shadow-sm transition-shadow group-hover/msg:shadow-md",
                                "rounded-[20px]",
                                isInvestor
                                  ? "bg-gradient-to-br from-brand-600 to-brand-700 text-on-brand"
                                  : "border border-line/80 bg-surface text-ink",
                                isInvestor && !groupedWithPrev && "rounded-tr-[6px]",
                                !isInvestor && !groupedWithPrev && "rounded-tl-[6px]",
                                isInvestor && groupedWithPrev && "rounded-tr-[15px]",
                                !isInvestor && groupedWithPrev && "rounded-tl-[15px]",
                                (isImg || m.text.startsWith("[file:")) && "p-1.5"
                              )}
                            >
                              {/* Reply Quote */}
                              {repliedMsg && (
                                <div
                                  className={cn(
                                    "mb-2 overflow-hidden rounded-xl border-s-[3px] px-2.5 py-2",
                                    isInvestor
                                      ? "border-on-brand/30 bg-brand-800/40"
                                      : "border-brand-500 bg-surface-muted"
                                  )}
                                >
                                  <p
                                    className={cn(
                                      "mb-1 text-[10px] font-bold",
                                      isInvestor
                                        ? "text-on-brand"
                                        : "text-brand-600 dark:text-brand-400"
                                    )}
                                  >
                                    {repliedMsg.senderRole === "manager"
                                      ? isAr
                                        ? "الدعم الفني"
                                        : "Technical Support"
                                      : investorName}
                                  </p>

                                  <p
                                    className={cn(
                                      "line-clamp-2 break-words text-xs",
                                      isInvestor
                                        ? "text-on-brand/80"
                                        : "text-ink-tertiary"
                                    )}
                                  >
                                    {extractImage(repliedMsg.text)
                                      ? isAr
                                        ? "📷 صورة"
                                        : "📷 Image"
                                      : extractFile(repliedMsg.text)
                                        ? isAr
                                          ? "📎 ملف"
                                          : "📎 File"
                                        : repliedMsg.text.slice(0, 100)}
                                  </p>
                                </div>
                              )}

                              {/* Editing */}
                              {editingId === m.id ? (
                                <div className="min-w-[220px] space-y-2">
                                  <textarea
                                    value={editText}
                                    onChange={(e) =>
                                      setEditText(e.target.value)
                                    }
                                    className="w-full rounded-xl border border-line-strong bg-surface p-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand-500/30"
                                    rows={2}
                                    autoFocus
                                  />

                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => saveEdit(m.id)}
                                      className="rounded-lg bg-surface px-3 py-1.5 text-xs font-bold text-brand-600 transition hover:bg-brand-500/10 dark:text-brand-400"
                                    >
                                      {isAr ? "حفظ" : "Save"}
                                    </button>

                                    <button
                                      onClick={cancelEdit}
                                      className="rounded-lg bg-surface-muted px-3 py-1.5 text-xs font-bold text-ink-secondary transition hover:bg-line-strong"
                                    >
                                      {isAr ? "إلغاء" : "Cancel"}
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                renderMessageContent(m.text)
                              )}

                              {/* Timestamp / Read status */}
                              {isLastInGroup && (
                                <div
                                  className={cn(
                                    "mt-1.5 flex items-center justify-end gap-1.5 text-[10px]",
                                    (isImg || m.text.startsWith("[file:")) &&
                                      "px-1 pb-0.5",
                                    isInvestor
                                      ? "text-on-brand/80"
                                      : "text-ink-muted"
                                  )}
                                >
                                  {countdown && (
                                    <span className="me-1 inline-flex items-center gap-1 rounded-md bg-ink/5 px-1 py-0.5">
                                      <Clock className="h-2.5 w-2.5" />
                                      {countdown}
                                    </span>
                                  )}

                                  {m.editedAt && (
                                    <span className="italic opacity-70">
                                      {isAr ? "(معدّلة)" : "(edited)"}
                                    </span>
                                  )}

                                  <span>{timeLabel(m.timestamp, locale)}</span>

                                  {isInvestor &&
                                    (m.readByManager ? (
                                      <CheckCheck className="h-3.5 w-3.5 text-on-brand" />
                                    ) : (
                                      <Check className="h-3.5 w-3.5" />
                                    ))}
                                </div>
                              )}
                            </div>

                            {/* Reactions */}
                            {hasReactions && (
                              <div
                                className={cn(
                                  "mt-1.5 flex flex-wrap gap-1",
                                  isInvestor
                                    ? "justify-end"
                                    : "justify-start"
                                )}
                              >
                                {Object.entries(reactions).map(
                                  ([emoji, users]) => {
                                    const count = Object.keys(users).length;

                                    if (count === 0) return null;

                                    const iReacted = !!users.investor;

                                    return (
                                      <button
                                        key={emoji}
                                        onClick={() =>
                                          toggleReaction(m.id, emoji)
                                        }
                                        className={cn(
                                          "flex items-center gap-1 rounded-full border px-2 py-1 text-xs shadow-sm transition hover:scale-[1.03]",
                                          iReacted
                                            ? "border-brand-500/40 bg-brand-500/10"
                                            : "border-line bg-surface"
                                        )}
                                      >
                                        <span>{emoji}</span>

                                        <span className="text-[10px] font-bold text-ink-secondary">
                                          {count}
                                        </span>
                                      </button>
                                    );
                                  }
                                )}
                              </div>
                            )}
                          </div>

                          {/* Investor Avatar */}
                          {isInvestor && isLastInGroup && (
                            <div className="mb-0.5 shrink-0">
                              {investorAvatar ? (
                                <img
                                  src={investorAvatar}
                                  alt=""
                                  className="h-8 w-8 rounded-xl border border-line object-cover"
                                />
                              ) : (
                                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-500/15 text-xs font-bold text-brand-600 dark:text-brand-400">
                                  {investorName[0]}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Scroll to bottom */}
          {(showScrollDown || newCount > 0) && (
            <button
              onClick={scrollToBottom}
              className="absolute bottom-4 left-1/2 z-20 -translate-x-1/2 rounded-full border border-on-brand/20 bg-brand-600 px-4 py-2 text-xs font-semibold text-on-brand shadow-lg shadow-brand-600/20 transition hover:bg-brand-700"
            >
              <span className="flex items-center gap-1.5">
                {newCount > 0
                  ? isAr
                    ? `${newCount} رسالة جديدة`
                    : `${newCount} new message${newCount > 1 ? "s" : ""}`
                  : isAr
                    ? "الرسائل الأخيرة"
                    : "Latest messages"}
                <ArrowDown className="h-3.5 w-3.5" />
              </span>
            </button>
          )}
        </div>

        {/* Message Context Menu */}
        <MessageContextMenu
          lookup={(id) => findMessageById(id) || null}
          onReply={(m) => setReplyTo(m)}
          onInfo={(m) => setInfoMsg(m)}
          onDelete={deleteMessage}
          onCopy={(m) => copyMsg(m)}
          onForward={() => alert("P3")}
          onPin={() => alert("P4")}
          onEdit={(m) => {
            setEditingId(m.id);
            setEditText(m.text);
          }}
          isOwn={(m) => m.senderRole === "investor"}
        />

        <MessageInfoSheet
          msg={infoMsg}
          onClose={() => setInfoMsg(null)}
        />

        {/* Reply Preview */}
        {replyTo && (
          <div className="flex shrink-0 items-center gap-2.5 border-t border-brand-500/30 bg-brand-500/10 px-3 py-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-500/15">
              <CornerUpLeft className="h-4 w-4 text-brand-600 dark:text-brand-400" />
            </div>

            <div className="min-w-0 flex-1 border-s-2 border-brand-500 ps-2">
              <p className="text-[11px] font-bold text-brand-700 dark:text-brand-300">
                {isAr ? "رد على" : "Replying to"}{" "}
                {replyTo.senderRole === "manager"
                  ? isAr
                    ? "الدعم الفني"
                    : "Technical Support"
                  : investorName}
              </p>

              <p className="mt-0.5 truncate text-xs text-brand-600 dark:text-brand-400">
                {extractImage(replyTo.text)
                  ? isAr
                    ? "📷 صورة"
                    : "📷 Image"
                  : extractFile(replyTo.text)
                    ? isAr
                      ? "📎 ملف"
                      : "📎 File"
                    : replyTo.text.slice(0, 80)}
              </p>
            </div>

            <button
              onClick={() => setReplyTo(null)}
              className="rounded-full p-1.5 text-brand-700 transition hover:bg-brand-500/20 dark:text-brand-400"
              aria-label={isAr ? "إلغاء الرد" : "Cancel reply"}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Image/File Preview */}
        {(imagePreview || filePreview || processing || imageError) && (
          <div className="shrink-0 border-t border-line/60 bg-surface-muted px-3 py-2.5">
            {processing && (
              <div className="flex items-center gap-2 text-xs text-ink-tertiary">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {isAr ? "جارٍ معالجة الملف..." : "Processing file..."}
              </div>
            )}

            {imageError && (
              <div className="flex items-center gap-2 text-xs text-danger">
                <AlertCircle className="h-3.5 w-3.5" />
                {imageError}

                <button
                  onClick={() => setImageError(null)}
                  className="ms-auto rounded p-1 hover:bg-danger/10"
                  aria-label={isAr ? "إغلاق الخطأ" : "Close error"}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {imagePreview && !processing && (
              <div className="flex items-center gap-3">
                <div className="relative">
                  <img
                    src={imagePreview}
                    alt=""
                    className="h-14 w-14 rounded-xl border border-line object-cover"
                  />

                  <button
                    onClick={() => setImagePreview(null)}
                    className="absolute -end-1.5 -top-1.5 rounded-full bg-danger p-1 text-on-danger shadow-md"
                    disabled={sending}
                    aria-label={isAr ? "حذف الصورة" : "Remove image"}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>

                <div>
                  <p className="text-xs font-medium text-ink-secondary">
                    {isAr ? "صورة جاهزة للإرسال" : "Image ready to send"}
                  </p>

                  <p className="mt-1 text-[10px] text-ink-tertiary">
                    {Math.round(imagePreview.length / 1024)}KB
                  </p>
                </div>
              </div>
            )}

            {filePreview && !processing && (
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-line bg-surface">
                    <FileText className="h-6 w-6 text-brand-600 dark:text-brand-400" />
                  </div>

                  <button
                    onClick={() => setFilePreview(null)}
                    className="absolute -end-1.5 -top-1.5 rounded-full bg-danger p-1 text-on-danger shadow-md"
                    disabled={sending}
                    aria-label={isAr ? "حذف الملف" : "Remove file"}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-medium text-ink-secondary">
                    {isAr ? "ملف جاهز للإرسال" : "File ready to send"}
                  </p>

                  <p className="mt-1 truncate text-[10px] text-ink-tertiary">
                    {filePreview.name}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Input Area */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="shrink-0 border-t border-line/60 bg-surface px-2.5 py-2.5 sm:px-3"
        >
          <div className="flex items-end gap-1.5 sm:gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,application/pdf,video/*"
              onChange={handleFileSelect}
              className="hidden"
            />

            {/* Attach */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={
                sending ||
                processing ||
                !!imagePreview ||
                !!filePreview
              }
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-tertiary transition hover:bg-surface-muted hover:text-brand-600 disabled:opacity-40"
              title={isAr ? "إرفاق ملف" : "Attach file"}
              aria-label={isAr ? "إرفاق ملف" : "Attach file"}
            >
              <Plus className="h-5 w-5" />
            </button>

            {/* Emoji */}
            <button
              type="button"
              onClick={() => setShowEmoji((v) => !v)}
              disabled={sending || processing}
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition disabled:opacity-40",
                showEmoji
                  ? "bg-brand-500/15 text-brand-600 dark:text-brand-400"
                  : "text-ink-tertiary hover:bg-surface-muted"
              )}
              title={isAr ? "الرموز التعبيرية" : "Emoji"}
              aria-label={isAr ? "الرموز التعبيرية" : "Emoji"}
            >
              <Smile className="h-5 w-5" />
            </button>

            {/* Disappearing messages */}
            <div className="relative">
              <button
                type="button"
                onClick={() =>
                  setShowDisappearingMenu(!showDisappearingMenu)
                }
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition",
                  disappearing > 0
                    ? "bg-warning/15 text-warning"
                    : "text-ink-tertiary hover:bg-surface-muted"
                )}
                title={isAr ? "الرسائل المختفية" : "Disappearing messages"}
                aria-label={
                  isAr ? "الرسائل المختفية" : "Disappearing messages"
                }
              >
                <Clock className="h-5 w-5" />
              </button>

              {showDisappearingMenu && (
                <div className="absolute bottom-full start-0 z-30 mb-2 w-44 overflow-hidden rounded-2xl border border-line bg-surface py-1 shadow-xl">
                  <p className="border-b border-line/60 px-3 py-2 text-[10px] font-semibold text-ink-muted">
                    {isAr
                      ? "مدة اختفاء الرسائل"
                      : "Message disappearing duration"}
                  </p>

                  {DISAPPEARING_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setDisappearing(opt.value);
                        setShowDisappearingMenu(false);
                      }}
                      className={cn(
                        "w-full px-3 py-2.5 text-start text-xs transition hover:bg-surface-muted",
                        disappearing === opt.value &&
                          "bg-brand-500/10 font-bold text-brand-600 dark:text-brand-400"
                      )}
                    >
                      {isAr ? opt.labelAr : opt.labelEn}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Text Input */}
            <div className="flex min-w-0 flex-1 items-end rounded-2xl border border-line bg-surface-muted transition focus-within:border-brand-500 focus-within:bg-surface focus-within:ring-2 focus-within:ring-brand-500/20">
              <textarea
                ref={inputRef}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  autoResize(e.currentTarget);
                  notifyTyping();
                }}
                onKeyDown={handleKeyDown}
                placeholder={
                  isAr
                    ? replyTo
                      ? "اكتب ردك..."
                      : "اكتب رسالتك..."
                    : replyTo
                      ? "Type your reply..."
                      : "Type your message..."
                }
                rows={1}
                disabled={sending || processing}
                className="max-h-32 min-h-[40px] flex-1 resize-none border-0 bg-transparent px-3 py-2.5 text-sm text-ink outline-none placeholder:text-ink-muted focus:ring-0"
              />
            </div>

            {/* Send */}
            <Button
              type="submit"
              disabled={
                (!text.trim() && !imagePreview && !filePreview) ||
                sending ||
                processing
              }
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-600 p-0 text-on-brand shadow-sm shadow-brand-600/20 transition hover:bg-brand-700 hover:shadow-md disabled:opacity-40"
              aria-label={isAr ? "إرسال الرسالة" : "Send message"}
            >
              {sending || processing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>

          {/* Expiry notice */}
          {disappearing > 0 && (
            <p className="mt-2 flex items-center gap-1.5 px-2 text-[10px] text-warning">
              <Clock className="h-3 w-3" />
              {isAr
                ? `الرسائل القادمة ستختفي بعد ${
                    DISAPPEARING_OPTIONS.find(
                      (o) => o.value === disappearing
                    )?.labelAr
                  }`
                : `Next messages will disappear after ${
                    DISAPPEARING_OPTIONS.find(
                      (o) => o.value === disappearing
                    )?.labelEn
                  }`}
            </p>
          )}
        </form>

        {/* Emoji Keyboard */}
        {showEmoji && (
          <EmojiKeyboard
            onPick={insertEmoji}
            onClose={() => setShowEmoji(false)}
            className="h-[260px] shrink-0 animate-slide-up md:h-[280px]"
          />
        )}
      </div>
    </div>
  );
}
