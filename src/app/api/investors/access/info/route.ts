// app/api/investors/access/info/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const accessToken = searchParams.get("accessToken");
  const userId = searchParams.get("user");

  if (!accessToken && !userId) {
    return NextResponse.json({ ownerName: null }, { status: 400 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

  let query = supabase
    .from("investor_access_invites")
    .select("investor_id, investors(full_name, name)")
    .limit(1);

  if (accessToken) {
    query = query.eq("access_token", accessToken);
  } else {
    query = query.eq("user_id", userId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    console.error("access/info error", error);
    return NextResponse.json({ ownerName: null }, { status: 500 });
  }

  const investor = Array.isArray(data?.investors)
    ? data?.investors[0]
    : data?.investors;

  const ownerName = investor?.full_name ?? investor?.name ?? null;

  return NextResponse.json({ ownerName });
}