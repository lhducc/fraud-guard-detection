import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { format, money } from "@/lib/format";
import type { overview } from "@/lib/transactions";
type Stats = NonNullable<ReturnType<typeof overview>>;
const anomalyColor = "#ef3f50";
const normalColor = "#368ce4";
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
    <Card className="@container/card bg-gradient-to-t from-primary/5 to-card py-5 shadow-xs">
      <CardHeader className="px-4 @[300px]/card:px-6">
        <CardDescription className="col-span-full">{title}</CardDescription>
        <CardTitle className="text-xl font-semibold whitespace-nowrap tabular-nums @[260px]/card:text-2xl @[380px]/card:text-3xl">
          {value}
        </CardTitle>
        <CardAction className="row-span-1 row-start-2 self-end">
          <svg
            className="w-10 text-primary @[280px]/card:w-14 @[340px]/card:w-22"
            viewBox="0 0 104 40"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={"spark" + index} x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="currentColor" stopOpacity=".3" />
                <stop offset="1" stopColor="currentColor" stopOpacity=".03" />
              </linearGradient>
            </defs>
            <polygon
              points={spark + " 104,40 0,40"}
              fill={"url(#spark" + index + ")"}
            />
            <polyline
              points={spark}
              stroke="currentColor"
              strokeWidth="2.4"
              fill="none"
            />
          </svg>
        </CardAction>
      </CardHeader>
    </Card>
  );
}
export function Charts({
  stats,
  month,
  openAlerts,
}: {
  stats: Stats;
  month: number;
  openAlerts: () => void;
}) {
  const rate = (100 * stats.count) / stats.total;
  return (
    <>
      <div className="grid gap-4 @2xl/main:grid-cols-3">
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
      <div className="grid gap-4 @4xl/main:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
        <Card className="min-w-0 shadow-xs">
          <CardHeader className="flex flex-wrap items-center justify-between">
            <CardTitle>
              <h2>Xu hướng giao dịch</h2>
            </CardTitle>
            <div className="flex gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-2 before:w-5 before:border-t-2 before:border-primary">
                Tháng {month}
              </span>
              <span className="flex items-center gap-2 before:w-5 before:border-t-2 before:border-dashed before:border-[#768ba7]">
                Tháng {month - 1}
              </span>
            </div>
          </CardHeader>
          <CardContent className="px-2 sm:px-6">
            <ChartContainer
              config={{}}
              className="aspect-auto h-[250px] w-full"
              aria-label="Số giao dịch mỗi ngày"
            >
              <AreaChart
                data={stats.trend}
                margin={{ top: 10, right: 18, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor="var(--primary)"
                      stopOpacity=".5"
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--primary)"
                      stopOpacity=".05"
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={false}
                  minTickGap={15}
                  tickMargin={8}
                />
                <YAxis
                  width={40}
                  tickCount={7}
                  tickLine={false}
                  axisLine={false}
                />
                <ChartTooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      labelFormatter={(_, payload) =>
                        "Ngày " + String(payload[0]?.payload.day).split("/")[0]
                      }
                      formatter={(value, name, item) => (
                        <>
                          <i
                            className="size-2.5 rounded-[2px]"
                            style={{ background: item.color }}
                          />
                          <span className="text-muted-foreground">{name}</span>
                          <b className="ml-auto font-medium tabular-nums">
                            {format(Number(value))}
                          </b>
                        </>
                      )}
                    />
                  }
                />
                <Area
                  dataKey="current"
                  name={"Tháng " + month}
                  type="monotone"
                  stroke="var(--primary)"
                  strokeWidth={2}
                  fill="url(#trend-fill)"
                  isAnimationActive={false}
                />
                <Area
                  dataKey="previous"
                  name={"Tháng " + (month - 1)}
                  type="monotone"
                  stroke="#768ba7"
                  strokeDasharray="5 5"
                  strokeWidth={1.7}
                  fill="none"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>
        <Card className="@container/card min-w-0 shadow-xs">
          <CardHeader>
            <CardTitle>
              <h2>Tỷ lệ bất thường</h2>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col items-center justify-center gap-4 @[420px]/card:flex-row @[420px]/card:gap-6">
            <div
              className="grid size-36 shrink-0 place-items-center rounded-full @[420px]/card:size-44"
              style={{
                background: `conic-gradient(${anomalyColor} 0 ${rate}%, ${normalColor} 0)`,
              }}
            >
              <div className="flex size-[68%] flex-col items-center justify-center rounded-full bg-card text-xs text-muted-foreground">
                <strong className="text-2xl font-semibold text-foreground tabular-nums @[420px]/card:text-3xl">
                  {rate.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%
                </strong>
                Bất thường
              </div>
            </div>
            <div className="w-full max-w-56 divide-y text-sm whitespace-nowrap">
              <button
                className="flex w-full items-center gap-2 py-3 hover:text-primary"
                onClick={openAlerts}
              >
                <i
                  className="size-2.5 rounded-[2px]"
                  style={{ background: anomalyColor }}
                />
                Bất thường
                <b className="ml-auto font-medium tabular-nums">
                  {format(stats.count)}
                </b>
              </button>
              <div className="flex items-center gap-2 py-3">
                <i
                  className="size-2.5 rounded-[2px]"
                  style={{ background: normalColor }}
                />
                Không bất thường
                <b className="ml-auto font-medium tabular-nums">
                  {format(stats.total - stats.count)}
                </b>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
