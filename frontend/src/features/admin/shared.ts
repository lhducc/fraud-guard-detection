export const adminActor = "Quản trị viên";
export const systemActor = "Hệ thống";
export type Event = {
  at: number;
  actor: string;
  title: string;
  reason?: string;
};
/** A decision an administrator can take, with the wording around it. */
export type Choice = {
  label: string;
  event: string;
  field: string;
  required: boolean;
  /** The business can read the reason. */
  shared?: boolean;
  danger?: boolean;
};
export const day = 86_400_000;
export const formatTime = (at: number) =>
  new Date(at).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
export const formatDate = (at: number) =>
  new Date(at).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
export const format = (n: number) => n.toLocaleString("vi-VN");
export const money = (n: number) => format(n) + " ₫";
