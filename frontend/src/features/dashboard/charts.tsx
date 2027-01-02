import {
  AreaChart,
  Area,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import { colors, risks, format, money, type overview } from "./data";
type Stats = NonNullable<ReturnType<typeof overview>>;
const spark =
  "0,33 10,28 16,30 26,23 34,26 48,16 58,21 69,10 80,16 89,10 97,10 104,2";
function Metric({
  title,
  value,
  index,
}: {
  title: string;
  value: string;
  index: number;
}) {
  return (
    <div className="db-card db-stat">
      <span>{title}</span>
      <div>
        <strong>{value}</strong>
        <svg viewBox="0 0 104 40" aria-hidden="true">
          <defs>
            <linearGradient id={"spark" + index} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#abcff9" />
              <stop offset="1" stopColor="#eaf4ff" />
            </linearGradient>
          </defs>
          <polygon
            points={spark + " 104,40 0,40"}
            fill={"url(#spark" + index + ")"}
          />
          <polyline
            points={spark}
            stroke="#0958b6"
            strokeWidth="2.4"
            fill="none"
          />
        </svg>
      </div>
    </div>
  );
}
export function Charts({
  stats,
  month,
  filter,
}: {
  stats: Stats;
  month: number;
  filter: (risk: number) => void;
}) {
  const [high, medium] = stats.counts;
  const a = (100 * high!) / stats.count,
    b = (100 * (high! + medium!)) / stats.count;
  return (
    <>
      <div className="db-metrics">
        {[
          "Tổng giao dịch",
          "Giao dịch cần xem xét",
          "Giá trị cần kiểm tra",
        ].map((title, index) => (
          <Metric
            key={title}
            title={title}
            value={
              [format(stats.total), format(stats.count), money(stats.amount)][
                index
              ]!
            }
            index={index}
          />
        ))}
      </div>
      <div className="db-charts">
        <section className="db-card db-trend">
          <div className="db-line">
            <h2>Xu hướng giao dịch</h2>
            <div className="db-key">
              <span>Tháng {month}</span>
              <span>Tháng {month - 1}</span>
            </div>
          </div>
          <div className="db-plot" aria-label="Số giao dịch mỗi ngày">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart
                data={stats.trend}
                margin={{ top: 10, right: 18, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="blue-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop stopColor="#77b7ff" stopOpacity=".55" />
                    <stop offset="1" stopColor="#e5f2ff" stopOpacity=".8" />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#dce5f0" />
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={false}
                  minTickGap={15}
                  tickMargin={9}
                  tick={{ fill: "#39475c", fontSize: 12 }}
                />
                <YAxis
                  width={40}
                  tickCount={7}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#39475c", fontSize: 12 }}
                />
                <Tooltip
                  formatter={(value) => format(Number(value))}
                  labelFormatter={(day) => "Ngày " + String(day).split("/")[0]}
                  contentStyle={{ borderRadius: 10, fontSize: 13 }}
                />
                <Area
                  dataKey="current"
                  name={"Tháng " + month}
                  stroke="#0955ad"
                  strokeWidth={2.8}
                  fill="url(#blue-fill)"
                  isAnimationActive={false}
                />
                <Area
                  dataKey="previous"
                  name={"Tháng " + (month - 1)}
                  stroke="#768ba7"
                  strokeDasharray="5 5"
                  strokeWidth={1.7}
                  fill="none"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="db-card db-risk">
          <h2>Phân bổ rủi ro</h2>
          <div className="db-distribution">
            <div
              className="db-ring"
              style={{
                background:
                  "conic-gradient(" +
                  colors[0] +
                  " 0 " +
                  a +
                  "%, white " +
                  a +
                  "% " +
                  (a + 0.26) +
                  "%, " +
                  colors[1] +
                  " 0 " +
                  b +
                  "%,white " +
                  b +
                  "% " +
                  (b + 0.26) +
                  "%, " +
                  colors[2] +
                  " 0 99.75%,white 0)",
              }}
            >
              <div>
                <strong>{stats.count}</strong>Cảnh báo
              </div>
            </div>
            <div className="db-legend">
              {risks.map((risk, i) => (
                <button key={risk} onClick={() => filter(i)}>
                  <i style={{ background: colors[i] }} />
                  {risk}
                  <b>{stats.counts[i]}</b>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
