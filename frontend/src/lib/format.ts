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
export const percent = (part: number, whole: number) =>
  (whole ? (100 * part) / whole : 0).toLocaleString("vi-VN", {
    maximumFractionDigits: 2,
  }) + "%";
