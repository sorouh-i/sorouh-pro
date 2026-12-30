"use client";

import "@/lib/sync-bus";

import { useEffect, useRef, useState } from "react";
import {
  UploadCloud,
  Image as ImageIcon,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
} from "lucide-react";

type ReceiptInfo = {
  status?: string;
  uploadedAt?: string;
  fileName?: string;
};

type Props = {
  requestId: string;
  existingReceipt?: ReceiptInfo | null;
};

const MAX_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function ReceiptUploader({
  requestId,
  existingReceipt,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [receipt, setReceipt] = useState<ReceiptInfo | null>(
    existingReceipt || null
  );

  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }

    const url = URL.createObjectURL(file);
    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    setReceipt(existingReceipt || null);
  }, [existingReceipt]);

  function chooseFile(nextFile?: File) {
    setError("");
    setSuccess("");

    if (!nextFile) return;

    if (!ALLOWED_TYPES.includes(nextFile.type)) {
      setError("����� �������� �� JPG �PNG �WEBP ���.");
      return;
    }

    if (nextFile.size <= 0 || nextFile.size > MAX_SIZE) {
      setError("��� ������ ��� ��� ������ 10 ��������.");
      return;
    }

    setFile(nextFile);
  }

  function clearFile() {
    setFile(null);
    setError("");
    setSuccess("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  async function submitReceipt() {
    if (!file || loading) return;

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(
        `/api/requests/${encodeURIComponent(requestId)}/receipt`,
        {
          method: "POST",
          body: formData,
          credentials: "same-origin",
          cache: "no-store",
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.ok) {
        throw new Error(
          data?.error || "���� ����� �������. ���� ��� ����."
        );
      }

      setReceipt(data.receipt || { status: "submitted" });
      setSuccess("�� ����� ������� ����͡ ��� ���� ������� ������ ������.");
      setFile(null);

      if (inputRef.current) {
        inputRef.current.value = "";
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "��� ��� ����� ����� �������."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-emerald-100 p-2 dark:bg-emerald-900/40">
          <UploadCloud className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
        </div>

        <div className="min-w-0 flex-1">
          <h4 className="font-bold text-slate-900 dark:text-white">
            ��� ����� �������
          </h4>
          <p className="mt-1 text-xs leading-6 text-slate-600 dark:text-slate-400">
            ��� ����� �������: ���� ���� ����� ������� ������ �� ��ǡ
            ������ ������ �� ������ ������� ������ ������� ������ �����.
          </p>
        </div>
      </div>

      {receipt?.status === "submitted" && !file && (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm dark:border-emerald-900/50 dark:bg-emerald-900/20">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <div className="min-w-0">
            <p className="font-semibold text-emerald-800 dark:text-emerald-300">
              ������� ���� ��������
            </p>
            {receipt.fileName && (
              <p className="mt-1 truncate text-xs text-emerald-700 dark:text-emerald-400">
                {receipt.fileName}
              </p>
            )}
          </div>
        </div>
      )}

      {preview && file && (
        <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
          <div className="relative bg-slate-100 dark:bg-slate-800">
            <img
              src={preview}
              alt="������ ����� �������"
              className="mx-auto max-h-64 max-w-full object-contain"
            />
            <button
              type="button"
              onClick={clearFile}
              disabled={loading}
              aria-label="����� ������ ��������"
              className="absolute right-2 top-2 rounded-full bg-slate-950/80 p-2 text-white hover:bg-red-600 disabled:opacity-50"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 p-3">
            <div className="flex min-w-0 items-center gap-2">
              <ImageIcon className="h-4 w-4 shrink-0 text-slate-500" />
              <span className="truncate text-xs text-slate-600 dark:text-slate-300">
                {file.name}
              </span>
            </div>
            <span className="shrink-0 text-xs text-slate-500">
              {(file.size / (1024 * 1024)).toFixed(2)} MB
            </span>
          </div>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => chooseFile(event.target.files?.[0])}
        disabled={loading}
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={loading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {file || receipt?.status === "submitted" ? (
            <RefreshCw className="h-4 w-4" />
          ) : (
            <UploadCloud className="h-4 w-4" />
          )}
          {file || receipt?.status === "submitted"
            ? "������ ���� ����"
            : "������ ���� �������"}
        </button>

        {file && (
          <button
            type="button"
            onClick={submitReceipt}
            disabled={loading}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UploadCloud className="h-4 w-4" />
            )}
            {loading ? "���� �������..." : "����� ������� ��������"}
          </button>
        )}
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        JPG �� PNG �� WEBP � ���� ������ 10 ��������
      </p>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-900/20 dark:text-emerald-300"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}
    </section>
  );
}
