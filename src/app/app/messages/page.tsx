"use client";

import "@/lib/sync-bus";

import { useState, useEffect, useRef, useMemo } from "react";
import {
  Send, Loader2, Check, CheckCheck, ArrowDown, MessageCircle,
  Image as ImageIcon, X, AlertCircle, Smile, Clock,
  Plus, CornerUpLeft, FileText, Download, Search, ArrowRight, Users,
} from "lucide-react";
import { useLiveData } from "@/lib/use-live-data";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { EmojiKeyboard } from "@/components/ui/emoji-keyboard";
import { usePreferences } from "@/lib/preferences-context";
import { formatRelative } from "@/lib/demo-data";
import { MessageContextMenu } from "@/components/chat/message-context-menu";
import { MessageInfoSheet } from "@/components/chat/message-info-sheet";

type Msg = {
  id: string;
  text: string;
  senderRole: "investor" | "manager";
  senderName?: string;
  investorId: string;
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

const dict = {
  ar: {
    today: "اليوم",
    yesterday: "أمس",
    image: "صورة",
    file: "ملف",
    imageLower: "صورة",
    processing: "جارٍ معالجة الملف...",
    processingFile: "جارٍ معالجة الملف...",

    optOff: "إيقاف",
    opt1m: "١ دقيقة",
    opt1h: "١ ساعة",
    opt24h: "٢٤ ساعة",
    opt7d: "٧ أيام",

    typing: "يكتب الآن...",
    startConversation: "ابدأ المحادثة",
    conversations: "المحادثات",
    subtitle: "التواصل مع المستثمرين",
    searchPlaceholder: "ابحث عن مستثمر...",
    noResults: "لا توجد نتائج مطابقة",
    noInvestors: "لا يوجد مستثمرون",
    selectInvestor: "اختر مستثمراً",
    selectInvestorHint: "لعرض المحادثة والرد على الرسائل",
    backToConversations: "العودة للمحادثات",
    online: "متصل الآن",
    offline: "غير متصل",
    privateChat: "محادثة خاصة",
    noMessages: "لا توجد رسائل بعد",
    noMessagesHint: "أرسل رسالة لبدء المحادثة",
    you: "أنت",
    edited: "(معدّلة)",
    replyTo: "رد على",
    replyPlaceholder: "اكتب ردك...",
    messagePlaceholder: "اكتب رسالة...",
    attachFile: "إرفاق ملف",
    emojis: "الرموز التعبيرية",
    disappearing: "رسائل مختفية",
    disappearingDuration: "مدة اختفاء الرسالة",
    imageReady: "صورة جاهزة",
    latestMessages: "آخر الرسائل",
    newMessageOne: "{n} رسالة جديدة",
    newMessagesMany: "{n} رسالة جديدة",
    deleteConfirm: "هل تريد حذف هذه الرسالة نهائياً؟",
    deleteFail: "تعذر حذف الرسالة",
    imageTooBig: "حجم الصورة أكبر من 5MB",
    fileTooBig: "حجم الملف أكبر من 2MB",
    unsupportedType: "نوع الملف غير مدعوم",
    processFail: "تعذر معالجة الملف",
    sendFail: "فشل الإرسال",
    editFail: "تعذّر حفظ التعديل",
    save: "حفظ",
    cancel: "إلغاء",
    downloadHint: "اضغط لتنزيل الملف",
    willDisappearAfter: "ستختفي الرسالة بعد",
    connFail: "تعذر الاتصال بالخادم",
    imageReadFail: "تعذر قراءة الصورة",
    fileReadFail: "تعذر قراءة الملف",
    canvasFail: "تعذر إنشاء canvas",
    openImage: "فتح الصورة",
  },
  en: {
    today: "Today",
    yesterday: "Yesterday",
    image: "Image",
    file: "File",
    imageLower: "image",
    processing: "Processing file...",
    processingFile: "Processing file...",

    optOff: "Off",
    opt1m: "1 minute",
    opt1h: "1 hour",
    opt24h: "24 hours",
    opt7d: "7 days",

    typing: "typing...",
    startConversation: "Start the conversation",
    conversations: "Conversations",
    subtitle: "Chat with investors",
    searchPlaceholder: "Search investors...",
    noResults: "No matching results",
    noInvestors: "No investors",
    selectInvestor: "Select an investor",
    selectInvestorHint: "to view the conversation and reply to messages",
    backToConversations: "Back to conversations",
    online: "Online",
    offline: "Offline",
    privateChat: "Private chat",
    noMessages: "No messages yet",
    noMessagesHint: "Send a message to start the conversation",
    you: "You",
    edited: "(edited)",
    replyTo: "Reply to",
    replyPlaceholder: "Write your reply...",
    messagePlaceholder: "Type a message...",
    attachFile: "Attach file",
    emojis: "Emojis",
    disappearing: "Disappearing messages",
    disappearingDuration: "Message disappearing duration",
    imageReady: "Image ready",
    latestMessages: "Latest messages",
    newMessageOne: "{n} new message",
    newMessagesMany: "{n} new messages",
    deleteConfirm: "Delete this message permanently?",
    deleteFail: "Could not delete message",
    imageTooBig: "Image size exceeds 5MB",
    fileTooBig: "File size exceeds 2MB",
    unsupportedType: "Unsupported file type",
    processFail: "Could not process the file",
    sendFail: "Send failed",
    editFail: "Could not save edit",
    save: "Save",
    cancel: "Cancel",
    downloadHint: "Click to download",
    willDisappearAfter: "Message will disappear after",
    connFail: "Could not connect to server",
    imageReadFail: "Could not read image",
    fileReadFail: "Could not read file",
    canvasFail: "Could not create canvas",
    openImage: "Open image",
  },
} as const;

type Dict = (typeof dict)["ar"] | (typeof dict)["en"];

const DISAPPEARING_OPTIONS_DEF = [
  { value: 0, key: "optOff" as const },
  { value: 60, key: "opt1m" as const },
  { value: 3600, key: "opt1h" as const },
  { value: 86400, key: "opt24h" as const },
  { value: 604800, key: "opt7d" as const },
];

function extractImage(text: string): string | null {
  if (!text) return null;
  const m = text.match(/\[image:(data:image\/[a-zA-Z0-9.+-]+;base64,[A-Za-z0-9+/=\s]+?)\]/);
  return m ? m[1].replace(/\s+/g, "") : null;
}

function extractFile(text: string): { name: string; url: string; type: string } | null {
  if (!text) return null;
  const m = text.match(/\[file:([^:\]]+):(data:[^,\]]+;base64,[A-Za-z0-9+/=\s]+?)\]/);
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

