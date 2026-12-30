// app/(auth)/signup/page.tsx
import type { Metadata } from "next";
import { cache } from "react";
import { headers } from "next/headers";
import { SignupForm } from "../signup/SignupForm";

type SignupSearchParams = {
  accessToken?: string;
  user?: string;
  email?: string;
};

export const dynamic = "force-dynamic";

async function getBaseUrl() {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  }
  const h = await headers();
  const host = h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

// cache يمنع تكرار الطلب بين generateMetadata والصفحة
const getOwnerName = cache(async (accessToken?: string, user?: string) => {
  if (!accessToken && !user) return null;
  try {
    const baseUrl = await getBaseUrl();
    const url = new URL("/api/investors/access/info", baseUrl);
    if (accessToken) url.searchParams.set("accessToken", accessToken);
    if (user) url.searchParams.set("user", user);

    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;

    const data = (await res.json()) as { ownerName?: string | null };
    return data.ownerName?.trim() || null;
  } catch {
    return null;
  }
});

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<SignupSearchParams>;
}): Promise<Metadata> {
  const params = await searchParams;
  const ownerName =
    (await getOwnerName(params.accessToken, params.user)) ?? "صاحب المحفظة";

  const title = `دعوة من ${ownerName} | منصة الاستثمار`;
  const description = `انضم إلى محفظة ${ownerName} عبر منصة الاستثمار.`;

  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      type: "website",
      locale: "ar_SA",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<SignupSearchParams>;
}) {
  const params = await searchParams;
  const ownerName =
    (await getOwnerName(params.accessToken, params.user)) ?? "صاحب المحفظة";

  return <SignupForm ownerName={ownerName} />;
}