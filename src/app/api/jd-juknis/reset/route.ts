import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST() {
  try {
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
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Reset JD/Juknis error:", err);
    return NextResponse.json({ error: "Failed to reset JD/Juknis updates" }, { status: 500 });
  }
}
