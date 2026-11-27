import { useState, useEffect, useCallback } from "react";
import api from "../api";
import ReadingForm from "../components/ReadingForm";
import ReadingCard from "../components/ReadingCard";
import styles from "./ReadingsPage.module.css";

export default function ReadingsPage() {
  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null); // the reading being edited, or null

  const fetchReadings = useCallback(async (p = 1) => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get(`/readings?page=${p}&limit=20`);
      setReadings(data.readings);
      setPagination(data.pagination);
    } catch {
      setError("Could not load readings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReadings(page);
  }, [page, fetchReadings]);

  function handleSaved() {
    setEditing(null);
    fetchReadings(page);
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this reading?")) return;
    try {
      await api.delete(`/readings/${id}`);
      fetchReadings(page);
    } catch (err) {
      alert(err.response?.data?.error || "Could not delete the reading.");
    }
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>My Readings</h1>

      <ReadingForm
        initial={editing}
        onSaved={handleSaved}
        onCancel={() => setEditing(null)}
      />

      <section className={styles.list}>
        <h2>History</h2>

        {loading && <p className={styles.info}>Loading…</p>}
        {error && <p className={styles.error}>{error}</p>}

        {!loading && readings.length === 0 && (
          <p className={styles.empty}>
            You have not added any readings yet. Use the form above to get
            started!
          </p>
        )}

        {readings.map((r) => (
          <ReadingCard
            key={r.id}
            reading={r}
            onEdit={() => setEditing(r)}
            onDelete={() => handleDelete(r.id)}
          />
        ))}

        {pagination && pagination.totalPages > 1 && (
          <div className={styles.pagination}>
            <button
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              ← Prev
            </button>
            <span>
              Page {page} of {pagination.totalPages}
            </span>
            <button
              disabled={page === pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next →
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
