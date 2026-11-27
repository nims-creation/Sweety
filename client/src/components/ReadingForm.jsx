import { useState, useEffect } from "react";
import api from "../api";
import styles from "./ReadingForm.module.css";

const SLOTS = [
  "Morning (fasting)",
  "After breakfast",
  "After lunch",
  "After dinner",
];

function todayLocal() {
  // Returns today's date as YYYY-MM-DD in the user's local timezone
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function ReadingForm({ initial, onSaved, onCancel }) {
  const isEditing = Boolean(initial);

  const [form, setForm] = useState({
    date: todayLocal(),
    slot: SLOTS[0],
    value: "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initial) {
      setForm({
        date: initial.date,
        slot: initial.slot,
        value: String(initial.value),
      });
    } else {
      setForm({ date: todayLocal(), slot: SLOTS[0], value: "" });
    }
    setError("");
  }, [initial]);

  function handleChange(e) {
    let { name, value } = e.target;

    // Clamp the glucose value so it never goes below 40 or above 600
    if (name === "value" && value !== "") {
      const num = parseInt(value, 10);
      if (!isNaN(num)) {
        if (num > 600) value = "600";
        if (num < 1) value = "1"; // allow typing, full check on submit
      }
    }

    setForm({ ...form, [name]: value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    // Client-side quick checks (the server also validates)
    const val = parseInt(form.value, 10);
    if (!form.value) return setError("Please enter a glucose value.");
    if (!Number.isInteger(val) || val < 40 || val > 600)
      return setError("Value must be between 40 and 600 mg/dl.");
    if (form.date > todayLocal())
      return setError("Date cannot be in the future.");

    setSaving(true);
    try {
      if (isEditing) {
        await api.put(`/readings/${initial.id}`, { ...form, value: val });
      } else {
        await api.post("/readings", { ...form, value: val });
      }
      onSaved();
    } catch (err) {
      setError(err.response?.data?.error || "Could not save reading.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={styles.form}
      aria-label="Reading form"
    >
      <h2 className={styles.title}>
        {isEditing ? "Edit reading" : "Add a reading"}
      </h2>

      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}

      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor="rf-date">Date</label>
          <input
            id="rf-date"
            name="date"
            type="date"
            value={form.date}
            max={todayLocal()}
            onChange={handleChange}
            required
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="rf-slot">Time slot</label>
          <select
            id="rf-slot"
            name="slot"
            value={form.slot}
            onChange={handleChange}
          >
            {SLOTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor="rf-value">
            Value <span className={styles.unit}>(mg/dl)</span>
          </label>
          <input
            id="rf-value"
            name="value"
            type="number"
            min={40}
            max={600}
            step={1}
            value={form.value}
            onChange={handleChange}
            placeholder="e.g. 95"
            required
          />
        </div>
      </div>

      <div className={styles.actions}>
        <button type="submit" disabled={saving} className={styles.saveBtn}>
          {saving ? "Saving…" : isEditing ? "Update" : "Add reading"}
        </button>
        {isEditing && (
          <button
            type="button"
            onClick={onCancel}
            className={styles.cancelBtn}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
