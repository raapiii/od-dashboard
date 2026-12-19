import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { ImRecordPayload } from "@/lib/db-mappers";

export async function PUT(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const x = (await req.json()) as ImRecordPayload;

    const existing = await prisma.improvementProposal.findUnique({
      where: { id },
      include: { history: { orderBy: { id: "asc" } } },
    });
    if (!existing) {
      return NextResponse.json({ error: "Improvement proposal not found" }, { status: 404 });
    }

    const incomingHistory = x.h || [];
    const newHistory = incomingHistory.slice(existing.history.length);

    await prisma.$transaction(async (tx) => {
      await tx.improvementProposal.update({
        where: { id },
        data: {
          decision: x.dec || "",
          decBy: x.decBy || "",
          decAt: x.decAt || "",
          notApprovedReason: x.why || "",
          notApprovedOther: x.whyTxt || null,
          reviewNotes: x.rvNotes || null,
          pic: x.pic || "",
          targetDate: x.tgt || "",
          implementationPlan: x.plan || null,
          additionalReq: x.req || null,
          status: x.st || "",
          progressPct: typeof x.pct === "number" ? x.pct : 0,
          actualDate: x.act || "",
          holdReason: x.holdWhy || null,
          restartDate: x.restart || "",
          latestUpdate: x.latest || null,
          challenges: x.chal || null,
          nextAction: x.next || null,
          notes: x.notes || null,
          odStatus: x.od?.s || "",
          odExplanation: x.od?.expl || null,
          odNextAction: x.od?.nxt || null,
          odComment: x.od?.cm || null,
          odBy: x.od?.by || "",
          odAt: x.od?.at || "",
          odReqText: x.odReq?.text || null,
          odReqBy: x.odReq?.by || "",
          odReqAt: x.odReq?.at || "",
          resPrev: x.res?.prev || null,
          resImpl: x.res?.impl || null,
          resImpact: x.res?.impact || null,
          resTime: x.res?.time || "",
          resCost: x.res?.cost || "",
          resAcc: x.res?.acc || "",
          resDocs: x.res?.docs || null,
          resBy: x.res?.by || "",
          resAt: x.res?.at || "",
          resValStatus: x.res?.vs || "",
          resValNote: x.res?.vnote || null,
          resValBy: x.res?.vby || "",
          resValAt: x.res?.vat || "",
          upd: x.upd || "",
        },
      });

      if (newHistory.length > 0) {
        await tx.improvementHistory.createMany({
          data: newHistory.map((h) => ({
            proposalId: id,
            timestamp: h.t,
            byName: h.by || "",
            role: h.role || "",
            dept: h.dept || "",
            kind: h.kind,
            prevStatus: h.pst ?? null,
            nextStatus: h.nst ?? null,
            prevPct: h.pp ?? null,
            nextPct: h.np ?? null,
            latest: h.latest || null,
            chal: h.chal || null,
            nextAction: h.next || null,
            notes: h.notes || null,
            text: h.text || null,
          })),
        });
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Update improvement error:", err);
    return NextResponse.json({ error: "Failed to save improvement update" }, { status: 500 });
  }
}
