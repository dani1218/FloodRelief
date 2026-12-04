import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { number } from "../lib/types";
export const chartTooltipStyle = {
  background: "#1b2a40",
  border: "1px solid #3b4d67",
  borderRadius: 6,
  fontSize: 10,
  color: "#dce9fa",
};
export function FoodChart({
  data,
}: {
  data: { day: string; stock: number; distributed: number }[];
}) {
  return (
    <div
      style={{ height: 113, width: "100%" }}
      role="img"
      aria-label="Projected food stock and cumulative distribution over five days"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 7, right: 4, left: -27, bottom: 0 }}
        >
          <defs>
            <linearGradient id="stockFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.2} />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            stroke="#2a374b"
            strokeDasharray="3 4"
            vertical={false}
          />
          <XAxis
            dataKey="day"
            tick={{ fill: "#7589a6", fontSize: 8 }}
            axisLine={false}
            tickLine={false}
            dy={5}
          />
          <YAxis
            tick={{ fill: "#7589a6", fontSize: 8 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `${v / 1000}k`}
          />
          <Tooltip
            contentStyle={chartTooltipStyle}
            formatter={(v) => [`${number(Number(v))} kg`]}
          />
          <Area
            type="monotone"
            dataKey="stock"
            name="Stock remaining"
            stroke="#38bdf8"
            strokeWidth={2}
            fill="url(#stockFill)"
          />
          <Area
            type="monotone"
            dataKey="distributed"
            name="Distributed"
            stroke="#10b981"
            strokeWidth={1.5}
            strokeDasharray="3 3"
            fill="transparent"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
export function ExpenseChart({
  data,
}: {
  data: { name: string; value: number; color: string }[];
}) {
  return (
    <div
      style={{ height: 190 }}
      role="img"
      aria-label="Expense breakdown by financial pool"
    >
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            innerRadius={56}
            outerRadius={76}
            paddingAngle={4}
            stroke="none"
          >
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={chartTooltipStyle}
            formatter={(v) => `$${number(Number(v))}`}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
export function ShiftChart({
  data,
}: {
  data: { camp: string; morning: number; evening: number }[];
}) {
  return (
    <div
      style={{ height: 220 }}
      role="img"
      aria-label="Morning and evening staffing by camp"
    >
      <ResponsiveContainer>
        <BarChart
          data={data}
          margin={{ top: 10, right: 15, left: -25, bottom: 0 }}
        >
          <CartesianGrid
            stroke="#2a374b"
            strokeDasharray="3 4"
            vertical={false}
          />
          <XAxis
            dataKey="camp"
            tick={{ fill: "#8b9fba", fontSize: 10 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "#8b9fba", fontSize: 9 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={chartTooltipStyle}
            cursor={{ fill: "#38bdf808" }}
          />
          <Bar
            dataKey="morning"
            name="Morning"
            fill="#38bdf8"
            radius={[3, 3, 0, 0]}
            maxBarSize={25}
          />
          <Bar
            dataKey="evening"
            name="Evening"
            fill="#10b981"
            radius={[3, 3, 0, 0]}
            maxBarSize={25}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
