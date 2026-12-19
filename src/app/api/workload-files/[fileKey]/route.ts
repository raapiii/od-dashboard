import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, context: { params: Promise<{ fileKey: string }> }) {
  try {
    const { fileKey } = await context.params;
    const file = await prisma.workloadFile.findUnique({ where: { fileKey } });
    if (!file) {
      return NextResponse.json({ error: "Workload file not found" }, { status: 404 });
    }
    return NextResponse.json({
      fl: file.fileName,
      sh: file.sheetName,
      nm: file.personName,
      jt: file.jobTitle,
      ...(file.note ? { note: file.note } : {}),
      r: JSON.parse(file.rowsJson),
    });
  } catch (err) {
    console.error("Workload file API error:", err);
    return NextResponse.json({ error: "Failed to load workload file" }, { status: 500 });
  }
}
