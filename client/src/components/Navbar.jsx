import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import styles from "./Navbar.module.css";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <nav className={styles.nav}>
      <Link to="/" className={styles.brand}>
        🩸 Sweety
      </Link>
      {user && (
        <div className={styles.right}>
          <span className={styles.greeting}>Hi, {user.name}</span>
          <Link to="/readings">Readings</Link>
          <Link to="/reports">Reports</Link>
          <button onClick={handleLogout} className={styles.logoutBtn}>
            Log out
          </button>
        </div>
      )}
    </nav>
  );
}