function previewText(text: string, t: Dict): string {
  if (isImageMessage(text)) return t.imageLower;
  if (text.startsWith("[file:")) return t.file;
  return text.length > 40 ? text.slice(0, 40) + "…" : text;
}

async function compressImage(file: File, t: Dict): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();

      img.onload = () => {
        try {
          let { width, height } = img;

          if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
            const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");
          if (!ctx) return reject(new Error(t.canvasFail));

          ctx.drawImage(img, 0, 0, width, height);

          let quality = 0.75;
          let dataUrl = canvas.toDataURL("image/jpeg", quality);

          while (dataUrl.length > MAX_OUTPUT_BYTES * 1.37 && quality > 0.3) {
            quality -= 0.1;
            dataUrl = canvas.toDataURL("image/jpeg", quality);
          }

          resolve(dataUrl);
        } catch (err) {
          reject(err);
        }
      };

      img.onerror = () => reject(new Error(t.imageReadFail));
      img.src = e.target?.result as string;
    };

    reader.onerror = () => reject(new Error(t.fileReadFail));
    reader.readAsDataURL(file);
  });
}

function readFileAsBase64(file: File, t: Dict): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = () => reject(new Error(t.fileReadFail));
    reader.readAsDataURL(file);
  });
}

function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function dayLabel(key: string, t: Dict, locale: string): string {
  const now = new Date();
  const todayKey = localDateKey(now);

  const y = new Date(now);
  y.setDate(y.getDate() - 1);

  const yesterdayKey = localDateKey(y);

  if (key === todayKey) return t.today;
  if (key === yesterdayKey) return t.yesterday;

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

function groupByDay(messages: Msg[], t: Dict, locale: string) {
  const map = new Map<string, Msg[]>();

  for (const m of messages) {
    const key = localDateKey(new Date(m.timestamp));

    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(m);
  }

  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, msgs]) => ({
      key,
      label: dayLabel(key, t, locale),
      messages: msgs,
    }));
}

function isSameSenderGroup(a: Msg, b: Msg): boolean {
  if (a.senderRole !== b.senderRole) return false;

  return Math.abs(
    new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  ) < 2 * 60 * 1000;
}

function formatCountdown(expiresAt: string, isAr: boolean): string | null {
  const diff = new Date(expiresAt).getTime() - Date.now();

  if (diff <= 0) return null;

  const sec = Math.floor(diff / 1000);
  const u = isAr ? { s: "ث", m: "د", h: "س", d: "ي" } : { s: "s", m: "m", h: "h", d: "d" };
  if (sec < 60) return `${sec}${u.s}`;

  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}${u.m}`;

  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours}${u.h}`;

  return `${Math.floor(hours / 24)}${u.d}`;
}

