import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { JdAddedRecord, JdEditPayload } from "@/lib/db-mappers";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      ed: Record<string, JdEditPayload>;
      added: JdAddedRecord[];
    };
    const edMap = body.ed || {};
    const addedList = body.added || [];

    await prisma.$transaction(async (tx) => {
      await tx.jdJuknisHistory.deleteMany({});
      await tx.jdJuknisRecord.deleteMany({ where: { isAdded: true } });
      await tx.jdJuknisRecord.updateMany({
        where: { isAdded: false },
        data: {
          proc: null,
          avail: "",
          fu: "",
          pic: "",
          q1: "",
          q2: "",
          q3: "",
          act: "",
          tgt: "",
          notes: null,
          link: null,
          st: "",
          ver: "",
          vcomm: null,
          vdate: "",
          upd: "",
        },
      });

      for (const r of addedList) {
        await tx.jdJuknisRecord.create({
          data: {
            id: r.id,
            type: r.type,
            rep: r.rep || "Manual",
            division: r.div || "",
            department: r.dep,
            role: r.role,
            finding: r.finding || "Not Reflected",
            isAdded: true,
            sortOrder: 9999,
          },
        });
      }

      const validIds = new Set(
        (await tx.jdJuknisRecord.findMany({ select: { id: true } })).map((x) => x.id)
      );

      for (const [id, e] of Object.entries(edMap)) {
        if (!validIds.has(id)) continue;
        await tx.jdJuknisRecord.update({
          where: { id },
          data: {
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
          },
        });
        if (e.h?.length) {
          await tx.jdJuknisHistory.createMany({
            data: e.h.map((h) => ({
              recordId: id,
              timestamp: h.t,
              field: h.f,
              oldValue: h.a || "",
              newValue: h.b || "",
              note: h.n || "",
            })),
          });
        }
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Import JD/Juknis error:", err);
    return NextResponse.json({ error: "Failed to import JD/Juknis data" }, { status: 500 });
  }
}
