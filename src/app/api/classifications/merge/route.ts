import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { ClsRecordPayload } from "@/lib/db-mappers";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { records: Record<string, ClsRecordPayload> };
    const records = body.records || {};

    await prisma.$transaction(async (tx) => {
      for (const [id, c] of Object.entries(records)) {
        const existing = await tx.improvementClassification.findUnique({
          where: { proposalId: id },
        });
        if (!existing) continue;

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

        await tx.classificationHistory.deleteMany({ where: { proposalId: id } });
        if (c.h?.length) {
          await tx.classificationHistory.createMany({
            data: c.h.map((h) => ({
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
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Merge classifications error:", err);
    return NextResponse.json({ error: "Failed to merge classifications" }, { status: 500 });
  }
}
