import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import type { Target } from "@/components/workspace/target-list";
import {
  analyst,
  canRun,
  decideAlert,
  initialAlerts,
  initialDatasets,
  initialRuns,
  record,
  runStates,
  usageOf,
  type Alert,
  type AlertActionName,
  type Dataset,
  type Run,
} from "./records";

export type NewDataset = Pick<
  Dataset,
  "name" | "source" | "note" | "valid" | "errors" | "content"
>;
/** Every write returns false when it was not saved. */
export type Analyst = {
  alerts: Alert[];
  datasets: Dataset[];
  runs: Run[];
  submitAlert: (id: string, action: AlertActionName, reason: string) => boolean;
  saveDataset: (values: NewDataset) => string | false;
  startRun: (dataset: Dataset, purpose: string) => string | false;
  cancelRun: (id: string, reason: string) => boolean;
};
export const AnalystContext = createContext<Analyst | undefined>(undefined);
export function useAnalyst() {
  const value = useContext(AnalystContext);
  if (!value) throw new Error("useAnalyst needs the analyst layout");
  return value;
}
const nextId = (prefix: string, items: { id: string }[]) =>
  prefix +
  String(
    Math.max(0, ...items.map((i) => Number(i.id.slice(prefix.length)))) + 1,
  ).padStart(3, "0");

export function useAnalystStore(): Analyst {
  const [alerts, setAlerts] = useState(initialAlerts);
  const [datasets, setDatasets] = useState(initialDatasets);
  const [runs, setRuns] = useState(() => initialRuns(datasets));

  const submitAlert = useCallback<Analyst["submitAlert"]>(
    (id, action, reason) => {
      // TODO(API): alerts.review - Record the finding or note with its reviewer, and reject stale versions
      if (!import.meta.env.DEV) return false;
      setAlerts((all) =>
        all.map((a) => (a.id === id ? decideAlert(a, action, reason) : a)),
      );
      return true;
    },
    [],
  );
  const saveDataset = useCallback<Analyst["saveDataset"]>(
    (values) => {
      // TODO(API): datasets.upload - Upload the file with its column mapping and validate it on the server
      if (!import.meta.env.DEV) return false;
      const id = nextId("DL-", datasets);
      setDatasets((all) => [
        { ...values, id, at: Date.now(), by: analyst.name },
        ...all,
      ]);
      return id;
    },
    [datasets],
  );
  const startRun = useCallback<Analyst["startRun"]>(
    (dataset, purpose) => {
      // TODO(API): analyses.create - Reserve eligible rows and start the run once, even when retried
      if (!import.meta.env.DEV) return false;
      if (!canRun(dataset, runs) || dataset.valid > usageOf(runs).left)
        return false;
      const id = nextId("PT-", runs);
      setRuns((all) => [
        {
          id,
          datasetId: dataset.id,
          purpose: purpose.trim(),
          rows: dataset.valid,
          state: "processing",
          flagged: 0,
          events: [record("Chạy phân tích")],
        },
        ...all,
      ]);
      return id;
    },
    [runs],
  );
  const cancelRun = useCallback<Analyst["cancelRun"]>((id, reason) => {
    // TODO(API): analyses.cancel - Stop a run, settle processed rows and release the rest
    if (!import.meta.env.DEV) return false;
    setRuns((all) =>
      all.map((r) =>
        r.id === id && r.state === "processing"
          ? {
              ...r,
              state: "cancelled",
              events: [record("Hủy phân tích", reason), ...r.events],
            }
          : r,
      ),
    );
    return true;
  }, []);
  return useMemo(
    () => ({
      alerts,
      datasets,
      runs,
      submitAlert,
      saveDataset,
      startRun,
      cancelRun,
    }),
    [alerts, datasets, runs, submitAlert, saveDataset, startRun, cancelRun],
  );
}

/** What the analyst still has to do, most urgent first. */
export function useTasks(): Target[] {
  const { alerts, datasets, runs } = useAnalyst();
  const tasks: Target[] = datasets
    .filter((d) => canRun(d, runs))
    .map((d) => {
      const run = runs.find((r) => r.datasetId === d.id);
      return run?.state === "failed"
        ? {
            title: d.name,
            note: "Phân tích thất bại, cần chạy lại",
            to: "/analyst/analyses/" + run.id,
          }
        : {
            title: d.name,
            note: "Chưa phân tích",
            to: "/analyst/datasets/" + d.id,
          };
    });
  for (const [status, note] of [
    [1, "Đang xem xét, chưa có kết luận"],
    [0, "Chờ xử lý"],
  ] as const)
    for (const month of new Set(alerts.map((a) => a.month))) {
      const count = alerts.filter(
        (a) => a.month === month && a.status === status,
      ).length;
      if (count)
        tasks.push({
          title: `${count} cảnh báo tháng ${month}`,
          note,
          to: "/analyst/alerts",
          search: {
            month: String(month),
            state: status ? "reviewing" : "waiting",
          },
        });
    }
  return tasks;
}
export function useSearchItems(): (Target & { text: string })[] {
  const { alerts, datasets, runs } = useAnalyst();
  return [
    ...datasets.map((d) => ({
      title: d.name,
      note: "Dữ liệu · " + d.source,
      to: "/analyst/datasets/" + d.id,
      text: [d.id, d.name, d.source].join(" "),
    })),
    ...runs.map((r) => ({
      title: r.purpose || r.id,
      note: `Phân tích ${r.id} · ${runStates[r.state].label}`,
      to: "/analyst/analyses/" + r.id,
      text: [r.id, r.purpose].join(" "),
    })),
    ...alerts.map((a) => ({
      title: a.party,
      note: `Cảnh báo ${a.id} · ${a.date}`,
      to: "/analyst/alerts/" + a.id,
      text: [a.id, a.party].join(" "),
    })),
  ];
}
