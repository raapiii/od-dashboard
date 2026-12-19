"use client";

import { useEffect } from "react";
import PortalHeader from "@/components/PortalHeader";
import { initKcgDashboard, type DashboardBootstrap } from "@/lib/dashboard-engine";

interface Props {
  initialData: DashboardBootstrap;
}

export default function KcgDashboard({ initialData }: Props) {
  useEffect(() => {
    return initKcgDashboard(initialData);
  }, [initialData]);

  return (
    <div className="kcg-app-shell">
      <PortalHeader sticky />
      <div className="kcg-dash-root">
        <aside className="side" id="side"></aside>
      <main>
        <section id="overview" className="tab on">
          <div className="hero">
            <div>
              <h1>KPI Report 2026–2027</h1>
              <div className="sub">Organizational Development &amp; Transformation System</div>
              <span className="pill" style={{ marginTop: 16 }}>
                FY 2026 / Plan 2027
              </span>
            </div>
            <div className="dn" id="hr" style={{ gridTemplateColumns: "170px 1fr" }}></div>
          </div>
          <div className="hd mt">
            <div>
              <h2>Overview</h2>
              <div className="hint">Summary based on the 2026 KPI report and the 2027 plan.</div>
            </div>
          </div>
          <div className="g4" id="ovc"></div>
          <div className="pn jsum mt" data-jsum="" data-go="jdjuknis"></div>
          <div className="note">
            <b>Key points</b>
            <br />
            31 of 34 PIC have completed shadowing. 327 improvements are recorded: 67 Process Improve and 260 JD &amp;
            Juknis.
          </div>
          <details className="more">
            <summary>More charts and process flow</summary>
            <div className="g2">
              <div className="pn">
                <h3>Shadowing completion</h3>
                <div id="ovs"></div>
              </div>
              <div className="pn">
                <h3>Improvement portfolio</h3>
                <div id="ovi"></div>
              </div>
            </div>
            <div className="g2">
              <div className="pn">
                <h3>Improvements by type</h3>
                <div className="dn" id="d1"></div>
                <div className="hint mt">Total improvements: 67 Process Improve and 260 JD &amp; Juknis.</div>
              </div>
              <div className="pn">
                <h3>Shadowing completion</h3>
                <div className="dn" id="d2"></div>
                <div className="hint mt">31 completed and 3 in progress, out of 34 PIC.</div>
              </div>
            </div>
            <div className="pn" style={{ marginTop: 14 }}>
              <h3>OD transformation journey</h3>
              <div id="jr"></div>
            </div>
          </details>
        </section>

        <section id="shadow" className="tab">
          <div className="hd">
            <div>
              <h2>Shadowing Progress</h2>
              <div className="hint">Completion status by division, from slide 4.</div>
            </div>
          </div>
          <div className="g3" id="shc"></div>
          <div className="note">The 3 pending PIC are in Store Operations CK: Incharge, SSA and SA.</div>
          <details className="more">
            <summary>Progress charts</summary>
            <div className="g2">
              <div className="pn">
                <h3>Completion status</h3>
                <div id="shb"></div>
              </div>
              <div className="pn">
                <h3>Completed by division</h3>
                <div id="dvb"></div>
              </div>
            </div>
          </details>
          <h3 className="sh">Shadowing roster</h3>
          <div className="hint">
            Filter by report, division, department or status. Select “Lihat file” to open the workload file.
          </div>
          <div className="ctl" id="rsc"></div>
          <div className="tw">
            <table></table>
          </div>
          <div className="hint mt" id="rsn"></div>
        </section>

        <section id="workload" className="tab">
          <div className="hd">
            <div>
              <h2>Workload</h2>
              <div className="hint">Workload per job title, in hours per month (h/mo).</div>
            </div>
            <span className="pill">Before vs after</span>
          </div>
          <div className="ctl" id="wkc"></div>
          <div className="g4" id="wkk"></div>
          <div className="pn mt">
            <h3>Top 10 roles by workload reduction</h3>
            <div className="hint">
              Largest reductions for the current filter. A shorter After bar means a bigger reduction.
            </div>
            <div className="lgd" style={{ margin: "0 0 6px" }}>
              <span>
                <i className="sw" style={{ background: "#087f87" }}></i>Before
              </span>
              <span>
                <i className="sw" style={{ background: "#c4d64b" }}></i>After
              </span>
            </div>
            <div id="wkb"></div>
          </div>
          <div className="note">
            <b>Insight</b>
            <br />
            <span id="wki">Select a report or search a job title to see its summary.</span>
          </div>
          <details className="more">
            <summary>
              Detailed table <span className="mu" id="wkn"></span>
            </summary>
            <div className="hint">All roles for the current filter. Click a column heading to sort.</div>
            <div className="tw">
              <table id="wkt"></table>
            </div>
          </details>
        </section>

        <section id="alignment" className="tab">
          <div className="hd">
            <div>
              <h2>JD &amp; Juknis Alignment</h2>
              <div className="hint">Alignment summary, based on the latest recap.</div>
            </div>
          </div>
          <div className="g4" id="alc"></div>
          <div className="note">
            Totals match the HO and Store Operations recaps. JD: 320 reflected (HO 152 + Store 168) and 73 not
            reflected (HO 53 + Store 20). Juknis: 146 reflected (HO 146, Store 0) and 187 missing or not reflected
            (HO), plus 12 Store roles marked “Tidak memiliki Juknis”. Dashes and text notes are not counted as zero.
          </div>
          <div className="pn jsum mt" data-jsum="" data-go="jdjuknis"></div>
          <details className="more">
            <summary>JD and Juknis by function</summary>
            <div className="g2">
              <div className="pn">
                <h3>Job Description</h3>
                <div id="jdb"></div>
                <span className="pill">JD not reflected 73</span>
              </div>
              <div className="pn">
                <h3>Juknis</h3>
                <div id="jkb"></div>
                <span className="pill">Juknis not reflected / not available 187</span>
              </div>
            </div>
          </details>
        </section>

        <section id="improve" className="tab">
          <div className="hd">
            <div>
              <h2>Improvement</h2>
              <div className="hint">Process improvement, JD &amp; Juknis, departments and benefits.</div>
            </div>
            <div className="ctl" style={{ margin: 0 }}>
              <button className="btn" id="goCls">
                Smart Classification →
              </button>
              <button className="btn on" data-go="impmon">
                Open Improvement Monitoring →
              </button>
            </div>
          </div>
          <div className="g4" id="imc"></div>
          <div className="g2">
            <div className="pn">
              <h3>Process improvement by division</h3>
              <div className="ctl" style={{ marginTop: 0 }}>
                <button className="btn on" data-m="departments">
                  By department
                </button>
                <button className="btn" data-m="divisions">
                  By division
                </button>
              </div>
              <div id="dpb"></div>
            </div>
            <div className="pn">
              <h3>Benefit tags</h3>
              <div id="bnb"></div>
            </div>
          </div>
          <details className="more">
            <summary>Tables and more charts</summary>
            <div className="g2">
              <div className="pn">
                <h3>Improvements</h3>
                <div className="tw">
                  <table id="t1"></table>
                </div>
              </div>
              <div className="pn">
                <h3>JD &amp; Juknis summary</h3>
                <div className="tw">
                  <table id="t3"></table>
                </div>
              </div>
            </div>
            <div className="g2">
              <div className="pn">
                <h3>Process Improve benefits</h3>
                <div className="tw">
                  <table id="t2"></table>
                </div>
              </div>
              <div className="pn">
                <h3>Benefit distribution</h3>
                <div className="dn" id="d3"></div>
                <div className="hint mt">Total benefit tags: 282. Percentages are based on this total.</div>
              </div>
            </div>
            <div className="g2">
              <div className="pn">
                <h3>Improvement split</h3>
                <div className="dn" id="d4"></div>
                <div className="hint mt">67 Process Improve and 260 JD &amp; Juknis.</div>
              </div>
              <div className="pn">
                <h3>JD not reflected</h3>
                <div id="jdc"></div>
                <h3 style={{ marginTop: 22 }}>Juknis not reflected / not yet available</h3>
                <div id="jkc"></div>
              </div>
            </div>
          </details>
        </section>

        <section id="plan" className="tab">
          <div className="hd">
            <div>
              <h2>2027 Plan</h2>
              <div className="hint">Baseline and options for yearly shadowing capacity.</div>
            </div>
          </div>
          <div className="g4" id="plc"></div>
          <div className="pn mt">
            <h3>Capacity path</h3>
            <div id="plf"></div>
          </div>
          <div className="g2" id="plo"></div>
          <div className="note">
            <b>Management consideration</b>
            <br />
            Option A: workload is easier to manage, improvement timing is more flexible, and the risk of delay is
            lower. Option B: coverage is faster, but workload is higher and the schedule is less flexible.
          </div>
          <details className="more">
            <summary>Comparison charts</summary>
            <div className="g2">
              <div className="pn">
                <h3>Annual coverage (PIC/year)</h3>
                <div id="pb1"></div>
              </div>
              <div className="pn">
                <h3>Remaining population (PIC)</h3>
                <div id="pb2"></div>
              </div>
            </div>
          </details>
        </section>

        <section id="jdjuknis" className="tab">
          <div className="crumb" id="jmCrumb"></div>
          <div className="hd" style={{ marginTop: 12 }}>
            <div>
              <button className="btn" data-go="overview">
                ← Back to KPI Dashboard
              </button>
              <h2 style={{ marginTop: 14 }}>JD &amp; Juknis Follow-up</h2>
              <div className="hint">Finding → follow-up → confirmation → update → OD review → completed</div>
            </div>
            <div className="ctl" style={{ margin: 0 }}>
              <button className="btn" id="jmAdd">
                ＋ Add record
              </button>
              <button className="btn" id="jmEx">
                ⬇ Export CSV
              </button>
              <details className="menu">
                <summary className="btn">More ▾</summary>
                <div className="mbox">
                  <button className="btn" id="jmJs">
                    ⬇ Backup JSON
                  </button>
                  <button className="btn" id="jmIm">
                    ⬆ Import CSV / JSON
                  </button>
                  <input type="file" id="jmF" accept=".csv,.json" hidden />
                  <button className="btn" id="jmRs">
                    Reset my updates
                  </button>
                </div>
              </details>
            </div>
          </div>
          <div className="note small">Saved in MySQL database. The 260 baseline findings cannot be changed.</div>
          <div className="subnav" id="jmNav"></div>
          <div className="jt on" id="jm-sum">
            <div className="g6" id="jmK"></div>
            <div className="g2">
              <div className="pn">
                <h3>Follow-up completion</h3>
                <div className="dn" id="jmA1"></div>
                <div className="hint mt" id="jmA1t"></div>
              </div>
              <div className="pn">
                <h3>Needs attention</h3>
                <div id="jmA6"></div>
              </div>
            </div>
            <details className="more">
              <summary>More charts and metrics</summary>
              <div className="g2">
                <div className="pn">
                  <h3>Status distribution</h3>
                  <div className="dn" id="jmA2"></div>
                </div>
                <div className="pn">
                  <h3>JD vs Juknis status</h3>
                  <div id="jmA3"></div>
                </div>
              </div>
              <div>
                <div className="pn">
                  <h3>JD, Juknis and combined</h3>
                  <div className="tw">
                    <table id="jmM" style={{ minWidth: 420 }}></table>
                  </div>
                </div>
              </div>
              <details className="note">
                <summary>
                  <b>How metrics are calculated</b>
                </summary>
                <p>
                  <b>Completed follow-up</b> = “No Update Required” + “Verified &amp; Completed”. They are always shown
                  separately. <b>Follow-up completion</b> = completed ÷ all records. <b>Verified completion</b> =
                  Verified &amp; Completed ÷ all records. <b>Update progress</b> = (In Progress + Submitted to OD) ÷
                  records that need an update. <b>Outstanding</b> = not yet completed. <b>Overdue</b> = not completed
                  and past the target date.
                </p>
              </details>
            </details>
          </div>
          <div className="jt" id="jm-jd"></div>
          <div className="jt" id="jm-juknis"></div>
          <div className="jt" id="jm-tracker"></div>
          <div className="jt" id="jm-ana">
            <div className="g2">
              <div className="pn">
                <h3>Completion by department</h3>
                <div id="jmA4"></div>
              </div>
              <div className="pn">
                <h3>JD vs Juknis progress</h3>
                <div id="jmB1"></div>
              </div>
            </div>
            <div className="g2">
              <div className="pn">
                <h3>Update needed vs not needed</h3>
                <div className="dn" id="jmB2"></div>
              </div>
              <div className="pn">
                <h3>OD review progress</h3>
                <div id="jmB6"></div>
                <div className="hint" id="jmB6h"></div>
              </div>
            </div>
            <div className="pn mt">
              <h3>Key insights</h3>
              <ul className="al ins" id="jmIns"></ul>
            </div>
            <details className="more">
              <summary>More analytics</summary>
              <div className="g2">
                <div className="pn">
                  <h3>Outstanding and overdue</h3>
                  <div id="jmA5"></div>
                </div>
                <div className="pn">
                  <h3>Verified by department</h3>
                  <div id="jmB3"></div>
                </div>
              </div>
              <div className="g2">
                <div className="pn">
                  <h3>Outstanding by PIC</h3>
                  <div id="jmB4"></div>
                  <div className="hint">“Unassigned” = no PIC yet.</div>
                </div>
                <div className="pn">
                  <h3>Target date timeline</h3>
                  <div id="jmB5"></div>
                  <div className="hint">Outstanding records by target month. Gold = month already passed.</div>
                </div>
              </div>
            </details>
          </div>
        </section>

        <div className="po" id="jmO"></div>
        <aside className="pp" id="jmP"></aside>
        <div id="toast"></div>

        <section id="impmon" className="tab">
          <div className="hd">
            <div>
              <h2>Improvement Monitoring</h2>
              <div className="hint">Decisions, progress and results for the 67 improvement proposals.</div>
            </div>
            <div className="ctl" style={{ margin: 0 }}>
              <button className="btn" id="imEx">
                ⬇ Export CSV
              </button>
              <details className="menu">
                <summary className="btn">More ▾</summary>
                <div className="mbox">
                  <button className="btn" id="imJs">
                    ⬇ Backup JSON
                  </button>
                  <button className="btn" id="imIm">
                    ⬆ Import JSON
                  </button>
                  <input type="file" id="imF" accept=".json" hidden />
                  <button className="btn" id="imReset">
                    Reset all updates
                  </button>
                </div>
              </details>
            </div>
          </div>
          <div className="note small">Connected to MySQL database: all updates are saved and shared across sessions.</div>
          <div className="rb" id="imRb"></div>
          <div className="subnav" id="imNav"></div>
          <div className="jt on" id="im-ov">
            <div className="g4" id="imK"></div>
            <div className="pn mt">
              <h3>Alerts</h3>
              <div className="ctl" id="imAl" style={{ margin: 0 }}></div>
              <div className="hint">Click an alert to see the related improvements.</div>
            </div>
            <details className="more">
              <summary>Charts</summary>
              <div className="g2">
                <div className="pn">
                  <h3>Status by department</h3>
                  <div id="imC1"></div>
                  <div className="hint">Click a colored segment to see those improvements.</div>
                </div>
                <div className="pn">
                  <h3>User decisions</h3>
                  <div className="dn" id="imC2"></div>
                </div>
              </div>
              <div className="g2">
                <div className="pn">
                  <h3>Implementation progress</h3>
                  <div id="imC3a"></div>
                  <div id="imC3"></div>
                  <div className="hint">Approved improvements by status. Click a bar for the list.</div>
                </div>
                <div className="pn">
                  <h3>Department performance</h3>
                  <div id="imC4"></div>
                  <div className="hint">Completed or verified ÷ all improvements in the department.</div>
                </div>
              </div>
            </details>
            <div className="pn mt">
              <h3>Completed improvements</h3>
              <div id="imC5"></div>
            </div>
            <details className="more">
              <summary>System status and backend</summary>
              <div>
                <p>
                  <b>Works now (MySQL database):</b> shared data persistence via Next.js API Routes + Prisma ORM
                  (MySQL), decisions, PIC and dates, progress, notes and audit history, OD review, results and links,
                  smart classification, alerts, filters, export and import.
                </p>
                <p>
                  <b>Optional next steps:</b> real authentication &amp; role-based access control (the “View as”
                  selector is currently a demo switcher), automatic email or Teams reminders, and direct file uploads.
                </p>
              </div>
            </details>
          </div>
          <div className="jt" id="im-cls">
            <div className="hd">
              <div>
                <div className="hint">
                  The system suggests, Admin / Management decide. Only confirmed decisions count as final.
                </div>
              </div>
              <div className="ctl" style={{ margin: 0 }}>
                <details className="menu">
                  <summary className="btn">Classification reports ▾</summary>
                  <div className="mbox">
                    <button className="btn" data-cx="csv">
                      ⬇ Classification CSV
                    </button>
                    <button className="btn" data-cx="hist">
                      ⬇ History CSV
                    </button>
                    <button className="btn" data-cx="json">
                      ⬇ Backup JSON
                    </button>
                    <button className="btn" data-cx="imp">
                      ⬆ Import (merge) JSON
                    </button>
                    <input type="file" id="cF" accept=".json" hidden />
                  </div>
                </details>
              </div>
            </div>
            <div className="cks" id="cKp"></div>
            <div className="basis">
              <b>Data basis</b>
              <button className="btn" data-cb="final">
                Final Classification
              </button>
              <button className="btn" data-cb="system">
                System suggestion analysis
              </button>
              <span id="cBasis" className="hint"></span>
            </div>
            <div className="ctl">
              <input id="cq" placeholder="Search improvement, description or vendor" aria-label="Search improvements" />
              <span id="cFil"></span>
            </div>
            <div id="cEmpty"></div>
            <div id="cAna">
              <div className="ctiles" id="cCats"></div>
              <div className="g2">
                <div className="pn">
                  <h3>Category distribution</h3>
                  <div id="cD1"></div>
                  <div className="hint mt">
                    An improvement with several categories counts in each one. Percentages are of category assignments.
                  </div>
                </div>
                <div className="pn">
                  <h3>Implementation type distribution</h3>
                  <div id="cD2"></div>
                </div>
              </div>
              <div className="pn mt">
                <h3>Category vs. implementation type</h3>
                <div className="tw">
                  <table id="cMx"></table>
                </div>
                <div className="hint mt">Click a number, tile or chart segment to list those improvements.</div>
              </div>
            </div>
            <h3 className="sh" id="cList">
              Improvements
            </h3>
            <div id="cChip"></div>
            <div className="tw mt">
              <table id="cT"></table>
            </div>
            <div className="pager" id="cPg"></div>
          </div>
          <div className="jt" id="im-trk">
            <div id="imFc"></div>
            <div className="ctl">
              <input id="imq" placeholder="Search process, proposal, PIC or update" />
              <span className="sel" id="imTs"></span>
            </div>
            <div className="tw">
              <table id="imT" style={{ minWidth: 1500 }}></table>
            </div>
            <div className="pager" id="imPg"></div>
          </div>
          <div className="jt" id="im-dec">
            <div className="hint" style={{ marginBottom: 10 }}>
              Each department reviews the proposals and picks one decision. Click a button to filter the list.
            </div>
            <div className="ctl" id="imDk" style={{ marginTop: 0 }}></div>
            <div className="pn mt">
              <h3>Decisions by department</h3>
              <div className="tw">
                <table id="imDm" style={{ minWidth: 560 }}></table>
              </div>
            </div>
            <h3 className="sh">Improvements to review</h3>
            <div className="ctl">
              <input id="imDq" placeholder="Search" />
              <span className="sel" id="imDs"></span>
            </div>
            <div className="tw">
              <table id="imDt" style={{ minWidth: 900 }}></table>
            </div>
            <div className="hint mt" id="imDn"></div>
          </div>
          <div className="jt" id="im-prg">
            <div className="ctl" id="imPa" style={{ marginTop: 0 }}></div>
            <div className="ctl">
              <input id="imPq" placeholder="Search approved improvements" />
              <span className="sel" id="imPs"></span>
            </div>
            <div className="tw">
              <table id="imPt" style={{ minWidth: 1300 }}></table>
            </div>
            <div className="hint mt" id="imPn"></div>
            <details className="more">
              <summary>PIC reminders</summary>
              <div className="hint">
                Upcoming deadlines (7 days), overdue items and items with no update for 14 days. Sending email or Teams
                messages needs a backend, so copy the prepared message.
              </div>
              <div id="imRm"></div>
            </details>
          </div>
          <div className="jt" id="im-res">
            <div className="g6" id="imRk"></div>
            <div className="ctl">
              <input id="imRq" placeholder="Search completed improvements" />
              <span className="sel" id="imRs"></span>
            </div>
            <div className="tw">
              <table id="imRt" style={{ minWidth: 1300 }}></table>
            </div>
            <div className="hint mt" id="imRn"></div>
            <div className="note">
              Time and cost savings are shown exactly as entered and checked by the OD Team. The dashboard never
              calculates or assumes savings.
            </div>
          </div>
        </section>

        <div className="po" id="imO"></div>
        <aside className="pp" id="imP"></aside>
        <footer>KCG · KPI Report 2026–2027 · Data source: uploaded presentation, 13 slides</footer>
      </main>
      <div id="fm">
        <div className="fp">
          <div className="fh">
            <div>
              <h3 id="fmt"></h3>
              <div className="hint" id="fmi"></div>
            </div>
            <button className="btn" id="fmc">
              Close
            </button>
          </div>
          <div className="fx" id="fmb"></div>
        </div>
      </div>
    </div>
    </div>
  );
}
