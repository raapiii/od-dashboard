import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST() {
  try {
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
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Reset improvements error:", err);
    return NextResponse.json({ error: "Failed to reset improvement updates" }, { status: 500 });
  }
}
