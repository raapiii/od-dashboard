import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { JdEditPayload } from "@/lib/db-mappers";

export async function PUT(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const e = (await req.json()) as JdEditPayload;

    const existing = await prisma.jdJuknisRecord.findUnique({
      where: { id },
      include: { history: { orderBy: { id: "asc" } } },
    });
    if (!existing) {
      return NextResponse.json({ error: "Record not found" }, { status: 404 });
    }

    const incomingHistory = e.h || [];
    const existingCount = existing.history.length;
    const newHistory = incomingHistory.slice(existingCount);

    await prisma.$transaction(async (tx) => {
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
      if (newHistory.length > 0) {
        await tx.jdJuknisHistory.createMany({
          data: newHistory.map((h) => ({
            recordId: id,
            timestamp: h.t,
            field: h.f,
            oldValue: h.a || "",
            newValue: h.b || "",
            note: h.n || "",
          })),
        });
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Update JD/Juknis error:", err);
    return NextResponse.json({ error: "Failed to update record" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const existing = await prisma.jdJuknisRecord.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Record not found" }, { status: 404 });
    }
    if (!existing.isAdded) {
      return NextResponse.json({ error: "Baseline records cannot be deleted" }, { status: 403 });
    }
    await prisma.jdJuknisRecord.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete JD/Juknis error:", err);
    return NextResponse.json({ error: "Failed to delete record" }, { status: 500 });
  }
}
