import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Wraps a route so only logged-in users can see it
export default function PrivateRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}
