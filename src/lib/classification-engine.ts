export const CATS = ["Standardization", "Systemization", "AI", "Automation"] as const;
export type CategoryName = (typeof CATS)[number];

export const CLAB: Record<CategoryName, string> = {
  Standardization: "Standardization",
  Systemization: "Systemization (Dashboard / Reporting)",
  AI: "AI",
  Automation: "Automation",
};

export const TYPES = [
  "Vendor",
  "New Develop IT KCG",
  "Update KCG System",
  "Update KCG Web",
  "Process Improvement / Non-System",
] as const;

export const ENGINE = "rules-1.0";

export interface SuggestInput {
  name: string;
  problem: string;
  solution: string;
  benefits: string;
  vendor: string;
  label: string;
}

export interface SuggestResult {
  cats: string[];
  type: string;
  needs: boolean;
  why: string;
}

export function suggest(d: SuggestInput): SuggestResult {
  const clean = (s: string) =>
    String(s || "")
      .replace(/[•\n\r]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  const sol = clean(d.solution);
  const prob = clean(d.problem);
  const ben = clean(d.benefits);
  const body = (prob + " " + sol).trim();
  const all = body + " " + ben;

  const find = (txt: string, res: RegExp[]) => {
    const out: string[] = [];
    for (const re of res) {
      const m = txt.match(re);
      if (m) {
        const w = m[0].trim();
        if (!out.some((o) => o.toLowerCase() === w.toLowerCase())) out.push(w);
      }
    }
    return out;
  };

  const needs = (why: string): SuggestResult => ({ cats: [], type: "", needs: true, why });
  if (sol.split(" ").filter(Boolean).length < 5) {
    return needs("Needs Review: the proposed solution is missing or too short to classify.");
  }

  const named = find(body, [
    /\bRFID\b/i,
    /Retail Pulse/i,
    /Looker Studio/i,
    /Power Query/i,
    /Power BI/i,
    /Match ?made(\.io)?/i,
  ]);

  if (
    /^(review|meninjau|evaluasi|mengkaji|kajian)\b/i.test(sol) &&
    !/mengimplementasikan|implement(ing)? /i.test(sol.replace(/sebelum implementasi.*$/i, ""))
  ) {
    return needs(
      "Needs Review: the description only asks to review or evaluate the current process. No concrete solution has been decided yet."
    );
  }

  const ev: Record<string, string[]> = {};
  ev.AI = find(all, [
    /\bAI\b/,
    /artificial intelligence/i,
    /machine learning/i,
    /kecerdasan buatan/i,
    /predicti(ve|on)/i,
    /forecast(ing)?/i,
  ]);
  ev.Automation = find(body, [
    /\bRFID\b/i,
    /mengotomatisasi\S*/i,
    /otomatisasi/i,
    /\botomatis\b/i,
    /\botomasi\b/i,
    /\bautomat\w+/i,
    /auto task assignment/i,
    /terhitung otomatis/i,
    /Power Query/i,
    /sheet [^.]{0,40}menghitung/i,
  ]);
  if (
    (/workflow/i.test(body) && /approv|persetujuan/i.test(body) && /task|digital/i.test(body)) ||
    /create task.*approv/i.test(body)
  ) {
    ev.Automation.push("digital approval workflow");
  }
  ev.Systemization = find(body, [
    /dashboard/i,
    /database/i,
    /centrali[sz]ed/i,
    /\bmodule?\b/i,
    /terintegrasi|mengintegrasikan/i,
    /workflow digital|digital (approval )?workflow/i,
    /checklist( \w+){0,3} digital/i,
    /(laporan|report) digital/i,
    /link digital|QR Code/i,
    /barcode|mobile/i,
    /Retail Pulse/i,
    /data [^.]{0,80}tersedia sebagai basis/i,
    /\bERP\b/,
    /website/i,
    /reporting system/i,
    /create task/i,
    /calendar otomatis|mirroring|mirrored/i,
  ]);
  ev.Standardization = find(body.replace(/checklist manual/gi, ""), [
    /standardi[sz]\w*|terstandar\w*|menstandarkan|\bstandar\b/i,
    /template/i,
    /seragam/i,
    /\bSOP\b/,
    /work instruction|instruksi kerja/i,
    /guideline/i,
    /checklist/i,
    /format \w+ (terpusat|yang seragam)/i,
    /menggabungkan agenda/i,
    /shot list|run-of-show/i,
    /1 sheet input/i,
  ]);

  const cats = CATS.filter((c) => ev[c].length);
  if (!cats.length) {
    return needs("Needs Review: the description does not contain enough detail to place this improvement in a category.");
  }

  const sheet =
    /\bsheet\b|excel/i.test(sol.replace(/tanpa excel/gi, "")) &&
    !/power query|power bi|looker/i.test(sol) &&
    !/mutasi|mengintegrasikan|dashboard terintegrasi/i.test(sol);
  const reuse = /disusun dari agregasi|sudah di-?update rutin/i.test(sol);
  const web = /\bweb ?site\b|\bKCG web\b|company web/i.test(body);
  const kcg = /KCG (ERP|System|Proposal)|data KCG|ERP KCG|existing KCG|sistem KCG/i.test(body);
  const ownBuild = /(dikembangkan|dibuat) (oleh )?(tim )?IT|in-?house|internal(ly)? (develop|by IT)/i.test(body);
  const recon =
    /reconcil|rekonsiliasi|pencocokan transaksi|matching/i.test(d.name + " " + body) && /pencocokan|match/i.test(body);
  const system = ev.Systemization.length > 0;

  let type: string;
  let because: string;
  if (web) {
    type = TYPES[3];
    because = "the work changes an existing website";
  } else if (ownBuild) {
    type = kcg ? TYPES[2] : TYPES[1];
    because = "the description states internal IT development";
  } else if (named.some((n) => /rfid/i.test(n))) {
    type = TYPES[0];
    because = "RFID needs third-party hardware and software";
  } else if (recon) {
    type = TYPES[0];
    because =
      "automated transaction matching is normally supplied by a specialist reconciliation platform" +
      (/match ?made/i.test(d.vendor) ? " (Matchmade is listed on the record)" : "");
  } else if (ev.AI.length) {
    type = TYPES[0];
    because = "the AI capability would come from an external AI tool or provider";
  } else if (named.length) {
    type = TYPES[0];
    because = `the proposed solution relies on a third-party tool (${named.join(", ")})`;
  } else if (sheet) {
    type = TYPES[4];
    because = "it can be done with spreadsheet templates and formulas, without a vendor or system development";
  } else if (reuse) {
    type = TYPES[4];
    because = "it reorganises how existing reports and trackers are reused, so no new system is described";
  } else if (kcg) {
    type = TYPES[2];
    because = "it connects to or compares data with an existing KCG system";
  } else if (system) {
    type = TYPES[1];
    because =
      "it needs a dashboard, database or digital workflow and no specific external product or existing KCG system is named in the solution";
  } else {
    type = TYPES[4];
    because = "it can be carried out through templates, checklists or process changes, with no system development described";
  }

  const parts = cats.map((c) => `${c}: “${ev[c].slice(0, 3).join("”, “")}”`);
  let why = `Evidence in the description. ${parts.join("; ")}. Suggested type is ${type} because ${because}.`;
  const v = clean(d.vendor);
  if (v && (type === TYPES[1] || type === TYPES[2])) {
    why += " External products are also listed on the record, so choose Vendor if management prefers to buy.";
  }
  if (/automat|otomat|otomasi/i.test(d.label || "") && !ev.Automation.length) {
    why +=
      " The title mentions automation, but the description does not describe an automated step, so Automation was not added.";
  }
  if (/dashboard/i.test(d.label || "") && !ev.Systemization.length) {
    why += " The title mentions a dashboard, but the description does not describe one, so Systemization was not added.";
  }

  return { cats: [...cats], type, needs: false, why };
}
