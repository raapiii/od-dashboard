import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { ClsRecordPayload } from "@/lib/db-mappers";

export async function PUT(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const c = (await req.json()) as ClsRecordPayload;

    const existing = await prisma.improvementClassification.findUnique({ where: { proposalId: id } });
    if (!existing) {
      return NextResponse.json({ error: "Classification record not found" }, { status: 404 });
    }
    const existingHistoryCount = await prisma.classificationHistory.count({
      where: { proposalId: id },
    });
    const newEntries = (c.h || []).slice(existingHistoryCount);

    await prisma.$transaction(async (tx) => {
      await tx.improvementClassification.update({
        where: { proposalId: id },
        data: {
          status: c.st,
          finalCatsJson: c.final ? JSON.stringify(c.final.cats) : null,
          finalType: c.final ? c.final.type : null,
          finalNote: c.final ? c.final.note || "" : null,
          confirmedBy: c.confBy || null,
          confirmedAt: c.confAt || null,
        },
      });

      if (newEntries.length > 0) {
        await tx.classificationHistory.createMany({
          data: newEntries.map((h) => ({
            proposalId: id,
            timestamp: h.t,
            byName: h.by,
            role: h.role,
            action: h.action,
            sysJson: JSON.stringify(h.sys),
            prevJson: h.prev ? JSON.stringify(h.prev) : null,
            nextJson: h.next ? JSON.stringify(h.next) : null,
            reason: h.reason || "",
          })),
        });
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Update classification error:", err);
    return NextResponse.json({ error: "Failed to save classification" }, { status: 500 });
  }
}
