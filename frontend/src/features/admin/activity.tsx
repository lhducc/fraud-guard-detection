import { Link } from "@tanstack/react-router";
import { TableCell, TableRow } from "@/components/ui/table";
import { useAdmin } from "./store";
import {
  EmptyList,
  FilterBar,
  ListTable,
  PageTitle,
  rowLink,
  rowStyle,
  useFilters,
} from "@/components/workspace/parts";
import { adminActor, systemActor } from "./actors";
import { formatTime } from "@/lib/format";

// TODO(API): activity.list - Load the append-only platform log with the acting administrator
export function ActivityPage() {
  const { log } = useAdmin();
  const filters = useFilters("/admin/activity");
  const actors = { admin: adminActor, system: systemActor };
  const by = (state?: string) =>
    log.filter(
      (e) => !state || e.actor === actors[state as keyof typeof actors],
    );
  const rows = by(filters.state).filter((e) =>
    filters.matches(e.title, e.target, e.reason ?? ""),
  );
  return (
    <>
      <PageTitle>Nhật ký hoạt động</PageTitle>
      <FilterBar
        filters={filters}
        label="Tìm trong nhật ký"
        placeholder="Hành động, doanh nghiệp hoặc lý do"
        options={[
          { label: "Tất cả", count: log.length },
          { value: "admin", label: adminActor, count: by("admin").length },
          { value: "system", label: systemActor, count: by("system").length },
        ]}
      />
      {rows.length ? (
        <ListTable
          columns={["Hành động", "Đối tượng", "Người thực hiện", "Thời gian"]}
        >
          {rows.map((entry) => (
            <TableRow key={entry.key} className={rowStyle}>
              <TableCell className="whitespace-normal">
                <p className="font-medium">{entry.title}</p>
                {entry.reason && (
                  <p className="text-muted-foreground">{entry.reason}</p>
                )}
              </TableCell>
              <TableCell className="whitespace-normal">
                <Link to={entry.to} className={rowLink}>
                  {entry.target}
                </Link>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {entry.actor}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {formatTime(entry.at)}
              </TableCell>
            </TableRow>
          ))}
        </ListTable>
      ) : (
        <EmptyList
          filtered={log.length > 0}
          clear={() => filters.update({ q: "", state: undefined })}
        >
          Chưa có hoạt động nào.
        </EmptyList>
      )}
    </>
  );
}
