import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";

export default function ProtectedRoute({ children }: { children: React.ReactElement }) {
  const { token, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <div style={{minHeight:"100vh"}} />; // lightweight skeleton
  if (!token) return <Navigate to="/login" replace state={{ from: loc }} />;
  return children;
}