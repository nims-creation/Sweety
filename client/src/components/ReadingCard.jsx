import styles from "./ReadingCard.module.css";

// Badge colour based on glucose range
function badge(value) {
  if (value < 70) return "low";
  if (value <= 140) return "normal";
  if (value <= 200) return "high";
  return "vhigh";
}

const BADGE_LABEL = {
  low: "Low",
  normal: "Normal",
  high: "High",
  vhigh: "Very high",
};

export default function ReadingCard({ reading, onEdit, onDelete }) {
  const { date, slot, value } = reading;
  const level = badge(value);

  return (
    <div className={styles.card}>
      <div className={styles.left}>
        <span className={`${styles.badge} ${styles[level]}`}>
          {BADGE_LABEL[level]}
        </span>
        <span className={styles.value}>{value} mg/dl</span>
      </div>
      <div className={styles.mid}>
        <span className={styles.slot}>{slot}</span>
        <span className={styles.date}>{date}</span>
      </div>
      <div className={styles.actions}>
        <button onClick={onEdit} className={styles.editBtn} aria-label="Edit">
          Edit
        </button>
        <button
          onClick={onDelete}
          className={styles.deleteBtn}
          aria-label="Delete"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
