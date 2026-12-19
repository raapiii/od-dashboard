"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import "@/app/landing.css";

const NAV_ITEMS = [
  { id: "system", label: "System" },
  { id: "operation", label: "Operation" },
  { id: "warehouse", label: "Warehouse" },
  { id: "inventory", label: "Inventory" },
  { id: "human-capital", label: "Human Capital" },
  { id: "accounting", label: "Accounting" },
  { id: "auditor", label: "Auditor" },
  { id: "check-list", label: "Check List" },
  { id: "kpi-review", label: "KPI Review" },
  { id: "report", label: "Report" },
] as const;

const MORE_LEVEL1 = [
  { id: "utility", label: "Utility" },
  { id: "help", label: "Help" },
  { id: "portal", label: "Portal" },
] as const;

const PORTAL_ITEMS = [
  { id: "accounting", label: "Accounting" },
  { id: "operation", label: "Operation" },
  { id: "sales", label: "Sales" },
  { id: "logistic-warehouse", label: "Logistic Warehouse" },
  { id: "human-capital", label: "Human Capital" },
  { id: "bus-dev", label: "Bus Dev" },
  { id: "legal", label: "Legal" },
  { id: "sop", label: "SOP" },
] as const;

const LOGISTIC_ITEMS = [
  "Commercial Invoice",
  "Persetujuan Import",
  "Pending Posting",
  "Defect",
  "Warehouse",
];

function ChevronDown({ up }: { up?: boolean }) {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ transform: up ? "rotate(180deg)" : undefined, transition: "transform .15s" }}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg
      className="kp-chev"
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

function NavIcon({ id }: { id: string }) {
  const props = {
    width: 14,
    height: 14,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  switch (id) {
    case "system":
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="9" fill="#525d6d" stroke="#525d6d" />
          <text
            x="12"
            y="16"
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fill="#fff"
            stroke="none"
            fontFamily="Arial,sans-serif"
          >
            S
          </text>
        </svg>
      );
    case "operation":
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="12" rx="1.5" />
          <path d="M8 20h8M12 16v4" />
        </svg>
      );
    case "warehouse":
      return (
        <svg {...props}>
          <path d="M3 10l9-6 9 6v10H3z" />
          <path d="M9 20v-6h6v6M9 14h6" />
        </svg>
      );
    case "inventory":
      return (
        <svg {...props}>
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <path d="M8 9h8M8 13h5M8 17h6" />
        </svg>
      );
    case "human-capital":
      return (
        <svg {...props}>
          <circle cx="9" cy="8" r="2.8" />
          <path d="M3.5 19c0-2.8 2.4-5 5.5-5s5.5 2.2 5.5 5" />
          <circle cx="16.5" cy="9" r="2.2" />
          <path d="M15.5 14.3c2 .3 4 1.9 4 4.7" />
        </svg>
      );
    case "accounting":
      return (
        <svg {...props}>
          <path d="M4 19V5M4 19h16" />
          <path d="M8 15v-4M12 15V8M16 15v-6" />
        </svg>
      );
    case "auditor":
      return (
        <svg {...props}>
          <path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-3z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
      );
    case "check-list":
      return (
        <svg {...props}>
          <rect x="5" y="4" width="14" height="17" rx="2" />
          <path d="M9 4V2h6v2M9 11l1.5 1.5L14 9M9 16h6" />
        </svg>
      );
    case "kpi-review":
      return (
        <svg {...props}>
          <rect x="3" y="4" width="18" height="15" rx="2" />
          <path d="M7 13l3-3 2.5 2.5L17 8" />
        </svg>
      );
    case "report":
      return (
        <svg {...props}>
          <path d="M6 3h9l4 4v14H6z" />
          <path d="M10 14v-3M14 14V9" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <path d="M4 6h16M4 12h16M4 18h10" />
        </svg>
      );
  }
}

