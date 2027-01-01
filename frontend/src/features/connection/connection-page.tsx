import { useQuery } from "@tanstack/react-query";
import { ShieldCheck, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { checkHealth } from "./health";

export function ConnectionPage() {
  const { isFetching, isError, refetch } = useQuery({
    queryKey: ["health"],
    queryFn: checkHealth,
    retry: false,
  });
  const status = isFetching
    ? "Đang kiểm tra…"
    : isError
      ? "Chưa kết nối được"
      : "Đã kết nối";
  return (
    <main className="grid min-h-dvh place-items-center p-5">
      <section className="w-full max-w-md rounded-3xl border border-border bg-background p-8 shadow-sm">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ShieldCheck size={32} className="text-primary" />
          Fraud Guard
        </h1>
        <div className="my-7 flex flex-wrap items-center justify-between gap-2 border-y border-border py-5 text-sm">
          <span>Trạng thái dịch vụ</span>
          <strong
            role="status"
            className={
              isError && !isFetching ? "text-destructive" : "text-primary"
            }
          >
            {status}
          </strong>
        </div>
        <Button disabled={isFetching} onClick={() => void refetch()}>
          <RefreshCw
            size={16}
            className={isFetching ? "motion-safe:animate-spin" : ""}
          />
          Kiểm tra lại
        </Button>
      </section>
    </main>
  );
}
