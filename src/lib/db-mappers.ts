import { prisma } from "./prisma";
import type { DashboardBootstrap } from "./dashboard-engine";

export interface JdHistoryItem {
  t: string;
  f: string;
  a: string;
  b: string;
  n: string;
}

export interface JdEditPayload {
  proc?: string;
  avail?: string;
  fu?: string;
  pic?: string;
  q1?: string;
  q2?: string;
  q3?: string;
  act?: string;
  tgt?: string;
  notes?: string;
  link?: string;
  st?: string;
  ver?: string;
  vcomm?: string;
  vdate?: string;
  upd?: string;
  h?: JdHistoryItem[];
}

export interface JdAddedRecord {
  id: string;
  type: string;
  rep: string;
  div: string;
  dep: string;
  role: string;
  finding: string;
  added: number;
}

export interface ImHistoryItem {
  t: string;
  by: string;
  role: string;
  dept: string;
  kind: string;
  pst?: string;
  nst?: string;
  pp?: number;
  np?: number;
  latest?: string;
  chal?: string;
  next?: string;
  notes?: string;
  text?: string;
}

export interface ImRecordPayload {
  dec?: string;
  decBy?: string;
  decAt?: string;
  why?: string;
  whyTxt?: string;
  rvNotes?: string;
  pic?: string;
  tgt?: string;
  plan?: string;
  req?: string;
  st?: string;
  pct?: number;
  act?: string;
  holdWhy?: string;
  restart?: string;
  latest?: string;
  chal?: string;
  next?: string;
  notes?: string;
  od?: {
    s: string;
    expl?: string;
    nxt?: string;
    cm?: string;
    by?: string;
    at?: string;
  } | null;
  odReq?: {
    text: string;
    by: string;
    at: string;
  } | null;
  res?: {
    prev: string;
    impl: string;
    impact: string;
    time?: string;
    cost?: string;
    acc?: string;
    docs?: string;
    by?: string;
    at?: string;
    vs: string;
    vnote?: string;
    vby?: string;
    vat?: string;
  } | null;
  upd?: string;
  h?: ImHistoryItem[];
}

export interface ClsSys {
  cats: string[];
  type: string;
  needs: boolean;
  why: string;
  at: string;
  engine: string;
}

export interface ClsFinal {
  cats: string[];
  type: string;
  note: string;
}

export interface ClsHistoryItem {
  t: string;
  by: string;
  role: string;
  action: string;
  sys: ClsSys;
  prev: (ClsFinal & { status?: string }) | null;
  next: (ClsFinal & { status?: string }) | null;
  reason: string;
}

export interface ClsRecordPayload {
  sys: ClsSys;
  st: string;
  final: ClsFinal | null;
  confBy?: string;
  confAt?: string;
  h: ClsHistoryItem[];
}

