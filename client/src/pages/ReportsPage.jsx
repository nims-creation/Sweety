import { useState } from "react";
import api from "../api";
import SummaryCard from "../components/SummaryCard";
import GlucoseChart from "../components/GlucoseChart";
import styles from "./ReportsPage.module.css";

function todayLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function ReportsPage() {
  const [date, setDate] = useState(todayLocal());
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleFetch() {
    if (!date) return setError("Please pick a date.");
    setError("");
    setLoading(true);
    setReports(null);

    try {
      const [daily, mtd, monthly] = await Promise.all([
        api.get(`/reports/daily?date=${date}`),
        api.get(`/reports/month-to-date?date=${date}`),
        api.get(`/reports/monthly?date=${date}`),
      ]);
      setReports({
        daily: daily.data,
        mtd: mtd.data,
        monthly: monthly.data,
      });
    } catch {
      setError("Could not load reports. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>Reports</h1>

      <div className={styles.picker}>
        <label htmlFor="report-date">Select a date</label>
        <input
          id="report-date"
          type="date"
          value={date}
          max={todayLocal()}
          onChange={(e) => setDate(e.target.value)}
        />
        <button onClick={handleFetch} disabled={loading} className={styles.btn}>
          {loading ? "Loading…" : "Show reports"}
        </button>
      </div>

      {error && <p className={styles.error}>{error}</p>}

      {reports && (
        <>
          {/* Daily report */}
          <section className={styles.section}>
            <h2>Daily — {date}</h2>
            <SummaryCard summary={reports.daily.summary} />
            {reports.daily.readings.length > 0 ? (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Time slot</th>
                    <th>Value (mg/dl)</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.daily.readings.map((r) => (
                    <tr key={r.id}>
                      <td>{r.slot}</td>
                      <td>{r.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className={styles.empty}>No readings recorded for this day.</p>
            )}
          </section>

          {/* Month-to-date */}
          <section className={styles.section}>
            <h2>
              Month-to-date — {reports.mtd.startDate} → {reports.mtd.endDate}
            </h2>
            <SummaryCard summary={reports.mtd.summary} />
          </section>

          {/* Previous month */}
          <section className={styles.section}>
            <h2>
              Previous month — {reports.monthly.startDate} →{" "}
              {reports.monthly.endDate}
            </h2>
            <SummaryCard summary={reports.monthly.summary} />
          </section>

          {/* Line chart for the month */}
          <section className={styles.section}>
            <h2>Trend this month</h2>
            <GlucoseChart date={date} />
          </section>
        </>
      )}
    </div>
  );
}