export default function ManagerChatPage() {
  const { data: chatData, loading, reload } = useLiveData<any>("/api/chat", 1000);
  const { chatBackground, language } = usePreferences();
  const isAr = language === "ar";
  const t = dict[language];
  const dir = isAr ? "rtl" : "ltr";
  const dateLocale = isAr ? "ar-SA" : "en-US";

  const [selectedInvestor, setSelectedInvestor] = useState<string | null>(null);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [query, setQuery] = useState("");

  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const [newCount, setNewCount] = useState(0);

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [filePreview, setFilePreview] = useState<{ name: string; url: string } | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const [showEmoji, setShowEmoji] = useState(false);
  const [replyTo, setReplyTo] = useState<Msg | null>(null);
  const [infoMsg, setInfoMsg] = useState<Msg | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  const copyMsg = (m: Msg) => {
    const txt = m.text
      .replace(/\[image:[^\]]+\]/g, "[image]")
      .replace(/\[file:[^\]]+\]/g, "[file]");

    navigator.clipboard.writeText(txt);
  };

  async function deleteMessage(message: Msg) {
    if (!window.confirm(t.deleteConfirm)) return;
    try {
      const response = await fetch("/api/chat", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId: message.id }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || t.deleteFail);
      await reload();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : t.deleteFail);
    }
  }

  const [disappearing, setDisappearing] = useState(0);
  const [showDisappearingMenu, setShowDisappearingMenu] = useState(false);

  const [localManagerAvatar, setLocalManagerAvatar] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastMessageCountRef = useRef(0);
  const [, forceTick] = useState(0);

  const chatBgStyle: React.CSSProperties | undefined = chatBackground
    ? {
        backgroundImage: `url(${chatBackground})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }
    : undefined;

  const investors = chatData?.investors || [];
  const allMessages: Msg[] = chatData?.messages || [];
  const presence = chatData?.presence || {};
  const managerAvatar = chatData?.manager?.avatar || localManagerAvatar;

  const messagesByInvestor = useMemo(() => {
    const map: Record<string, Msg[]> = {};

    allMessages.forEach((m) => {
      if (!map[m.investorId]) map[m.investorId] = [];
      map[m.investorId].push(m);
    });

    return map;
  }, [allMessages]);

  const unreadCounts = useMemo(() => {
    const counts: Record<string, number> = {};

    investors.forEach((inv: any) => {
      const msgs = messagesByInvestor[inv.id] || [];

      counts[inv.id] = msgs.filter(
        (m) => m.senderRole === "investor" && !m.readByManager
      ).length;
    });

    return counts;
  }, [investors, messagesByInvestor]);

  const sortedInvestors = useMemo(() => {
    return [...investors]
      .sort((a: any, b: any) => {
        const aMsgs = messagesByInvestor[a.id] || [];
        const bMsgs = messagesByInvestor[b.id] || [];

        const aLast = aMsgs.length
          ? new Date(aMsgs[aMsgs.length - 1].timestamp).getTime()
          : 0;

        const bLast = bMsgs.length
          ? new Date(bMsgs[bMsgs.length - 1].timestamp).getTime()
          : 0;

        return bLast - aLast;
      })
      .filter(
        (inv: any) =>
          !query.trim() ||
          inv.name.toLowerCase().includes(query.toLowerCase()) ||
          inv.email.toLowerCase().includes(query.toLowerCase())
      );
  }, [investors, messagesByInvestor, query]);

  const activeInvestor = investors.find((i: any) => i.id === selectedInvestor);
  const activeMessages = selectedInvestor
    ? messagesByInvestor[selectedInvestor] || []
    : [];

  const grouped = useMemo(
    () => groupByDay(activeMessages, t, dateLocale),
    [activeMessages, t, dateLocale]
  );

  const activePresence = activeInvestor
    ? presence[(activeInvestor.email || "").toLowerCase()]
    : null;

  const activeOnline = activePresence?.online || false;
  const activeTyping = activePresence?.typing || false;

  useEffect(() => {
    if (typeof window !== "undefined") {
      setLocalManagerAvatar(localStorage.getItem("demo_avatar"));
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => forceTick((x) => x + 1), 1000);
    return () => clearInterval(timer);
  }, []);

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

    const timer = setInterval(beat, 30000);
    return () => clearInterval(timer);
  }, [loading]);

  useEffect(() => {
    if (selectedInvestor && activeMessages.length > 0) {
      const hasUnread = activeMessages.some(
        (m) => m.senderRole === "investor" && !m.readByManager
      );

      if (hasUnread) {
        fetch("/api/chat", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ investorId: selectedInvestor }),
        })
          .then(() => reload())
          .catch(() => {});
      }
    }
  }, [selectedInvestor, activeMessages, reload]);

  useEffect(() => {
    if (activeMessages.length === 0) return;

    if (lastMessageCountRef.current === 0) {
      requestAnimationFrame(() => {
        const c = messagesContainerRef.current;
        if (c) c.scrollTop = c.scrollHeight;
      });
    } else if (activeMessages.length > lastMessageCountRef.current) {
      const c = messagesContainerRef.current;

      const nearBottom = c
        ? c.scrollHeight - c.scrollTop - c.clientHeight < 150
        : true;

      if (nearBottom) {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      } else {
        setNewCount(activeMessages.length - lastMessageCountRef.current);
      }
    }

    lastMessageCountRef.current = activeMessages.length;
  }, [activeMessages.length]);

  useEffect(() => {
    setShowEmoji(false);
  }, [selectedInvestor]);

  useEffect(() => {
    if (imagePreview) setShowEmoji(false);
  }, [imagePreview]);

  function handleScroll() {
    const c = messagesContainerRef.current;
    if (!c) return;

    const distance = c.scrollHeight - c.scrollTop - c.clientHeight;

    setShowScrollDown(distance > 200);

    if (distance < 50 && newCount > 0) setNewCount(0);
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

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    e.target.value = "";
    if (!file) return;

    setImageError(null);
    setProcessing(true);

    try {
      if (file.type.startsWith("image/")) {
        if (file.size > MAX_FILE_BYTES) {
          throw new Error(t.imageTooBig);
        }

        const compressed = await compressImage(file, t);

        setImagePreview(compressed);
        setFilePreview(null);
      } else if (
        file.type === "application/pdf" ||
        file.type.startsWith("video/")
      ) {
        if (file.size > 2 * 1024 * 1024) {
          throw new Error(t.fileTooBig);
        }

        const dataUrl = await readFileAsBase64(file, t);

        setFilePreview({ name: file.name, url: dataUrl });
        setImagePreview(null);
      } else {
        throw new Error(t.unsupportedType);
      }
    } catch (err: any) {
      setImageError(err?.message || t.processFail);
    } finally {
      setProcessing(false);
    }
  }

  function insertEmoji(emoji: string) {
    setText((prev) => prev + emoji);
    inputRef.current?.focus();
  }

  async function sendMessage(e?: React.FormEvent) {
    e?.preventDefault();

    if (
      (!text.trim() && !imagePreview && !filePreview) ||
      sending ||
      processing ||
      !selectedInvestor
    ) {
      return;
    }

    setSending(true);

    try {
      const body: any = {
        investorId: selectedInvestor,
        expiresIn: disappearing,
      };

      if (imagePreview) body.text = `[image:${imagePreview}]`;
      else if (filePreview) body.text = `[file:${filePreview.name}:${filePreview.url}]`;
      else body.text = text.trim();

      if (replyTo) body.replyToId = replyTo.id;

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        let msg = `${t.sendFail} (${res.status})`;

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

      if (inputRef.current) inputRef.current.style.height = "auto";

      await reload();

      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 50);
    } catch (err: any) {
      alert(err?.message || t.sendFail);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  async function toggleReaction(msgId: string, emoji: string) {
    try {
      const res = await fetch("/api/chat", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "react",
          messageId: msgId,
          emoji,
        }),
      });

      if (res.ok) await reload();
    } catch {}
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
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
          onClick={() =>
            window.open("", "_blank")?.document.write(
              `<!doctype html><html><body style="margin:0;background:#0f172a;display:flex;align-items:center;justify-content:center;min-height:100vh"><img src="${img}" style="max-width:100%;max-height:100vh" /></body></html>`
            )
          }
          className="block"
        >
          <img
            src={img}
            alt={t.image}
            className="max-w-[280px] max-h-[340px] rounded-[16px] object-cover"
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
          className="flex items-center gap-3 p-2.5 bg-white/10 rounded-xl hover:bg-white/20 transition"
        >
          <div className="p-2.5 bg-white/15 rounded-xl">
            {file.type.startsWith("video/") ? (
              <ImageIcon className="h-5 w-5 text-white" />
            ) : (
              <FileText className="h-5 w-5 text-white" />
            )}
          </div>

          <div className="flex-1 min-w-0 text-left" dir="ltr">
            <p className="text-xs font-bold text-white truncate">{file.name}</p>
            <p className="text-[10px] text-white/65">{t.downloadHint}</p>
          </div>

          <Download className="h-4 w-4 text-white/80" />
        </a>
      );
    }

    return (
      <p className="whitespace-pre-wrap break-words leading-[1.75] text-[14px]">
        {msgText}
      </p>
    );
  }

  async function saveEdit(id: string) {
    const text = editText.trim();
    if (!text) return;

    const res = await fetch("/api/chat", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "edit", messageId: id, text }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      alert(err.error || t.editFail);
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
    return allMessages.find((m) => m.id === id);
  }

  function selectInvestor(id: string) {
    setSelectedInvestor(id);
    setMobileChatOpen(true);
    setReplyTo(null);
    setImagePreview(null);
    setFilePreview(null);
    lastMessageCountRef.current = 0;
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center" dir={dir}>
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div
      dir={dir}
      lang={language}
      className="flex h-[calc(100vh-6rem)] md:h-[calc(100vh-8rem)] overflow-hidden rounded-[24px] border border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-slate-950 shadow-[0_12px_45px_-18px_rgba(15,23,42,0.2)]"
    >

      {/* قائمة المستثمرين */}
      <aside
        className={cn(
          "w-full md:w-[320px] lg:w-[350px] flex-col border-slate-200/80 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900 shrink-0",
          isAr ? "border-l" : "border-r",
          mobileChatOpen ? "hidden md:flex" : "flex"
        )}
      >
        <div className="p-4 border-b border-slate-200/70 dark:border-slate-700 bg-white dark:bg-slate-950 space-y-3 shrink-0">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-900/30">
              <Users className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="font-bold text-slate-900 dark:text-white text-[15px] truncate">
                {t.conversations}
              </h2>
              <p className="text-[10px] text-slate-500">{t.subtitle}</p>
            </div>

            <span className="text-xs font-semibold text-slate-500 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 shrink-0">
              {investors.length}
            </span>
          </div>

          <div className="relative">
            <Search className={cn("absolute top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400", isAr ? "right-3" : "left-3")} />

            <input
              type="text"
              placeholder={t.searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={cn(
                "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 dark:text-white transition",
                isAr ? "pr-10 pl-3" : "pl-10 pr-3"
              )}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-1.5">
          {sortedInvestors.length === 0 ? (
            <div className="p-8 text-center">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3">
                <Users className="h-6 w-6 text-slate-300" />
              </div>

              <p className="text-sm font-medium text-slate-500">
                {query ? t.noResults : t.noInvestors}
              </p>
            </div>
          ) : (
            sortedInvestors.map((inv: any) => {
              const msgs = messagesByInvestor[inv.id] || [];
              const lastMsg = msgs.length ? msgs[msgs.length - 1] : null;
              const unread = unreadCounts[inv.id] || 0;

              const invPresence = presence[(inv.email || "").toLowerCase()];
              const isOnline = invPresence?.online;
              const isTyping = invPresence?.typing;

              const preview = lastMsg
                ? isTyping
                  ? t.typing
                  : previewText(lastMsg.text, t)
                : t.startConversation;

              return (
                <button
                  key={inv.id}
                  onClick={() => selectInvestor(inv.id)}
                  className={cn(
                    "w-full p-3 rounded-2xl mb-1 transition-all duration-200 hover:bg-white dark:hover:bg-slate-800",
                    isAr ? "text-right" : "text-left",
                    selectedInvestor === inv.id &&
                      cn(
                        "bg-white dark:bg-slate-800 shadow-sm ring-1 ring-slate-200/80 dark:ring-slate-700",
                        isAr ? "border-r-[3px] border-r-emerald-500" : "border-l-[3px] border-l-emerald-500"
                      )
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative shrink-0">
                        {inv.avatar ? (
                          <img
                            src={inv.avatar}
                            alt=""
                            className="h-11 w-11 rounded-full object-cover ring-2 ring-white dark:ring-slate-800"
                          />
                        ) : (
                          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-900/60 dark:to-teal-900/40 text-emerald-700 dark:text-emerald-300 font-bold text-sm ring-2 ring-white dark:ring-slate-800">
                            {inv.name[0]}
                          </div>
                        )}

                        <span
                          className={cn(
                            "absolute bottom-0 h-3 w-3 rounded-full border-2 border-white dark:border-slate-900",
                            isAr ? "right-0" : "left-0",
                            isOnline ? "bg-emerald-500" : "bg-slate-400"
                          )}
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-900 dark:text-white text-[14px] truncate">
                          {inv.name}
                        </p>

                        <p
                          className={cn(
                            "text-[12px] truncate mt-1",
                            isTyping
                              ? "text-emerald-600 dark:text-emerald-400 italic font-medium"
                              : unread > 0
                                ? "font-semibold text-slate-800 dark:text-slate-100"
                                : "text-slate-500 dark:text-slate-400"
                          )}
                        >
                          {preview}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <p className="text-[10px] text-slate-400">
                        {lastMsg ? formatRelative(lastMsg.timestamp) : ""}
                      </p>

                      {unread > 0 && (
                        <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white px-1.5 shadow-sm">
                          {unread > 99 ? "99+" : unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* مساحة المحادثة */}
      <main
        className={cn(
          "flex-1 flex-col min-h-0 overflow-hidden bg-white dark:bg-slate-950 min-w-0",
          !mobileChatOpen ? "hidden md:flex" : "flex"
        )}
      >
        {!selectedInvestor ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-6">
            <div className="h-20 w-20 rounded-[28px] bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center mb-4">
              <MessageCircle className="h-9 w-9 text-emerald-300 dark:text-emerald-700" />
            </div>

            <p className="text-base font-bold text-slate-500 dark:text-slate-400">
              {t.selectInvestor}
            </p>

            <p className="text-sm mt-1 text-slate-400">{t.selectInvestorHint}</p>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0 relative">

            {/* رأس المحادثة */}
            <header className="px-3 sm:px-5 py-3 border-b border-slate-200/70 dark:border-slate-800 flex items-center gap-3 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl sticky top-0 z-10 shrink-0">
              <button
                onClick={() => setMobileChatOpen(false)}
                className="md:hidden rounded-xl p-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300"
                aria-label={t.backToConversations}
              >
                <ArrowRight className={cn("h-4 w-4", !isAr && "rotate-180")} />
              </button>

              <div className="relative shrink-0">
                {activeInvestor?.avatar ? (
                  <img
                    src={activeInvestor.avatar}
                    alt=""
                    className="h-11 w-11 rounded-full object-cover ring-2 ring-slate-100 dark:ring-slate-800"
                  />
                ) : (
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-emerald-100 to-teal-100 dark:from-emerald-900/60 dark:to-teal-900/40 text-emerald-700 dark:text-emerald-300 font-bold text-sm">
                    {activeInvestor?.name[0]}
                  </div>
                )}

                <span
                  className={cn(
                    "absolute bottom-0 h-3 w-3 rounded-full border-2 border-white dark:border-slate-950",
                    isAr ? "right-0" : "left-0",
                    activeOnline ? "bg-emerald-500" : "bg-slate-400"
                  )}
                />
              </div>

              <div className="min-w-0 flex-1">
                <p className="font-bold text-slate-900 dark:text-white text-[15px] truncate">
                  {activeInvestor?.name}
                </p>

                <p
                  className={cn(
                    "text-[11px] mt-0.5",
                    activeTyping
                      ? "text-emerald-600 dark:text-emerald-400"
                      : activeOnline
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-slate-500"
                  )}
                >
                  {activeTyping ? t.typing : activeOnline ? t.online : t.offline}
                </p>
              </div>

              <div className="hidden sm:flex items-center gap-1.5 text-[10px] text-slate-400 rounded-full bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {t.privateChat}
              </div>
            </header>

            {/* الرسائل */}
            <div
              ref={messagesContainerRef}
              onScroll={handleScroll}
              className="flex-1 min-h-0 overflow-y-auto px-3 py-4 md:px-5 md:py-5 space-y-3 bg-surface"
              style={chatBgStyle}
            >
              {activeMessages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="h-16 w-16 rounded-[24px] bg-white/80 dark:bg-slate-800/80 shadow-sm flex items-center justify-center mb-3">
                    <MessageCircle className="h-7 w-7 text-emerald-300" />
                  </div>

                  <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                    {t.noMessages}
                  </p>

                  <p className="text-xs text-slate-400 mt-1">{t.noMessagesHint}</p>
                </div>
              ) : (
                grouped.map((group) => (
                  <div key={group.key}>
                    <div className="sticky top-0 z-10 my-3 flex justify-center">
                      <span className="rounded-full bg-white/85 dark:bg-slate-700/85 px-3 py-1 text-[10px] font-medium text-slate-600 dark:text-slate-300 shadow-sm backdrop-blur">
                        {group.label}
                      </span>
                    </div>

                    {group.messages.map((m, i) => {
                      const isManager = m.senderRole === "manager";
                      const prev = i > 0 ? group.messages[i - 1] : null;
                      const next = i < group.messages.length - 1 ? group.messages[i + 1] : null;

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
                      const hasReactions = Object.keys(reactions).length > 0;

                      return (
                        <div
                          key={m.id}
                          className={cn(
                            "group/msg flex items-end gap-2",
                            isManager ? "justify-end" : "justify-start",
                            groupedWithPrev ? "mt-0.5" : "mt-2.5"
                          )}
                        >
                          {!isManager && isLastInGroup && (
                            <div className="shrink-0 mb-1">
                              {activeInvestor?.avatar ? (
                                <img
                                  src={activeInvestor.avatar}
                                  alt=""
                                  className="h-8 w-8 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                                />
                              ) : (
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
                                  {activeInvestor?.name[0]}
                                </div>
                              )}
                            </div>
                          )}

                          <div className="flex flex-col max-w-[88%] sm:max-w-[80%] md:max-w-[72%] overflow-visible">
                            <div
                              data-msg-id={m.id}
                              onDoubleClick={(e) => {
                                if (window.getSelection()?.toString()) return;
                                e.preventDefault();
                                toggleReaction(m.id, "👍");
                              }}
                              className={cn(
                                "px-3.5 py-2.5 text-[14px] relative transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.06)]",
                                "rounded-[20px]",
                                isManager
                                  ? "bg-brand-600 text-white"
                                  : "bg-surface-panel text-ink border border-line",
                                isManager && !groupedWithPrev && (isAr ? "rounded-tr-[7px]" : "rounded-tl-[7px]"),
                                !isManager && !groupedWithPrev && (isAr ? "rounded-tl-[7px]" : "rounded-tr-[7px]"),
                                (isImg || m.text.startsWith("[file:")) && "p-1"
                              )}
                            >
                              {repliedMsg && (
                                <div
                                  className={cn(
                                    "mb-2 rounded-xl px-2.5 py-2 text-xs",
                                    isAr ? "border-r-[3px]" : "border-l-[3px]",
                                    isManager
                                      ? "bg-emerald-700/50 border-emerald-300"
                                      : "bg-slate-100 dark:bg-slate-700 border-slate-400"
                                  )}
                                >
                                  <p
                                    className={cn(
                                      "font-bold text-[10px] mb-0.5",
                                      isManager
                                        ? "text-emerald-100"
                                        : "text-slate-600 dark:text-slate-300"
                                    )}
                                  >
                                    {repliedMsg.senderRole === "manager"
                                      ? t.you
                                      : activeInvestor?.name}
                                  </p>

                                  <p
                                    className={cn(
                                      "truncate",
                                      isManager
                                        ? "text-emerald-100/80"
                                        : "text-slate-500"
                                    )}
                                  >
                                    {extractImage(repliedMsg.text)
                                      ? t.image
                                      : repliedMsg.text.slice(0, 60)}
                                  </p>
                                </div>
                              )}

                              {editingId === m.id ? (
                                <div className="space-y-2 min-w-[220px]">
                                  <textarea
                                    value={editText}
                                    onChange={(e) => setEditText(e.target.value)}
                                    className="w-full rounded-xl border border-slate-300 p-2 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-300"
                                    rows={2}
                                    autoFocus
                                  />

                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => saveEdit(m.id)}
                                      className="rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
                                    >
                                      {t.save}
                                    </button>

                                    <button
                                      onClick={cancelEdit}
                                      className="rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-300"
                                    >
                                      {t.cancel}
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                renderMessageContent(m.text)
                              )}

                              {isLastInGroup && (
                                <div
                                  className={cn(
                                    "mt-1.5 flex items-center justify-end gap-1 text-[10px]",
                                    (isImg || m.text.startsWith("[file:")) &&
                                      "px-1 pb-0.5",
                                    isManager
                                      ? "text-emerald-100/90"
                                      : "text-slate-400"
                                  )}
                                >
                                  {countdown && (
                                    <span className={cn("inline-flex items-center gap-0.5", isAr ? "ml-1" : "mr-1")}>
                                      <Clock className="h-2.5 w-2.5" />
                                      {countdown}
                                    </span>
                                  )}

                                  {m.editedAt && (
                                    <span className="italic opacity-70">
                                      {t.edited}
                                    </span>
                                  )}

                                  {timeLabel(m.timestamp, dateLocale)}

                                  {isManager &&
                                    (m.readByInvestor ? (
                                      <CheckCheck className="h-3 w-3" />
                                    ) : (
                                      <Check className="h-3 w-3" />
                                    ))}
                                </div>
                              )}
                            </div>

                            {/* التفاعلات */}
                            {hasReactions && (
                              <div
                                className={cn(
                                  "flex flex-wrap gap-1 mt-1",
                                  isManager ? "justify-end" : "justify-start"
                                )}
                              >
                                {Object.entries(reactions).map(([emoji, users]) => {
                                  const count = Object.keys(users).length;
                                  if (count === 0) return null;

                                  const iReacted = !!users.manager;

                                  return (
                                    <button
                                      key={emoji}
                                      onClick={() => toggleReaction(m.id, emoji)}
                                      className={cn(
                                        "flex items-center gap-1 rounded-full px-2 py-1 text-xs border shadow-sm transition hover:scale-105",
                                        iReacted
                                          ? "bg-emerald-50 border-emerald-300 dark:bg-emerald-900/30 dark:border-emerald-700"
                                          : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                                      )}
                                    >
                                      <span>{emoji}</span>
                                      <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">
                                        {count}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          {isManager && isLastInGroup && (
                            <div className="shrink-0 mb-1">
                              {managerAvatar ? (
                                <img
                                  src={managerAvatar}
                                  alt=""
                                  className="h-8 w-8 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                                />
                              ) : (
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
                                  M
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* زر الانتقال إلى آخر الرسائل */}
            {(showScrollDown || newCount > 0) && (
              <button
                onClick={scrollToBottom}
                className="absolute bottom-24 left-1/2 z-20 -translate-x-1/2 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-4 py-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 shadow-lg hover:bg-emerald-50 dark:hover:bg-slate-700 transition"
              >
                {newCount > 0
                  ? t.newMessageOne.replace("{n}", String(newCount))
                  : t.latestMessages}
                <ArrowDown className={cn("h-3 w-3 inline", isAr ? "mr-1" : "ml-1")} />
              </button>
            )}

            {/* قائمة خيارات الرسالة */}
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
              isOwn={(m) => m.senderRole === "manager"}
              canDelete={() => true}
            />

            <MessageInfoSheet
              msg={infoMsg}
              onClose={() => setInfoMsg(null)}
            />

            {/* معاينة الرد */}
            {replyTo && (
              <div className="border-t border-slate-200 dark:border-slate-700 bg-emerald-50/80 dark:bg-emerald-900/20 px-3 py-2.5 shrink-0 flex items-center gap-2">
                <CornerUpLeft className={cn("h-4 w-4 text-emerald-600 shrink-0", !isAr && "rotate-180")} />

                <div className={cn("flex-1 min-w-0", isAr ? "border-r-2 pr-2" : "border-l-2 pl-2", "border-emerald-300")}>
                  <p className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                    {t.replyTo}{" "}
                    {replyTo.senderRole === "manager"
                      ? t.you
                      : activeInvestor?.name}
                  </p>

                  <p className="text-xs text-emerald-700 dark:text-emerald-400 truncate mt-0.5">
                    {extractImage(replyTo.text)
                      ? t.image
                      : replyTo.text.slice(0, 60)}
                  </p>
                </div>

                <button
                  onClick={() => setReplyTo(null)}
                  className="rounded-full p-1.5 text-emerald-700 hover:bg-emerald-100 dark:hover:bg-emerald-900/40"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* معاينة الصور والملفات */}
            {(imagePreview || filePreview || processing || imageError) && (
              <div className="border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 py-2.5 shrink-0">
                {processing && (
                  <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    {t.processingFile}
                  </div>
                )}

                {imageError && (
                  <div className="flex items-center gap-2 text-xs text-red-600">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {imageError}

                    <button
                      onClick={() => setImageError(null)}
                      className={cn("p-1", isAr ? "mr-auto" : "ml-auto")}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}

                {imagePreview && !processing && (
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <img
                        src={imagePreview}
                        alt=""
                        className="h-14 w-14 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                      />

                      <button
                        onClick={() => setImagePreview(null)}
                        className="absolute -top-1.5 -right-1.5 rounded-full bg-red-500 text-white p-1 shadow"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>

                    <p className="text-xs text-slate-500">
                      {t.imageReady} ({Math.round(imagePreview.length / 1024)}KB)
                    </p>
                  </div>
                )}

                {filePreview && !processing && (
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="h-14 w-14 rounded-xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center border border-slate-200 dark:border-slate-700">
                        <FileText className="h-6 w-6 text-blue-600" />
                      </div>

                      <button
                        onClick={() => setFilePreview(null)}
                        className="absolute -top-1.5 -right-1.5 rounded-full bg-red-500 text-white p-1 shadow"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>

                    <p className="text-xs text-slate-500 truncate">
                      {filePreview.name}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* حقل إرسال الرسالة */}
            <form
              onSubmit={sendMessage}
              className="p-3 md:px-4 md:py-3 border-t border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-950 shrink-0"
            >
              <div className="flex items-end gap-1.5 sm:gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,application/pdf,video/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={sending || processing || !!imagePreview || !!filePreview}
                  className="h-10 w-10 shrink-0 rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 flex items-center justify-center transition"
                  title={t.attachFile}
                >
                  <Plus className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowEmoji((v) => !v)}
                  disabled={sending || processing}
                  className={cn(
                    "h-10 w-10 shrink-0 rounded-full flex items-center justify-center transition",
                    showEmoji
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400"
                      : "text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  )}
                  title={t.emojis}
                >
                  <Smile className="h-5 w-5" />
                </button>

                {/* الرسائل المؤقتة */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowDisappearingMenu(!showDisappearingMenu)}
                    className={cn(
                      "h-10 w-10 shrink-0 rounded-full flex items-center justify-center transition",
                      disappearing > 0
                        ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                        : "text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    )}
                    title={t.disappearing}
                  >
                    <Clock className="h-5 w-5" />
                  </button>

                  {showDisappearingMenu && (
                    <div
                      className={cn(
                        "absolute bottom-full mb-2 z-30 w-44 rounded-2xl bg-white dark:bg-slate-800 shadow-xl border border-slate-200 dark:border-slate-700 py-1.5 overflow-hidden",
                        isAr ? "left-0" : "right-0"
                      )}
                    >
                      <p className="px-3 py-2 text-[10px] font-bold text-slate-400">
                        {t.disappearingDuration}
                      </p>

                      {DISAPPEARING_OPTIONS_DEF.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setDisappearing(opt.value);
                            setShowDisappearingMenu(false);
                          }}
                          className={cn(
                            "w-full px-3 py-2.5 text-xs hover:bg-slate-50 dark:hover:bg-slate-700 transition",
                            isAr ? "text-right" : "text-left",
                            disappearing === opt.value &&
                              "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 font-bold"
                          )}
                        >
                          {t[opt.key]}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <textarea
                  ref={inputRef}
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    autoResize(e.currentTarget);
                    notifyTyping();
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={replyTo ? t.replyPlaceholder : t.messagePlaceholder}
                  rows={1}
                  disabled={sending || processing}
                  className="flex-1 resize-none rounded-[24px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/10 dark:text-white max-h-28 transition placeholder:text-slate-400"
                  style={{ minHeight: "40px" }}
                />

                <Button
                  type="submit"
                  disabled={
                    (!text.trim() && !imagePreview && !filePreview) ||
                    sending ||
                    processing
                  }
                  className="h-10 w-10 shrink-0 rounded-full bg-brand-600 p-0 text-white hover:bg-brand-700 shadow-sm transition disabled:opacity-40"
                >
                  {sending || processing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className={cn("h-4 w-4", !isAr && "rotate-180")} />
                  )}
                </Button>
              </div>

              {disappearing > 0 && (
                <p className="mt-2 text-[10px] text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {t.willDisappearAfter}{" "}
                  {t[DISAPPEARING_OPTIONS_DEF.find((o) => o.value === disappearing)?.key || "optOff"]}
                </p>
              )}
            </form>

            {/* لوحة الرموز */}
            {showEmoji && (
              <EmojiKeyboard
                onPick={insertEmoji}
                onClose={() => setShowEmoji(false)}
                className="h-[260px] md:h-[280px] shrink-0 animate-slide-up"
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}
