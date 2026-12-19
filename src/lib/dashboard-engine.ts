import { CATS, CLAB, ENGINE, TYPES, suggest } from "./classification-engine";
import type {
  ClsRecordPayload,
  ImRecordPayload,
  JdAddedRecord,
  JdEditPayload,
} from "./db-mappers";

export interface RoleRow {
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

export interface DashboardBootstrap {
  D: {
    shadow: Record<string, number>;
    ho: RoleRow[];
    ops: RoleRow[];
    improvements: {
      total: number;
      process: number;
      jdjuknis: number;
      divisions: Record<string, number>;
      departments: Record<string, number>;
      benefits: Record<string, number>;
      jd: Record<string, [number, number]>;
      juknis: Record<string, [number, number]>;
      jd_summary: Record<string, number>;
      juknis_summary: Record<string, number>;
      process_benefit_total: number;
    };
    kpi2027: {
      population: number;
      done2026: number;
      remaining: number;
      optionA: {
        perPerson: number;
        team: number;
        monthly: number;
        coverage: number;
        remaining: number;
        timeline: string;
      };
      optionB: {
        perPerson: number;
        team: number;
        monthly: number;
        coverage: number;
        remaining: number;
        timeline: string;
      };
    };
  };
  IM: {
    h: string[];
    r: string[][];
    s: string[];
  };
  jdTracking: {
    ed: Record<string, JdEditPayload>;
    added: JdAddedRecord[];
  };
  imRec: Record<string, ImRecordPayload>;
  clsRec: Record<string, ClsRecordPayload>;
}

interface WorkloadFileData {
  fl: string;
  sh: string;
  nm: string;
  jt: string;
  note?: string;
  r: (string | number)[][];
}

export function initKcgDashboard(bootstrap: DashboardBootstrap): () => void {
  const ac = new AbortController();
  const { signal } = ac;

  const D = bootstrap.D;
  const IM = bootstrap.IM;
  const XCache: Record<string, WorkloadFileData> = {};

  const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
  const f = (n: number | string | null | undefined) =>
    Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 1 });
  const f2 = (n: number | string | null | undefined) =>
    Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
  const sum = (a: (number | string | null | undefined)[]) =>
    a.reduce<number>((s, x) => s + (Number(x) || 0), 0);

  const COLORS = ["#087f87", "#c4d64b", "#d7ad5a", "#2bb5b0", "#6c9f97", "#8fa3a5"];
  const im = D.improvements;
  const shData = D.shadow;
  const allRoles: RoleRow[] = [...D.ho, ...D.ops];
  const K = D.kpi2027;
  const pc = (v: number, t: number) => ((v / t) * 100).toFixed(1);

  const go = (el: HTMLElement | null) => {
    if (!el) return;
    requestAnimationFrame(() =>
      setTimeout(() => {
        el.querySelectorAll<HTMLElement>("i[data-w]").forEach((i) => {
          i.style.width = (i.dataset.w || "0") + "%";
        });
      }, 30)
    );
  };

  const kp = (l: string, v: string | number, n: string, i: number, ic: string, g?: string) =>
    `<div class="kp k${i % 4}"${g ? ` data-go="${g}"` : ""}><span class="ic">${ic}</span><div class="l">${l}</div><div class="v">${v}</div><div class="n">${n}</div></div>`;

  const flow = (a: [string, string, string][]) =>
    `<div class="flow">${a.map((x) => `<div class="st"><em>${x[0]}</em><b>${x[1]}</b><small>${x[2]}</small></div>`).join("")}</div>`;

  function bars(
    el: HTMLElement,
    items: Array<{ l: string; v: number; t?: string; c?: string }>,
    o: { max?: number } = {}
  ) {
    const m = o.max || Math.max(1, ...items.map((x) => x.v));
    el.innerHTML = items
      .map(
        (x, i) =>
          `<div class="br"><span>${x.l}</span><div class="tr"><i data-w="${(x.v / m) * 100}" style="width:0;background:${x.c || COLORS[i % 6]}"></i></div><b>${x.t || f(x.v)}</b></div>`
      )
      .join("");
    go(el);
  }

  function stack(el: HTMLElement, obj: Record<string, [number, number]>) {
    const m = Math.max(1, ...Object.values(obj).map((a) => a[0] + a[1]));
    el.innerHTML =
      Object.entries(obj)
        .map(
          ([k, a]) =>
            `<div class="br"><span>${k}</span><div class="tr"><i data-w="${(a[0] / m) * 100}" style="width:0;background:var(--teal)" title="Reflected ${a[0]}"></i><i data-w="${(a[1] / m) * 100}" style="width:0;background:var(--lime)" title="Not reflected ${a[1]}"></i></div><b>${a[0]} · ${a[1]}</b></div>`
        )
        .join("") +
      `<div class="hint" style="margin-bottom:12px"><i class="sw" style="background:var(--teal)"></i>Reflected <i class="sw" style="background:var(--lime);margin-left:10px"></i>Not reflected</div>`;
    go(el);
  }

  function donut(
    el: HTMLElement,
    items: Array<{ l: string; v: number }>,
    c: [string | number, string],
    nolg?: number | boolean
  ) {
    const T = sum(items.map((x) => x.v)) || 1;
    let acc = 0;
    el.innerHTML =
      `<div class="ring"><svg viewBox="0 0 42 42">${items
        .map((x, i) => {
          const p = (x.v / T) * 100;
          const d = Math.max(p - 0.6, 0);
          const s = `<circle cx="21" cy="21" r="15.915" stroke="${COLORS[i % 6]}" style="stroke-dasharray:0 100" data-d="${d} ${100 - d}" stroke-dashoffset="${-acc}" data-i="${i}"/>`;
          acc += p;
          return s;
        })
        .join("")}</svg><div class="ctr"><b>${c[0]}</b><span>${c[1]}</span></div></div>` +
      (nolg
        ? ""
        : `<div class="lg">${items
            .map(
              (x, i) =>
                `<div data-i="${i}"><span><i class="sw" style="background:${COLORS[i % 6]}"></i>${x.l}</span><b>${f(x.v)} <small>(${pc(x.v, T)}%)</small></b></div>`
            )
            .join("")}</div>`);
    const b = el.querySelector<HTMLElement>(".ctr b")!;
    const s = el.querySelector<HTMLElement>(".ctr span")!;
    const cs = [...el.querySelectorAll<SVGCircleElement>("circle")];
    const ls = [...el.querySelectorAll<HTMLElement>(".lg div")];
    const hl = (i: number) => {
      cs.forEach((x, j) => (x.style.opacity = i < 0 || i === j ? "1" : ".3"));
      ls.forEach((l, j) => l.classList.toggle("hl", i === j));
      b.textContent = i < 0 ? String(c[0]) : f(items[i].v);
      s.textContent = i < 0 ? c[1] : items[i].l;
    };
    el.querySelectorAll<HTMLElement>("[data-i]").forEach((n) => {
      n.onmouseenter = () => hl(+(n.dataset.i || 0));
      n.onmouseleave = () => hl(-1);
    });
    requestAnimationFrame(() =>
      setTimeout(() => cs.forEach((x) => (x.style.strokeDasharray = x.dataset.d || "")), 30)
    );
  }

  function tbl(el: HTMLElement, head: string[], rowsData: (string | number)[][]) {
    el.innerHTML = `<thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rowsData
      .map(
        (r, i) =>
          `<tr>${r
            .map((c) => `<td>${i === rowsData.length - 1 && r[0] === "Total" ? `<b>${c}</b>` : c}</td>`)
            .join("")}</tr>`
      )
      .join("")}</tbody>`;
  }

  function esc(v: unknown) {
    return String(v ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  const showToast = (m: string) => {
    const t = $("#toast");
    if (!t) return;
    t.textContent = m;
    t.classList.add("on");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("on"), 3200);
  };

  async function apiJson(url: string, method: string, body?: unknown) {
    const res = await fetch(url, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(txt || `HTTP ${res.status}`);
    }
    return res.json();
  }

  // ---------- Workload File Viewer
  function parseF(d: WorkloadFileData) {
    const R = d.r;
    const w = Math.max(0, ...R.map((r) => r.length));
    const g = (r: number, i: number) => {
      const v = R[r]?.[i];
      return v == null ? "" : v;
    };
    const tx = (v: unknown) => String(v).replace(/\s+/g, " ").trim();
    const hs: number[] = [];
    R.forEach((r, ri) => {
      if (r.includes("No") && r.some((v) => /^job desc/i.test(tx(v)))) hs.push(ri);
    });
    let tm = "";
    for (const r of R.slice(0, 9)) {
      const c = r.filter((v) => v !== "").map(String);
      if (c[0] && /^Time/.test(c[0])) {
        tm = (c[0].replace(/^Time\s*:?\s*/, "") || (c[1] && c[1] !== "Time" ? c[1] : "")).trim();
        break;
      }
    }
    const HDR = /^\(|summary|allocate|duration|total|before|after|improvement|original|hours|minutes/i;
    const TOT = /^(total|waktu kerja)/i;
    const blocks: Array<{
      ti: string;
      hd: string[];
      tt: string[];
      kind: string[];
      wd: number[];
      rows: Array<{ c: (string | number)[]; t: string; rep?: number[] }>;
    }> = [];
    const used = new Set<string>();
    const NM: Array<[RegExp, string]> = [
      [/^no$/i, "No"],
      [/^job desc$/i, "Job description"],
      [/^detail job desc$/i, "Detail"],
      [/^jenis pekerjaan$/i, "Work type"],
      [/^frekuensi$/i, "Frequency"],
      [/^estimasi waktu kerja$/i, "Estimated time"],
      [/^total duration$/i, "Total duration"],
      [/^duration$/i, "Duration"],
      [/^monthly summary$/i, "Monthly summary"],
      [/^allocate to intern$/i, "Allocated to intern"],
      [/^total hours$/i, "Total hours"],
      [/^original$/i, "Original"],
      [/^bp summary$/i, "BP summary"],
      [/^notes$/i, "Notes"],
      [/^remarks$/i, "Remarks"],
      [/^improvement$/i, "Improvement"],
    ];
    const nice = (p: string) => {
      p = tx(p)
        .replace(/\(in minutes\)/i, "(minutes)")
        .replace(/\(in hours?\)/i, "(hours)")
        .replace(/^\(before improvement\)$/i, "Before improvement")
        .replace(/^\(after improvement\)$/i, "After improvement");
      for (const [re, t] of NM) if (re.test(p)) return t;
      return p;
    };
    hs.forEach((hr, hi) => {
      const st: number[] = [];
      R[hr].forEach((v, i) => {
        if (v === "No") st.push(i);
      });
      const nxt = hs[hi + 1] ?? R.length;
      st.forEach((s, si) => {
        const e = st[si + 1] ?? w;
        let nh = 1;
        while (nh < 4 && hr + nh < nxt) {
          const r = hr + nh;
          let first = false;
          let num = false;
          let txt = true;
          let any = false;
          for (let i = s; i < Math.min(s + 6, e); i++) if (g(r, i) !== "") first = true;
          if (first) break;
          for (let i = s; i < e; i++) {
            const v = g(r, i);
            if (v === "") continue;
            any = true;
            if (typeof v === "number") num = true;
            else if (!HDR.test(tx(v))) txt = false;
          }
          if (!any || num || !txt) break;
          nh++;
        }
        const body: Array<{ r: number; c: (string | number)[] }> = [];
        for (let r = hr + nh; r < nxt; r++) {
          const c: (string | number)[] = [];
          for (let i = s; i < e; i++) c.push(g(r, i));
          if (c.some((v) => v !== "")) body.push({ r, c });
        }
        const one = (x: { c: (string | number)[] }) =>
          x.c.filter((v) => v !== "").length <= 1 && !x.c.some((v) => /^total$/i.test(tx(v)));
        while (body.length && one(body[body.length - 1]) && hi < hs.length - 1) body.pop();
        const keep: number[] = [];
        for (let i = s; i < e; i++) {
          let h = false;
          for (let r = hr; r < hr + nh; r++) if (tx(g(r, i)) !== "") h = true;
          if (h || body.some((x) => x.c[i - s] !== "")) keep.push(i);
        }
        const top: Record<number, string> = {};
        let last = "";
        keep.forEach((i) => {
          const t = tx(g(hr, i));
          if (t) {
            last = t;
            top[i] = t;
          } else if (last && keep.includes(i - 1)) {
            top[i] = last;
          } else {
            last = "";
            top[i] = "";
          }
        });
        const hd: string[] = [];
        const tt: string[] = [];
        keep.forEach((i) => {
          const parts = [top[i]];
          for (let r = hr + 1; r < hr + nh; r++) parts.push(tx(g(r, i)));
          const org = parts.filter(Boolean);
          const out: string[] = [];
          org.map(nice).forEach((p) => {
            if (p[0] === "(" && out.length) out[out.length - 1] += " " + p;
            else if (!out.length || out[out.length - 1].toLowerCase() !== p.toLowerCase()) out.push(p);
          });
          hd.push(out.join("\n"));
          tt.push(org.join(" / "));
        });
        for (let r = hr; r < hr + nh; r++) keep.forEach((i) => used.add(r + ":" + i));
        body.forEach((x) => keep.forEach((i) => used.add(x.r + ":" + i)));
        const kind = keep.map((i, j) => {
          const v = body.map((x) => x.c[i - s]).filter((z) => z !== "");
          const n = v.length && v.filter((z) => typeof z === "number").length / v.length > 0.6;
          return j === 0 && hd[0] === "No"
            ? "k"
            : n
            ? "n"
            : /^Detail/.test(hd[j])
            ? "d"
            : /Notes|Remarks|^Improvement/.test(hd[j])
            ? "w"
            : /^Job description/.test(hd[j])
            ? "j"
            : /^Work type/.test(hd[j])
            ? "m"
            : "t";
        });
        const widthMap: Record<string, number> = {
          k: 48,
          n: 104,
          d: 420,
          w: 300,
          j: 170,
          m: 112,
          t: 170,
        };
        const wd = kind.map((k) => widthMap[k] || 170);
        let ti = "";
        for (const r of [hr - 1, hr - 2]) {
          for (let i = s; i < e && !ti; i++) {
            const v = g(r, i);
            if (typeof v === "string" && tx(v) && !/^\(/.test(tx(v))) ti = tx(v);
          }
          if (ti) break;
        }
        const rows = body.map((x) => {
          const c = keep.map((i) => x.c[i - s]);
          const ne = c.filter((v) => v !== "");
          const first = ne.find((v) => typeof v === "string");
          return {
            c,
            t:
              ne.length === 1 && typeof ne[0] === "string" && !TOT.test(tx(ne[0]))
                ? "s"
                : c.some((v) => /^total$/i.test(tx(v))) || (first !== undefined && TOT.test(tx(first)))
                ? "t"
                : "",
          };
        });
        if (rows.length) blocks.push({ ti: ti || "Table " + (blocks.length + 1), hd, tt, kind, wd, rows });
      });
    });
    const cnt: Record<string, number> = {};
    blocks.forEach((x) => (cnt[x.ti] = (cnt[x.ti] || 0) + 1));
    const seen: Record<string, number> = {};
    blocks.forEach((x) => {
      if (cnt[x.ti] > 1) {
        seen[x.ti] = (seen[x.ti] || 0) + 1;
        x.ti += " · " + seen[x.ti];
      }
    });
    return { blocks, tm, used, hs };
  }

  async function openF(k: string, role: string) {
    let d = XCache[k];
    if (!d) {
      $("#fmt").textContent = role;
      $("#fmi").innerHTML = "";
      $("#fmb").innerHTML = '<div class="hint" style="padding:24px">Loading workload file from database...</div>';
      $("#fm").classList.add("on");
      try {
        d = (await apiJson(`/api/workload-files/${encodeURIComponent(k)}`, "GET")) as WorkloadFileData;
        XCache[k] = d;
      } catch {
        $("#fmb").innerHTML = '<div class="hint" style="padding:24px">Failed to load workload file.</div>';
        return;
      }
    }
    const P = parseF(d);
    const B = P.blocks;
    const ch = (a: string, b: string) => (b ? `<span class="ch"><i>${a}</i>${esc(b)}</span>` : "");
    $("#fmt").textContent = role;
    $("#fmi").innerHTML =
      ch("File", d.fl) +
      ch("Sheet", d.sh) +
      ch("Name", d.nm) +
      ch("Job title in file", d.jt) +
      ch("Date", P.tm && P.tm !== "X" ? P.tm : "") +
      ch("Note", d.note || "");
    const fb = $("#fmb");
    if (!B.length) {
      fb.innerHTML = '<div class="hint" style="padding:24px">The table structure was not found in this sheet.</div>';
      $("#fm").classList.add("on");
      return;
    }
    B.forEach((b) => {
      let prev: { c: (string | number)[]; t: string; rep?: number[] } | null = null;
      b.rows.forEach((r) => {
        r.rep = [];
        if (r.t === "s") return;
        if (prev) {
          [0, 1].forEach((j) => {
            if (
              j < b.kind.length &&
              (b.kind[j] === "k" || b.kind[j] === "j") &&
              r.c[j] !== "" &&
              r.c[j] === prev!.c[j]
            ) {
              r.rep![j] = 1;
            }
          });
        }
        prev = r;
      });
    });
    let cur = 0;
    let q = "";
    fb.innerHTML =
      (B.length > 1
        ? '<div class="nv">' + B.map((b, i) => `<button data-b="${i}">${esc(b.ti)}</button>`).join("") + "</div>"
        : `<div class="nv"><span class="one">${esc(B[0].ti)}</span></div>`) +
      `<div class="ft"><input type="search" id="fq" placeholder="Search in this table"><span class="mu" id="fc"></span><span class="lgk"><span><i class="sw" style="background:#cfe6dd"></i>Section</span><span><i class="sw" style="background:#e3ee9c"></i>Total</span></span></div><div class="bw" id="fw"></div>`;
    const draw = () => {
      const b = B[cur];
      const ql = q.toLowerCase();
      const n = b.hd.length;
      const rows = b.rows.filter((r) => !ql || r.c.some((v) => String(v).toLowerCase().includes(ql)));
      const c12 = (j: number) =>
        j === 0 && b.hd[0] === "No" ? " c1" : j === 1 && b.hd[1] === "Job description" ? " c2" : "";
      $("#fw").innerHTML = `<table class="bx" style="width:${b.wd.reduce((a, x) => a + x, 0)}px"><colgroup>${b.wd
        .map((x) => `<col style="width:${x}px">`)
        .join("")}</colgroup><thead><tr>${b.hd
        .map(
          (h, j) =>
            `<th class="${b.kind[j] === "n" ? "n" : ""}${c12(j)}" title="Original: ${esc(b.tt[j])}">${esc(h)}</th>`
        )
        .join("")}</tr></thead><tbody>${
        rows.length
          ? rows
              .map((r) =>
                r.t === "s"
                  ? `<tr class="s"><td colspan="${n}">${esc(r.c.find((v) => v !== ""))}</td></tr>`
                  : `<tr${r.t === "t" ? ' class="t"' : ""}>${r.c
                      .map((v, j) => `<td class="${b.kind[j]}${c12(j)}${r.rep?.[j] ? " rep" : ""}">${esc(v)}</td>`)
                      .join("")}</tr>`
              )
              .join("")
          : `<tr><td colspan="${n}" class="mu">No rows match your search.</td></tr>`
      }</tbody></table>`;
      $("#fc").textContent = `${rows.length} of ${b.rows.length} rows`;
      fb.querySelectorAll<HTMLButtonElement>(".nv button").forEach((x, i) => x.classList.toggle("on", i === cur));
      $("#fw").scrollTop = 0;
    };
    fb.querySelectorAll<HTMLButtonElement>(".nv button").forEach((x) => {
      x.onclick = () => {
        cur = +(x.dataset.b || 0);
        draw();
      };
    });
    const fq = $("#fq") as HTMLInputElement;
    fq.oninput = (e) => {
      q = (e.target as HTMLInputElement).value;
      draw();
    };
    draw();
    $("#fm").classList.add("on");
  }

  $("#fmc").onclick = () => $("#fm").classList.remove("on");
  $("#fm").onclick = (e) => {
    if ((e.target as HTMLElement).id === "fm") $("#fm").classList.remove("on");
  };
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape") $("#fm").classList.remove("on");
    },
    { signal }
  );

  // ---------- Explorer helper
  function explorer(
    p: string,
    cols: Array<[string, string, string?]>,
    extra?: (rows: Array<RoleRow & { delta: number | null }>) => void
  ) {
    const S: Record<string, string | number | null> = {
      q: "",
      report: "all",
      division: "all",
      department: "all",
      status: "all",
      k: null,
      d: -1,
    };
    const ctl = $("#" + p + "c");
    const tb =
      (document.getElementById(p + "t") as HTMLTableElement | null) ||
      (ctl.nextElementSibling!.querySelector("table") as HTMLTableElement);
    const sel = (k: keyof RoleRow, l: string) =>
      `<select data-k="${k}"><option value="all">${l}</option>${[...new Set(allRoles.map((x) => x[k]))]
        .map((v) => `<option>${v}</option>`)
        .join("")}</select>`;
    ctl.innerHTML =
      sel("report", "All reports") +
      sel("division", "All divisions") +
      sel("department", "All departments") +
      sel("status", "All status") +
      '<input placeholder="Search job title, division or department"><button class="btn">Reset</button>';

    const draw = () => {
      const qStr = String(S.q || "");
      const rows = allRoles
        .filter(
          (x) =>
            (["report", "division", "department", "status"] as const).every(
              (k) => S[k] === "all" || x[k] === S[k]
            ) && `${x.role} ${x.division} ${x.department}`.toLowerCase().includes(qStr)
        )
        .map((x) => ({
          ...x,
          delta: x.before === null || x.after === null ? null : x.before - x.after,
        }));
      if (S.k) {
        const key = String(S.k) as keyof (RoleRow & { delta: number | null });
        const dir = Number(S.d);
        rows.sort((a, b) => {
          const x = a[key];
          const y = b[key];
          if (x == null && y == null) return 0;
          if (x == null) return 1;
          if (y == null) return -1;
          return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))) * dir;
        });
      }
      const cell = (c: [string, string, string?], x: RoleRow & { delta: number | null }) => {
        const v = x[c[0] as keyof typeof x];
        return c[2] === "n"
          ? v == null
            ? "—"
            : f2(v as number)
          : c[2] === "d"
          ? v == null
            ? "—"
            : `<span class="${(v as number) > 0 ? "ok" : (v as number) < 0 ? "bad" : ""}">${f2(v as number)}</span>`
          : c[2] === "s"
          ? `<span class="pill${v === "DONE" ? "" : " w"}">${v || "—"}</span>`
          : c[2] === "f"
          ? v
            ? `<button class="btn fb" data-fk="${v}" data-r="${esc(x.role)}">Lihat file</button>`
            : `<span class="pill w">Not available</span>`
          : c[2] === "b"
          ? `<b>${v}</b>`
          : String(v ?? "");
      };
      tb.innerHTML = `<thead><tr>${cols
        .map((c) => `<th data-k="${c[0]}">${c[1]}${S.k === c[0] ? (Number(S.d) > 0 ? " ▲" : " ▼") : ""}</th>`)
        .join("")}</tr></thead><tbody>${rows
        .map((x) => `<tr>${cols.map((c) => `<td>${cell(c, x)}</td>`).join("")}</tr>`)
        .join("")}</tbody>`;
      $("#" + p + "n").textContent = `${rows.length} roles`;
      extra?.(rows);
    };

    ctl.addEventListener(
      "input",
      (e) => {
        const t = e.target as HTMLInputElement | HTMLSelectElement;
        if (t.tagName === "SELECT") S[t.dataset.k!] = t.value;
        else S.q = t.value.toLowerCase();
        draw();
      },
      { signal }
    );
    ctl.querySelector<HTMLButtonElement>("button")!.onclick = () => {
      Object.assign(S, { q: "", report: "all", division: "all", department: "all", status: "all" });
      ctl.querySelectorAll<HTMLSelectElement>("select").forEach((s) => (s.value = "all"));
      ctl.querySelector<HTMLInputElement>("input")!.value = "";
      draw();
    };
    tb.addEventListener(
      "click",
      (e) => {
        const target = e.target as HTMLElement;
        const fb = target.closest<HTMLButtonElement>(".fb");
        if (fb) {
          void openF(fb.dataset.fk!, fb.dataset.r!);
          return;
        }
        const h = target.closest<HTMLTableCellElement>("th");
        if (!h || !h.dataset.k) return;
        S.d = S.k === h.dataset.k ? -Number(S.d) : 1;
        S.k = h.dataset.k;
        draw();
      },
      { signal }
    );
    draw();
  }

  // ---------- Sidebar & Tab Navigation
  let enterJd: (() => void) | null = null;
  let enterIm: (() => void) | null = null;

  const TABS_NAV: Array<[string, string, string]> = [
    [
      "overview",
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/></svg>',
      "Executive Overview",
    ],
    [
      "shadow",
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6M18 14.4c1.8.8 3 2.6 3 5.6"/></svg>',
      "Shadowing Progress",
    ],
    [
      "workload",
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2.5h6"/></svg>',
      "Workload Analysis",
    ],
    [
      "alignment",
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M10 12h6M10 16h6"/></svg>',
      "JD & Juknis Alignment",
    ],
    [
      "improve",
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.4.4.6.9.6 1.4V16h6v-.8c0-.5.2-1 .6-1.4A6 6 0 0 0 12 3z"/></svg>',
      "Improvement & Benefits",
    ],
    [
      "impmon",
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h18M6 16V9M11 16V5M16 16v-5M21 16V8"/></svg>',
      "Improvement Monitoring",
    ],
    [
      "plan",
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/></svg>',
      "2027 Plan",
    ],
  ];

  $("#side").innerHTML =
    `<div class="side-head"><div class="brand">SOP · KPI DASHBOARD</div><button type="button" class="side-toggle" id="sideToggle" aria-label="Collapse sidebar" title="Collapse sidebar">«</button></div>` +
    TABS_NAV.map(
      (t) => `<button data-go="${t[0]}" title="${t[2]}"><span>${t[1]}</span><em class="nav-label">${t[2]}</em></button>`
    ).join("") +
    `<div class="foot">KPI Report 2026–2027</div>`;

  const dashRoot = document.querySelector<HTMLElement>(".kcg-dash-root");
  const sideToggle = $("#sideToggle") as HTMLButtonElement | null;
  const applyCollapsed = (collapsed: boolean) => {
    if (!dashRoot || !sideToggle) return;
    dashRoot.classList.toggle("side-collapsed", collapsed);
    sideToggle.textContent = collapsed ? "»" : "«";
    sideToggle.title = collapsed ? "Expand sidebar" : "Collapse sidebar";
    sideToggle.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
  };
  try {
    if (localStorage.getItem("kcg-side-collapsed") === "1") applyCollapsed(true);
  } catch {
    // ignore
  }
  if (sideToggle && dashRoot) {
    sideToggle.onclick = () => {
      const next = !dashRoot.classList.contains("side-collapsed");
      applyCollapsed(next);
      try {
        localStorage.setItem("kcg-side-collapsed", next ? "1" : "0");
      } catch {
        // ignore
      }
    };
  }

  function show(id: string) {
    if (!TABS_NAV.some((t) => t[0] === id) && id !== "jdjuknis") id = "overview";
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("on", t.id === id));
    document.querySelectorAll<HTMLButtonElement>(".side button[data-go]").forEach((b) =>
      b.classList.toggle("on", b.dataset.go === (id === "jdjuknis" ? "alignment" : id))
    );
    window.scrollTo(0, 0);
    if (id === "jdjuknis" && enterJd) enterJd();
    if (id === "impmon" && enterIm) enterIm();
  }

  document.addEventListener(
    "click",
    (e) => {
      const g = (e.target as HTMLElement).closest<HTMLElement>("[data-go]");
      if (g && g.dataset.go) window.location.hash = g.dataset.go;
    },
    { signal }
  );
  window.addEventListener("hashchange", () => show(window.location.hash.slice(1)), { signal });

  // ---------- Overview
  donut(
    $("#hr"),
    [
      { l: "Completed", v: shData.completed },
      { l: "In progress", v: shData.progress },
    ],
    ["91.2%", "Complete"],
    0
  );
  $("#ovc").innerHTML =
    kp("Shadowing completed", 31, "of 34 PIC", 0, "✅", "shadow") +
    kp("Head Office", 18, "PIC completed", 1, "🏢", "shadow") +
    kp("Store Operations", 15, "PIC in shadowing", 2, "🏬", "shadow") +
    kp("Total improvements", 327, "67 process · 260 JD & Juknis", 3, "💡", "improve");
  bars($("#ovs"), [
    { l: "Completed", v: 31 },
    { l: "In progress", v: 3 },
  ]);
  bars($("#ovi"), [
    { l: "Process Improve", v: 67 },
    { l: "JD & Juknis", v: 260 },
  ]);
  donut(
    $("#d1"),
    [
      { l: "Process Improve", v: 67 },
      { l: "JD & Juknis", v: 260 },
    ],
    ["327", "Items"]
  );
  donut(
    $("#d2"),
    [
      { l: "Completed", v: 31 },
      { l: "In progress", v: 3 },
    ],
    ["91.2%", "Complete"]
  );
  $("#jr").innerHTML = flow([
    ["1", "Job Shadowing", "Observe roles, responsibilities and actual activities"],
    ["2", "Workload Analysis", "Compare monthly workload before and after"],
    ["3", "JD & Juknis Alignment", "Identify reflected and missing documentation"],
    ["4", "Process Improvement", "Build efficiency, control and standardization initiatives"],
  ]);

  // ---------- Shadowing
  $("#shc").innerHTML =
    kp("Total PIC", 34, "In scope", 0, "") +
    kp("Completed", 31, "91.2% · 31 of 34 PIC", 1, "") +
    kp("In progress", 3, "All in Store Operations CK", 2, "");
  bars($("#shb"), [
    { l: "Completed", v: 31 },
    { l: "In progress", v: 3 },
  ]);
  bars($("#dvb"), [
    { l: "Legal", v: 1 },
    { l: "Finance", v: 2 },
    { l: "Operation Store", v: 15 },
    { l: "Pomelo", v: 16 },
  ]);
  explorer("rs", [
    ["report", "Report"],
    ["division", "Division"],
    ["department", "Department"],
    ["role", "Job Title", "b"],
    ["status", "Status", "s"],
    ["fk", "File", "f"],
  ]);

  // ---------- Workload
  explorer(
    "wk",
    [
      ["report", "Report"],
      ["division", "Division"],
      ["department", "Department"],
      ["role", "Job Title", "b"],
      ["status", "Status", "s"],
      ["before", "Before (h/mo)", "n"],
      ["after", "After (h/mo)", "n"],
      ["delta", "Change (h/mo)", "d"],
    ],
    (rows) => {
      const v = rows.filter((x) => x.before !== null && x.after !== null);
      const b = sum(v.map((x) => x.before));
      const a = sum(v.map((x) => x.after));
      const d = b - a;
      const rate = b ? (d / b) * 100 : 0;
      const avgB = v.length ? b / v.length : 0;
      const avgA = v.length ? a / v.length : 0;
      const imp = v.filter((x) => (x.after ?? 0) < (x.before ?? 0)).length;
      $("#wkk").innerHTML =
        kp("Roles analyzed", v.length, "Roles with before and after data", 0, "👤") +
        kp("Avg. workload / role", f(avgB) + " → " + f(avgA) + " h/mo", "Average per role per month", 1, "⏱️") +
        kp("Roles with reduction", imp + " / " + v.length, "Workload is lower after improvement", 2, "📉") +
        kp(
          "Avg. reduction / role",
          f(v.length ? d / v.length : 0) + " h/mo",
          f(rate) + "% change in total workload",
          3,
          "🎯"
        );
      const ch = [...v]
        .map((x) => ({ ...x, dl: (x.before ?? 0) - (x.after ?? 0) }))
        .sort((x, y) => y.dl - x.dl)
        .slice(0, 10);
      const m = Math.max(1, ...ch.flatMap((x) => [x.before ?? 0, x.after ?? 0]));
      $("#wkb").innerHTML = ch.length
        ? ch
            .map(
              (x) =>
                `<div class="br"><span style="font-weight:700">${x.role}</span><div style="display:grid;gap:4px"><div class="tr"><i data-w="${((x.before ?? 0) / m) * 100}" style="width:0;background:#087f87"></i></div><div class="tr"><i data-w="${((x.after ?? 0) / m) * 100}" style="width:0;background:#c4d64b"></i></div></div><b>${f(x.before)}<br><small class="mu">${f(x.after)} h/mo</small></b></div>`
            )
            .join("")
        : '<div class="hint">No numeric data for this filter.</div>';
      go($("#wkb"));
      $("#wki").textContent = v.length
        ? `${imp} of ${v.length} roles have lower workload after improvement. Average workload per role changed from ${f(avgB)} to ${f(avgA)} hours per month. This shows a change in workload, not necessarily higher productivity.`
        : "No rows have both before and after values for this filter.";
    }
  );

  // ---------- Alignment
  const tot = (r: RoleRow[], k: keyof RoleRow) => sum(r.map((x) => x[k] as string));
  const H_ROLES = D.ho;
  const S_ROLES = D.ops;
  $("#alc").innerHTML =
    kp("JD reflected", tot(allRoles, "jd_yes"), `HO ${tot(H_ROLES, "jd_yes")} · Store ${tot(S_ROLES, "jd_yes")}`, 0, "📄") +
    kp("JD not reflected", tot(allRoles, "jd_no"), `HO ${tot(H_ROLES, "jd_no")} · Store ${tot(S_ROLES, "jd_no")}`, 1, "⚠️") +
    kp(
      "Juknis reflected",
      tot(allRoles, "juknis_yes"),
      `HO ${tot(H_ROLES, "juknis_yes")} · Store ${tot(S_ROLES, "juknis_yes")} (marked “-”)`,
      2,
      "📘"
    ) +
    kp(
      "Juknis missing / not reflected",
      tot(H_ROLES, "juknis_no"),
      "HO " + tot(H_ROLES, "juknis_no") + " · Store: 12 roles marked “Tidak memiliki Juknis”",
      3,
      "🚧"
    );
  stack($("#jdb"), im.jd);
  stack($("#jkb"), im.juknis);

  // ---------- Improvement
  $("#imc").innerHTML =
    kp("Total improvement", 327, "All recorded items", 0, "💡") +
    kp("Process improve", 67, "20.5% of total", 1, "⚙️") +
    kp("JD & Juknis", 260, "79.5% of total", 2, "📋") +
    kp("Benefit categories", 6, "Benefit tag groups", 3, "🏷️");
  tbl(
    $("#t1"),
    ["Type", "Count", "Share"],
    [
      ["<b>Process Improve</b>", 67, pc(67, 327) + "%"],
      ["<b>JD & Juknis</b>", 260, pc(260, 327) + "%"],
      ["Total", 327, "100.0%"],
    ]
  );
  const bn = Object.entries(im.benefits);
  tbl(
    $("#t2"),
    ["Benefit", "Count", "Share"],
    [...bn.map(([k, v]) => [k, v, pc(v, 282) + "%"]), ["Total", 282, "100.0%"]]
  );
  tbl(
    $("#t3"),
    ["Category", "PIC count", "Share"],
    [
      ["JD – not reflected", 73, pc(73, 260) + "%"],
      ["Juknis – not reflected / no Juknis yet", 187, pc(187, 260) + "%"],
      ["Total", 260, "100.0%"],
    ]
  );
  bars(
    $("#bnb"),
    bn.map(([l, v]) => ({ l, v }))
  );
  const dp = (m: "departments" | "divisions") =>
    bars(
      $("#dpb"),
      Object.entries(im[m]).map(([l, v]) => ({ l, v }))
    );
  dp("departments");
  document.querySelectorAll<HTMLButtonElement>("[data-m]").forEach((b) => {
    b.onclick = () => {
      document.querySelectorAll<HTMLButtonElement>("[data-m]").forEach((x) => x.classList.toggle("on", x === b));
      dp(b.dataset.m as "departments" | "divisions");
    };
  });
  donut(
    $("#d3"),
    bn.map(([l, v]) => ({ l, v })),
    ["282", "Tags"]
  );
  donut(
    $("#d4"),
    [
      { l: "Process Improve", v: 67 },
      { l: "JD & Juknis", v: 260 },
    ],
    ["327", "Total"]
  );
  bars($("#jdc"), [{ l: "JD – not reflected", v: 73, t: `73 (${pc(73, 260)}%)` }], { max: 260 });
  bars(
    $("#jkc"),
    [{ l: "Juknis – not reflected / no Juknis yet", v: 187, t: `187 (${pc(187, 260)}%)`, c: "#c4d64b" }],
    { max: 260 }
  );

  // ---------- 2027 Plan
  $("#plc").innerHTML =
    kp("Total employee population", K.population, "PIC", 0, "🧑‍🤝‍🧑") +
    kp("Completed in 2026", K.done2026, "PIC counted toward baseline", 1, "✅") +
    kp("Remaining population", K.remaining, "PIC for future coverage", 2, "📌") +
    kp("Team structure", "2 PIC", "OD team capacity basis", 3, "🧩");
  $("#plf").innerHTML = flow([
    ["1", "Total employee population", K.population + " PIC"],
    ["2", "Completed in 2026", K.done2026 + " PIC counted toward baseline"],
    ["3", "Remaining population", K.remaining + " PIC for future coverage"],
    ["4", "Remaining after 2027", `Option A ${K.optionA.remaining} PIC · Option B ${K.optionB.remaining} PIC`],
  ]);
  $("#plo").innerHTML = (
    [
      ["A", K.optionA],
      ["B", K.optionB],
    ] as const
  )
    .map(
      ([n, o], i) =>
        `<div class="pn" style="border-top:4px solid ${COLORS[i]}"><h3>Option ${n} · ${o.perPerson} PIC per OD PIC</h3><div class="big">${o.team} PIC/year</div><div id="oc${n}"></div><p class="mu">Monthly target/person: ${o.monthly} PIC</p><p class="mu">Remaining after 2027: ${o.remaining} PIC</p><span class="pill">Estimated completion: ${o.timeline}</span></div>`
    )
    .join("");
  (
    [
      ["A", K.optionA],
      ["B", K.optionB],
    ] as const
  ).forEach(([n, o]) => bars($("#oc" + n), [{ l: "Annual coverage", v: o.coverage, t: o.coverage + "%" }], { max: 100 }));
  bars($("#pb1"), [
    { l: "Option A", v: K.optionA.team },
    { l: "Option B", v: K.optionB.team },
  ]);
  bars($("#pb2"), [
    { l: "Remaining population", v: K.remaining, c: "#8fa3a5" },
    { l: "After 2027 · Option A", v: K.optionA.remaining, c: COLORS[0] },
    { l: "After 2027 · Option B", v: K.optionB.remaining, c: COLORS[1] },
  ]);

  // =========================================================================
  // MODULE 2: JD & Juknis Follow-up (Backed by MySQL via Next.js API Routes)
  // =========================================================================
  const jmNum = (x: string) => {
    const n = parseInt(x, 10);
    return Number.isNaN(n) ? 0 : n;
  };
  const SRC = (
    [
      ["HO", D.ho],
      ["Store", D.ops],
    ] as Array<[string, RoleRow[]]>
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

  (() => {
    interface JdRecord {
      id: string;
      type: string;
      rep: string;
      div: string;
      dep: string;
      role: string;
      n?: number;
      of?: number;
      finding: string;
      added?: number;
    }

    const E = (s: unknown) =>
      String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
    const ST = [
      "Not Yet Contacted",
      "Waiting for Confirmation",
      "No Update Required",
      "Update Required",
      "In Progress",
      "Submitted to OD",
      "Verified & Completed",
    ];
    const PG = [0, 15, 100, 30, 55, 80, 100];
    const SCOL = ["#8fa3a5", "#d7ad5a", "#6c9f97", "#2bb5b0", "#087f87", "#3d6f9e", "#c4d64b"];
    const VER = ["Pending Review", "Revision Required", "Verified & Completed"];
    const NOA = "No Action Required";
    const ACT: Record<string, string[]> = {
      JD: ["Revise Existing Job Description", "Create New Job Description", NOA],
      Juknis: ["Revise Existing Juknis", "Create New Juknis", NOA],
    };
    const CURL = [
      "Not reflected (baseline)",
      "Not reflected (baseline)",
      "Confirmed still relevant",
      "Needs update",
      "Being revised",
      "Submitted for OD review",
      "Updated & verified",
    ];
    const AV = ["Not specified", "Available", "Not Available"];

    const BASE: JdRecord[] = [];
    {
      let a = 0;
      let b = 0;
      SRC.forEach(([rep, div, dep, role, jd, jk]) => {
        for (let k = 1; k <= jd; k++) {
          BASE.push({
            id: "JD-" + String(++a).padStart(3, "0"),
            type: "JD",
            rep,
            div,
            dep,
            role,
            n: k,
            of: jd,
            finding: "Not Reflected (Tidak Tercermin)",
          });
        }
        for (let k = 1; k <= jk; k++) {
          BASE.push({
            id: "JK-" + String(++b).padStart(3, "0"),
            type: "Juknis",
            rep,
            div,
            dep,
            role,
            n: k,
            of: jk,
            finding: "Not Reflected / Not Yet Available (Tidak Memiliki Juknis / Tidak Tercermin)",
          });
        }
      });
    }

    let T: { ed: Record<string, JdEditPayload>; added: JdAddedRecord[] } = {
      ed: JSON.parse(JSON.stringify(bootstrap.jdTracking.ed || {})),
      added: JSON.parse(JSON.stringify(bootstrap.jdTracking.added || [])),
    };

    const dirtyIds = new Set<string>();
    const flushDirty = () => {
      const ids = [...dirtyIds];
      dirtyIds.clear();
      ids.forEach((id) => {
        apiJson(`/api/jd-juknis/${encodeURIComponent(id)}`, "PUT", T.ed[id] || {}).catch((err) => {
          console.error(err);
          showToast("Failed to save JD/Juknis update to MySQL database");
        });
      });
    };

    const today = () => new Date().toLocaleDateString("en-CA");
    const all = (): JdRecord[] => [...BASE, ...T.added];
    const ed = (r: JdRecord): JdEditPayload => T.ed[r.id] || (T.ed[r.id] = {});
    const g = (r: JdRecord, k: keyof JdEditPayload): string => String((T.ed[r.id] || {})[k] || "");
    const byId = (id: string) => all().find((x) => x.id === id);
    const stat = (r: JdRecord) => g(r, "st") || ST[0];
    const si = (r: JdRecord) => ST.indexOf(stat(r));
    const isDone = (r: JdRecord) => si(r) === 2 || si(r) === 6;
    const overdue = (r: JdRecord) => !isDone(r) && !!g(r, "tgt") && g(r, "tgt") < today();
    const dstr = (t?: string) => (t ? new Date(t).toLocaleDateString("en-CA") : "—");
    const toast = showToast;
    const opt = (a: string[], v: string, ph?: string) =>
      (ph ? `<option value="">${ph}</option>` : "") +
      a.map((o) => `<option value="${E(o)}"${o === v ? " selected" : ""}>${E(o)}</option>`).join("");

    function log(r: JdRecord, field: string, a: string, b: string, n?: string) {
      const e = ed(r);
      (e.h = e.h || []).push({ t: new Date().toISOString(), f: field, a, b, n: n || "" });
      e.upd = new Date().toISOString();
      dirtyIds.add(r.id);
    }

    function setF(r: JdRecord, k: Exclude<keyof JdEditPayload, "h">, v: string, label?: string, note?: string) {
      const e = ed(r);
      const old = String(e[k] || "");
      if (old === v) return;
      if (v === "") delete e[k];
      else e[k] = v;
      log(r, label || k, old, v, note);
    }

    function setStatus(r: JdRecord, ns: string, note?: string) {
      const cs = stat(r);
      const miss: string[] = [];
      if (ns === cs) {
        if (note) {
          log(r, "Note", "", "", note);
          flushDirty();
        }
        return null;
      }
      if (ns === ST[6] && g(r, "ver") !== VER[2]) {
        return "Verified & Completed needs OD approval. Use “OD Verification” after the department submits the document.";
      }
      if (ns === ST[4]) {
        if (!g(r, "pic")) miss.push("Department PIC");
        if (!g(r, "tgt")) miss.push("Target completion date");
        if (!g(r, "act") || g(r, "act") === NOA) miss.push("Action required (follow-up form)");
      }
      if (ns === ST[5]) {
        if (!g(r, "pic")) miss.push("Department PIC");
        if (!g(r, "link")) miss.push("Latest document link");
      }
      if (miss.length) return "Required before “" + ns + "”: " + miss.join(", ") + ".";
      if (ns === ST[2]) {
        if (g(r, "q3") !== "No") setF(r, "q3", "No", "Update required?");
        if (g(r, "act") !== NOA) setF(r, "act", NOA, "Action required");
      }
      if (ns === ST[3] && g(r, "q3") !== "Yes") setF(r, "q3", "Yes", "Update required?");
      if (cs === ST[0] && !g(r, "fu")) setF(r, "fu", today(), "Follow-up date");
      setF(r, "st", ns, "Status", note);
      if (ns === ST[5]) {
        setF(r, "ver", VER[0], "OD verification");
        setF(r, "vdate", "", "Verification date");
      }
      if (cs === ST[6]) setF(r, "ver", "", "OD verification");
      flushDirty();
      return null;
    }

    const reqUpd = (r: JdRecord) => {
      const i = si(r);
      return i >= 3 && i !== 2 ? "Yes" : i === 2 ? "No" : g(r, "q3") || "—";
    };
    const result = (r: JdRecord) => {
      const i = si(r);
      if (i === 0) return "—";
      if (i === 1) return "Awaiting department response";
      if (g(r, "q3") === "No" || i === 2) return "Confirmed relevant — no update required";
      if (g(r, "q3") === "Yes") return g(r, "act") || "Update required";
      return "—";
    };
    const newJk = (r: JdRecord) => (g(r, "act") === "Create New Juknis" ? "Yes" : g(r, "act") ? "No" : "—");
    const comp = (r: JdRecord) =>
      si(r) === 6 ? "Verified" : si(r) === 2 ? "Completed (no update)" : overdue(r) ? "Overdue" : "Outstanding";

    function M(L: JdRecord[]) {
      const c = ST.map((_, i) => L.filter((r) => si(r) === i).length);
      const t = L.length;
      const done = c[2] + c[6];
      const req = c[3] + c[4] + c[5] + c[6];
      return {
        c,
        t,
        done,
        ver: c[6],
        nur: c[2],
        wait: c[1],
        ur: c[3],
        ip: c[4],
        sub: c[5],
        nyc: c[0],
        req,
        fr: t ? (done / t) * 100 : 0,
        vr: t ? (c[6] / t) * 100 : 0,
        up: req ? ((c[4] + c[5]) / req) * 100 : 0,
        out: t - done,
        od: L.filter(overdue).length,
      };
    }

    const grp = <T,>(L: T[], fn: (r: T) => string) =>
      L.reduce<Record<string, T[]>>((o, r) => ((o[fn(r)] = o[fn(r)] || []).push(r), o), {});

    interface ViewState {
      f: (r: JdRecord) => boolean;
      q: string;
      dep: string;
      pos: string;
      pic: string;
      st: string;
      typ: string;
      od: string;
      k: string | null;
      d: number;
    }

    const V: Record<string, ViewState> = {
      jd: { f: (r) => r.type === "JD", q: "", dep: "all", pos: "all", pic: "all", st: "all", typ: "all", od: "all", k: null, d: 1 },
      juknis: { f: (r) => r.type === "Juknis", q: "", dep: "all", pos: "all", pic: "all", st: "all", typ: "all", od: "all", k: null, d: 1 },
      tracker: { f: () => true, q: "", dep: "all", pos: "all", pic: "all", st: "all", typ: "all", od: "all", k: null, d: 1 },
    };
    let cur = "";

    const stSel = (r: JdRecord) => `<select class="s${si(r)}" data-q="st" data-id="${r.id}">${opt(ST, stat(r))}</select>`;
    const inp = (r: JdRecord, k: keyof JdEditPayload, ph: string) =>
      `<input class="ci" data-q="${k}" data-id="${r.id}" value="${E(g(r, k))}" placeholder="${ph}">`;
    const tgt = (r: JdRecord) =>
      `<input class="ci${overdue(r) ? " late" : ""}" type="date" data-q="tgt" data-id="${r.id}" value="${E(g(r, "tgt"))}">`;
    const link = (r: JdRecord) => {
      const u = g(r, "link");
      return /^https?:\/\//i.test(u) ? `<a href="${E(u)}" target="_blank" rel="noopener">Open ↗</a>` : u ? E(u) : "—";
    };
    const odChip = (r: JdRecord) =>
      g(r, "ver") ? `<span class="vc v${VER.indexOf(g(r, "ver"))}">${E(g(r, "ver"))}</span>` : "—";
    const act = (r: JdRecord) =>
      `<button class="btn sm" data-o="${r.id}">Details</button><button class="btn sm" data-o="${r.id}" data-fo="sub">Submit doc</button><small class="mu">${r.id}${r.added ? " · added" : ""}</small>`;
    const tp = (r: JdRecord) => `<span class="bd ${r.type === "JD" ? "tj" : "tk"}">${r.type}</span>`;
    const fnd = (r: JdRecord) =>
      `${E(r.finding)}${r.n ? `<div class="tg">Item ${r.n} of ${r.of} for this position</div>` : '<div class="tg">Added manually</div>'}`;
    const prg = (r: JdRecord) =>
      `<div class="pg"><div class="tr"><i style="width:${PG[si(r)]}%;background:${SCOL[si(r)]}"></i></div><small class="${overdue(r) ? "late" : ""}">${comp(r)}</small></div>`;
    const lu = (r: JdRecord) => dstr((T.ed[r.id] || {}).upd);
    const dep = (r: JdRecord) => `${E(r.dep)}${r.div ? `<div class="tg">${E(r.div)}</div>` : ""}`;
    const roleCell = (r: JdRecord) => `<b>${E(r.role)}</b>`;
    const resp = (r: JdRecord) =>
      g(r, "q1") || g(r, "q2") || g(r, "q3")
        ? `Aligned: ${g(r, "q1") || "—"}<br>Changes: ${g(r, "q2") || "—"}<br>Update: ${g(r, "q3") || "—"}`
        : "—";

    const COLS: Record<string, Array<[string, string, (r: JdRecord) => string]>> = {
      jd: [
        ["", "", act],
        ["dep", "Department", dep],
        ["role", "Job Title / Position", roleCell],
        ["fnd", "Initial Finding", fnd],
        ["fu", "Follow-up Date", (r) => g(r, "fu") || "—"],
        ["resp", "Follow-up Responses", resp],
        ["pic", "Department PIC", (r) => inp(r, "pic", "PIC")],
        ["cur", "Current Job Description Status", (r) => CURL[si(r)]],
        ["res", "Follow-up Result", result],
        ["ureq", "Update Required", reqUpd],
        ["st", "Update Status", stSel],
        ["tgt", "Target Completion Date", tgt],
        ["link", "Latest Document Link", link],
        ["ver", "OD Verification Status", odChip],
        ["lu", "Last Updated", lu],
      ],
      juknis: [
        ["", "", act],
        ["dep", "Department", dep],
        ["role", "Job Title / Position", roleCell],
        ["proc", "Process / Activity Name", (r) => inp(r, "proc", "Enter process / activity")],
        ["fnd", "Initial Finding", fnd],
        [
          "avail",
          "Existing Juknis Availability",
          (r) => `<select data-q="avail" data-id="${r.id}">${opt(AV, g(r, "avail") || AV[0])}</select>`,
        ],
        ["fu", "Follow-up Date", (r) => g(r, "fu") || "—"],
        ["resp", "Follow-up Responses", resp],
        ["pic", "Department PIC", (r) => inp(r, "pic", "PIC")],
        ["res", "Follow-up Result", result],
        ["njk", "New Juknis Required", newJk],
        ["st", "Update Status", stSel],
        ["tgt", "Target Completion Date", tgt],
        ["link", "Latest Juknis Document Link", link],
        ["ver", "OD Verification Status", odChip],
        ["lu", "Last Updated", lu],
      ],
      tracker: [
        ["", "", act],
        ["dep", "Department", dep],
        ["typ", "Document Type", tp],
        [
          "role",
          "Position / Process",
          (r) => `<b>${E(r.role)}</b>${g(r, "proc") ? `<div class="tg">${E(g(r, "proc"))}</div>` : ""}`,
        ],
        ["fnd", "Initial Finding", fnd],
        ["st", "Follow-up Status", stSel],
        ["ureq", "Update Required", reqUpd],
        ["pic", "PIC", (r) => inp(r, "pic", "PIC")],
        ["tgt", "Target Date", tgt],
        ["prog", "Completion Status", prg],
        ["ver", "OD Verification", odChip],
        ["lu", "Last Updated", lu],
      ],
    };

    const SORT: Record<string, (r: JdRecord) => string | number> = {
      resp: (r) => g(r, "q3"),
      dep: (r) => r.dep,
      role: (r) => r.role,
      typ: (r) => r.type,
      fu: (r) => g(r, "fu"),
      pic: (r) => g(r, "pic"),
      cur: si,
      st: si,
      tgt: (r) => g(r, "tgt"),
      ver: (r) => g(r, "ver"),
      lu: (r) => (T.ed[r.id] || {}).upd || "",
      prog: (r) => PG[si(r)],
      proc: (r) => g(r, "proc"),
      res: result,
      ureq: reqUpd,
      avail: (r) => g(r, "avail"),
      njk: newJk,
      link: (r) => g(r, "link"),
      fnd: (r) => r.finding,
    };

    const hay = (r: JdRecord) =>
      [r.id, r.type, r.dep, r.div, r.role, r.finding, g(r, "proc"), g(r, "pic"), g(r, "notes"), g(r, "link"), stat(r)]
        .join(" ")
        .toLowerCase();

    function selHtml(v: string) {
      const S = V[v];
      const L = all().filter(S.f);
      const u = (fn: (r: JdRecord) => string) =>
        [...new Set(L.map(fn).filter(Boolean))].sort((a, b) => a.localeCompare(b));
      const s = (k: keyof ViewState, l: string, a: string[]) =>
        `<select data-k="${k}"><option value="all">${l}</option>${a
          .map((o) => `<option value="${E(o)}"${S[k] === o ? " selected" : ""}>${E(o)}</option>`)
          .join("")}</select>`;
      return (
        s("dep", "All Departments", u((r) => r.dep)) +
        (v === "jd"
          ? s("pos", "All Positions", u((r) => r.role))
          : v === "juknis"
          ? s("pos", "All Processes", u((r) => g(r, "proc")))
          : s("typ", "All Document Types", ["JD", "Juknis"])) +
        s("pic", "All PICs", [...u((r) => g(r, "pic")), "Unassigned"]) +
        s("st", "All Statuses", ST) +
        (v === "tracker" ? s("od", "Overdue: all", ["Overdue only"]) : "")
      );
    }

    Object.keys(V).forEach((v) => {
      $("#jm-" + v).innerHTML = `<div class="ctl"><input id="jm-${v}q" placeholder="Search position, process, PIC, notes, ID..."><span class="sel" id="jm-${v}s"></span><button class="btn" data-rs="${v}">Reset filters</button></div><div class="tw"><table id="jm-${v}t"></table></div><div class="hint mt" id="jm-${v}n"></div>`;
    });

    function drawView(v: string) {
      const S = V[v];
      const L = all().filter(S.f);
      const q = S.q.toLowerCase();
      $("#jm-" + v + "s").innerHTML = selHtml(v);
      const rows = L.filter(
        (r) =>
          (S.dep === "all" || r.dep === S.dep) &&
          (S.pos === "all" || (v === "jd" ? r.role : g(r, "proc")) === S.pos) &&
          (S.typ === "all" || r.type === S.typ) &&
          (S.pic === "all" || (S.pic === "Unassigned" ? !g(r, "pic") : g(r, "pic") === S.pic)) &&
          (S.st === "all" || stat(r) === S.st) &&
          (S.od === "all" || overdue(r)) &&
          (!q || hay(r).includes(q))
      );
      if (S.k && SORT[S.k]) {
        const fn = SORT[S.k];
        rows.sort((a, b) => {
          const x = fn(a);
          const y = fn(b);
          const ex = x === "" || x == null;
          const ey = y === "" || y == null;
          if (ex) return ey ? 0 : 1;
          if (ey) return -1;
          return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))) * S.d;
        });
      }
      const C = COLS[v];
      $("#jm-" + v + "t").innerHTML = `<thead><tr>${C.map(
        (c) =>
          `<th${SORT[c[0]] ? ` data-k="${c[0]}"` : ""}>${E(c[1])}${S.k === c[0] && c[0] ? (S.d > 0 ? " ▲" : " ▼") : ""}</th>`
      ).join("")}</tr></thead><tbody>${
        rows.length
          ? rows.map((r) => `<tr>${C.map((c) => `<td>${c[2](r)}</td>`).join("")}</tr>`).join("")
          : `<tr><td colspan="${C.length}" class="mu">No records match the current filters.</td></tr>`
      }</tbody>`;
      $("#jm-" + v + "n").textContent = `Showing ${rows.length} of ${L.length} records · baseline ${L.filter((r) => !r.added).length}${
        L.some((r) => r.added) ? " + " + L.filter((r) => r.added).length + " added" : ""
      }`;
    }

    const stacked = (el: HTMLElement, rows: Array<[string, JdRecord[]]>) => {
      el.innerHTML =
        rows
          .map(([l, L]) => {
            const t = L.length || 1;
            const m = M(L);
            return `<div class="br"><span>${E(l)}</span><div class="tr">${m.c
              .map((n, i) =>
                n ? `<i data-w="${(n / t) * 100}" style="width:0;background:${SCOL[i]}" title="${ST[i]}: ${n}"></i>` : ""
              )
              .join("")}</div><b>${m.done}/${L.length}</b></div>`;
          })
          .join("") +
        `<div class="lgd">${ST.map((s, i) => `<span><i class="sw" style="background:${SCOL[i]}"></i>${s}</span>`).join("")}</div><div class="hint">Right-hand figure: follow-up completed / records.</div>`;
      go(el);
    };

    function ctx() {
      const A = all();
      const dg = grp(A, (r) => r.dep);
      const od = A.filter(overdue)
        .map((r): [JdRecord, number] => [
          r,
          Math.round((new Date(today()).getTime() - new Date(g(r, "tgt")).getTime()) / 864e5),
        ])
        .sort((a, b) => b[1] - a[1]);
      return {
        A,
        m: M(A),
        dg,
        dk: Object.keys(dg).sort(),
        od,
        noT: A.filter((r) => !isDone(r) && !g(r, "tgt")).length,
        jd: M(A.filter((r) => r.type === "JD")),
        jk: M(A.filter((r) => r.type === "Juknis")),
      };
    }

    function renderMain() {
      const { A, m } = ctx();
      const bj = BASE.filter((r) => r.type === "JD").length;
      const bk = BASE.length - bj;
      const add = A.length - BASE.length;
      const rc = A.filter((r) => g(r, "ver")).length;
      const html = `<div class="hd" style="margin:0 0 12px"><div><h3 style="margin:0 0 4px">JD &amp; Juknis follow-up</h3><div class="hint">Baseline findings and current follow-up progress${
        add ? ` · +${add} added record${add > 1 ? "s" : ""}` : ""
      }</div></div><button class="btn on" data-go="jdjuknis">Open details →</button></div><div class="stats"><div><b>${bj}</b><span>JD findings</span></div><div><b>${bk}</b><span>Juknis findings</span></div><div><b>${BASE.length}</b><span>Total baseline</span></div><div><b>${m.out}</b><span>Outstanding (${m.od} overdue)</span></div></div><div class="jsb mt"></div>`;
      document.querySelectorAll<HTMLElement>("[data-jsum]").forEach((el) => {
        el.innerHTML = html;
        bars(
          el.querySelector<HTMLElement>(".jsb")!,
          [
            { l: "Follow-up progress", v: m.fr, t: `${f(m.fr)}% · ${m.done}/${m.t}` },
            {
              l: "Document update progress",
              v: m.up,
              t: m.req ? `${f(m.up)}% · ${m.ip + m.sub}/${m.req}` : "No updates needed yet",
              c: "#2bb5b0",
            },
            {
              l: "OD verification progress",
              v: rc ? (m.ver / rc) * 100 : 0,
              t: rc ? `${m.ver}/${rc} submitted` : "None submitted yet",
              c: "#c4d64b",
            },
          ],
          { max: 100 }
        );
      });
    }

    const liA = (r: JdRecord, w: string) =>
      `<li><button data-o="${r.id}">${tp(r)} <b>${E(r.role)}</b> · ${E(r.dep)}</button><small class="late">${w}</small></li>`;

    function tblHtml(el: HTMLElement, h: string[], rows: (string | number)[][]) {
      el.innerHTML = `<thead><tr>${h.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${rows
        .map((r) => `<tr>${r.map((c, i) => `<td>${i ? `<b>${c}</b>` : c}</td>`).join("")}</tr>`)
        .join("")}</tbody>`;
    }

    function drawSum() {
      const { A, m, od, noT, jd, jk } = ctx();
      const bj = BASE.filter((r) => r.type === "JD").length;
      const bk = BASE.length - bj;
      const add = A.length - BASE.length;
      $("#jmK").innerHTML =
        kp("Total JD findings", bj, "Baseline" + (add ? ` · +${add} added` : ""), 0, "📄") +
        kp("Total Juknis findings", bk, "Baseline", 1, "📘") +
        kp("Follow-up completion", f(m.fr) + "%", `${m.done} of ${m.t} completed`, 2, "✅") +
        kp("Update required", m.req, `${m.ur} awaiting action`, 3, "📝") +
        kp("Updated & verified", m.ver, "OD approved", 0, "🏁") +
        kp("Outstanding & overdue", m.out, `${m.od} overdue`, 1, "⏰");
      [{ typ: "JD" }, { typ: "Juknis" }, {}, { st: ST[3] }, { st: ST[6] }, { od: "Overdue only" }].forEach((s, j) => {
        const c = $("#jmK").children[j] as HTMLElement;
        c.style.cursor = "pointer";
        c.onclick = () => {
          Object.assign(V.tracker, { st: "all", typ: "all", od: "all", dep: "all", pic: "all", q: "" }, s);
          setSub("tracker");
        };
      });
      donut(
        $("#jmA1"),
        [
          { l: "Verified & Completed", v: m.ver },
          { l: "No Update Required", v: m.nur },
          { l: "Outstanding", v: m.out },
        ],
        [f(m.fr) + "%", "Follow-up completed"]
      );
      $("#jmA1t").innerHTML = `<b>${m.done}</b> of ${m.t} follow-ups completed (No Update Required counts as completed, but is reported separately from Updated &amp; Verified). Verified completion rate: <b>${f(
        m.vr
      )}%</b>. Update progress: <b>${f(m.up)}%</b> (${m.ip + m.sub} of ${m.req} records requiring updates).`;
      donut(
        $("#jmA2"),
        ST.map((s, i) => ({ l: s, v: m.c[i] })),
        [m.t, "Records"]
      );
      stacked($("#jmA3"), [
        ["Job Description", A.filter((r) => r.type === "JD")],
        ["Juknis", A.filter((r) => r.type === "Juknis")],
      ]);
      const rv = A.filter((r) => g(r, "ver") === VER[1]);
      const pend = A.filter((r) => si(r) === 5);
      const att = [
        ...od.slice(0, 6).map(([r, d]) => liA(r, d + " day" + (d > 1 ? "s" : "") + " overdue")),
        ...rv.slice(0, 4).map((r) => liA(r, "OD requested revision")),
        ...pend.slice(0, 4).map((r) => liA(r, "Awaiting OD review")),
      ];
      $("#jmA6").innerHTML = att.length
        ? `<ul class="al">${att.join("")}</ul><div class="hint">${od.length} overdue · ${rv.length} revision requested · ${pend.length} awaiting OD review</div>`
        : `<div class="hint">Nothing needs immediate attention yet. ${noT} outstanding record${
            noT === 1 ? " has" : "s have"
          } no target date, so overdue status cannot be evaluated for them.</div>`;
      const rowM: Array<[string, (x: ReturnType<typeof M>) => string | number]> = [
        ["Total records", (x) => x.t],
        ["Follow-up completed", (x) => x.done],
        ["Follow-up completion rate", (x) => f(x.fr) + "%"],
        ["Verified & completed", (x) => x.ver],
        ["Verified completion rate", (x) => f(x.vr) + "%"],
        ["Records requiring update", (x) => x.req],
        ["Update progress", (x) => f(x.up) + "%"],
        ["Outstanding", (x) => x.out],
        ["Overdue", (x) => x.od],
      ];
      tblHtml(
        $("#jmM"),
        ["Metric", "Job Description", "Juknis", "Combined"],
        rowM.map(([l, fn]) => [l, fn(jd), fn(jk), fn(m)])
      );
    }

    function insights(
      L: JdRecord[],
      dg: Record<string, JdRecord[]>,
      m: ReturnType<typeof M>,
      od: Array<[JdRecord, number]>,
      noT: number
    ) {
      const o: string[] = [];
      const responded = L.filter((r) => si(r) > 0).length;
      if (!responded) {
        o.push(
          "No follow-up has been recorded yet: every record is still “Not Yet Contacted”. Insights appear as the OD team updates records."
        );
      } else {
        o.push(`${responded} of ${m.t} records have a recorded follow-up; ${m.nyc} have not been contacted.`);
      }
      const ds = Object.entries(dg)
        .map(([d, x]): [string, number] => [d, x.filter((r) => !isDone(r)).length])
        .filter((x) => x[1])
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);
      if (ds.length) {
        o.push("Highest outstanding follow-ups: " + ds.map(([d, n]) => `<b>${E(d)}</b> (${n})`).join(", ") + ".");
      }
      if (od.length) {
        const oc = Object.entries(grp(od.map((x) => x[0]), (r) => r.dep))
          .sort((a, b) => b[1].length - a[1].length)
          .slice(0, 3);
        o.push("Most overdue documents: " + oc.map(([d, x]) => `<b>${E(d)}</b> (${x.length})`).join(", ") + ".");
      } else {
        o.push(
          noT
            ? `Overdue status can’t be fully evaluated: ${noT} outstanding records have no target date.`
            : "No overdue documents."
        );
      }
      const A = all();
      const j = M(A.filter((r) => r.type === "JD"));
      const k = M(A.filter((r) => r.type === "Juknis"));
      if (j.t && k.t && (j.done || k.done)) {
        o.push(`Completion gap: JD ${f(j.fr)}% vs Juknis ${f(k.fr)}% follow-up completed.`);
      }
      const now = Date.now();
      const ev = Object.values(T.ed)
        .flatMap((e) => e.h || [])
        .filter((x) => x.f === "Status" && (x.b === ST[2] || x.b === ST[6]));
      const w1 = ev.filter((x) => now - new Date(x.t).getTime() < 6048e5).length;
      const w2 = ev.filter((x) => {
        const d = now - new Date(x.t).getTime();
        return d >= 6048e5 && d < 12096e5;
      }).length;
      o.push(
        ev.length
          ? `Trend: ${w1} follow-up${w1 === 1 ? "" : "s"} completed in the last 7 days vs ${w2} in the 7 days before.`
          : "Trend: not enough update history yet to show a trend."
      );
      const rv = L.filter((r) => g(r, "ver") === VER[1]).length;
      const pd = L.filter((r) => si(r) === 5).length;
      if (rv || pd) o.push(`OD queue: ${pd} awaiting review, ${rv} sent back for revision.`);
      return o;
    }

    function drawAna() {
      const { A, m, dg, dk, od, noT, jd, jk } = ctx();
      stacked(
        $("#jmA4"),
        dk.map((d) => [d, dg[d]])
      );
      bars(
        $("#jmB1"),
        (
          [
            ["JD", jd],
            ["Juknis", jk],
          ] as const
        ).flatMap(([t, x]) => [
          { l: t + " · follow-up completed", v: x.fr, t: `${f(x.fr)}% (${x.done}/${x.t})` },
          { l: t + " · verified & completed", v: x.vr, t: `${f(x.vr)}% (${x.ver}/${x.t})`, c: "#c4d64b" },
        ]),
        { max: 100 }
      );
      donut(
        $("#jmB2"),
        [
          { l: "Update required", v: m.req },
          { l: "No update required", v: m.nur },
          { l: "Awaiting confirmation / not contacted", v: m.t - m.req - m.nur },
        ],
        [m.req + m.nur, "Responded"]
      );
      const ov = VER.map((v) => A.filter((r) => g(r, "ver") === v).length);
      bars(
        $("#jmB6"),
        VER.map((l, i) => ({ l, v: ov[i], c: ["#d7ad5a", "#e07a5f", "#c4d64b"][i] })),
        { max: Math.max(1, ...ov) }
      );
      $("#jmB6h").textContent = ov.some((x) => x)
        ? `${ov[2]} of ${ov[0] + ov[1] + ov[2]} documents that reached OD review are verified.`
        : "No documents have reached OD review yet.";
      const mx = Math.max(1, ...dk.map((d) => M(dg[d]).out));
      $("#jmA5").innerHTML =
        dk
          .map((d) => {
            const x = M(dg[d]);
            return `<div class="br"><span>${E(d)}</span><div style="display:grid;gap:4px"><div class="tr"><i data-w="${(x.out / mx) * 100}" style="width:0;background:var(--teal)"></i></div><div class="tr"><i data-w="${(x.od / mx) * 100}" style="width:0;background:var(--gold)"></i></div></div><b>${x.out}<br><small class="mu">${x.od} overdue</small></b></div>`;
          })
          .join("") +
        `<div class="lgd"><span><i class="sw" style="background:var(--teal)"></i>Outstanding</span><span><i class="sw" style="background:var(--gold)"></i>Overdue (target date passed)</span></div>`;
      go($("#jmA5"));
      bars(
        $("#jmB3"),
        dk.map((d) => {
          const x = M(dg[d]);
          return { l: d, v: x.ver, t: `${x.ver} / ${x.t}`, c: "#c4d64b" };
        }),
        { max: Math.max(1, ...dk.map((d) => M(dg[d]).ver)) }
      );
      const pg = grp(
        A.filter((r) => !isDone(r)),
        (r) => g(r, "pic") || "Unassigned"
      );
      const pe = Object.entries(pg)
        .sort((a, b) => b[1].length - a[1].length)
        .slice(0, 8);
      bars(
        $("#jmB4"),
        pe.map(([l, x]) => ({ l, v: x.length, c: l === "Unassigned" ? "#8fa3a5" : undefined }))
      );
      const mg = grp(
        A.filter((r) => !isDone(r)),
        (r) => (g(r, "tgt") ? g(r, "tgt").slice(0, 7) : "No target date")
      );
      const mk = Object.keys(mg).sort((a, b) =>
        a === "No target date" ? 1 : b === "No target date" ? -1 : a.localeCompare(b)
      );
      const cm = today().slice(0, 7);
      bars(
        $("#jmB5"),
        mk.map((k) => ({
          l: k,
          v: mg[k].length,
          c: k === "No target date" ? "#8fa3a5" : k < cm ? "#d7ad5a" : undefined,
        }))
      );
      $("#jmIns").innerHTML = insights(A, dg, m, od, noT)
        .map((x) => `<li>${x}</li>`)
        .join("");
    }

    // ---------- Drawer
    const P = $("#jmP");
    const O = $("#jmO");
    const closeP = () => {
      P.classList.remove("on");
      O.classList.remove("on");
      cur = "";
    };
    const sh = (cls: string, t: string, em: string, body: string) =>
      `<div class="sec ${cls}"><h4>${t} <em>${em}</em></h4>${body}</div>`;
    const row = (l: string, v: string) => `<div class="fl"><b>${l}</b><div>${v}</div></div>`;
    const V$ = <T extends HTMLElement = HTMLInputElement>(id: string) => P.querySelector<T>("#" + id)!;

    function openP(id: string, o: { err?: string; keep?: number; focus?: string } = {}) {
      const r = byId(id);
      if (!r) return;
      cur = id;
      const e = T.ed[id] || {};
      const s = stat(r);
      const j = r.type === "JD";
      const sc = P.scrollTop;
      const kn = j ? "Job Description" : "Juknis";
      const repn = r.added
        ? "Added manually by the OD team"
        : r.rep === "HO"
        ? "Job Shadowing · Report Shadowing HO"
        : "Job Shadowing · Shadowing Detail | Store Operations";
      P.innerHTML = `<div class="ph"><div>${tp(r)} <span class="pill">${r.id}</span></div><button class="btn" data-a="close" aria-label="Close">✕</button></div>
 <h3 style="font:800 18px Sora,sans-serif;margin:12px 0 2px">${E(r.role)}</h3><div class="hint">${E(r.dep)}${r.div ? " · " + E(r.div) : ""}</div>${prg(r)}
 ${o.err ? `<div class="err">${E(o.err)}</div>` : ""}
 ${sh(
   "s1",
   "BASELINE FINDING",
   "READ-ONLY · NOT EDITABLE",
   row("Document type", kn) +
     row("Division · Department", E(r.div || "—") + " · " + E(r.dep)) +
     row("Job Title / Position", E(r.role)) +
     row(
       "Initial finding",
       E(r.finding) +
         (r.n
           ? `<br><small class="mu">Item ${r.n} of ${r.of} for this position. The source recap gives counts per position, not the text of each item.</small>`
           : "")
     ) +
     row("Source", repn)
 )}
 ${sh(
   "s3",
   "FOLLOW-UP FORM",
   "SAVED TO THIS RECORD",
   `<div class="fm">${
     j
       ? ""
       : `<label>Process / Activity Name<input id="fp" value="${E(g(r, "proc"))}" placeholder="Not in source — enter if known"></label><label>Existing Juknis availability<select id="fa">${opt(
           AV,
           g(r, "avail") || AV[0]
         )}</select></label>`
   }
 <label>1. Is the current ${kn} still aligned with actual work activities?<select id="f1">${opt(
     ["Yes", "No", "Partially"],
     g(r, "q1"),
     "Select…"
   )}</select></label>
 <label>2. Any changes in job responsibilities or work processes?<select id="f2">${opt(
     ["Yes", "No"],
     g(r, "q2"),
     "Select…"
   )}</select></label>
 <label>3. Is a document update required?<select id="f3">${opt(["Yes", "No"], g(r, "q3"), "Select…")}</select></label>
 <label>4. What action is required? <span class="req">(required if update = Yes)</span><select id="f4">${opt(
     ACT[r.type],
     g(r, "act"),
     "Select…"
   )}</select></label>
 <label>5. Department PIC / Owner<input id="f5" value="${E(g(r, "pic"))}"></label><label>6. Target Completion Date<input type="date" id="f6" value="${E(
     g(r, "tgt")
   )}"></label>
 <label>7. Follow-up Notes / Explanation<textarea id="f7">${E(
     g(r, "notes")
   )}</textarea></label><label>8. Latest Document Attachment / Link <span class="mu">(paste a URL; files are not stored in this dashboard)</span><input id="f8" value="${E(
     g(r, "link")
   )}" placeholder="https://…"></label>
 <div class="err" id="ferr" hidden></div><button class="btn on" data-a="saveform">Save follow-up response</button></div>`
 )}
 ${sh(
   "s3",
   "DOCUMENT SUBMISSION",
   "SUBMIT TO OD FOR REVIEW",
   `<div class="fm"><label>Latest ${kn} document link <span class="mu">(paste a URL; files are not stored in this dashboard)</span><input id="sl" value="${E(
     g(r, "link")
   )}" placeholder="https://…"></label><button class="btn" data-a="submit">Submit to OD</button><div class="tg">Requires a recorded follow-up (update required) and a Department PIC. Status becomes “Submitted to OD”.</div></div>`
 )}
 ${sh(
   "s3",
   "STATUS &amp; NOTES",
   "RECORDED WITH DATE",
   `<div class="fm"><label>Follow-up status<select id="st">${opt(
     ST,
     s
   )}</select></label><label>Note for this update<textarea id="sn" placeholder="Optional note, saved in the history"></textarea></label><button class="btn" data-a="setst">Update status</button><div class="tg">Last status update: ${dstr(
     e.upd
   )} · “Verified &amp; Completed” is only reachable through OD verification.</div></div>`
 )}
 ${sh(
   "s2",
   "OD VERIFICATION",
   "OD TEAM ONLY",
   si(r) >= 5 || g(r, "ver")
     ? `<div class="fm"><div class="fl"><b>Submitted document</b><div>${link(r)}</div></div><label>Verification<select id="vv">${opt(
         VER,
         g(r, "ver") || VER[0]
       )}</select></label><label>Verification comments<textarea id="vc">${E(
         g(r, "vcomm")
       )}</textarea></label><div class="tg">Verification date: ${E(
         g(r, "vdate") || "—"
       )}</div><button class="btn" data-a="verify">Record OD verification</button></div>`
     : '<div class="hint">Available once the department has submitted the updated document (status “Submitted to OD”).</div>'
 )}
 ${sh(
   "",
   "UPDATE HISTORY",
   "AUDIT TRAIL",
   e.h && e.h.length
     ? `<ul class="hist">${[...e.h]
         .reverse()
         .map(
           (x) =>
             `<li><b>${new Date(x.t).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</b> · ${E(
               x.f
             )}${x.f === "Note" ? "" : `: ${E(x.a || "∅")} → ${E(x.b || "∅")}`}${
               x.n ? `<div class="mu">${E(x.n)}</div>` : ""
             }</li>`
         )
         .join("")}</ul>`
     : '<div class="hint">No updates recorded yet.</div>'
 )}
 ${r.added ? `<button class="btn" data-a="del">Delete this added record</button>` : ""}`;
      P.classList.add("on");
      O.classList.add("on");
      P.scrollTop = o.keep ? sc : 0;
      if (o.focus === "sub") {
        const x = V$("sl");
        if (x) {
          x.scrollIntoView({ block: "center" });
          x.focus();
        }
      }
    }

    const rer = (r: JdRecord, o?: { err?: string }) => {
      draw();
      openP(r.id, { keep: 1, ...o });
    };

    P.addEventListener(
      "click",
      (e) => {
        const a = (e.target as HTMLElement).closest<HTMLElement>("[data-a]");
        if (!a) return;
        const r = byId(cur);
        const k = a.dataset.a;
        if (k === "close") return closeP();
        if (!r && k !== "saveadd") return;
        if (k === "saveform" && r) {
          const v = (id: string) => V$(id).value.trim();
          const q1 = v("f1");
          const q2 = v("f2");
          const q3 = v("f3");
          let acVal = v("f4");
          const pic = v("f5");
          const tg = v("f6");
          const errs: string[] = [];
          if (!q1) errs.push("Question 1");
          if (!q2) errs.push("Question 2");
          if (!q3) errs.push("Question 3");
          if (q3 === "Yes") {
            if (!acVal || acVal === NOA) errs.push("Action required (Q4)");
            if (!pic) errs.push("Department PIC");
            if (!tg) errs.push("Target completion date");
          }
          if (errs.length) {
            const b = V$("ferr");
            b.hidden = false;
            b.textContent = "Please complete: " + errs.join(", ") + ".";
            return;
          }
          if (q3 === "No") acVal = NOA;
          if (r.type === "Juknis") {
            setF(r, "proc", v("fp"), "Process / activity name");
            setF(r, "avail", V$("fa").value === AV[0] ? "" : V$("fa").value, "Existing Juknis availability");
          }
          (
            [
              ["q1", q1, "Still aligned?"],
              ["q2", q2, "Responsibilities changed?"],
              ["q3", q3, "Update required?"],
              ["act", acVal, "Action required"],
              ["pic", pic, "Department PIC"],
              ["tgt", tg, "Target completion date"],
              ["notes", v("f7"), "Follow-up notes"],
              ["link", v("f8"), "Document link"],
            ] as const
          ).forEach(([k2, x, l]) => setF(r, k2, x, l));
          if (!g(r, "fu")) setF(r, "fu", today(), "Follow-up date");
          let msg = "Follow-up response saved";
          if ([0, 1, 2, 3].includes(si(r))) {
            const ns = q3 === "Yes" ? ST[3] : ST[2];
            setStatus(r, ns, "Follow-up form saved");
            msg += ` · status: ${ns}`;
          }
          flushDirty();
          toast(msg);
          rer(r);
        } else if (k === "setst" && r) {
          const err = setStatus(r, V$("st").value, V$("sn").value.trim());
          if (err) return rer(r, { err });
          toast("Status updated");
          rer(r);
        } else if (k === "verify" && r) {
          const vv = V$("vv").value;
          const c = V$("vc").value.trim();
          if (si(r) < 5) return rer(r, { err: "The department must submit the document first." });
          if (vv === VER[1] && !c) return rer(r, { err: "Add a comment explaining the revision required." });
          setF(r, "ver", vv, "OD verification");
          setF(r, "vcomm", c, "OD comments");
          setF(r, "vdate", vv === VER[0] ? "" : today(), "Verification date");
          if (vv === VER[2]) setF(r, "st", ST[6], "Status", "OD approved" + (c ? ": " + c : ""));
          else if (vv === VER[1]) setF(r, "st", ST[4], "Status", "OD requested revision: " + c);
          else setF(r, "st", ST[5], "Status", c);
          flushDirty();
          toast("OD verification recorded");
          rer(r);
        } else if (k === "submit" && r) {
          const u = V$("sl").value.trim();
          if (!u) return rer(r, { err: "Paste the document link before submitting to OD." });
          if (si(r) < 3) {
            return rer(r, {
              err: "Record the department’s follow-up first (update required = Yes) before submitting a document.",
            });
          }
          setF(r, "link", u, "Document link");
          const err = setStatus(r, ST[5], "Document submitted to OD");
          if (err) return rer(r, { err });
          toast("Submitted to OD for review");
          rer(r);
        } else if (k === "del" && r) {
          if (a.dataset.c !== "1") {
            a.dataset.c = "1";
            a.textContent = "Click again to confirm delete";
            return;
          }
          T.added = T.added.filter((x) => x.id !== r.id);
          delete T.ed[r.id];
          apiJson(`/api/jd-juknis/${encodeURIComponent(r.id)}`, "DELETE").catch(() =>
            toast("Failed to delete record from MySQL")
          );
          closeP();
          draw();
          toast("Record deleted");
        } else if (k === "saveadd") {
          const v = (id: string) => V$(id).value.trim();
          const t = v("at");
          const d = v("ad");
          const ro = v("ar");
          const fi = v("af");
          const er: string[] = [];
          if (!d) er.push("Department");
          if (!ro) er.push("Job Title / Position");
          if (!fi) er.push("Initial finding");
          if (er.length) {
            const b = V$("aerr");
            b.hidden = false;
            b.textContent = "Please complete: " + er.join(", ") + ".";
            return;
          }
          const px = t === "JD" ? "JD-A" : "JK-A";
          let n = 1;
          let id: string;
          while (byId((id = px + String(n).padStart(2, "0")))) n++;
          const rec: JdAddedRecord = { id, type: t, rep: "Manual", div: v("av"), dep: d, role: ro, finding: fi, added: 1 };
          T.added.push(rec);
          if (t === "Juknis" && v("ap")) ed(rec).proc = v("ap");
          log(rec, "Note", "", "", "Record added manually");
          dirtyIds.delete(id);
          apiJson("/api/jd-juknis", "POST", { record: rec, edit: T.ed[id] || {} }).catch(() =>
            toast("Failed to save new record to MySQL")
          );
          draw();
          openP(id);
          toast("Record added");
        }
      },
      { signal }
    );

    function openAdd() {
      cur = "";
      P.innerHTML = `<div class="ph"><h3 style="font:800 18px Sora,sans-serif;margin:0">Add record</h3><button class="btn" data-a="close">✕</button></div><div class="hint">Added records are tracked separately from the 260 baseline records and are never mixed into the baseline findings.</div>${sh(
        "s3",
        "NEW RECORD",
        "USER INPUT",
        `<div class="fm"><label>Document type<select id="at"><option>JD</option><option>Juknis</option></select></label><label>Division<input id="av"></label><label>Department <span class="req">*</span><input id="ad" list="dl"></label><datalist id="dl">${[
          ...new Set(all().map((r) => r.dep)),
        ]
          .map((x) => `<option value="${E(x)}">`)
          .join("")}</datalist><label>Job Title / Position <span class="req">*</span><input id="ar"></label><label>Process / Activity Name (Juknis)<input id="ap"></label><label>Initial finding <span class="req">*</span><textarea id="af">Not Reflected</textarea></label><div class="err" id="aerr" hidden></div><button class="btn on" data-a="saveadd">Add record</button></div>`
      )}`;
      P.classList.add("on");
      O.classList.add("on");
      P.scrollTop = 0;
    }

    const SUBS: Array<[string, string]> = [
      ["sum", "Summary"],
      ["jd", "Job Description"],
      ["juknis", "Juknis"],
      ["tracker", "All Follow-ups"],
      ["ana", "Analytics"],
    ];
    let sub = "sum";

    function setSub(s: string) {
      sub = s;
      SUBS.forEach(([k]) => $("#jm-" + k).classList.toggle("on", k === s));
      document.querySelectorAll<HTMLButtonElement>("#jmNav .btn").forEach((b) =>
        b.classList.toggle("on", b.dataset.sub === s)
      );
      $("#jmCrumb").innerHTML = `<button data-go="overview">KPI Dashboard</button> › <button data-go="alignment">JD &amp; Juknis</button> › <b>${
        SUBS.find((x) => x[0] === s)![1]
      }</b>`;
      closeP();
      draw();
      window.scrollTo(0, 0);
    }

    function draw() {
      if (sub === "sum") drawSum();
      else if (sub === "ana") drawAna();
      else drawView(sub);
      renderMain();
    }

    $("#jmNav").innerHTML = SUBS.map(([k, l]) => `<button class="btn" data-sub="${k}">${l}</button>`).join("");
    const root = $("#jdjuknis");
    root.addEventListener(
      "click",
      (e) => {
        const target = e.target as HTMLElement;
        const o = target.closest<HTMLElement>("[data-o]");
        if (o && o.dataset.o) openP(o.dataset.o, { focus: o.dataset.fo });
        const sb = target.closest<HTMLElement>("[data-sub]");
        if (sb && sb.dataset.sub) setSub(sb.dataset.sub);
        const rs = target.closest<HTMLElement>("[data-rs]");
        if (rs && rs.dataset.rs) {
          Object.assign(V[rs.dataset.rs], {
            q: "",
            dep: "all",
            pos: "all",
            pic: "all",
            st: "all",
            typ: "all",
            od: "all",
            k: null,
            d: 1,
          });
          ($("#jm-" + rs.dataset.rs + "q") as HTMLInputElement).value = "";
          draw();
        }
        const th = target.closest<HTMLElement>("th[data-k]");
        if (th && th.dataset.k && V[sub]) {
          const S = V[sub];
          S.d = S.k === th.dataset.k ? -S.d : 1;
          S.k = th.dataset.k;
          draw();
        }
      },
      { signal }
    );
    window.addEventListener("hashchange", closeP, { signal });
    O.onclick = closeP;
    document.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape" && P.classList.contains("on")) closeP();
      },
      { signal }
    );

    (["jd", "juknis", "tracker"] as const).forEach((v) => {
      const el = $("#jm-" + v);
      el.addEventListener(
        "input",
        (e) => {
          const t = e.target as HTMLInputElement | HTMLSelectElement;
          const S = V[v];
          if (t.id === "jm-" + v + "q") {
            S.q = t.value;
            drawView(v);
          } else if (t.dataset.k) {
            (S as unknown as Record<string, string>)[t.dataset.k] = t.value;
            drawView(v);
          }
        },
        { signal }
      );
      el.addEventListener(
        "change",
        (e) => {
          const t = e.target as HTMLInputElement | HTMLSelectElement;
          const k = t.dataset.q;
          if (!k || !t.dataset.id) return;
          const r = byId(t.dataset.id);
          if (!r) return;
          const x = t.value.trim();
          if (k === "st") {
            const err = setStatus(r, x, "Quick update from table");
            if (err) {
              toast(err);
              draw();
              openP(r.id, { err });
              return;
            }
          } else {
            const labels: Record<string, string> = {
              pic: "Department PIC",
              tgt: "Target completion date",
              proc: "Process / activity name",
              avail: "Existing Juknis availability",
            };
            setF(r, k as Exclude<keyof JdEditPayload, "h">, x === AV[0] ? "" : x, labels[k]);
            flushDirty();
          }
          draw();
        },
        { signal }
      );
    });

    enterJd = () => setSub(sub);

    // ---------- Import / Export
    const CH = [
      "ID",
      "Document Type",
      "Division",
      "Department",
      "Job Title / Position",
      "Item",
      "Initial Finding",
      "Record Origin",
      "Process / Activity Name",
      "Existing Juknis Availability",
      "Follow-up Date",
      "Department PIC",
      "Q1 Still Aligned",
      "Q2 Responsibilities Changed",
      "Q3 Update Required",
      "Q4 Action Required",
      "Target Completion Date",
      "Follow-up Notes",
      "Latest Document Link",
      "Follow-up Status",
      "OD Verification Status",
      "OD Comments",
      "OD Verification Date",
      "Last Updated",
      "Audit Trail",
    ];
    const FK: Array<[Exclude<keyof JdEditPayload, "h">, number]> = [
      ["proc", 8],
      ["avail", 9],
      ["fu", 10],
      ["pic", 11],
      ["q1", 12],
      ["q2", 13],
      ["q3", 14],
      ["act", 15],
      ["tgt", 16],
      ["notes", 17],
      ["link", 18],
      ["st", 19],
      ["ver", 20],
      ["vcomm", 21],
      ["vdate", 22],
    ];
    function csvOut() {
      const q = (v: unknown) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
      return (
        "\ufeff" +
        [
          CH,
          ...all().map((r) => {
            const e = T.ed[r.id] || {};
            return [
              r.id,
              r.type,
              r.div || "",
              r.dep,
              r.role,
              r.n ? `${r.n} of ${r.of}` : "",
              r.finding,
              r.added ? "Added" : "Baseline",
              g(r, "proc"),
              g(r, "avail"),
              g(r, "fu"),
              g(r, "pic"),
              g(r, "q1"),
              g(r, "q2"),
              g(r, "q3"),
              g(r, "act"),
              g(r, "tgt"),
              g(r, "notes"),
              g(r, "link"),
              stat(r),
              g(r, "ver"),
              g(r, "vcomm"),
              g(r, "vdate"),
              e.upd ? dstr(e.upd) : "",
              (e.h || [])
                .map(
                  (x) => `${x.t.slice(0, 16)} ${x.f}: ${x.a || "∅"} → ${x.b || "∅"}${x.n ? " (" + x.n + ")" : ""}`
                )
                .join(" | "),
            ];
          }),
        ]
          .map((r) => r.map(q).join(","))
          .join("\r\n")
      );
    }
    function csvIn(t: string) {
      t = t.replace(/^\ufeff/, "");
      const rows: string[][] = [];
      let r: string[] = [];
      let c = "";
      let q = false;
      for (let i = 0; i < t.length; i++) {
        const h = t[i];
        if (q) {
          if (h === '"') {
            if (t[i + 1] === '"') {
              c += '"';
              i++;
            } else q = false;
          } else c += h;
        } else if (h === '"') q = true;
        else if (h === ",") {
          r.push(c);
          c = "";
        } else if (h === "\n" || h === "\r") {
          if (h === "\r" && t[i + 1] === "\n") i++;
          r.push(c);
          rows.push(r);
          r = [];
          c = "";
        } else c += h;
      }
      if (c !== "" || r.length) {
        r.push(c);
        rows.push(r);
      }
      return rows;
    }
    function dl(n: string, t: string, m: string) {
      try {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([t], { type: m }));
        a.download = n;
        document.body.appendChild(a);
        a.click();
        a.remove();
        toast("Exported " + n);
      } catch {
        toast("Export is not available in this view.");
      }
    }
    $("#jmEx").onclick = () => dl("KCG_JD_Juknis_Monitoring.csv", csvOut(), "text/csv;charset=utf-8");
    $("#jmJs").onclick = () =>
      dl(
        "KCG_JD_Juknis_Monitoring_backup.json",
        JSON.stringify({ app: "KCG JD Juknis monitoring", saved: new Date().toISOString(), ed: T.ed, added: T.added }, null, 1),
        "application/json"
      );
    $("#jmAdd").onclick = openAdd;
    $("#jmIm").onclick = () => ($("#jmF") as HTMLInputElement).click();
    ($("#jmF") as HTMLInputElement).onchange = (e) => {
      const input = e.target as HTMLInputElement;
      const fl = input.files?.[0];
      if (!fl) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const nt: { ed: Record<string, JdEditPayload>; added: JdAddedRecord[] } = { ed: {}, added: [] };
          let n = 0;
          const text = String(rd.result || "");
          if (/\.json$/i.test(fl.name)) {
            const o = JSON.parse(text);
            if (!o.ed) throw new Error("invalid");
            nt.ed = o.ed;
            nt.added = o.added || [];
            n = Object.keys(o.ed).length;
          } else {
            const rows = csvIn(text);
            const h = rows[0];
            const ix = h.indexOf("ID");
            if (ix < 0) throw new Error("invalid");
            const col = (l: string) => h.indexOf(l);
            rows.slice(1).forEach((r) => {
              const id = (r[ix] || "").trim();
              if (!id) return;
              const base = BASE.find((b) => b.id === id);
              if (!base) {
                const c = (x: string) => (r[col(x)] || "").trim();
                const t = c("Document Type");
                if (/^(JD|JK)-A/.test(id) && (t === "JD" || t === "Juknis") && c("Department") && c("Job Title / Position")) {
                  nt.added.push({
                    id,
                    type: t,
                    rep: "Manual",
                    div: c("Division"),
                    dep: c("Department"),
                    role: c("Job Title / Position"),
                    finding: c("Initial Finding") || "Not Reflected",
                    added: 1,
                  });
                } else return;
              }
              const o: JdEditPayload = {};
              FK.forEach(([k, i]) => {
                const v = (r[col(CH[i])] || "").trim();
                if (v && !(k === "avail" && v === AV[0]) && !(k === "st" && v === ST[0])) o[k] = v;
              });
              if (o.st && !ST.includes(o.st)) delete o.st;
              if (o.ver && !VER.includes(o.ver)) delete o.ver;
              if (Object.keys(o).length) {
                o.h = [{ t: new Date().toISOString(), f: "Note", a: "", b: "", n: "Restored from CSV import" }];
                o.upd = new Date().toISOString();
                nt.ed[id] = o;
                n++;
              }
            });
          }
          T = nt;
          apiJson("/api/jd-juknis/import", "POST", T).catch(() => toast("Failed to save imported data to MySQL"));
          draw();
          toast(`Imported tracking data (${n} records)`);
        } catch {
          toast("Import failed: not a valid export from this dashboard");
        }
        input.value = "";
      };
      rd.readAsText(fl);
    };

    let rs0: ReturnType<typeof setTimeout> | null = null;
    $("#jmRs").onclick = function () {
      const btn = this as HTMLButtonElement;
      if (!rs0) {
        btn.textContent = "Click again to confirm";
        rs0 = setTimeout(() => {
          rs0 = null;
          btn.textContent = "Reset my updates";
        }, 3000);
        return;
      }
      clearTimeout(rs0);
      rs0 = null;
      btn.textContent = "Reset my updates";
      T = { ed: {}, added: [] };
      apiJson("/api/jd-juknis/reset", "POST").catch(() => toast("Failed to reset updates in MySQL"));
      draw();
      toast("All updates cleared. The 260 baseline records are unchanged.");
    };

    renderMain();
  })();

  // =========================================================================
  // MODULE 3: Improvement Monitoring + Smart Classification (MySQL-backed)
  // =========================================================================
  (() => {
    const H = IM.h;
    const R = IM.r;
    const SM = IM.s;
    const E = (s: unknown) =>
      String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

    const DEC = ["Waiting for Confirmation", "Approved", "Not Approved", "Under Review"];
    const DLAB: Record<string, string> = {
      "Waiting for Confirmation": "Waiting for Confirmation",
      Approved: "Approved – We will implement this improvement",
      "Not Approved": "Not Approved – We will not implement this improvement",
      "Under Review": "Under Review – We need further discussion",
    };
    const DCOL = ["#e6b422", "#3f9d5b", "#d0503f", "#3d6f9e"];
    const DTXT = ["#3d2f00", "#fff", "#fff", "#fff"];
    const IST = ["Not Started", "Planning", "In Progress", "On Hold", "Completed", "Verified"];
    const SCOL = ["#8fa3a5", "#7fc4e0", "#2f78c4", "#e08a2e", "#4caf6a", "#1d6b45"];
    const STXT = ["#fff", "#0b3b40", "#fff", "#fff", "#fff", "#fff"];
    const WHY = [
      "Budget Limitation",
      "Limited Resources",
      "System Limitation",
      "Not a Priority",
      "Already Implemented",
      "Not Feasible",
      "Other",
    ];
    const ODS = ["Waiting for Review", "Need Revision", "Verified", "Not Yet Effective"];
    const ODCOL = ["#e6b422", "#e08a2e", "#1d6b45", "#d0503f"];
    const STG = ["Waiting for Confirmation", "Under Review", "Not Approved", ...IST];
    const STGC = [DCOL[0], DCOL[3], DCOL[2], ...SCOL];
    const LAB = [
      "Division",
      "Department",
      "Work Process",
      "Improvement Type",
      "Improvement Details",
      "Benefits",
      "Recommended Vendor / System",
    ];

    const ME_KEY = "kcg-impmon-me-v1";
    const loadMe = (): { role: string; dept: string; name: string } => {
      try {
        const x = JSON.parse(localStorage.getItem(ME_KEY) || "null");
        if (x && typeof x.role === "string") return x;
      } catch {
        // ignore
      }
      return { role: "OD", dept: "", name: "" };
    };
    const saveMe = (m: { role: string; dept: string; name: string }) => {
      try {
        localStorage.setItem(ME_KEY, JSON.stringify(m));
      } catch {
        // ignore
      }
    };

    const DB: {
      v: number;
      me: { role: string; dept: string; name: string };
      rec: Record<string, ImRecordPayload>;
    } = {
      v: 1,
      me: loadMe(),
      rec: JSON.parse(JSON.stringify(bootstrap.imRec || {})),
    };

    const DEPS = [...new Set(R.map((r) => r[1]))].sort();
    if (!DEPS.includes(DB.me.dept)) DB.me.dept = DEPS[0] || "";

    const today = () => new Date().toLocaleDateString("en-CA");
    const nowI = () => new Date().toISOString();
    const dd = (a: string, b: string) =>
      Math.round((new Date(b).getTime() - new Date(a).getTime()) / 864e5);
    const fd = (t?: string) => (t ? new Date(t).toLocaleDateString("en-CA") : "—");
    const ID = (i: number) => "IM-" + String(i + 1).padStart(3, "0");
    const e = (i: number): ImRecordPayload => DB.rec[ID(i)] || {};
    const ed = (i: number): ImRecordPayload => DB.rec[ID(i)] || (DB.rec[ID(i)] = {});
    const me = () => DB.me;
    const isOD = () => me().role === "OD";
    const canEdit = (i: number) => isOD() || (me().role === "DEPT" && R[i][1] === me().dept);
    const scoped = (i: number) => me().role !== "DEPT" || R[i][1] === me().dept;
    const list = () => R.map((_, i) => i).filter(scoped);
    const dec = (i: number) => e(i).dec || DEC[0];
    const apr = (i: number) => dec(i) === DEC[1];
    const ist = (i: number) => (apr(i) ? e(i).st || IST[0] : "");
    const pct = (i: number) => (apr(i) ? e(i).pct || 0 : 0);
    const fin = (i: number) => ist(i) === "Completed" || ist(i) === "Verified";
    const stage = (i: number) => (apr(i) ? ist(i) : dec(i));
    const overdue = (i: number) => apr(i) && !fin(i) && !!e(i).tgt && e(i).tgt! < today();
    const soon = (i: number) => apr(i) && !fin(i) && !!e(i).tgt && e(i).tgt! >= today() && dd(today(), e(i).tgt!) <= 7;
    const lastU = (i: number) => e(i).upd || e(i).decAt || "";
    const stale = (i: number) => apr(i) && !fin(i) && !!lastU(i) && dd(lastU(i), nowI()) >= 14;
    const odWait = (i: number) => ist(i) === "Completed" && (!e(i).od || e(i).od!.s === ODS[0]);
    const ALB: Record<string, string> = {
      wfc: "Waiting for Confirmation",
      soon: "Upcoming Deadline",
      overdue: "Overdue",
      stale: "No Update for 14 Days",
      hold: "On Hold",
      odwait: "Waiting for OD Review",
    };
    const al = (i: number) => {
      const a: string[] = [];
      if (dec(i) === DEC[0]) a.push("wfc");
      if (overdue(i)) a.push("overdue");
      else if (soon(i)) a.push("soon");
      if (stale(i)) a.push("stale");
      if (ist(i) === "On Hold") a.push("hold");
      if (odWait(i)) a.push("odwait");
      return a;
    };
    const chip = (t: string, bg: string, fg: string) =>
      `<span class="sc" style="background:${bg};color:${fg}">${E(t)}</span>`;
    const dch = (i: number) => chip(dec(i), DCOL[DEC.indexOf(dec(i))], DTXT[DEC.indexOf(dec(i))]);
    const sch = (i: number) =>
      ist(i) ? chip(ist(i), SCOL[IST.indexOf(ist(i))], STXT[IST.indexOf(ist(i))]) : '<span class="mu">—</span>';
    const ovb = (i: number) => (overdue(i) ? ' <span class="sc ov">OVERDUE</span>' : "");
    const toast = showToast;
    const opt = (a: readonly string[], v: string, ph?: string, lab?: Record<string, string>) =>
      (ph ? `<option value="">${ph}</option>` : "") +
      a.map((o) => `<option value="${E(o)}"${o === v ? " selected" : ""}>${E(lab ? lab[o] : o)}</option>`).join("");
    const hist = (i: number) => e(i).h || [];

    function persistIm(i: number) {
      const id = ID(i);
      apiJson(`/api/improvements/${encodeURIComponent(id)}`, "PUT", DB.rec[id] || {}).catch((err) => {
        console.error(err);
        toast("Failed to save improvement update to MySQL");
      });
    }

    function hlog(i: number, o: Record<string, unknown>) {
      const x = ed(i);
      const m = me();
      (x.h = x.h || []).push({
        t: nowI(),
        by: m.name,
        role: m.role,
        dept: m.role === "OD" ? "OD Team" : m.role === "DEPT" ? m.dept : "Management",
        kind: String(o.kind || "Progress"),
        ...o,
      });
      x.upd = nowI();
      persistIm(i);
    }

    // ---------- Smart Classification state (MySQL-backed)
    const CST = ["Suggested", "Under Review", "Confirmed"];
    const CCOL = ["#087f87", "#2f78c4", "#7a5bb5", "#d08a2e"];
    const TCOL = ["#2f78c4", "#087f87", "#2bb5b0", "#8aa032", "#b58a45"];
    const CSC: Record<string, [string, string]> = {
      Suggested: ["#e3ecf4", "#2c5578"],
      "Under Review": ["#f6ead0", "#7a5610"],
      Confirmed: ["#1d6b45", "#fff"],
    };
    const svg = (p: string) =>
      `<svg class="ci-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
    const CIC: Record<string, string> = {
      Standardization: svg(
        '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 14.5l2 2 4-4"/>'
      ),
      Systemization: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 16v-4M12 16V8M16 16v-6"/>'),
      AI: svg(
        '<path d="M12 5a3 3 0 0 0-5.5 1.7A3.2 3.2 0 0 0 4 12a3.2 3.2 0 0 0 2.5 5.3A3 3 0 0 0 12 19zM12 5a3 3 0 0 1 5.5 1.7A3.2 3.2 0 0 1 20 12a3.2 3.2 0 0 1-2.5 5.3A3 3 0 0 1 12 19z"/><path d="M12 9H9.5M12 15h-3M12 12h3.5"/><circle cx="8.5" cy="9" r="1"/><circle cx="16.5" cy="12" r="1"/><circle cx="8.5" cy="15" r="1"/>'
      ),
      Automation: svg(
        '<rect x="3" y="3" width="6" height="6" rx="1.5"/><rect x="15" y="15" width="6" height="6" rx="1.5"/><path d="M9 6h6a3 3 0 0 1 3 3v6M15 18H9a3 3 0 0 1-3-3V9"/>'
      ),
    };

    const CDB: { v: number; rec: Record<string, ClsRecordPayload> } = {
      v: 1,
      rec: JSON.parse(JSON.stringify(bootstrap.clsRec || {})),
    };
    const inputOf = (i: number) => ({
      name: R[i][2],
      label: R[i][3],
      problem: "",
      solution: R[i][4],
      benefits: R[i][5],
      vendor: R[i][6],
    });
    // Fallback if any proposal lacked a classification row
    R.forEach((_, i) => {
      if (CDB.rec[ID(i)]) return;
      const g = suggest(inputOf(i));
      const at = nowI();
      const sys = { cats: g.cats, type: g.type, needs: g.needs, why: g.why, at, engine: ENGINE };
      const st = g.needs ? CST[1] : CST[0];
      CDB.rec[ID(i)] = {
        sys,
        st,
        final: null,
        h: [
          {
            t: at,
            by: "System",
            role: "Automatic",
            action: "System suggestion generated",
            sys,
            prev: null,
            next: null,
            reason: "",
          },
        ],
      };
    });

    const C = (i: number) => CDB.rec[ID(i)];
    const conf = (i: number) => C(i).st === CST[2];
    const pend = (i: number) => !conf(i);
    const nrev = (i: number) => C(i).sys.needs && !conf(i);
    const canCls = () => me().role === "OD" || me().role === "MGMT";
    const cchip = (c: string) =>
      `<span class="cc" style="--c:${CCOL[CATS.indexOf(c as (typeof CATS)[number])]}">${CIC[c] || ""}${c}</span>`;
    const cchips = (a?: string[]) => (a && a.length ? a.map(cchip).join("") : '<span class="mu">—</span>');
    const stch = (i: number) => chip(C(i).st, CSC[C(i).st][0], CSC[C(i).st][1]);
    const nrch = '<span class="sc nr">Needs Review</span>';
    const sysHtml = (s: ClsRecordPayload["sys"]) =>
      s.needs ? nrch : `${cchips(s.cats)}<div class="tg">${E(s.type)}</div>`;
    const finHtml = (i: number) => {
      const x = C(i);
      const v = x.final;
      if (!v) return '<span class="mu">Not decided</span>';
      return `<div class="${conf(i) ? "" : "draft"}">${cchips(v.cats)}<div class="tg">${E(
        v.type || "No type selected"
      )}${conf(i) ? "" : " · draft, not confirmed"}</div></div>`;
    };
    const trkTag = (i: number) =>
      conf(i)
        ? `<div class="trk-c">${cchips(C(i).final!.cats)}<span class="tg">${E(C(i).final!.type)}</span></div>`
        : `<div class="trk-c"><span class="tg">Classification: ${C(i).st}${
            C(i).sys.needs ? " · Needs Review" : ""
          }</span></div>`;

    // ---------- Monitoring state
    const F: Record<string, string | number> = {
      q: "",
      div: "all",
      dep: "all",
      dec: "all",
      st: "all",
      pic: "all",
      tg: "all",
      ov: "all",
      flag: "",
      cc: "all",
      ct: "all",
      k: "no",
      d: 1,
      pg: 1,
      sz: 10,
    };
    const DF = { q: "", dep: "all", dec: "pending" };
    const PF: Record<string, string> = { q: "", dep: "all", st: "all", flag: "all" };
    const RF: Record<string, string> = { q: "", dep: "all", v: "all" };
    let sub = "ov";
    let cur = -1;
    const SUBS: Array<[string, string]> = [
      ["ov", "Overview"],
      ["cls", "Classification"],
      ["trk", "Improvement Tracker"],
      ["dec", "User Decision"],
      ["prg", "Progress Monitoring"],
      ["res", "Results & Benefits"],
    ];
    const hay = (i: number) =>
      (R[i].join(" ") + " " + SM[i] + " " + (e(i).pic || "") + " " + dec(i) + " " + ist(i) + " " + (e(i).latest || "")).toLowerCase();

    function tgOk(i: number) {
      const t = e(i).tgt;
      const v = F.tg;
      if (v === "all") return true;
      if (v === "none") return !t;
      if (!t) return false;
      if (v === "has") return true;
      if (v === "week") return t >= today() && dd(today(), t) <= 7;
      if (v === "month") return t.slice(0, 7) === today().slice(0, 7);
      if (v === "past") return t < today();
      return true;
    }

    const flagOk = (i: number, fl: string) => (fl === "fin" ? fin(i) : al(i).includes(fl));
    function rows() {
      const q = String(F.q).toLowerCase();
      return list().filter((i) => {
        const r = R[i];
        const x = e(i);
        return (
          (F.div === "all" || r[0] === F.div) &&
          (F.dep === "all" || r[1] === F.dep) &&
          (F.dec === "all" || dec(i) === F.dec) &&
          (F.st === "all" || ist(i) === F.st) &&
          (F.pic === "all" || (F.pic === "Unassigned" ? !x.pic : x.pic === F.pic)) &&
          tgOk(i) &&
          (F.ov === "all" || overdue(i)) &&
          (!F.flag || flagOk(i, String(F.flag))) &&
          (F.cc === "all" || (conf(i) && C(i).final!.cats.includes(String(F.cc)))) &&
          (F.ct === "all" || (conf(i) && C(i).final!.type === F.ct)) &&
          (!q || hay(i).includes(q))
        );
      });
    }

    const SK: Record<string, (i: number) => string | number> = {
      no: (i) => i,
      div: (i) => R[i][0],
      dep: (i) => R[i][1],
      proc: (i) => R[i][2],
      prop: (i) => R[i][3],
      dec: (i) => DEC.indexOf(dec(i)),
      pic: (i) => e(i).pic || "",
      tgt: (i) => e(i).tgt || "",
      st: (i) => (apr(i) ? IST.indexOf(ist(i)) : -1),
      pct,
      upd: (i) => e(i).upd || "",
    };

    function goTracker(p: Record<string, string | number>) {
      Object.assign(
        F,
        {
          q: "",
          div: "all",
          dep: "all",
          dec: "all",
          st: "all",
          pic: "all",
          tg: "all",
          ov: "all",
          flag: "",
          cc: "all",
          ct: "all",
          pg: 1,
        },
        p
      );
      setSub("trk");
    }

    function drawRole() {
      const m = me();
      $("#imRb").innerHTML = `<label>View as<select id="imRole"><option value="OD"${
        m.role === "OD" ? " selected" : ""
      }>OD Team / Admin</option><option value="DEPT"${
        m.role === "DEPT" ? " selected" : ""
      }>Department User</option><option value="MGMT"${
        m.role === "MGMT" ? " selected" : ""
      }>Management (classification only)</option></select></label>${
        m.role === "DEPT" ? `<label>Department<select id="imDept">${opt(DEPS, m.dept)}</select></label>` : ""
      }<label>Your name<input id="imName" value="${E(
        m.name
      )}" placeholder="Required to save updates"></label><span class="hint">Demo roles only. This is not login security.</span>`;
    }

    const recolor = (el: HTMLElement, cols: string[]) => {
      el.querySelectorAll("circle").forEach((c, i) => c.setAttribute("stroke", cols[i]));
      el.querySelectorAll<HTMLElement>(".lg .sw").forEach((s, i) => (s.style.background = cols[i]));
    };

    function drawOv() {
      const L = list();
      const n = L.length;
      const c = (fn: (i: number) => boolean) => L.filter(fn).length;
      const ap = c(apr);
      const pcf = (x: number) => (n ? f((x / n) * 100) + "%" : "0%");
      const fn2 = c(fin);
      const ver = c((i) => ist(i) === "Verified");
      $("#imK").innerHTML =
        kp("Total Improvements", n, "In this view", 0, "📚") +
        kp("Approved to Run", ap, pcf(ap) + " of total", 1, "✅") +
        kp("Waiting for Confirmation", c((i) => dec(i) === DEC[0]), "Needs a decision", 2, "⏳") +
        kp("Not Approved", c((i) => dec(i) === DEC[2]), "Will not be implemented", 3, "⛔") +
        kp("In Progress", c((i) => ist(i) === "In Progress"), "Being implemented", 0, "🚧") +
        kp("Completed", fn2, `${ver} verified by OD`, 1, "🏁") +
        kp("On Hold", c((i) => ist(i) === "On Hold"), "Paused", 2, "⏸️") +
        kp("Waiting for OD Review", c(odWait), "Completed, not yet reviewed", 3, "🔎");
      (
        [
          {},
          { dec: DEC[1] },
          { dec: DEC[0] },
          { dec: DEC[2] },
          { st: "In Progress" },
          { flag: "fin" },
          { st: "On Hold" },
          { flag: "odwait" },
        ] as Record<string, string>[]
      ).forEach((p, j) => {
        const k = $("#imK").children[j] as HTMLElement;
        k.style.cursor = "pointer";
        k.title = "Show the related list";
        k.onclick = () => goTracker(p);
      });
      const dpList = [...new Set(L.map((i) => R[i][1]))].sort();
      $("#imC1").innerHTML =
        dpList
          .map((d) => {
            const Ld = L.filter((i) => R[i][1] === d);
            const t = Ld.length || 1;
            return `<div class="br"><span>${E(d)}</span><div class="tr">${STG.map((s, j) => {
              const k = Ld.filter((i) => stage(i) === s).length;
              return k
                ? `<i data-w="${(k / t) * 100}" data-dep="${E(d)}" data-sg="${j}" style="width:0;background:${STGC[j]};cursor:pointer" title="${s}: ${k}"></i>`
                : "";
            }).join("")}</div><b>${Ld.length}</b></div>`;
          })
          .join("") +
        `<div class="lgd">${STG.map((s, j) => `<span><i class="sw" style="background:${STGC[j]}"></i>${s}</span>`).join("")}</div>`;
      go($("#imC1"));
      donut(
        $("#imC2"),
        DEC.map((l) => ({ l, v: c((i) => dec(i) === l) })),
        [n, "Improvements"]
      );
      recolor($("#imC2"), DCOL);
      $("#imC2")
        .querySelectorAll<HTMLElement>("[data-i]")
        .forEach((x) => {
          x.style.cursor = "pointer";
          x.onclick = () => goTracker({ dec: DEC[+(x.dataset.i || 0)] });
        });
      const av = ap ? L.filter(apr).reduce((s, i) => s + pct(i), 0) / ap : 0;
      bars($("#imC3a"), [{ l: "Average progress (approved)", v: av, t: f(av) + "%" }], { max: 100 });
      bars(
        $("#imC3"),
        IST.map((l, j) => ({ l, v: c((i) => ist(i) === l), c: SCOL[j] })),
        { max: Math.max(1, ap) }
      );
      $("#imC3")
        .querySelectorAll<HTMLElement>(".br")
        .forEach((x, j) => {
          x.style.cursor = "pointer";
          x.onclick = () => goTracker({ st: IST[j] });
        });
      bars(
        $("#imC4"),
        dpList.map((d) => {
          const Ld = L.filter((i) => R[i][1] === d);
          const k = Ld.filter(fin).length;
          return {
            l: d,
            v: Ld.length ? (k / Ld.length) * 100 : 0,
            t: `${k}/${Ld.length} · ${f(Ld.length ? (k / Ld.length) * 100 : 0)}%`,
            c: "#2bb5b0",
          };
        }),
        { max: 100 }
      );
      $("#imC4")
        .querySelectorAll<HTMLElement>(".br")
        .forEach((x, j) => {
          x.style.cursor = "pointer";
          x.onclick = () => goTracker({ dep: dpList[j] });
        });
      const cl = L.filter(fin)
        .sort((a, b) => (e(b).upd || "").localeCompare(e(a).upd || ""))
        .slice(0, 6);
      $("#imC5").innerHTML = cl.length
        ? `<ul class="al">${cl
            .map((i) => `<li><button data-open="${i}"><b>${E(R[i][2])}</b> · ${E(R[i][1])}</button>${sch(i)}</li>`)
            .join("")}</ul><button class="btn" data-tf="fin">View all completed →</button>`
        : '<div class="hint">No improvement has been completed yet.</div>';
      const fl = Object.keys(ALB);
      $("#imAl").innerHTML = fl
        .map((k) => `<button class="btn" data-fl="${k}">${ALB[k]} <b>${c((i) => al(i).includes(k))}</b></button>`)
        .join("");
    }

    function drawTrk() {
      const sc = list();
      const u = (fn: (i: number) => string | undefined) =>
        [...new Set(sc.map(fn).filter((x): x is string => Boolean(x)))].sort();
      const sel = (k: string, l: string, a: readonly string[], lab?: Record<string, string>) =>
        `<select data-k="${k}"><option value="all">${l}</option>${a
          .map((o) => `<option value="${E(o)}"${F[k] === o ? " selected" : ""}>${E(lab ? lab[o] : o)}</option>`)
          .join("")}</select>`;
      $("#imTs").innerHTML =
        sel("div", "All Divisions", [...new Set(sc.map((i) => R[i][0]))].sort()) +
        sel("dep", "All Departments", u((i) => R[i][1])) +
        sel("dec", "All User Decisions", DEC) +
        sel("st", "All Statuses", IST) +
        sel("pic", "All PICs", [...u((i) => e(i).pic), "Unassigned"]) +
        sel("tg", "Any Target Date", ["has", "none", "week", "month", "past"], {
          has: "Has a target date",
          none: "No target date",
          week: "Due within 7 days",
          month: "Due this month",
          past: "Past target date",
        }) +
        sel("ov", "Overdue: all", ["yes"], { yes: "Overdue items only" }) +
        sel("cc", "All Final Categories", CATS) +
        sel("ct", "All Final Impl. Types", TYPES);
      const ov = $("#imTs").querySelector<HTMLSelectElement>("[data-k=ov]");
      if (ov && F.ov !== "all") ov.value = "yes";
      const A = rows();
      const sz = Number(F.sz);
      const pages = Math.max(1, Math.ceil(A.length / sz));
      F.pg = Math.min(Number(F.pg), pages);
      const pg = Number(F.pg);
      const fn = SK[String(F.k)];
      const dir = Number(F.d);
      A.sort((a, b) => {
        const x = fn(a);
        const y = fn(b);
        return (
          (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))) * dir || a - b
        );
      });
      const PSlice = A.slice((pg - 1) * sz, pg * sz);
      const th = [
        ["no", "No"],
        ["div", "Division"],
        ["dep", "Department"],
        ["proc", "Work Process"],
        ["prop", "Improvement Proposal"],
        ["dec", "User Decision"],
        ["pic", "PIC"],
        ["tgt", "Target Date"],
        ["st", "Status"],
        ["pct", "Progress"],
        ["upd", "Last Update"],
        ["", "Action"],
      ];
      $("#imT").innerHTML = `<thead><tr>${th
        .map(([k, l]) => `<th${k ? ` data-k="${k}"` : ""}>${l}${F.k === k ? (dir > 0 ? " ▲" : " ▼") : ""}</th>`)
        .join("")}</tr></thead><tbody>${
        PSlice.length
          ? PSlice.map(
              (i) =>
                `<tr data-i="${i}"><td>${i + 1}</td><td>${E(R[i][0])}</td><td>${E(R[i][1])}</td><td><b>${E(
                  R[i][2]
                )}</b></td><td>${E(R[i][3])}<div class="sn">${E(SM[i])}</div>${trkTag(i)}</td><td>${dch(i)}</td><td>${E(
                  e(i).pic || "—"
                )}</td><td>${e(i).tgt || "—"}${ovb(i)}</td><td>${sch(i)}</td><td>${
                  apr(i)
                    ? `<div class="pg"><div class="tr"><i style="width:${pct(i)}%;background:${SCOL[IST.indexOf(ist(i))]}"></i></div><small>${pct(i)}%</small></div>`
                    : '<span class="mu">—</span>'
                }</td><td>${fd(e(i).upd)}</td><td><button class="btn sm" data-open="${i}">${
                  canEdit(i) ? (apr(i) ? "Update" : dec(i) === DEC[1] ? "Open" : "Decide") : "View"
                }</button></td></tr>`
            ).join("")
          : '<tr><td colspan="12" class="mu">No improvements match the current filters.</td></tr>'
      }</tbody>`;
      $("#imPg").innerHTML = `<span>${
        A.length ? `Showing ${(pg - 1) * sz + 1}–${Math.min(A.length, pg * sz)} of ${A.length}` : "0 results"
      }</span><span><button class="btn sm" data-pg="-1"${pg <= 1 ? " disabled" : ""}>‹ Prev</button> Page ${pg} of ${pages} <button class="btn sm" data-pg="1"${
        pg >= pages ? " disabled" : ""
      }>Next ›</button></span><label>Rows per page <select data-sz>${[10, 25, 50]
        .map((n) => `<option${n === sz ? " selected" : ""}>${n}</option>`)
        .join("")}</select></label>`;
      const ch: string[] = [];
      [
        ["q", "Search"],
        ["div", "Division"],
        ["dep", "Department"],
        ["dec", "Decision"],
        ["st", "Status"],
        ["pic", "PIC"],
        ["tg", "Target"],
        ["ov", "Overdue"],
        ["cc", "Final category"],
        ["ct", "Final type"],
      ].forEach(([k, l]) => {
        if (F[k] && F[k] !== "all") ch.push(`${l}: ${F[k]}`);
      });
      if (F.flag) ch.push("Filter: " + (F.flag === "fin" ? "Completed / Verified" : ALB[String(F.flag)]));
      $("#imFc").innerHTML = ch.length
        ? `<span class="fchip">Showing: ${E(ch.join(" · "))} <button data-clear>✕ Clear</button></span>`
        : "";
    }

    function tblH(el: HTMLElement, h: string[], r: (string | number)[][]) {
      el.innerHTML = `<thead><tr>${h.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${r
        .map((x) => `<tr>${x.map((c, i) => `<td>${i ? `<b>${c}</b>` : c}</td>`).join("")}</tr>`)
        .join("")}</tbody>`;
    }

    function drawDec() {
      const L = list();
      const c = (d: string) => L.filter((i) => dec(i) === d).length;
      $("#imDk").innerHTML =
        DEC.map(
          (d, j) =>
            `<button class="btn dkb${DF.dec === d ? " on" : ""}" data-df="${d}" style="border-left:6px solid ${DCOL[j]}">${d} <b>${c(
              d
            )}</b></button>`
        ).join("") +
        `<button class="btn dkb${DF.dec === "pending" ? " on" : ""}" data-df="pending">Decisions needed <b>${
          c(DEC[0]) + c(DEC[3])
        }</b></button>`;
      const dpList = [...new Set(L.map((i) => R[i][1]))].sort();
      tblH(
        $("#imDm"),
        ["Department", "Total", "Waiting", "Under Review", "Approved", "Not Approved", "Responded"],
        dpList.map((d) => {
          const Ld = L.filter((i) => R[i][1] === d);
          const k = (x: string) => Ld.filter((i) => dec(i) === x).length;
          const w = k(DEC[0]);
          return [E(d), Ld.length, w, k(DEC[3]), k(DEC[1]), k(DEC[2]), f(((Ld.length - w) / Ld.length) * 100) + "%"];
        })
      );
      $("#imDs").innerHTML = `<select data-df2="dep"><option value="all">All Departments</option>${dpList
        .map((d) => `<option${DF.dep === d ? " selected" : ""}>${E(d)}</option>`)
        .join("")}</select>`;
      const q = DF.q.toLowerCase();
      const A = L.filter(
        (i) =>
          (DF.dec === "all" || (DF.dec === "pending" ? dec(i) === DEC[0] || dec(i) === DEC[3] : dec(i) === DF.dec)) &&
          (DF.dep === "all" || R[i][1] === DF.dep) &&
          (!q || hay(i).includes(q))
      );
      $("#imDt").innerHTML = `<thead><tr><th>No</th><th>Department</th><th>Work Process</th><th>Improvement Proposal</th><th>Current Decision</th><th>Action</th></tr></thead><tbody>${
        A.length
          ? A.map(
              (i) =>
                `<tr><td>${i + 1}</td><td>${E(R[i][1])}<div class="tg">${E(R[i][0])}</div></td><td><b>${E(
                  R[i][2]
                )}</b></td><td>${E(R[i][3])}<div class="sn">${E(SM[i])}</div></td><td>${dch(
                  i
                )}</td><td><button class="btn sm" data-open="${i}" data-fo="dec">${
                  canEdit(i) ? "Decide" : "View"
                }</button></td></tr>`
            ).join("")
          : '<tr><td colspan="6" class="mu">Nothing in this list.</td></tr>'
      }</tbody>`;
      $("#imDn").textContent = `${A.length} improvements`;
    }

    function drawPrg() {
      const L = list().filter(apr);
      const ro = (i: number) => !canEdit(i);
      $("#imPa").innerHTML =
        ["overdue", "soon", "stale", "hold", "odwait"]
          .map(
            (k) =>
              `<button class="btn${PF.flag === k ? " on" : ""}" data-pf="${k}">${ALB[k]} <b>${
                L.filter((i) => al(i).includes(k)).length
              }</b></button>`
          )
          .join("") +
        `<button class="btn${PF.flag === "all" ? " on" : ""}" data-pf="all">All approved <b>${L.length}</b></button>`;
      const dpList = [...new Set(L.map((i) => R[i][1]))].sort();
      $("#imPs").innerHTML = `<select data-pf2="dep"><option value="all">All Departments</option>${dpList
        .map((d) => `<option${PF.dep === d ? " selected" : ""}>${E(d)}</option>`)
        .join("")}</select><select data-pf2="st"><option value="all">All Statuses</option>${IST.map(
        (s) => `<option${PF.st === s ? " selected" : ""}>${s}</option>`
      ).join("")}</select>`;
      const q = PF.q.toLowerCase();
      const A = L.filter(
        (i) =>
          (PF.flag === "all" || al(i).includes(PF.flag)) &&
          (PF.dep === "all" || R[i][1] === PF.dep) &&
          (PF.st === "all" || ist(i) === PF.st) &&
          (!q || hay(i).includes(q))
      );
      $("#imPt").innerHTML = `<thead><tr><th>Work Process</th><th>PIC</th><th>Target Date</th><th>Status</th><th>Progress (%)</th><th>Latest Update</th><th>Next Action</th><th>Last Update</th><th>Action</th></tr></thead><tbody>${
        A.length
          ? A.map((i) => {
              const x = e(i);
              const d = ro(i) || ist(i) === "Verified";
              return `<tr><td><b>${E(R[i][2])}</b><div class="tg">${E(R[i][1])}</div></td><td>${E(
                x.pic || "—"
              )}</td><td>${x.tgt || "—"}${ovb(i)}</td><td><select class="isel" data-q="st" data-i="${i}"${
                d ? " disabled" : ""
              }>${opt(
                IST.filter((s) => s !== "Verified" || ist(i) === "Verified"),
                ist(i)
              )}</select></td><td><div class="pg"><div class="tr"><i style="width:${pct(i)}%;background:${
                SCOL[IST.indexOf(ist(i))]
              }"></i></div><input type="number" min="0" max="100" value="${pct(i)}" data-q="pct" data-i="${i}"${
                d ? " disabled" : ""
              }><span>%</span></div></td><td><div class="sn">${E(x.latest || "—")}</div>${al(i)
                .filter((a) => a !== "wfc")
                .map((a) => `<span class="sc al">${ALB[a]}</span>`)
                .join(" ")}</td><td><div class="sn">${E(x.next || "—")}</div></td><td>${fd(
                x.upd
              )}</td><td><button class="btn sm" data-open="${i}" data-fo="prg">${
                ro(i) ? "View" : "Update"
              }</button></td></tr>`;
            }).join("")
          : '<tr><td colspan="9" class="mu">No approved improvements match.</td></tr>'
      }</tbody>`;
      const by: Record<string, number[]> = {};
      list().forEach((i) => {
        const a = al(i);
        if (!(a.includes("overdue") || a.includes("soon") || a.includes("stale"))) return;
        const p = e(i).pic || "Unassigned";
        (by[p] = by[p] || []).push(i);
      });
      const ks = Object.keys(by).sort();
      $("#imRm").innerHTML = ks.length
        ? ks
            .map((p) => {
              const lines = by[p]
                .map(
                  (i) =>
                    `• ${R[i][2]} (${R[i][1]}): ${al(i)
                      .filter((a) => ["overdue", "soon", "stale"].includes(a))
                      .map((a) => ALB[a])
                      .join(", ")}${e(i).tgt ? " · target " + e(i).tgt : ""}`
                )
                .join("\n");
              const msg = `Hello ${
                p === "Unassigned" ? "(PIC not assigned)" : p
              },\n\nThis is a reminder about your improvement actions:\n${lines}\n\nPlease update the status in the KPI Dashboard > Improvement Monitoring.\nThank you.\n— OD Team`;
              return `<div class="rmd"><b>${E(p)}</b> <span class="mu">${by[p].length} item${
                by[p].length > 1 ? "s" : ""
              }</span><pre>${E(lines)}</pre><button class="btn sm" data-copy="${E(msg).replace(
                /\n/g,
                "&#10;"
              )}">Copy reminder message</button></div>`;
            })
            .join("")
        : '<div class="hint">No upcoming deadlines, overdue items or stale updates right now.</div>';
      $("#imPn").textContent = `${A.length} approved improvements`;
    }

    function drawRes() {
      const L = list().filter(fin);
      const rs = (i: number) => e(i).res;
      const k = (fn: (i: number) => boolean) => L.filter(fn).length;
      $("#imRk").innerHTML =
        kp("Completed Improvements", L.length, "Eligible for results", 0, "🏁") +
        kp("Results Submitted", k((i) => !!rs(i)), "By departments", 1, "📝") +
        kp("Waiting for Results", k((i) => !rs(i)), "Not submitted yet", 2, "⏳") +
        kp("Validated by OD", k((i) => !!rs(i) && rs(i)!.vs === "Validated"), "Results confirmed", 3, "✅") +
        kp("Needs More Evidence", k((i) => !!rs(i) && rs(i)!.vs === "Needs more evidence"), "Returned by OD", 0, "📎");
      $("#imRs").innerHTML = `<select data-rf="dep"><option value="all">All Departments</option>${[
        ...new Set(L.map((i) => R[i][1])),
      ]
        .sort()
        .map((d) => `<option${RF.dep === d ? " selected" : ""}>${E(d)}</option>`)
        .join("")}</select><select data-rf="v"><option value="all">All results</option><option value="none"${
        RF.v === "none" ? " selected" : ""
      }>Waiting for results</option><option value="sub"${
        RF.v === "sub" ? " selected" : ""
      }>Submitted</option><option value="val"${RF.v === "val" ? " selected" : ""}>Validated</option></select>`;
      const q = RF.q.toLowerCase();
      const A = L.filter(
        (i) =>
          (RF.dep === "all" || R[i][1] === RF.dep) &&
          (RF.v === "all" ||
            (RF.v === "none" ? !rs(i) : RF.v === "sub" ? !!rs(i) : !!rs(i) && rs(i)!.vs === "Validated")) &&
          (!q || hay(i).includes(q))
      );
      const vc = (i: number) =>
        !rs(i)
          ? '<span class="sc" style="background:#e6b422;color:#3d2f00">Waiting for results</span>'
          : rs(i)!.vs === "Validated"
          ? chip("Validated by OD", "#1d6b45", "#fff")
          : rs(i)!.vs === "Needs more evidence"
          ? chip("Needs more evidence", "#d0503f", "#fff")
          : chip("Waiting for OD validation", "#3d6f9e", "#fff");
      const lk = (u?: string) =>
        /^https?:\/\//i.test(u || "")
          ? `<a href="${E(u)}" target="_blank" rel="noopener">Open ↗</a>`
          : E(u || "—");
      $("#imRt").innerHTML = `<thead><tr><th>Work Process</th><th>Department</th><th>Status</th><th>Results / Impact</th><th>Time Saved</th><th>Cost Saving</th><th>Accuracy Improvement</th><th>Evidence</th><th>OD Validation</th><th>Action</th></tr></thead><tbody>${
        A.length
          ? A.map((i) => {
              const r = rs(i);
              return `<tr><td><b>${E(R[i][2])}</b></td><td>${E(R[i][1])}</td><td>${sch(
                i
              )}</td><td><div class="sn">${E(r?.impact || "—")}</div></td><td>${E(r?.time || "—")}</td><td>${E(
                r?.cost || "—"
              )}</td><td>${E(r?.acc || "—")}</td><td>${lk(r?.docs)}</td><td>${vc(
                i
              )}</td><td><button class="btn sm" data-open="${i}" data-fo="res">${
                canEdit(i) ? "Add / Edit" : "View"
              }</button></td></tr>`;
            }).join("")
          : '<tr><td colspan="10" class="mu">No completed improvements yet. Results can be added after an improvement is Completed.</td></tr>'
      }</tbody>`;
      $("#imRn").textContent = `${A.length} completed improvements`;
    }

    // ---------- Classification analytics
    const CF: {
      basis: string;
      cat: string;
      type: string;
      st: string;
      dep: string;
      ist: string;
      q: string;
      nr: boolean;
      pg: number;
    } = { basis: "final", cat: "all", type: "all", st: "all", dep: "all", ist: "all", q: "", nr: false, pg: 1 };

    const view = (i: number) =>
      CF.basis === "final" ? (conf(i) ? C(i).final : null) : C(i).sys.needs ? null : C(i).sys;

    function baseRows(skip?: string) {
      const q = CF.q.toLowerCase();
      return list().filter((i) => {
        const v = view(i);
        return (
          (skip === "cat" || CF.cat === "all" || (!!v && v.cats.includes(CF.cat))) &&
          (skip === "type" || CF.type === "all" || (!!v && v.type === CF.type)) &&
          (CF.st === "all" || (CF.st === "pending" ? pend(i) : C(i).st === CF.st)) &&
          (!CF.nr || nrev(i)) &&
          (CF.dep === "all" || R[i][1] === CF.dep) &&
          (CF.ist === "all" || stage(i) === CF.ist) &&
          (!q || (R[i].slice(0, 7).join(" ") + " " + ID(i)).toLowerCase().includes(q))
        );
      });
    }
    const clsIds = () => baseRows();

    function cdonut(items: Array<{ l: string; v: number; c: string }>, total: [number, string], key: "cat" | "type") {
      let off = 25;
      const sSum = items.reduce((s, x) => s + x.v, 0);
      return `<div class="dn"><div class="ring"><svg viewBox="0 0 42 42"><circle cx="21" cy="21" r="15.915" fill="none" stroke="#e3f1ed" stroke-width="5.2" style="cursor:default"/>${items
        .map((x) => {
          if (!x.v) return "";
          const p = (x.v / sSum) * 100;
          const o = off;
          off -= p;
          return `<circle cx="21" cy="21" r="15.915" fill="none" stroke="${x.c}" stroke-width="5.2" stroke-dasharray="${p} ${
            100 - p
          }" stroke-dashoffset="${o}" data-c${key}="${E(x.l)}"><title>${E(x.l)}: ${x.v}</title></circle>`;
        })
        .join("")}</svg><div class="ctr"><b>${total[0]}</b><span>${total[1]}</span></div></div><div class="lg">${items
        .map(
          (x) =>
            `<button class="lgb${CF[key] === x.l ? " on" : ""}" data-c${key}="${E(
              x.l
            )}"><span><i class="sw" style="background:${x.c}"></i>${E(x.l)}</span><span><b>${x.v}</b> <small>${
              sSum ? Math.round((x.v / sSum) * 100) : 0
            }%</small></span></button>`
        )
        .join("")}</div></div>`;
    }

    function drawCls() {
      const L = list();
      const nC = L.filter(conf).length;
      const k = (l: string, v: number, n: string, key: string) =>
        `<button class="ck ${key}${
          (key === "conf" && CF.st === CST[2]) || (key === "pend" && CF.st === "pending") || (key === "need" && CF.nr)
            ? " on"
            : ""
        }" data-ck="${key}"><span>${l}</span><b>${v}</b><small>${n}</small></button>`;
      $("#cKp").innerHTML =
        k("All improvements", L.length, "In this view", "all") +
        k(
          "Pending Review",
          L.filter(pend).length,
          `${L.filter((i) => C(i).st === CST[0]).length} Suggested · ${L.filter((i) => C(i).st === CST[1]).length} Under Review`,
          "pend"
        ) +
        k("Needs Review", L.filter(nrev).length, "Not enough information to suggest", "need") +
        k("Confirmed", nC, `${L.length ? Math.round((nC / L.length) * 100) : 0}% of improvements`, "conf");
      document.querySelectorAll<HTMLButtonElement>("[data-cb]").forEach((b) =>
        b.classList.toggle("on", b.dataset.cb === CF.basis)
      );
      const sel = (key: keyof typeof CF, l: string, a: readonly string[], lab?: Record<string, string>) =>
        `<select data-cf="${key}" aria-label="${l}"><option value="all">${l}</option>${a
          .map((o) => `<option value="${E(o)}"${CF[key] === o ? " selected" : ""}>${E((lab && lab[o]) || o)}</option>`)
          .join("")}</select>`;
      $("#cFil").innerHTML =
        sel("cat", "All Categories", CATS, CLAB) +
        sel("type", "All Implementation Types", TYPES) +
        sel("st", "All Decision Statuses", ["pending", ...CST], { pending: "Pending (not confirmed)" }) +
        sel("dep", "All Departments", [...new Set(L.map((i) => R[i][1]))].sort()) +
        sel("ist", "All Improvement Statuses", STG) +
        '<button class="btn" data-creset>Clear filters</button>';
      const B = baseRows();
      const W = B.filter((i) => !!view(i));
      const isF = CF.basis === "final";
      $("#cBasis").innerHTML = isF
        ? `Charts count <b>Confirmed Final Classification</b> only: <b>${W.length}</b> of ${B.length} improvements in this selection.`
        : `<b>System recommendation analysis.</b> These are automatic suggestions, not management decisions: ${W.length} of ${B.length} have a suggestion.`;
      $("#cAna").className = isF ? "" : "sysview";
      $("#cEmpty").innerHTML = W.length
        ? ""
        : isF
        ? `<div class="cempty"><b>No confirmed classifications ${nC ? "match these filters" : "yet"}.</b><span>${
            nC ? "Change or clear the filters." : "Charts fill in as Admin or Management confirm records in the list below."
          }</span>${nC ? "" : '<button class="btn" data-cb="system">Preview system suggestions instead</button>'}</div>`
        : "";
      const inCat = baseRows("cat").filter((i) => !!view(i));
      const inType = baseRows("type").filter((i) => !!view(i));
      const nc = (c: string) => inCat.filter((i) => view(i)!.cats.includes(c)).length;
      const nt = (t: string) => inType.filter((i) => view(i)!.type === t).length;
      $("#cCats").innerHTML = CATS.map(
        (c, j) =>
          `<button class="ctile${CF.cat === c ? " on" : ""}" data-ccat="${c}" style="--c:${CCOL[j]}" title="${
            CLAB[c]
          }">${CIC[c]}<span>${c}</span><b>${nc(c)}</b></button>`
      ).join("");
      $("#cD1").innerHTML = cdonut(
        CATS.map((c, j) => ({ l: c, v: nc(c), c: CCOL[j] })),
        [inCat.length, "Improvements"],
        "cat"
      );
      $("#cD2").innerHTML = cdonut(
        TYPES.map((t, j) => ({ l: t, v: nt(t), c: TCOL[j] })),
        [inType.length, "Improvements"],
        "type"
      );
      const cell = (c: string, t: string) => W.filter((i) => view(i)!.cats.includes(c) && view(i)!.type === t).length;
      const mx = Math.max(1, ...CATS.flatMap((c) => TYPES.map((t) => cell(c, t))));
      $("#cMx").innerHTML = `<thead><tr><th>Category</th>${TYPES.map((t) => `<th>${t}</th>`).join(
        ""
      )}</tr></thead><tbody>${CATS.map(
        (c) =>
          `<tr><td><span class="mxl">${CIC[c]}${c}</span></td>${TYPES.map((t) => {
            const n = cell(c, t);
            return `<td>${
              n
                ? `<button class="mxc" data-mc="${c}" data-mt="${E(t)}" style="background:rgba(8,127,135,${(
                    0.12 +
                    (n / mx) * 0.78
                  ).toFixed(2)});color:${n / mx > 0.45 ? "#fff" : "#16363a"}" aria-label="${c} and ${E(
                    t
                  )}: ${n}">${n}</button>`
                : '<span class="mu">·</span>'
            }</td>`;
          }).join("")}</tr>`
      ).join("")}</tbody>`;
      drawClsList();
    }

    function drawClsList() {
      const A = baseRows();
      const sz = 10;
      const pages = Math.max(1, Math.ceil(A.length / sz));
      CF.pg = Math.max(1, Math.min(CF.pg, pages));
      const P1 = A.slice((CF.pg - 1) * sz, CF.pg * sz);
      const ch: string[] = [];
      if (CF.cat !== "all") ch.push("Category: " + CF.cat);
      if (CF.type !== "all") ch.push("Type: " + CF.type);
      if (CF.st !== "all") ch.push("Decision: " + (CF.st === "pending" ? "Pending" : CF.st));
      if (CF.nr) ch.push("Needs Review");
      if (CF.dep !== "all") ch.push("Department: " + CF.dep);
      if (CF.ist !== "all") ch.push("Status: " + CF.ist);
      if (CF.q) ch.push("Search: " + CF.q);
      $("#cChip").innerHTML = ch.length
        ? `<span class="fchip">Showing: ${E(ch.join(" · "))}${
            CF.cat !== "all" || CF.type !== "all"
              ? CF.basis === "final"
                ? " (final)"
                : " (system suggestion)"
              : ""
          } <button data-creset>✕ Clear</button></span>`
        : "";
      $("#cT").innerHTML = `<thead><tr><th>Improvement</th><th>System Suggestion</th><th>Final Classification</th><th>Decision Status</th><th>Improvement Status</th><th>Action</th></tr></thead><tbody>${
        P1.length
          ? P1.map(
              (i) =>
                `<tr data-ci="${i}"><td><b>${E(R[i][2])}</b><div class="tg">${ID(i)} · ${E(R[i][1])} · ${E(
                  R[i][3]
                )}</div></td><td class="tsys">${sysHtml(C(i).sys)}</td><td>${finHtml(i)}</td><td>${stch(
                  i
                )}</td><td>${E(stage(i))}</td><td><button class="btn sm" data-open="${i}" data-fo="cls">${
                  canCls() ? (conf(i) ? "Edit" : "Review") : "View"
                }</button></td></tr>`
            ).join("")
          : '<tr><td colspan="6" class="mu">No improvements match the current filters.</td></tr>'
      }</tbody>`;
      $("#cPg").innerHTML = `<span>${
        A.length ? `Showing ${(CF.pg - 1) * sz + 1}–${Math.min(A.length, CF.pg * sz)} of ${A.length}` : "0 results"
      }</span><span><button class="btn sm" data-cpg="-1"${
        CF.pg <= 1 ? " disabled" : ""
      }>‹ Prev</button> Page ${CF.pg} of ${pages} <button class="btn sm" data-cpg="1"${
        CF.pg >= pages ? " disabled" : ""
      }>Next ›</button></span>`;
    }

    function goList() {
      drawCls();
      $("#cList").scrollIntoView({ behavior: "smooth", block: "start" });
    }
    function resetCF() {
      Object.assign(CF, { cat: "all", type: "all", st: "all", dep: "all", ist: "all", q: "", nr: false, pg: 1 });
      ($("#cq") as HTMLInputElement).value = "";
    }

    const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
    const cls1 = (v: { cats: string[]; type: string; status?: string } | null) =>
      v ? `${v.cats.join(", ") || "no category"} → ${v.type || "no type"}${v.status ? " (" + v.status + ")" : ""}` : "none";

    // ---------- Detail Drawer
    const P = $("#imP");
    const O = $("#imO");
    const closeP = () => {
      P.classList.remove("on");
      O.classList.remove("on");
      cur = -1;
    };
    const sh = (cls: string, t: string, em: string, b: string) =>
      `<div class="sec ${cls}"><h4>${t} <em>${em}</em></h4>${b}</div>`;
    const errB = (k: string) => `<div class="err" data-err="${k}" hidden></div>`;
    const showErr = (k: string, m: string) => {
      const b = P.querySelector<HTMLElement>(`[data-err="${k}"]`);
      if (b) {
        b.hidden = false;
        b.textContent = m;
        b.scrollIntoView({ block: "nearest" });
      }
      toast(m);
    };
    const fv = (k: string) => {
      const n = P.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(`[data-f="${k}"]`);
      return n ? n.value.trim() : "";
    };
    function needName(k: string) {
      if (me().name) return false;
      showErr(k, "Please enter your name at the top of this page. It is recorded as “Updated By”.");
      const n = $("#imName") as HTMLInputElement | null;
      if (n) n.focus();
      return true;
    }

    function clsPanel(i: number) {
      const x = C(i);
      const s = x.sys;
      const v = x.final;
      const ro = !canCls();
      const dis = ro ? " disabled" : "";
      const d = v || { cats: s.cats, type: s.type };
      return `<div id="cSec"><div class="sec csys"><h4>SYSTEM SUGGESTION <em>AUTOMATIC · READ ONLY</em></h4>${
        s.needs
          ? `<div>${nrch}</div>`
          : `<dl class="kv"><dt>Suggested Category</dt><dd>${cchips(s.cats)}</dd><dt>Suggested Improvement Type</dt><dd><b>${E(
              s.type
            )}</b></dd></dl>`
      }<div class="why">${E(s.why)}</div><div class="tg">Generated ${fd(
        s.at
      )} by keyword and context rules from the work process, description, benefits and listed vendors. Check it before deciding.</div></div>
 <div class="sec cfin${conf(i) ? " done" : ""}"><h4>FINAL CLASSIFICATION <em>MANAGEMENT DECISION</em></h4><div class="cst">${stch(
        i
      )}${x.confBy && conf(i) ? ` <span class="tg">by ${E(x.confBy)} · ${fd(x.confAt)}</span>` : ""}</div>
 <div class="fm"><div class="lbl">Categories <span class="mu">(one or more)</span></div><div class="cpick">${CATS.map(
   (c, j) =>
     `<label style="--c:${CCOL[j]}" title="${CLAB[c]}"><input type="checkbox" data-cc="${c}"${
       d.cats.includes(c) ? " checked" : ""
     }${dis}><span>${CIC[c]}${c}</span></label>`
 ).join("")}</div>
 <label>Implementation Type <span class="mu">(one primary type)</span><select data-f="ctype"${dis}>${opt(
        TYPES,
        d.type,
        "Select a type…"
      )}</select></label>
 ${v && v.note ? `<div class="fl" style="margin:0;background:var(--cd)"><b>Latest decision note</b><div>${E(v.note)}</div></div>` : ""}
 <label>Decision note / reason for change <span class="mu">(optional)</span><textarea data-f="cnote" placeholder="Why is this the right classification?"${dis}></textarea></label>
 ${
   !v && !ro
     ? `<div class="tg">${
         s.needs ? "Choose the categories and type yourself." : "Pre-filled from the suggestion. Nothing is final until you confirm."
       }</div>`
     : ""
 }
 ${!ro && !me().name ? '<label>Your name <span class="mu">(recorded in the history)</span><input data-f="cname"></label>' : ""}
 ${errB("cls")}${
        ro
          ? '<div class="tg">Only OD Team / Admin or Management can edit the classification.</div>'
          : `<div class="cbtn"><button class="btn on" data-ca="confirm">✓ Confirm classification</button><button class="btn" data-ca="draft">${
              conf(i) ? "Reopen as Under Review" : "Save as Under Review"
            }</button>${s.needs ? "" : '<button class="btn" data-ca="copy">Use suggestion</button>'}</div>`
      }</div></div>
 <details class="sec"><summary>CLASSIFICATION HISTORY <em>${x.h.length} ENTR${x.h.length > 1 ? "IES" : "Y"}</em></summary><ol class="tl">${[
        ...x.h,
      ]
        .reverse()
        .map(
          (h) =>
            `<li><div class="th"><b>${E(h.action)}</b><span class="mu">${new Date(h.t).toLocaleString("en-GB", {
              dateStyle: "medium",
              timeStyle: "medium",
            })}</span></div><div class="mu">By ${E(h.by)} · ${E(h.role)}</div><div>Original suggestion: ${
              h.sys.needs ? "Needs Review" : E(cls1({ cats: h.sys.cats, type: h.sys.type }))
            }</div>${
              h.next
                ? `<div>Previous final: ${E(cls1(h.prev))}</div><div>Updated final: <b>${E(cls1(h.next))}</b></div>`
                : ""
            }${h.reason ? `<div class="tx"><b>Reason</b>${E(h.reason)}</div>` : ""}</li>`
        )
        .join("")}</ol></details></div>`;
    }

    function openP(i: number, o: { keep?: number; err?: string; errk?: string; focus?: string } = {}) {
      cur = i;
      const x = e(i);
      const r = R[i];
      const ro = !canEdit(i);
      const dis = ro ? " disabled" : "";
      const d = dec(i);
      const sc = P.scrollTop;
      const hs = [...hist(i)].reverse();
      const fnn = ist(i) === "Verified";
      const k2 = (k: string, v?: string, ph?: string, t?: string) =>
        `<input data-f="${k}" type="${t || "text"}" value="${E(v || "")}" placeholder="${E(ph || "")}"${dis}>`;
      const ta = (k: string, v?: string, ph?: string) =>
        `<textarea data-f="${k}" placeholder="${E(ph || "")}"${dis}>${E(v || "")}</textarea>`;
      const KC: Record<string, string> = {
        Decision: "#087f87",
        Progress: "#2f78c4",
        "OD Review": "#d7ad5a",
        "OD Comment": "#d7ad5a",
        "OD Request": "#e08a2e",
        Results: "#7fb069",
        "Results validation": "#1d6b45",
      };
      P.innerHTML = `<div class="ph"><div>${dch(i)} ${sch(i)}${ovb(i)}</div><button class="btn" data-a="close" aria-label="Close">✕</button></div>
 <h3 style="font:800 18px Sora,sans-serif;margin:12px 0 2px">${E(r[2])}</h3><div class="hint">${ID(i)} · ${E(r[0])} · ${E(
        r[1]
      )} · ${E(r[3])}</div>
 ${
   ro
     ? `<div class="err" style="background:var(--mint);border-color:var(--ln);color:var(--ink)">${
         me().role === "MGMT"
           ? "Management view: read-only, except Final Classification."
           : "Read-only: this improvement belongs to another department."
       }</div>`
     : ""
 }
 ${
   x.odReq && !ro
     ? `<div class="err">OD Team requested an update: “${E(x.odReq.text)}” <small>(${E(x.odReq.by)}, ${fd(
         x.odReq.at
       )})</small></div>`
     : ""
 }
 <details class="sec s1" open><summary>PROPOSAL <em>ORIGINAL IMPROVEMENT LIST</em></summary>${r
   .map((v, k) => `<div class="fl"><b>${LAB[k]} <span class="mu">(${E(H[k])})</span></b><div>${E(v)}</div></div>`)
   .join("")}<div class="fl" style="background:var(--cd)"><b>Plain-language summary <span class="mu">(written for readability, not source data)</span></b><div>${E(
        SM[i]
      )}</div></div></details>
 ${clsPanel(i)}
 ${sh(
   "s3",
   "USER DECISION",
   "DEPARTMENT USER",
   `<div class="fm"><label>Your decision<select data-f="dec"${dis}>${opt(DEC, d, "", DLAB)}</select></label>
 <div class="dc" data-for="Approved"><label>Person in Charge (PIC) <span class="req">*</span>${k2(
   "pic",
   x.pic
 )}</label><label>Target Completion Date <span class="req">*</span>${k2(
     "tgt",
     x.tgt,
     "",
     "date"
   )}</label><label>Implementation Plan${ta("plan", x.plan, "How will this be implemented?")}</label><label>Additional Requirements${ta(
     "req",
     x.req,
     "Budget, system access, support needed..."
   )}</label></div>
 <div class="dc" data-for="Not Approved"><label>Reason <span class="req">*</span><select data-f="why"${dis}>${opt(
     WHY,
     x.why || "",
     "Select a reason…"
   )}</select></label><label data-oth>Please explain <span class="req">*</span>${ta(
     "whyTxt",
     x.whyTxt,
     "Tell us more..."
   )}</label></div>
 <div class="dc" data-for="Under Review"><label>Discussion notes <span class="req">*</span>${ta(
     "rvNotes",
     x.rvNotes,
     "What needs to be discussed?"
   )}</label></div>
 ${errB("dec")}${ro ? "" : '<button class="btn on" data-a="savedec">Save decision</button>'}${
     x.decAt ? `<div class="tg">Last decision: ${E(x.decBy || "—")} · ${fd(x.decAt)}</div>` : ""
   }</div>`
 )}
 ${
   apr(i)
     ? sh(
         "s3",
         "IMPLEMENTATION PROGRESS",
         "APPROVED IMPROVEMENT",
         `<div class="fm"><div class="pg" style="min-width:0"><div class="tr"><i style="width:${pct(i)}%;background:${
           SCOL[IST.indexOf(ist(i))]
         }"></i></div><small>${pct(i)}% · ${ist(i)}</small></div>${
           x.latest || x.chal || x.next
             ? `<div class="fl" style="background:var(--cd)"><b>Last saved update</b><div>${
                 x.latest ? "Latest: " + E(x.latest) + "\n" : ""
               }${x.chal ? "Challenges: " + E(x.chal) + "\n" : ""}${x.next ? "Next: " + E(x.next) : ""}</div></div>`
             : ""
         }
 <label>Status<select data-f="st"${dis || fnn ? " disabled" : ""}>${opt(
           IST.filter((s) => s !== "Verified" || fnn),
           ist(i)
         )}</select></label>${fnn ? '<div class="tg">Verified by OD. Use OD Review to reopen.</div>' : ""}
 <label>Current progress (%)<div class="row2"><input type="range" min="0" max="100" data-f="pct" value="${pct(i)}"${
           dis || fnn ? " disabled" : ""
         }><input type="number" min="0" max="100" data-f="pct" value="${pct(i)}" style="max-width:80px"${
           dis || fnn ? " disabled" : ""
         }></div></label>
 <label>PIC${k2("pic2", x.pic)}</label><label>Target Completion Date${k2("tgt2", x.tgt, "", "date")}</label><label>Actual Completion Date${k2(
           "act",
           x.act,
           "",
           "date"
         )}</label>
 <div class="dc2" data-hold><label>Reason for On Hold <span class="req">*</span>${ta(
           "holdWhy",
           x.holdWhy,
           "Why is this on hold?"
         )}</label><label>Expected restart date <span class="req">*</span>${k2("restart", x.restart, "", "date")}</label></div>
 <label>Latest Update${ta("latest", "", "Write your latest progress or update here...")}</label><label>Current Challenges${ta(
           "chal",
           "",
           "Describe any problems or difficulties..."
         )}</label><label>Next Action${ta("next", "", "What will be the next step?")}</label><label>Additional Notes${ta(
           "notes",
           "",
           "Add any other information here..."
         )}</label>
 ${errB("prg")}${
           ro || fnn ? "" : '<button class="btn on" data-a="saveprg">Save update</button>'
         }<div class="tg">Each save is added to the Update History. Earlier notes are never overwritten. Last update: ${fd(
           x.upd
         )}</div></div>`
       )
     : ""
 }
 ${sh(
   "s2",
   "OD TEAM REVIEW",
   "OD TEAM",
   `<div class="fm">${
     x.od
       ? `<div class="fl" style="background:var(--cd)"><b>Current review</b><div>${chip(
           x.od.s,
           ODCOL[ODS.indexOf(x.od.s)],
           "#fff"
         )}${x.od.expl ? "\nReason: " + E(x.od.expl) : ""}${
           x.od.nxt ? "\nRecommended next action: " + E(x.od.nxt) : ""
         }${x.od.cm ? "\nComment: " + E(x.od.cm) : ""}\n<small class="mu">${E(x.od.by || "")} ${
           x.od.at ? "· " + fd(x.od.at) : ""
         }</small></div></div>`
       : '<div class="hint">No OD review recorded yet.</div>'
   }
 ${
   isOD()
     ? `<label>Review status<select data-f="ods">${opt(
         ODS,
         x.od ? x.od.s : ""
       )}</select></label><label>Explanation <span class="mu">(required for Need Revision / Not Yet Effective)</span>${ta(
         "odx",
         "",
         "Explain what is missing or not effective..."
       )}</label><label>Recommended next action <span class="mu">(required for Need Revision / Not Yet Effective)</span>${ta(
         "odn",
         "",
         "What should the department do next?"
       )}</label><label>Comment / feedback${ta("odc", "", "Add a comment...")}</label>${errB(
         "od"
       )}<button class="btn on" data-a="savod">Save review</button><div class="row2"><button class="btn" data-a="odcom">Add comment only</button><button class="btn" data-a="odreq">Request an update</button></div><div class="tg">Only improvements with status Completed can be Verified.</div>`
     : '<div class="tg">Only the OD Team can add reviews and validate results.</div>'
 }</div>`
 )}
 ${
   fin(i)
     ? sh(
         "s3",
         "RESULTS & BENEFITS",
         "ACTUAL RESULTS ONLY",
         `<div class="fm"><label>Previous Process / Condition <span class="req">*</span>${ta(
           "prev",
           x.res?.prev,
           "How did it work before?"
         )}</label><label>Improvement Implemented <span class="req">*</span>${ta(
           "impl",
           x.res?.impl,
           "What was actually implemented?"
         )}</label><label>Results / Impact <span class="req">*</span>${ta(
           "impact",
           x.res?.impact,
           "What changed?"
         )}</label><label>Time Saved (if available)${k2(
           "time",
           x.res?.time,
           "e.g. 4 hours per week"
         )}</label><label>Cost Saving (if available)${k2(
           "cost",
           x.res?.cost,
           "Only if supported by data"
         )}</label><label>Accuracy Improvement${k2(
           "accv",
           x.res?.acc,
           "e.g. fewer errors"
         )}</label><label>Supporting Documents / Evidence <span class="mu">(paste a link; file upload needs a backend)</span>${k2(
           "docs",
           x.res?.docs,
           "https://…"
         )}</label>
 ${
   x.res
     ? `<div class="tg">Submitted by ${E(x.res.by || "—")} · ${fd(x.res.at)} · OD validation: <b>${E(x.res.vs)}</b>${
         x.res.vnote ? " — " + E(x.res.vnote) : ""
       }</div>`
     : ""
 }${errB("res")}${ro ? "" : '<button class="btn on" data-a="savres">Save results</button>'}
 ${
   isOD() && x.res
     ? `<label>OD validation<select data-f="vs">${opt(
         ["Validated", "Needs more evidence"],
         x.res.vs === "Waiting for Validation" ? "" : x.res.vs,
         "Select…"
       )}</select></label><label>Validation note${ta("vnote", x.res.vnote, "Note for the department...")}</label>${errB(
         "val"
       )}<button class="btn" data-a="savval">Save validation</button>`
     : ""
 }<div class="tg">The dashboard never calculates or assumes savings. Figures appear exactly as entered.</div></div>`
       )
     : ""
 }
 ${sh(
   "",
   "UPDATE HISTORY",
   "ALL UPDATES · NEVER OVERWRITTEN",
   hs.length
     ? `<ol class="tl">${hs
         .map(
           (h) =>
             `<li style="--dc:${KC[h.kind] || "#8fa3a5"}"><div class="th"><b>${E(
               h.kind
             )}</b><span class="mu">${new Date(h.t).toLocaleString("en-GB", {
               dateStyle: "medium",
               timeStyle: "short",
             })}</span></div><div class="mu">By ${E(h.by || "—")} · ${E(h.dept || "")}</div>${
               h.pst !== undefined && h.pst !== h.nst
                 ? `<div>Status: ${E(h.pst || "—")} → <b>${E(h.nst || "—")}</b></div>`
                 : ""
             }${
               h.pp !== undefined && h.pp !== h.np ? `<div>Progress: ${h.pp}% → <b>${h.np}%</b></div>` : ""
             }${[
               ["Latest Update", h.latest],
               ["Current Challenges", h.chal],
               ["Next Action", h.next],
               ["Additional Notes", h.notes],
               ["Notes", h.text],
             ]
               .filter((z) => z[1])
               .map((z) => `<div class="tx"><b>${z[0]}</b>${E(z[1])}</div>`)
               .join("")}</li>`
         )
         .join("")}</ol>`
     : '<div class="hint">No updates recorded yet.</div>'
 )}
 <div class="pnv"><button class="btn" data-a="prev">‹ Previous</button><button class="btn" data-a="next">Next ›</button></div>`;
      P.classList.add("on");
      O.classList.add("on");
      P.scrollTop = o.keep ? sc : 0;
      syncDec();
      syncHold();
      if (o.err) showErr(o.errk || "prg", o.err);
      if (o.focus === "cls") {
        P.querySelector("#cSec")?.scrollIntoView({ block: "start" });
      } else if (o.focus) {
        const focusMap: Record<string, string> = { dec: "[data-f=dec]", prg: "[data-f=st]", res: "[data-f=prev]" };
        const t = focusMap[o.focus] ? P.querySelector(focusMap[o.focus]) : null;
        if (t) t.scrollIntoView({ block: "center" });
      }
    }

    function syncDec() {
      const s = P.querySelector<HTMLSelectElement>("[data-f=dec]");
      if (!s) return;
      P.querySelectorAll<HTMLElement>(".dc").forEach((b) => (b.style.display = b.dataset.for === s.value ? "grid" : "none"));
      const w = P.querySelector<HTMLSelectElement>("[data-f=why]");
      const ot = P.querySelector<HTMLElement>("[data-oth]");
      if (ot) ot.style.display = w && w.value === "Other" ? "grid" : "none";
    }
    function syncHold() {
      const s = P.querySelector<HTMLSelectElement>("[data-f=st]");
      const h = P.querySelector<HTMLElement>("[data-hold]");
      if (h) h.style.display = s && s.value === "On Hold" ? "grid" : "none";
    }

    // ---------- Save actions
    function saveDec(i: number) {
      const x = ed(i);
      const d = fv("dec");
      const prev = dec(i);
      if (needName("dec")) return;
      if (d === DEC[1] && (!fv("pic") || !fv("tgt"))) {
        return showErr("dec", "Approved needs a PIC and a Target Completion Date.");
      }
      if (d === DEC[2]) {
        if (!fv("why")) return showErr("dec", "Please choose a reason for Not Approved.");
        if (fv("why") === "Other" && !fv("whyTxt")) return showErr("dec", "Please explain the reason (Other).");
      }
      if (d === DEC[3] && !fv("rvNotes")) return showErr("dec", "Please add discussion notes for Under Review.");
      if (d === prev && d === DEC[0]) return showErr("dec", "Select a decision first.");
      let tx = "";
      x.dec = d;
      x.decBy = me().name;
      x.decAt = nowI();
      if (d === DEC[1]) {
        Object.assign(x, { pic: fv("pic"), tgt: fv("tgt"), plan: fv("plan"), req: fv("req") });
        x.st = x.st || IST[0];
        x.pct = x.pct || 0;
        tx = `PIC: ${x.pic}\nTarget date: ${x.tgt}${x.plan ? "\nPlan: " + x.plan : ""}${
          x.req ? "\nAdditional requirements: " + x.req : ""
        }`;
      }
      if (d === DEC[2]) {
        x.why = fv("why");
        x.whyTxt = x.why === "Other" ? fv("whyTxt") : "";
        tx = "Reason: " + x.why + (x.whyTxt ? " — " + x.whyTxt : "");
      }
      if (d === DEC[3]) {
        x.rvNotes = fv("rvNotes");
        tx = "Discussion notes: " + x.rvNotes;
      }
      hlog(i, { kind: "Decision", pst: prev, nst: d, text: tx });
      toast("Decision saved");
      refresh(i);
    }

    function saveProg(
      i: number,
      v: {
        st: string;
        pct: string | number;
        pic: string;
        tgt: string;
        act: string;
        holdWhy: string;
        restart: string;
        latest?: string;
        chal?: string;
        next?: string;
        notes?: string;
      },
      quick: boolean
    ) {
      const x = ed(i);
      const pst = ist(i);
      const pp = pct(i);
      if (!me().name) {
        return needName("prg") ? "Please enter your name at the top of this page." : "";
      }
      const st = v.st;
      let np = Math.max(0, Math.min(100, +v.pct || 0));
      const pic = v.pic;
      const tgt = v.tgt;
      if (!pic || !tgt) return "A PIC and a Target Completion Date are required.";
      if (st === IST[0]) np = 0;
      if (st === IST[4]) np = 100;
      if (np === 100 && st !== IST[4]) return "When progress reaches 100%, set the status to Completed.";
      if (st === IST[3] && (!v.holdWhy || !v.restart)) return "On Hold needs a reason and an expected restart date.";
      const act = st === IST[4] ? v.act || today() : "";
      const texts = [v.latest, v.chal, v.next, v.notes].some(Boolean);
      if (
        st === pst &&
        np === pp &&
        pic === x.pic &&
        tgt === x.tgt &&
        !texts &&
        act === (x.act || "") &&
        (st !== IST[3] || (v.holdWhy === x.holdWhy && v.restart === x.restart))
      ) {
        return "Nothing to save. Change the status or progress, or write an update.";
      }
      Object.assign(x, { st, pct: np, pic, tgt });
      if (act) x.act = act;
      else delete x.act;
      if (st === IST[3]) {
        x.holdWhy = v.holdWhy;
        x.restart = v.restart;
      } else {
        delete x.holdWhy;
        delete x.restart;
      }
      if (v.latest) x.latest = v.latest;
      if (v.chal) x.chal = v.chal;
      if (v.next) x.next = v.next;
      if (v.notes) x.notes = v.notes;
      const resp = x.odReq;
      x.odReq = null;
      if (st === IST[4] && pst !== IST[4]) x.od = { s: ODS[0], at: nowI() };
      hlog(i, {
        kind: "Progress",
        pst,
        nst: st,
        pp,
        np,
        latest: v.latest,
        chal: v.chal,
        next: v.next,
        notes: v.notes,
        text:
          (quick ? "Quick update from the Progress Monitoring table. " : "") +
          (st === IST[3] ? `On hold: ${v.holdWhy}. Expected restart: ${v.restart}. ` : "") +
          (resp ? "Responded to OD request. " : ""),
      });
      return "";
    }

    const progVals = (i: number) => {
      const x = e(i);
      const st = ist(i);
      return {
        st,
        pct: pct(i),
        pic: x.pic || "",
        tgt: x.tgt || "",
        act: x.act || "",
        holdWhy: x.holdWhy || "",
        restart: x.restart || "",
      };
    };

    function saveCls(i: number, confirm: boolean) {
      if (!canCls()) return;
      if (!me().name) {
        const nm = fv("cname");
        if (!nm) return showErr("cls", "Please enter your name. It is recorded in the classification history.");
        DB.me.name = nm;
        saveMe(DB.me);
      }
      const x = C(i);
      const cats = CATS.filter((c) => P.querySelector<HTMLInputElement>(`[data-cc="${c}"]`)!.checked);
      const type = fv("ctype");
      const note = fv("cnote");
      const st = confirm ? CST[2] : CST[1];
      if (confirm && (!cats.length || !type)) {
        return showErr("cls", "To confirm, select at least one category and one implementation type.");
      }
      const v = x.final;
      const unchanged = !!v && same(v.cats, cats) && v.type === type && x.st === st;
      if (unchanged && !note) return showErr("cls", "Nothing to save. Change the classification or add a note.");
      const prev = v ? { cats: [...v.cats], type: v.type, status: x.st, note: v.note || "" } : null;
      const m = me();
      const t = nowI();
      const action = confirm
        ? unchanged
          ? "Note added"
          : prev && prev.status === CST[2]
          ? "Confirmed classification changed"
          : "Classification confirmed"
        : prev && prev.status === CST[2]
        ? "Reopened for review"
        : "Saved for review";
      x.final = { cats: [...cats], type, note: note || (unchanged && v ? v.note : "") };
      x.st = st;
      if (confirm && !unchanged) {
        x.confBy = m.name;
        x.confAt = t;
      }
      x.h.push({
        t,
        by: m.name,
        role: m.role === "OD" ? "OD Team / Admin" : "Management",
        action,
        sys: x.sys,
        prev,
        next: { cats: [...cats], type, status: st, note: x.final.note },
        reason: note,
      });
      apiJson(`/api/classifications/${encodeURIComponent(ID(i))}`, "PUT", x).catch(() =>
        toast("Failed to save classification to MySQL")
      );
      toast(confirm ? "Classification confirmed" : "Saved as Under Review");
      refresh(i);
    }

    function refresh(i?: number, o?: { err?: string; errk?: string; focus?: string }) {
      draw();
      if (cur >= 0 && i != null) openP(i, { keep: 1, ...o });
    }

    function setSub(s: string) {
      sub = s;
      SUBS.forEach(([k]) => $("#im-" + k).classList.toggle("on", k === s));
      document.querySelectorAll<HTMLButtonElement>("#imNav .btn").forEach((b) =>
        b.classList.toggle("on", b.dataset.sub === s)
      );
      closeP();
      draw();
      window.scrollTo(0, 0);
    }

    function draw() {
      drawRole();
      const drawers: Record<string, () => void> = {
        ov: drawOv,
        trk: drawTrk,
        dec: drawDec,
        prg: drawPrg,
        res: drawRes,
        cls: drawCls,
      };
      drawers[sub]?.();
    }

    $("#imNav").innerHTML = SUBS.map(([k, l]) => `<button class="btn" data-sub="${k}">${l}</button>`).join("");
    const root = $("#impmon");

    root.addEventListener(
      "click",
      (ev) => {
        const t = ev.target as HTMLElement;
        const o = t.closest<HTMLElement>("[data-open]");
        if (o && o.dataset.open != null) return openP(+o.dataset.open, { focus: o.dataset.fo });
        const sb = t.closest<HTMLElement>("[data-sub]");
        if (sb && sb.dataset.sub) return setSub(sb.dataset.sub);
        const fl = t.closest<HTMLElement>("[data-fl]");
        if (fl && fl.dataset.fl) return goTracker({ flag: fl.dataset.fl });
        const tf = t.closest<HTMLElement>("[data-tf]");
        if (tf && tf.dataset.tf) return goTracker({ flag: tf.dataset.tf });
        const sg = t.closest<HTMLElement>("[data-sg]");
        if (sg && sg.dataset.sg != null && sg.dataset.dep) {
          const stgName = STG[+sg.dataset.sg];
          return goTracker(
            DEC.includes(stgName) && stgName !== DEC[1]
              ? { dep: sg.dataset.dep, dec: stgName }
              : { dep: sg.dataset.dep, dec: DEC[1], st: stgName }
          );
        }
        if (t.closest("[data-clear]")) {
          Object.assign(F, {
            q: "",
            div: "all",
            dep: "all",
            dec: "all",
            st: "all",
            pic: "all",
            tg: "all",
            ov: "all",
            flag: "",
            cc: "all",
            ct: "all",
            pg: 1,
          });
          ($("#imq") as HTMLInputElement).value = "";
          return draw();
        }
        const th = t.closest<HTMLElement>("#imT th[data-k]");
        if (th && th.dataset.k) {
          F.d = F.k === th.dataset.k ? -Number(F.d) : 1;
          F.k = th.dataset.k;
          return draw();
        }
        const pg = t.closest<HTMLElement>("[data-pg]");
        if (pg && pg.dataset.pg) {
          F.pg = Number(F.pg) + +pg.dataset.pg;
          return draw();
        }
        const df = t.closest<HTMLElement>("[data-df]");
        if (df && df.dataset.df) {
          DF.dec = df.dataset.df;
          return draw();
        }
        const pf = t.closest<HTMLElement>("[data-pf]");
        if (pf && pf.dataset.pf) {
          PF.flag = pf.dataset.pf;
          return draw();
        }
        const cp = t.closest<HTMLElement>("[data-copy]");
        if (cp && cp.dataset.copy) {
          const m = cp.dataset.copy;
          (navigator.clipboard ? navigator.clipboard.writeText(m) : Promise.reject())
            .then(() => toast("Reminder message copied"))
            .catch(() => {
              cp.insertAdjacentHTML("afterend", `<textarea readonly style="width:100%;min-height:120px">${E(m)}</textarea>`);
              toast("Copy not available here. Select the text below.");
            });
          return;
        }
        const tr = t.closest<HTMLElement>("#imT tbody tr[data-i]");
        if (tr && !t.closest("button") && tr.dataset.i != null) openP(+tr.dataset.i);
      },
      { signal }
    );

    root.addEventListener(
      "input",
      (ev) => {
        const t = ev.target as HTMLInputElement | HTMLSelectElement;
        if (t.id === "imq") {
          F.q = t.value;
          F.pg = 1;
          drawTrk();
        } else if (t.dataset.k && t.closest("#imTs")) {
          F[t.dataset.k] = t.value === "yes" ? "yes" : t.value;
          F.pg = 1;
          drawTrk();
        } else if (t.hasAttribute("data-sz")) {
          F.sz = +t.value;
          F.pg = 1;
          drawTrk();
        } else if (t.id === "imDq") {
          DF.q = t.value;
          drawDec();
        } else if (t.dataset.df2) {
          DF.dep = t.value;
          drawDec();
        } else if (t.id === "imPq") {
          PF.q = t.value;
          drawPrg();
        } else if (t.dataset.pf2) {
          PF[t.dataset.pf2] = t.value;
          drawPrg();
        } else if (t.id === "imRq") {
          RF.q = t.value;
          drawRes();
        } else if (t.dataset.rf) {
          RF[t.dataset.rf] = t.value;
          drawRes();
        } else if (t.id === "imRole") {
          DB.me.role = t.value;
          saveMe(DB.me);
          closeP();
          draw();
        } else if (t.id === "imDept") {
          DB.me.dept = t.value;
          saveMe(DB.me);
          closeP();
          draw();
        }
      },
      { signal }
    );

    root.addEventListener(
      "change",
      (ev) => {
        const t = ev.target as HTMLInputElement | HTMLSelectElement;
        if (t.id === "imName") {
          DB.me.name = t.value.trim();
          saveMe(DB.me);
          toast("Name saved");
          return;
        }
        const k = t.dataset.q;
        if (k && t.dataset.i != null) {
          const i = +t.dataset.i;
          const v = progVals(i);
          if (k === "st") {
            v.st = t.value;
            if (t.value === IST[4]) v.pct = 100;
            if (t.value === IST[0]) v.pct = 0;
            if (t.value === IST[3]) {
              draw();
              return openP(i, {
                focus: "prg",
                errk: "prg",
                err: "Please give a reason and expected restart date for On Hold, then save.",
              });
            }
          } else {
            v.pct = +t.value;
          }
          const m = saveProg(i, v, true);
          if (m) {
            toast(m);
            draw();
            if (!m.startsWith("Please enter")) openP(i, { errk: "prg", err: m });
            return;
          }
          toast("Progress updated");
          draw();
        }
      },
      { signal }
    );

    P.addEventListener(
      "input",
      (ev) => {
        const t = ev.target as HTMLInputElement | HTMLSelectElement;
        if (t.dataset.f === "pct") {
          const v = Math.max(0, Math.min(100, +t.value || 0));
          P.querySelectorAll<HTMLInputElement>("[data-f=pct]").forEach((n) => {
            if (n !== t) n.value = String(v);
          });
          return;
        }
        if (t.dataset.f === "why") syncDec();
      },
      { signal }
    );

    P.addEventListener(
      "change",
      (ev) => {
        const t = ev.target as HTMLInputElement | HTMLSelectElement;
        if (t.dataset.f === "dec") syncDec();
        if (t.dataset.f === "st") {
          syncHold();
          if (t.value === IST[4]) P.querySelectorAll<HTMLInputElement>("[data-f=pct]").forEach((n) => (n.value = "100"));
          if (t.value === IST[0]) P.querySelectorAll<HTMLInputElement>("[data-f=pct]").forEach((n) => (n.value = "0"));
        }
        if (t.dataset.f === "why") syncDec();
      },
      { signal }
    );

    const drawIds = () => {
      const m: Record<string, () => number[]> = {
        trk: () => {
          const A = rows();
          const fn = SK[String(F.k)];
          const dir = Number(F.d);
          return A.sort((a, b) => {
            const x = fn(a);
            const y = fn(b);
            return (
              (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))) * dir || a - b
            );
          });
        },
        dec: () => list(),
        prg: () => list().filter(apr),
        res: () => list().filter(fin),
        ov: () => list(),
        cls: clsIds,
      };
      return m[sub]();
    };

    P.addEventListener(
      "click",
      (ev) => {
        const target = ev.target as HTMLElement;
        const ca = target.closest<HTMLElement>("[data-ca]");
        if (ca && cur >= 0) {
          const k = ca.dataset.ca;
          if (k === "copy") {
            const s = C(cur).sys;
            P.querySelectorAll<HTMLInputElement>("[data-cc]").forEach((n) => (n.checked = s.cats.includes(n.dataset.cc!)));
            const sel = P.querySelector<HTMLSelectElement>("[data-f=ctype]");
            if (sel) sel.value = s.type;
            return toast("Suggestion copied into the form. Not saved yet.");
          }
          saveCls(cur, k === "confirm");
          return;
        }
        const a = target.closest<HTMLElement>("[data-a]");
        if (!a) return;
        const i = cur;
        const k = a.dataset.a;
        if (k === "close") return closeP();
        if (k === "prev" || k === "next") {
          const ids = drawIds();
          const p = ids.indexOf(i) + (k === "next" ? 1 : -1);
          if (ids[p] !== undefined) openP(ids[p]);
          return;
        }
        if (k === "savedec") return saveDec(i);
        if (k === "saveprg") {
          const pctInput = P.querySelector<HTMLInputElement>("input[data-f=pct][type=number]");
          const v = {
            st: fv("st"),
            pct: pctInput ? pctInput.value : "0",
            pic: fv("pic2"),
            tgt: fv("tgt2"),
            act: fv("act"),
            holdWhy: fv("holdWhy"),
            restart: fv("restart"),
            latest: fv("latest"),
            chal: fv("chal"),
            next: fv("next"),
            notes: fv("notes"),
          };
          const m = saveProg(i, v, false);
          if (m) return showErr("prg", m);
          toast("Update saved");
          return refresh(i);
        }
        if (!isOD() && ["savod", "odcom", "odreq", "savval"].includes(k || "")) return;
        if (k === "savod") {
          if (needName("od")) return;
          const s = fv("ods");
          const x = ed(i);
          const pst = ist(i);
          const ex = fv("odx");
          const nx = fv("odn");
          const cm = fv("odc");
          if (!s) return showErr("od", "Choose a review status.");
          if ((s === ODS[1] || s === ODS[3]) && (!ex || !nx)) {
            return showErr("od", "Need Revision and Not Yet Effective require an explanation and a recommended next action.");
          }
          if (s === ODS[2] && !fin(i)) return showErr("od", "Only a Completed improvement can be Verified.");
          x.od = { s, expl: ex, nxt: nx, cm, by: me().name, at: nowI() };
          if (s === ODS[2]) {
            x.st = "Verified";
            x.pct = 100;
          }
          if (s === ODS[1] && fin(i)) {
            x.st = "In Progress";
            x.pct = Math.min(x.pct || 99, 99);
            delete x.act;
          }
          hlog(i, {
            kind: "OD Review",
            pst,
            nst: ist(i),
            pp: pct(i),
            np: pct(i),
            text: `Review: ${s}${ex ? "\nExplanation: " + ex : ""}${nx ? "\nRecommended next action: " + nx : ""}${
              cm ? "\nComment: " + cm : ""
            }`,
          });
          toast("Review saved");
          return refresh(i);
        }
        if (k === "odcom" || k === "odreq") {
          if (needName("od")) return;
          const c = fv("odc");
          if (!c) return showErr("od", "Write a comment first.");
          const x = ed(i);
          if (k === "odreq") x.odReq = { text: c, by: me().name, at: nowI() };
          hlog(i, { kind: k === "odreq" ? "OD Request" : "OD Comment", text: c });
          toast(k === "odreq" ? "Update requested from the department" : "Comment added");
          return refresh(i);
        }
        if (k === "savres") {
          if (needName("res")) return;
          const v = {
            prev: fv("prev"),
            impl: fv("impl"),
            impact: fv("impact"),
            time: fv("time"),
            cost: fv("cost"),
            acc: fv("accv"),
            docs: fv("docs"),
          };
          if (!v.prev || !v.impl || !v.impact) {
            return showErr("res", "Previous condition, improvement implemented and results are required.");
          }
          const x = ed(i);
          x.res = { ...v, by: me().name, at: nowI(), vs: "Waiting for Validation" };
          hlog(i, {
            kind: "Results",
            text: `Results: ${v.impact}${v.time ? "\nTime saved: " + v.time : ""}${
              v.cost ? "\nCost saving: " + v.cost : ""
            }${v.acc ? "\nAccuracy: " + v.acc : ""}${v.docs ? "\nEvidence: " + v.docs : ""}`,
          });
          toast("Results saved. Waiting for OD validation");
          return refresh(i);
        }
        if (k === "savval") {
          if (needName("val")) return;
          const s = fv("vs");
          const n = fv("vnote");
          if (!s) return showErr("val", "Choose a validation result.");
          if (s !== "Validated" && !n) return showErr("val", "Add a note explaining what evidence is needed.");
          const x = ed(i);
          if (x.res) Object.assign(x.res, { vs: s, vnote: n, vby: me().name, vat: nowI() });
          hlog(i, { kind: "Results validation", text: `${s}${n ? ": " + n : ""}` });
          toast("Validation saved");
          return refresh(i);
        }
      },
      { signal }
    );

    O.onclick = closeP;
    window.addEventListener("hashchange", closeP, { signal });
    document.addEventListener(
      "keydown",
      (ev) => {
        if (ev.key === "Escape" && P.classList.contains("on")) closeP();
      },
      { signal }
    );

    // ---------- Classification events & reports
    const CLSHd = [
      "Final Categories",
      "Final Implementation Type",
      "Classification Decision Status",
      "Decision Note",
      "Confirmed By",
      "Confirmed Date",
      "Suggested Categories",
      "Suggested Implementation Type",
      "Recommendation Explanation",
    ];
    const clsCols = (i: number) => {
      const x = C(i);
      const k = conf(i);
      const v = x.final;
      return [
        k && v ? v.cats.join("; ") : "",
        k && v ? v.type : "",
        x.st,
        v ? v.note : "",
        k ? x.confBy || "" : "",
        k ? fd(x.confAt) : "",
        x.sys.needs ? "Needs Review" : x.sys.cats.join("; "),
        x.sys.needs ? "Needs Review" : x.sys.type,
        x.sys.why,
      ];
    };
    const csvq = (v: unknown) => {
      let s = String(v ?? "");
      if (/^[=+\-@]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const clsCsv = () =>
      "\ufeff" +
      [["ID", "Department", "Work Process", ...CLSHd], ...R.map((r, i) => [ID(i), r[1], r[2], ...clsCols(i)])]
        .map((r) => r.map(csvq).join(","))
        .join("\r\n");
    const histCsv = () =>
      "\ufeff" +
      [
        [
          "ID",
          "Work Process",
          "Timestamp (ISO)",
          "User",
          "Role",
          "Action",
          "Original System Suggestion",
          "Previous Final Classification",
          "Updated Final Classification",
          "Reason",
        ],
        ...R.flatMap((r, i) =>
          C(i).h.map((h) => [
            ID(i),
            r[2],
            h.t,
            h.by,
            h.role,
            h.action,
            h.sys.needs ? "Needs Review" : cls1(h.sys),
            h.prev ? cls1(h.prev) : "",
            h.next ? cls1(h.next) : "",
            h.reason,
          ])
        ),
      ]
        .map((r) => r.map(csvq).join(","))
        .join("\r\n");

    const CHd = [
      "ID",
      ...H,
      "Decision",
      "Decision By",
      "Decision Date",
      "Not Approved Reason",
      "Other Explanation",
      "Review Notes",
      "PIC",
      "Target Date",
      "Implementation Plan",
      "Additional Requirements",
      "Status",
      "Progress %",
      "Actual Completion Date",
      "On Hold Reason",
      "Expected Restart",
      "Latest Update",
      "Current Challenges",
      "Next Action",
      "OD Review Status",
      "OD Explanation",
      "OD Next Action",
      "OD Comment",
      "Results: Previous Condition",
      "Results: Improvement Implemented",
      "Results: Impact",
      "Results: Time Saved",
      "Results: Cost Saving",
      "Results: Accuracy",
      "Results: Evidence",
      "Results: OD Validation",
      "Last Update",
      "History Entries",
    ];
    function csvOut() {
      const q = (v: unknown) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
      return (
        "\ufeff" +
        [
          [...CHd, ...CLSHd],
          ...R.map((r, i) => {
            const x = e(i);
            const s = x.res || ({} as NonNullable<ImRecordPayload["res"]>);
            const o = x.od || ({} as NonNullable<ImRecordPayload["od"]>);
            return [
              ID(i),
              ...r,
              dec(i),
              x.decBy,
              fd(x.decAt) === "—" ? "" : fd(x.decAt),
              x.why,
              x.whyTxt,
              x.rvNotes,
              x.pic,
              x.tgt,
              x.plan,
              x.req,
              ist(i),
              apr(i) ? pct(i) : "",
              x.act,
              x.holdWhy,
              x.restart,
              x.latest,
              x.chal,
              x.next,
              o.s,
              o.expl,
              o.nxt,
              o.cm,
              s.prev,
              s.impl,
              s.impact,
              s.time,
              s.cost,
              s.acc,
              s.docs,
              s.vs,
              x.upd ? fd(x.upd) : "",
              hist(i).length,
              ...clsCols(i),
            ];
          }),
        ]
          .map((r) => r.map(q).join(","))
          .join("\r\n")
      );
    }

    function dl(n: string, t: string, m: string) {
      try {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([t], { type: m }));
        a.download = n;
        document.body.appendChild(a);
        a.click();
        a.remove();
        toast("Exported " + n);
      } catch {
        toast("Export is not available in this view.");
      }
    }

    $("#imEx").onclick = () => dl("KCG_Improvement_Monitoring.csv", csvOut(), "text/csv;charset=utf-8");
    $("#imJs").onclick = () =>
      dl(
        "KCG_Improvement_Monitoring_backup.json",
        JSON.stringify(
          {
            schema: "kcg-improvement-monitoring",
            version: 1,
            exported: nowI(),
            storage: "MySQL database (Next.js + Prisma)",
            records: DB.rec,
          },
          null,
          1
        ),
        "application/json"
      );
    $("#imIm").onclick = () => ($("#imF") as HTMLInputElement).click();
    ($("#imF") as HTMLInputElement).onchange = (ev) => {
      const input = ev.target as HTMLInputElement;
      const fl = input.files?.[0];
      if (!fl) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const o = JSON.parse(String(rd.result || ""));
          if (o.schema !== "kcg-improvement-monitoring" || !o.records) throw new Error("invalid");
          DB.rec = o.records;
          apiJson("/api/improvements/import", "POST", { records: DB.rec }).catch(() =>
            toast("Failed to import records to MySQL")
          );
          draw();
          toast(`Imported ${Object.keys(o.records).length} records`);
        } catch {
          toast("Import failed: use a JSON backup exported from this module");
        }
        input.value = "";
      };
      rd.readAsText(fl);
    };

    let rs0: ReturnType<typeof setTimeout> | null = null;
    $("#imReset").onclick = function () {
      const btn = this as HTMLButtonElement;
      if (!rs0) {
        btn.textContent = "Click again to confirm";
        rs0 = setTimeout(() => {
          rs0 = null;
          btn.textContent = "Reset all updates";
        }, 3000);
        return;
      }
      clearTimeout(rs0);
      rs0 = null;
      btn.textContent = "Reset all updates";
      DB.rec = {};
      apiJson("/api/improvements/reset", "POST").catch(() => toast("Failed to reset improvements in MySQL"));
      closeP();
      draw();
      toast("All monitoring updates cleared. The 67 original improvements are unchanged.");
    };

    function validRec(x: ClsRecordPayload | undefined): x is ClsRecordPayload {
      const okc = (v: { cats?: string[]; type?: string } | null | undefined) =>
        !!v &&
        Array.isArray(v.cats) &&
        v.cats.every((c) => (CATS as readonly string[]).includes(c)) &&
        (!v.type || (TYPES as readonly string[]).includes(v.type));
      return (
        !!x &&
        CST.includes(x.st) &&
        Array.isArray(x.h) &&
        (x.final == null || okc(x.final)) &&
        (x.st !== CST[2] || (okc(x.final) && !!x.final!.type && x.final!.cats.length > 0)) &&
        x.h.every((h) => h && h.t && h.sys && Array.isArray(h.sys.cats) && (!h.prev || okc(h.prev)) && (!h.next || okc(h.next)))
      );
    }

    function mergeCls(o: Record<string, ClsRecordPayload>) {
      let n = 0;
      const changed: Record<string, ClsRecordPayload> = {};
      R.forEach((_, i) => {
        const a = C(i);
        const b = o[ID(i)];
        if (!validRec(b)) return;
        const key = (h: ClsRecordPayload["h"][number]) => [h.t, h.by, h.action].join("|");
        const seen = new Set(a.h.map(key));
        const gen = (h: ClsRecordPayload["h"][number]) =>
          !h.next && [h.sys.cats.join(), h.sys.type, h.sys.why].join("|");
        const have = new Set(a.h.map(gen).filter(Boolean));
        const add = b.h.filter((h) => !seen.has(key(h)) && !(gen(h) && have.has(gen(h))));
        if (!add.length) return;
        const last = (h: ClsRecordPayload["h"]) => h.filter((z) => z.next).reduce((m, z) => (z.t > m ? z.t : m), "");
        if (last(b.h) > last(a.h)) {
          Object.assign(a, { st: b.st, final: b.final, confBy: b.confBy, confAt: b.confAt });
        }
        a.h = [...a.h, ...add].sort((p, q) => p.t.localeCompare(q.t));
        changed[ID(i)] = a;
        n++;
      });
      if (n > 0) {
        apiJson("/api/classifications/merge", "POST", { records: changed }).catch(() =>
          toast("Failed to save merged classifications to MySQL")
        );
      }
      return n;
    }

    const clsRoot = $("#im-cls");
    clsRoot.addEventListener(
      "click",
      (ev) => {
        const t = ev.target as HTMLElement;
        const q = (s: string) => t.closest<HTMLElement>(s);
        let n: HTMLElement | null;
        if ((n = q("[data-cb]"))) {
          CF.basis = n.dataset.cb!;
          CF.cat = CF.type = "all";
          CF.pg = 1;
          return drawCls();
        }
        if (q("[data-creset]")) {
          resetCF();
          return drawCls();
        }
        if ((n = q("[data-ck]"))) {
          const k = n.dataset.ck;
          resetCF();
          if (k === "pend") CF.st = "pending";
          if (k === "conf") CF.st = CST[2];
          if (k === "need") CF.nr = true;
          return goList();
        }
        if ((n = q("[data-ccat]"))) {
          const v = n.getAttribute("data-ccat")!;
          CF.cat = CF.cat === v ? "all" : v;
          CF.pg = 1;
          return CF.cat === "all" ? drawCls() : goList();
        }
        if ((n = q("[data-ctype]"))) {
          const v = n.getAttribute("data-ctype")!;
          CF.type = CF.type === v ? "all" : v;
          CF.pg = 1;
          return CF.type === "all" ? drawCls() : goList();
        }
        if ((n = q("[data-mc]"))) {
          CF.cat = n.dataset.mc!;
          CF.type = n.dataset.mt!;
          CF.pg = 1;
          return goList();
        }
        if ((n = q("[data-cpg]"))) {
          CF.pg += +n.dataset.cpg!;
          return drawClsList();
        }
        if ((n = q("[data-cx]"))) {
          const k = n.dataset.cx;
          if (k === "csv") dl("KCG_Improvement_Classification.csv", clsCsv(), "text/csv;charset=utf-8");
          if (k === "hist") dl("KCG_Classification_History.csv", histCsv(), "text/csv;charset=utf-8");
          if (k === "json") {
            dl(
              "KCG_Classification_backup.json",
              JSON.stringify(
                { schema: "kcg-improvement-classification", version: 1, exported: nowI(), records: CDB.rec },
                null,
                1
              ),
              "application/json"
            );
          }
          if (k === "imp") ($("#cF") as HTMLInputElement).click();
          return;
        }
        const tr = q("tr[data-ci]");
        if (tr && !q("button") && tr.dataset.ci != null) openP(+tr.dataset.ci, { focus: "cls" });
      },
      { signal }
    );

    clsRoot.addEventListener(
      "input",
      (ev) => {
        const t = ev.target as HTMLInputElement;
        if (t.id === "cq") {
          CF.q = t.value;
          CF.pg = 1;
          drawCls();
        }
      },
      { signal }
    );

    clsRoot.addEventListener(
      "change",
      (ev) => {
        const t = ev.target as HTMLSelectElement;
        if (t.dataset.cf) {
          (CF as unknown as Record<string, string | boolean | number>)[t.dataset.cf] = t.value;
          if (t.dataset.cf === "st") CF.nr = false;
          CF.pg = 1;
          drawCls();
        }
      },
      { signal }
    );

    ($("#cF") as HTMLInputElement).onchange = (ev) => {
      const input = ev.target as HTMLInputElement;
      const fl = input.files?.[0];
      if (!fl) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const o = JSON.parse(String(rd.result || ""));
          if (o.schema !== "kcg-improvement-classification" || !o.records) throw new Error("invalid");
          const n = mergeCls(o.records);
          draw();
          toast(`Merged updates for ${n} records`);
        } catch {
          toast("Import failed: use a classification backup JSON");
        }
        input.value = "";
      };
      rd.readAsText(fl);
    };

    $("#goCls").onclick = () => {
      sub = "cls";
      const n = document.querySelector<HTMLElement>("[data-go=impmon]");
      n?.click();
      setSub("cls");
    };

    enterIm = () => setSub(sub);
  })();

  // Show initial active tab based on URL hash
  show(window.location.hash.slice(1));

  return () => {
    ac.abort();
    if (toastTimer) clearTimeout(toastTimer);
  };
}
