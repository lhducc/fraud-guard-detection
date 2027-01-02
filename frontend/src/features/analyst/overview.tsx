import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Charts } from "@/components/workspace/charts";
import { PageTitle, Section } from "@/components/workspace/parts";
import { TaskPanel } from "@/components/workspace/target-list";
import { AlertTable, MonthSelect, useMonth } from "./alerts";
import { statsOf } from "./records";
import { useAnalyst, useTasks } from "./store";

export function OverviewPage() {
  const { alerts } = useAnalyst();
  const month = useMonth();
  const navigate = useNavigate();
  const tasks = useTasks();
  const stats = statsOf(month);
  const search = { month: String(month) };
  return (
    <>
      <PageTitle
        action={
          <div className="flex flex-wrap gap-2">
            <MonthSelect
              month={month}
              onChange={(next) =>
                void navigate({
                  to: "/analyst",
                  search: { month: String(next) },
                  replace: true,
                })
              }
            />
            <Button asChild size="sm" className="h-9 max-md:h-11">
              <Link to="/analyst/analyses/new">
                <Plus />
                Phân tích mới
              </Link>
            </Button>
          </div>
        }
      >
        Tổng quan
      </PageTitle>
      {stats ? (
        <Charts
          stats={stats}
          month={month}
          openAlerts={() => void navigate({ to: "/analyst/alerts", search })}
        />
      ) : (
        <p className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          Chưa có dữ liệu giao dịch trong tháng {month}.
        </p>
      )}
      <Section title="Việc cần làm">
        <div className="-my-3">
          <TaskPanel items={tasks} close={() => {}} />
        </div>
      </Section>
      {stats && (
        <section className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">Cảnh báo gần đây</h2>
            <Button asChild variant="outline" size="sm">
              <Link to="/analyst/alerts" search={search}>
                Xem tất cả <ArrowRight />
              </Link>
            </Button>
          </div>
          <AlertTable
            rows={alerts.filter((a) => a.month === month).slice(0, 4)}
          />
        </section>
      )}
    </>
  );
}
