import React, { type JSX } from "react";
import { Navigate } from "react-router-dom";
import { isAuthenticated, getUserSession } from "./auth";

interface ProtectedRouteProps {
  children: JSX.Element;
  role: "admin" | "officer" | "hr"; // added "hr"
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, role }) => {
  if (!isAuthenticated()) return <Navigate to="/login" />;

  const user = getUserSession();
  if (user.role !== role) return <Navigate to="/login" />;

  return children;
};

export default ProtectedRoute;
