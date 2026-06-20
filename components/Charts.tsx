"use client";

import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Bucket } from "@/lib/stats";

export function ClicksOverTime({ data, unit }: { data: Bucket[]; unit: "hour" | "day" }) {
  const points = data.map((b) => ({
    t: b.t,
    count: b.count,
    label:
      unit === "hour"
        ? new Date(b.t).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit" })
        : new Date(b.t).toLocaleDateString([], { month: "short", day: "numeric" }),
  }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
          <XAxis
            dataKey="label"
            stroke="#52525b"
            tick={{ fontSize: 11 }}
            interval="preserveStartEnd"
            minTickGap={24}
          />
          <YAxis stroke="#52525b" tick={{ fontSize: 11 }} allowDecimals={false} width={40} />
          <Tooltip
            cursor={{ fill: "rgba(99,102,241,0.12)" }}
            contentStyle={{
              background: "#141417",
              border: "1px solid #26262b",
              borderRadius: 8,
              fontSize: 12,
            }}
            labelStyle={{ color: "#a1a1aa" }}
          />
          <Bar dataKey="count" fill="#6366f1" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
