import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context";

export const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (!user) return <Navigate to="/sign-in" replace />;

  return children;
};
