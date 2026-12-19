import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";
import { ENGINE, suggest } from "../src/lib/classification-engine";

const prisma = new PrismaClient();

interface RawRole {
  report: string;
  division: string;
  department: string;
  role: string;
  status: string;
  before: number | null;
  after: number | null;
  jd_yes: string;
  jd_no: string;
  juknis_yes: string;
  juknis_no: string;
  fk?: string;
}

interface RawDashboard {
  shadow: Record<string, number>;
  ho: RawRole[];
  ops: RawRole[];
  improvements: Record<string, unknown>;
  kpi2027: Record<string, unknown>;
}

interface RawWorkloadFile {
  fl: string;
  sh: string;
  nm: string;
  jt: string;
  note?: string;
  r: unknown[][];
}

interface RawImprovements {
  h: string[];
  r: string[][];
  s: string[];
}

const jmNum = (x: string) => {
  const n = parseInt(x, 10);
  return Number.isNaN(n) ? 0 : n;
};

async function main() {
  if (process.argv.includes("--if-empty")) {
    const [cfgCount, roleCount, jdCount, imCount] = await Promise.all([
      prisma.dashboardConfig.count(),
      prisma.shadowingRole.count(),
      prisma.jdJuknisRecord.count(),
      prisma.improvementProposal.count(),
    ]);
    if (cfgCount > 0 && roleCount > 0 && jdCount > 0 && imCount > 0) {
      console.log("Database already seeded, skipping.");
      return;
    }
  }

  const dataDir = path.join(process.cwd(), "prisma", "seed-data");
  const D: RawDashboard = JSON.parse(fs.readFileSync(path.join(dataDir, "dashboard.json"), "utf8"));
  const X: Record<string, RawWorkloadFile> = JSON.parse(
    fs.readFileSync(path.join(dataDir, "workload-files.json"), "utf8")
  );
  const IM: RawImprovements = JSON.parse(fs.readFileSync(path.join(dataDir, "improvements.json"), "utf8"));

  console.log("1. Seeding dashboard_configs...");
  const configs: Array<[string, unknown]> = [
    ["shadow", D.shadow],
    ["improvements", D.improvements],
    ["kpi2027", D.kpi2027],
    ["im_headers", IM.h],
  ];
  for (const [key, value] of configs) {
    await prisma.dashboardConfig.upsert({
      where: { key },
      update: { valueJson: JSON.stringify(value) },
      create: { key, valueJson: JSON.stringify(value) },
    });
  }

  console.log("2. Seeding workload_files...");
  for (const [fileKey, f] of Object.entries(X)) {
    await prisma.workloadFile.upsert({
      where: { fileKey },
      update: {
        fileName: f.fl || "",
        sheetName: f.sh || "",
        personName: f.nm || "",
        jobTitle: f.jt || "",
        note: f.note || null,
        rowsJson: JSON.stringify(f.r || []),
      },
      create: {
        fileKey,
        fileName: f.fl || "",
        sheetName: f.sh || "",
        personName: f.nm || "",
        jobTitle: f.jt || "",
        note: f.note || null,
        rowsJson: JSON.stringify(f.r || []),
      },
    });
  }

  console.log("3. Seeding shadowing_roles...");
  const existingRoles = await prisma.shadowingRole.count();
  if (existingRoles === 0) {
    const allRoles = [...D.ho, ...D.ops];
    await prisma.shadowingRole.createMany({
      data: allRoles.map((r, idx) => ({
        sortOrder: idx,
        report: r.report,
        division: r.division,
        department: r.department,
        role: r.role,
        status: r.status,
        beforeHours: r.before ?? null,
        afterHours: r.after ?? null,
        jdYes: String(r.jd_yes ?? "-"),
        jdNo: String(r.jd_no ?? "-"),
        juknisYes: String(r.juknis_yes ?? "-"),
        juknisNo: String(r.juknis_no ?? "-"),
        fileKey: r.fk && X[r.fk] ? r.fk : null,
      })),
    });
  }

  console.log("4. Seeding 260 baseline jd_juknis_records...");
  const src: Array<[string, string, string, string, number, number]> = (
    [
      ["HO", D.ho],
      ["Store", D.ops],
    ] as Array<[string, RawRole[]]>
  ).flatMap(([rep, rows]) =>
    rows
      .map(
        (x): [string, string, string, string, number, number] => [
          rep,
          x.division,
          x.department,
          x.role,
          jmNum(x.jd_no),
          jmNum(x.juknis_no),
        ]
      )
      .filter((x) => x[4] || x[5])
  );

  let jdIdx = 0;
  let jkIdx = 0;
  let sortOrder = 0;
  for (const [rep, div, dep, role, jd, jk] of src) {
    for (let k = 1; k <= jd; k++) {
      const id = "JD-" + String(++jdIdx).padStart(3, "0");
      await prisma.jdJuknisRecord.upsert({
        where: { id },
        update: {},
        create: {
          id,
          type: "JD",
          rep,
          division: div,
          department: dep,
          role,
          itemNo: k,
          itemOf: jd,
          finding: "Not Reflected (Tidak Tercermin)",
          isAdded: false,
          sortOrder: sortOrder++,
        },
      });
    }
    for (let k = 1; k <= jk; k++) {
      const id = "JK-" + String(++jkIdx).padStart(3, "0");
      await prisma.jdJuknisRecord.upsert({
        where: { id },
        update: {},
        create: {
          id,
          type: "Juknis",
          rep,
          division: div,
          department: dep,
          role,
          itemNo: k,
          itemOf: jk,
          finding: "Not Reflected / Not Yet Available (Tidak Memiliki Juknis / Tidak Tercermin)",
          isAdded: false,
          sortOrder: sortOrder++,
        },
      });
    }
  }

  console.log("5. Seeding 67 improvement_proposals & smart classifications...");
  for (let i = 0; i < IM.r.length; i++) {
    const r = IM.r[i];
    const id = "IM-" + String(i + 1).padStart(3, "0");
    await prisma.improvementProposal.upsert({
      where: { id },
      update: {},
      create: {
        id,
        indexNo: i,
        division: r[0] || "",
        department: r[1] || "",
        workProcess: r[2] || "",
        improvementType: r[3] || "",
        detail: r[4] || "",
        benefits: r[5] || "",
        vendorRecommendation: r[6] || "",
        summary: IM.s[i] || "",
      },
    });

    const existingCls = await prisma.improvementClassification.findUnique({
      where: { proposalId: id },
    });
    if (!existingCls) {
      const g = suggest({
        name: r[2] || "",
        label: r[3] || "",
        problem: "",
        solution: r[4] || "",
        benefits: r[5] || "",
        vendor: r[6] || "",
      });
      const at = new Date().toISOString();
      const sysObj = {
        cats: g.cats,
        type: g.type,
        needs: g.needs,
        why: g.why,
        at,
        engine: ENGINE,
      };
      const st = g.needs ? "Under Review" : "Suggested";
      await prisma.improvementClassification.create({
        data: {
          proposalId: id,
          sysCatsJson: JSON.stringify(g.cats),
          sysType: g.type,
          sysNeeds: g.needs,
          sysWhy: g.why,
          sysAt: at,
          sysEngine: ENGINE,
          status: st,
        },
      });
      await prisma.classificationHistory.create({
        data: {
          proposalId: id,
          timestamp: at,
          byName: "System",
          role: "Automatic",
          action: "System suggestion generated",
          sysJson: JSON.stringify(sysObj),
          prevJson: null,
          nextJson: null,
          reason: "",
        },
      });
    }
  }

  console.log("Seed complete!");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
