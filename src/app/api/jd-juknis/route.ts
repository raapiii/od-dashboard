import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { JdAddedRecord, JdEditPayload } from "@/lib/db-mappers";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { record: JdAddedRecord; edit?: JdEditPayload };
    const r = body.record;
    const e = body.edit || {};
    if (!r?.id || !r.type || !r.dep || !r.role || !r.finding) {
      return NextResponse.json({ error: "Missing required record fields" }, { status: 400 });
    }

    await prisma.jdJuknisRecord.create({
      data: {
        id: r.id,
        type: r.type,
        rep: r.rep || "Manual",
        division: r.div || "",
        department: r.dep,
        role: r.role,
        finding: r.finding,
        isAdded: true,
        sortOrder: 9999,
        proc: e.proc || null,
        avail: e.avail || "",
        fu: e.fu || "",
        pic: e.pic || "",
        q1: e.q1 || "",
        q2: e.q2 || "",
        q3: e.q3 || "",
        act: e.act || "",
        tgt: e.tgt || "",
        notes: e.notes || null,
        link: e.link || null,
        st: e.st || "",
        ver: e.ver || "",
        vcomm: e.vcomm || null,
        vdate: e.vdate || "",
        upd: e.upd || "",
        history: e.h?.length
          ? {
              create: e.h.map((h) => ({
                timestamp: h.t,
                field: h.f,
                oldValue: h.a || "",
                newValue: h.b || "",
                note: h.n || "",
              })),
            }
          : undefined,
      },
    });

    return NextResponse.json({ ok: true, id: r.id });
  } catch (err) {
    console.error("Create JD/Juknis error:", err);
    return NextResponse.json({ error: "Failed to add record" }, { status: 500 });
  }
}
