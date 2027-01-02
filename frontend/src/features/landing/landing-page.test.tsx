import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { test, expect, vi } from "vitest";
import { LandingPage } from "./landing-page";

vi.mock("./shield", () => ({ Shield: () => null }));

test("keeps review decisions separate when switching between sample alerts", async () => {
  const user = userEvent.setup();
  render(<LandingPage />);
  expect(screen.getByRole("link", { name: "Bắt đầu ngay" })).toHaveAttribute(
    "href",
    "/register",
  );
  expect(screen.getByRole("link", { name: "Đăng nhập" })).toHaveAttribute(
    "href",
    "/login",
  );
  const click = (name: RegExp) =>
    user.click(screen.getByRole("button", { name }));
  await click(/Đánh dấu đã xem/);
  await click(/Chi phí đột biến/);
  expect(screen.getByText(/cao gấp 8 lần/)).toBeVisible();
  expect(
    screen.getByRole("button", { name: /Đánh dấu đã xem/ }),
  ).toHaveAttribute("aria-pressed", "false");
  await click(/Thanh toán trùng/);
  await click(/Bỏ đánh dấu/);
  expect(
    screen.getByRole("button", { name: /Đánh dấu đã xem/ }),
  ).toHaveAttribute("aria-pressed", "false");
});
