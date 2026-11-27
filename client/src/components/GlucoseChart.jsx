// Bonus: line chart of glucose readings over the selected month
import { useState, useEffect } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import api from "../api";

export default function GlucoseChart({ date }) {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch all readings for the whole month of the selected date
    async function load() {
      setLoading(true);
      try {
        // Fetch a large page to get all readings this month
        const { data: resp } = await api.get("/readings?page=1&limit=200");
        const startOfMonth = date.slice(0, 7) + "-01";

        // Filter to the month of the selected date
        const filtered = resp.readings.filter(
          (r) => r.date >= startOfMonth && r.date <= date
        );

        // Group by date – average value per day
        const byDate = {};
        filtered.forEach((r) => {
          if (!byDate[r.date]) byDate[r.date] = [];
          byDate[r.date].push(r.value);
        });

        const chartData = Object.entries(byDate)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([d, vals]) => ({
            date: d.slice(5), // MM-DD
            avg: Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 10) / 10,
            max: Math.max(...vals),
            min: Math.min(...vals),
          }));

        setData(chartData);
      } catch {
        // Chart is bonus – just show nothing on error
        setData([]);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [date]);

  if (loading) return <p style={{ color: "#888" }}>Loading chart…</p>;
  if (data.length === 0)
    return <p style={{ color: "#888", fontStyle: "italic" }}>No data to chart for this month.</p>;

  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
        <XAxis dataKey="date" tick={{ fontSize: 12 }} />
        <YAxis
          domain={["auto", "auto"]}
          tick={{ fontSize: 12 }}
          label={{ value: "mg/dl", angle: -90, position: "insideLeft", fontSize: 12 }}
        />
        <Tooltip />
        <Legend />
        <Line type="monotone" dataKey="avg" stroke="#c0392b" strokeWidth={2} dot={false} name="Average" />
        <Line type="monotone" dataKey="max" stroke="#e67e22" strokeWidth={1.5} dot={false} name="Max" strokeDasharray="4 2" />
        <Line type="monotone" dataKey="min" stroke="#2471a3" strokeWidth={1.5} dot={false} name="Min" strokeDasharray="4 2" />
      </LineChart>
    </ResponsiveContainer>
  );
}
