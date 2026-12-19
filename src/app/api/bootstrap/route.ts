import { NextResponse } from "next/server";
import { getDashboardBootstrap } from "@/lib/db-mappers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getDashboardBootstrap();
    return NextResponse.json(data);
  } catch (err) {
    console.error("Bootstrap API error:", err);
    return NextResponse.json({ error: "Failed to load dashboard data from database" }, { status: 500 });
  }
}
