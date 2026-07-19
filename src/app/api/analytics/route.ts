import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getDashboardAnalytics } from "@/lib/analytics";

export async function GET(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const workspaceId = searchParams.get("workspaceId");
  const days = parseInt(searchParams.get("days") || "30");

  if (!workspaceId) {
    return NextResponse.json({ success: false, error: "workspaceId required" }, { status: 400 });
  }

  try {
    const endDate = new Date();
    const startDate = new Date(endDate.getTime() - days * 24 * 60 * 60 * 1000);

    const analytics = await getDashboardAnalytics(workspaceId, { start: startDate, end: endDate });

    return NextResponse.json({ success: true, data: analytics });
  } catch (error) {
    console.error("GET /api/analytics error:", error);
    return NextResponse.json({ success: false, error: "Internal error" }, { status: 500 });
  }
}
