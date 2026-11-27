import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import styles from "./HomePage.module.css";

export default function HomePage() {
  const { user } = useAuth();

  return (
    <div className={styles.hero}>
      <div className={styles.inner}>
        <h1 className={styles.title}>🩸 Sweety</h1>
        <p className={styles.sub}>
          A simple, private blood glucose journal for people managing diabetes.
        </p>
        {user ? (
          <div className={styles.actions}>
            <Link to="/readings" className={styles.primary}>
              View my readings
            </Link>
            <Link to="/reports" className={styles.secondary}>
              See reports
            </Link>
          </div>
        ) : (
          <div className={styles.actions}>
            <Link to="/register" className={styles.primary}>
              Get started
            </Link>
            <Link to="/login" className={styles.secondary}>
              Log in
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
