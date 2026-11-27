import styles from "./SummaryCard.module.css";

export default function SummaryCard({ summary }) {
  const hasData = summary && parseInt(summary.count) > 0;

  if (!hasData) {
    return (
      <p className={styles.empty}>
        No readings in this period. Nothing to report yet!
      </p>
    );
  }

  return (
    <div className={styles.grid}>
      <div className={styles.stat}>
        <span className={styles.label}>Readings</span>
        <span className={styles.value}>{summary.count}</span>
      </div>
      <div className={styles.stat}>
        <span className={styles.label}>Average</span>
        <span className={styles.value}>{summary.average} mg/dl</span>
      </div>
      <div className={styles.stat}>
        <span className={styles.label}>Highest</span>
        <span className={`${styles.value} ${styles.high}`}>
          {summary.highest} mg/dl
        </span>
      </div>
      <div className={styles.stat}>
        <span className={styles.label}>Lowest</span>
        <span className={`${styles.value} ${styles.low}`}>
          {summary.lowest} mg/dl
        </span>
      </div>
    </div>
  );
}
