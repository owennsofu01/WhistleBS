// src/pages/OfficerLayout.tsx
import React, { type ReactNode } from "react";
import OfficerSidebar from "./OfficerSidebar";

export interface OfficerLayoutProps {
  children: ReactNode;
  loggedInOfficer: string;
  onLogout?: () => void;
}

const OfficerLayout: React.FC<OfficerLayoutProps> = ({
  children,
  loggedInOfficer,
  onLogout,
}) => {
  return (
    <div className="flex min-h-screen bg-gray-100">
      <OfficerSidebar loggedInOfficer={loggedInOfficer} onLogout={onLogout} />
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
};

export default OfficerLayout;
