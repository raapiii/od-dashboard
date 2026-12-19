import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { ImRecordPayload } from "@/lib/db-mappers";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { records: Record<string, ImRecordPayload> };
    const records = body.records || {};

    await prisma.$transaction(async (tx) => {
      await tx.improvementHistory.deleteMany({});
      await tx.improvementProposal.updateMany({
        data: {
          decision: "",
          decBy: "",
          decAt: "",
          notApprovedReason: "",
          notApprovedOther: null,
          reviewNotes: null,
          pic: "",
          targetDate: "",
          implementationPlan: null,
          additionalReq: null,
          status: "",
          progressPct: 0,
          actualDate: "",
          holdReason: null,
          restartDate: "",
          latestUpdate: null,
          challenges: null,
          nextAction: null,
          notes: null,
          odStatus: "",
          odExplanation: null,
          odNextAction: null,
          odComment: null,
          odBy: "",
          odAt: "",
          odReqText: null,
          odReqBy: "",
          odReqAt: "",
          resPrev: null,
          resImpl: null,
          resImpact: null,
          resTime: "",
          resCost: "",
          resAcc: "",
          resDocs: null,
          resBy: "",
          resAt: "",
          resValStatus: "",
          resValNote: null,
          resValBy: "",
          resValAt: "",
          upd: "",
        },
      });

      const validIds = new Set(
        (await tx.improvementProposal.findMany({ select: { id: true } })).map((p) => p.id)
      );

      for (const [id, x] of Object.entries(records)) {
        if (!validIds.has(id)) continue;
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
        if (x.h?.length) {
          await tx.improvementHistory.createMany({
            data: x.h.map((h) => ({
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
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Import improvements error:", err);
    return NextResponse.json({ error: "Failed to import improvement records" }, { status: 500 });
  }
}