function MoreIcon({ id }: { id: string }) {
  const props = {
    className: "kp-row-ic",
    width: 14,
    height: 14,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  if (id === "utility") {
    return (
      <svg {...props}>
        <ellipse cx="12" cy="6" rx="7" ry="3" />
        <path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6" />
        <path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 0 1 4.8.8c0 1.7-2.3 2.2-2.3 3.7" />
      <circle cx="12" cy="17.2" r=".7" fill="currentColor" />
    </svg>
  );
}

interface PortalHeaderProps {
  sticky?: boolean;
}

export default function PortalHeader({ sticky = false }: PortalHeaderProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [activeL1, setActiveL1] = useState<string>("portal");
  const [activePortal, setActivePortal] = useState<string | null>(null);
  const [megaPos, setMegaPos] = useState<{ top: number; left: number }>({ top: 100, left: 380 });

  const moreBtnRef = useRef<HTMLButtonElement | null>(null);
  const megaRef = useRef<HTMLDivElement | null>(null);

  const updateMegaPosition = () => {
    const btn = moreBtnRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const megaWidth = Math.min(630, window.innerWidth - 24);
    const desiredLeft = Math.min(
      Math.max(12, rect.right - megaWidth + 180),
      window.innerWidth - megaWidth - 12
    );
    setMegaPos({ top: rect.bottom, left: desiredLeft });
  };

  useEffect(() => {
    if (!moreOpen) return;
    updateMegaPosition();
    const onResize = () => updateMegaPosition();
    const onClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        megaRef.current &&
        !megaRef.current.contains(target) &&
        moreBtnRef.current &&
        !moreBtnRef.current.contains(target)
      ) {
        setMoreOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("resize", onResize);
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", onResize);
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [moreOpen]);

  const activePortalLabel = PORTAL_ITEMS.find((p) => p.id === activePortal)?.label;

  return (
    <div className={`kp-header-wrap${sticky ? " sticky" : ""}`}>
      <header className="kp-topbar">
        <div className="kp-brand-group">
          <Link href="/" className="kp-logo-link" title="KCG Portal Home">
            <svg
              className="kp-logo"
              viewBox="0 0 250 56"
              role="img"
              aria-label="KCG Kurnia Ciptamoda Gemilang"
            >
              <defs>
                <linearGradient id="kp-kg" x1="0" x2="1">
                  <stop offset="0" stopColor="#bfd23a" />
                  <stop offset="0.5" stopColor="#5fb88a" />
                  <stop offset="1" stopColor="#157f93" />
                </linearGradient>
              </defs>
              <text
                x="0"
                y="46"
                fontFamily="Sora, Arial Black, sans-serif"
                fontWeight="800"
                fontSize="52"
                letterSpacing="-3"
                fill="url(#kp-kg)"
              >
                KCG
              </text>
              <line x1="118" y1="6" x2="118" y2="50" stroke="#c5cfd2" strokeWidth="1.2" />
              <text fontFamily="Manrope, Arial, sans-serif" fontSize="9.5" letterSpacing="2.2" fill="#6b7f82">
                <tspan x="128" y="20">
                  KURNIA
                </tspan>
                <tspan x="128" y="33">
                  CIPTAMODA
                </tspan>
                <tspan x="128" y="46">
                  GEMILANG
                </tspan>
              </text>
            </svg>
          </Link>

          <div className="kp-certs" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 28 28">
              <circle cx="14" cy="14" r="11" fill="none" stroke="#c85a32" strokeWidth="1.6" />
              <circle cx="14" cy="14" r="7.5" fill="none" stroke="#475569" strokeWidth="1.2" />
              <text
                x="14"
                y="16.5"
                textAnchor="middle"
                fontSize="6"
                fontWeight="700"
                fill="#334155"
                fontFamily="Arial,sans-serif"
              >
                SGS
              </text>
            </svg>
            <svg width="34" height="22" viewBox="0 0 40 24">
              <rect x="1" y="2" width="38" height="20" rx="3" fill="#fff" stroke="#94a3b8" strokeWidth="1.2" />
              <rect x="4" y="5" width="12" height="14" rx="1.5" fill="#475569" />
              <text
                x="10"
                y="14"
                textAnchor="middle"
                fontSize="5.5"
                fontWeight="700"
                fill="#fff"
                fontFamily="Arial,sans-serif"
              >
                ISO
              </text>
              <text
                x="27"
                y="11"
                textAnchor="middle"
                fontSize="4.8"
                fontWeight="700"
                fill="#334155"
                fontFamily="Arial,sans-serif"
              >
                9001
              </text>
              <text
                x="27"
                y="17"
                textAnchor="middle"
                fontSize="4.2"
                fill="#64748b"
                fontFamily="Arial,sans-serif"
              >
                CERTIFIED
              </text>
            </svg>
          </div>
          <div className="kp-vdiv" />
        </div>

        <div className="kp-top-actions">
          <button type="button" className="kp-icon-btn" aria-label="Notifications">
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
          </button>
          <div className="kp-vdiv" />
          <button type="button" className="kp-user-btn" aria-label="User Profile">
            <span className="kp-avatar">
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M5 20c0-3.5 3.1-6 7-6s7 2.5 7 6" />
              </svg>
            </span>
            <ChevronDown />
          </button>
        </div>
      </header>

      <nav className="kp-navbar" aria-label="Main Navigation">
        <div className="kp-nav-list">
          {NAV_ITEMS.map((item) => (
            <button key={item.id} type="button" className="kp-nav-item">
              <NavIcon id={item.id} />
              <span>{item.label}</span>
              <ChevronDown />
            </button>
          ))}

          <div className="kp-more-wrap">
            <button
              ref={moreBtnRef}
              type="button"
              className={`kp-nav-item${moreOpen ? " active" : ""}`}
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((prev) => !prev)}
            >
              <NavIcon id="more" />
              <span>More+</span>
              <ChevronDown up={moreOpen} />
            </button>
          </div>
        </div>
      </nav>

      {moreOpen && (
        <div
          ref={megaRef}
          className="kp-mega"
          style={{ top: megaPos.top, left: megaPos.left }}
          role="menu"
        >
          <div className="kp-mega-head">
            <span className="kp-mega-title">
              <NavIcon id="more" />
              More+
            </span>
            <div className="kp-mega-crumb">
              <span>More+</span>
              {activeL1 && (
                <>
                  <span className="sep">&gt;</span>
                  <span className={!activePortal ? "cur" : undefined}>
                    {MORE_LEVEL1.find((m) => m.id === activeL1)?.label}
                  </span>
                </>
              )}
              {activeL1 === "portal" && activePortalLabel && (
                <>
                  <span className="sep">&gt;</span>
                  <span className="cur">{activePortalLabel}</span>
                </>
              )}
            </div>
          </div>

          <div className="kp-mega-grid">
            <div className="kp-mega-col">
              <div className="kp-col-label">MORE+</div>
              {MORE_LEVEL1.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`kp-menu-row${activeL1 === item.id ? " active" : ""}`}
                  onClick={() => {
                    setActiveL1(item.id);
                    if (item.id !== "portal") setActivePortal(null);
                  }}
                >
                  <span className="kp-menu-row-left">
                    <MoreIcon id={item.id} />
                    <span>{item.label}</span>
                  </span>
                  <ChevronRight />
                </button>
              ))}
            </div>

            <div className="kp-mega-col">
              {activeL1 === "portal" ? (
                <>
                  <div className="kp-col-label">PORTAL</div>
                  {PORTAL_ITEMS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`kp-menu-row${activePortal === item.id ? " active" : ""}`}
                      onClick={() => setActivePortal(item.id)}
                    >
                      <span>{item.label}</span>
                      <ChevronRight />
                    </button>
                  ))}
                </>
              ) : (
                <div className="kp-col-label">{MORE_LEVEL1.find((m) => m.id === activeL1)?.label}</div>
              )}
            </div>

            <div className="kp-mega-col">
              {activeL1 === "portal" && activePortal === "sop" && (
                <>
                  <div className="kp-col-label">SOP</div>
                  <Link href="/dashboard" className="kp-leaf-link" onClick={() => setMoreOpen(false)}>
                    <span>Dashboard</span>
                  </Link>
                </>
              )}
              {activeL1 === "portal" && activePortal === "logistic-warehouse" && (
                <>
                  <div className="kp-col-label">LOGISTIC WAREHOUSE</div>
                  {LOGISTIC_ITEMS.map((label) => (
                    <div key={label} className="kp-leaf-static">
                      {label}
                    </div>
                  ))}
                </>
              )}
              {activeL1 === "portal" &&
                activePortal &&
                activePortal !== "sop" &&
                activePortal !== "logistic-warehouse" && (
                  <div className="kp-col-label">{activePortalLabel}</div>
                )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