export async function getDashboardBootstrap() {
  const [configs, roles, jdRows, imRows] = await Promise.all([
    prisma.dashboardConfig.findMany(),
    prisma.shadowingRole.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.jdJuknisRecord.findMany({
      orderBy: [{ isAdded: "asc" }, { sortOrder: "asc" }, { id: "asc" }],
      include: { history: { orderBy: { id: "asc" } } },
    }),
    prisma.improvementProposal.findMany({
      orderBy: { indexNo: "asc" },
      include: {
        history: { orderBy: { id: "asc" } },
        classification: true,
        classificationHistory: { orderBy: { id: "asc" } },
      },
    }),
  ]);

  const cfgMap: Record<string, unknown> = {};
  for (const c of configs) {
    cfgMap[c.key] = JSON.parse(c.valueJson);
  }

  const mapRole = (r: (typeof roles)[number]) => ({
    report: r.report,
    division: r.division,
    department: r.department,
    role: r.role,
    status: r.status,
    before: r.beforeHours,
    after: r.afterHours,
    jd_yes: r.jdYes,
    jd_no: r.jdNo,
    juknis_yes: r.juknisYes,
    juknis_no: r.juknisNo,
    ...(r.fileKey ? { fk: r.fileKey } : {}),
  });

  const D: DashboardBootstrap["D"] = {
    shadow: cfgMap.shadow as DashboardBootstrap["D"]["shadow"],
    ho: roles.filter((r) => r.report === "Head Office").map(mapRole),
    ops: roles.filter((r) => r.report !== "Head Office").map(mapRole),
    improvements: cfgMap.improvements as DashboardBootstrap["D"]["improvements"],
    kpi2027: cfgMap.kpi2027 as DashboardBootstrap["D"]["kpi2027"],
  };

  const IM = {
    h: (cfgMap.im_headers as string[]) || [],
    r: imRows.map((p) => [
      p.division,
      p.department,
      p.workProcess,
      p.improvementType,
      p.detail,
      p.benefits,
      p.vendorRecommendation,
    ]),
    s: imRows.map((p) => p.summary),
  };

  const jdEd: Record<string, JdEditPayload> = {};
  const jdAdded: JdAddedRecord[] = [];
  for (const row of jdRows) {
    if (row.isAdded) {
      jdAdded.push({
        id: row.id,
        type: row.type,
        rep: row.rep,
        div: row.division,
        dep: row.department,
        role: row.role,
        finding: row.finding,
        added: 1,
      });
    }
    const ed: JdEditPayload = {};
    if (row.proc) ed.proc = row.proc;
    if (row.avail) ed.avail = row.avail;
    if (row.fu) ed.fu = row.fu;
    if (row.pic) ed.pic = row.pic;
    if (row.q1) ed.q1 = row.q1;
    if (row.q2) ed.q2 = row.q2;
    if (row.q3) ed.q3 = row.q3;
    if (row.act) ed.act = row.act;
    if (row.tgt) ed.tgt = row.tgt;
    if (row.notes) ed.notes = row.notes;
    if (row.link) ed.link = row.link;
    if (row.st) ed.st = row.st;
    if (row.ver) ed.ver = row.ver;
    if (row.vcomm) ed.vcomm = row.vcomm;
    if (row.vdate) ed.vdate = row.vdate;
    if (row.upd) ed.upd = row.upd;
    if (row.history.length) {
      ed.h = row.history.map((h) => ({
        t: h.timestamp,
        f: h.field,
        a: h.oldValue || "",
        b: h.newValue || "",
        n: h.note || "",
      }));
    }
    if (Object.keys(ed).length > 0) {
      jdEd[row.id] = ed;
    }
  }

  const imRec: Record<string, ImRecordPayload> = {};
  const clsRec: Record<string, ClsRecordPayload> = {};

  for (const p of imRows) {
    const rec: ImRecordPayload = {};
    if (p.decision) rec.dec = p.decision;
    if (p.decBy) rec.decBy = p.decBy;
    if (p.decAt) rec.decAt = p.decAt;
    if (p.notApprovedReason) rec.why = p.notApprovedReason;
    if (p.notApprovedOther) rec.whyTxt = p.notApprovedOther;
    if (p.reviewNotes) rec.rvNotes = p.reviewNotes;
    if (p.pic) rec.pic = p.pic;
    if (p.targetDate) rec.tgt = p.targetDate;
    if (p.implementationPlan) rec.plan = p.implementationPlan;
    if (p.additionalReq) rec.req = p.additionalReq;
    if (p.status) rec.st = p.status;
    if (p.status || p.progressPct > 0) rec.pct = p.progressPct;
    if (p.actualDate) rec.act = p.actualDate;
    if (p.holdReason) rec.holdWhy = p.holdReason;
    if (p.restartDate) rec.restart = p.restartDate;
    if (p.latestUpdate) rec.latest = p.latestUpdate;
    if (p.challenges) rec.chal = p.challenges;
    if (p.nextAction) rec.next = p.nextAction;
    if (p.notes) rec.notes = p.notes;
    if (p.odStatus) {
      rec.od = {
        s: p.odStatus,
        expl: p.odExplanation || "",
        nxt: p.odNextAction || "",
        cm: p.odComment || "",
        by: p.odBy || "",
        at: p.odAt || "",
      };
    }
    if (p.odReqText) {
      rec.odReq = {
        text: p.odReqText,
        by: p.odReqBy || "",
        at: p.odReqAt || "",
      };
    }
    if (p.resPrev || p.resImpl || p.resImpact) {
      rec.res = {
        prev: p.resPrev || "",
        impl: p.resImpl || "",
        impact: p.resImpact || "",
        time: p.resTime || "",
        cost: p.resCost || "",
        acc: p.resAcc || "",
        docs: p.resDocs || "",
        by: p.resBy || "",
        at: p.resAt || "",
        vs: p.resValStatus || "Waiting for Validation",
        vnote: p.resValNote || "",
        vby: p.resValBy || "",
        vat: p.resValAt || "",
      };
    }
    if (p.upd) rec.upd = p.upd;
    if (p.history.length) {
      rec.h = p.history.map((h) => ({
        t: h.timestamp,
        by: h.byName,
        role: h.role,
        dept: h.dept,
        kind: h.kind,
        ...(h.prevStatus != null ? { pst: h.prevStatus } : {}),
        ...(h.nextStatus != null ? { nst: h.nextStatus } : {}),
        ...(h.prevPct != null ? { pp: h.prevPct } : {}),
        ...(h.nextPct != null ? { np: h.nextPct } : {}),
        ...(h.latest ? { latest: h.latest } : {}),
        ...(h.chal ? { chal: h.chal } : {}),
        ...(h.nextAction ? { next: h.nextAction } : {}),
        ...(h.notes ? { notes: h.notes } : {}),
        ...(h.text ? { text: h.text } : {}),
      }));
    }
    if (Object.keys(rec).length > 0) {
      imRec[p.id] = rec;
    }

    if (p.classification) {
      const c = p.classification;
      clsRec[p.id] = {
        sys: {
          cats: JSON.parse(c.sysCatsJson),
          type: c.sysType,
          needs: c.sysNeeds,
          why: c.sysWhy,
          at: c.sysAt,
          engine: c.sysEngine,
        },
        st: c.status,
        final: c.finalCatsJson
          ? {
              cats: JSON.parse(c.finalCatsJson),
              type: c.finalType || "",
              note: c.finalNote || "",
            }
          : null,
        ...(c.confirmedBy ? { confBy: c.confirmedBy } : {}),
        ...(c.confirmedAt ? { confAt: c.confirmedAt } : {}),
        h: p.classificationHistory.map((h) => ({
          t: h.timestamp,
          by: h.byName,
          role: h.role,
          action: h.action,
          sys: JSON.parse(h.sysJson),
          prev: h.prevJson ? JSON.parse(h.prevJson) : null,
          next: h.nextJson ? JSON.parse(h.nextJson) : null,
          reason: h.reason || "",
        })),
      };
    }
  }

  return {
    D,
    IM,
    jdTracking: { ed: jdEd, added: jdAdded },
    imRec,
    clsRec,
  };
}
