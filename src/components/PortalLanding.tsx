"use client";

import PortalHeader from "@/components/PortalHeader";
import "@/app/landing.css";

export default function PortalLanding() {
  return (
    <div className="kp-page">
      <PortalHeader />

      <div className="kp-body">
        <div className="kp-page-title">Dashboard</div>
      </div>

      <div className="kp-footer">
        <div>
          © <span className="kp-footer-brand">Kurnia Ciptamoda Gemilang</span>
        </div>
        <div className="kp-footer-right">
          <span>Help</span>
          <span>Version 1.0.1.15</span>
        </div>
      </div>
    </div>
  );
}
