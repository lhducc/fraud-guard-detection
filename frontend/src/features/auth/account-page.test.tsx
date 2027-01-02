import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { test, expect, vi, beforeEach, afterEach } from "vitest";
import { LoginPage, RegisterPage } from "./account-page";

const navigate = vi.fn();
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));
beforeEach(() => {
  navigate.mockClear();
  vi.stubGlobal("scrollTo", vi.fn());
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  window.history.replaceState({}, "", "/");
});
function actions() {
  const user = userEvent.setup();
  return {
    user,
    click: (name: string) => user.click(screen.getByRole("button", { name })),
    fill: (label: string, text: string) =>
      user.type(screen.getByLabelText(label), text),
  };
}

test("verifies registration and checks workspace address before opening the workspace", async () => {
  const { user, click, fill } = actions();
  render(<RegisterPage />);
  await fill("Họ và tên", "Anh");
  await fill("Email", "anh@example.com");
  await fill("Mật khẩu", "example1");
  await fill("Xác nhận mật khẩu", "example");
  await click("Tạo tài khoản");
  expect(await screen.findByText("Hai mật khẩu chưa khớp.")).toBeVisible();
  await fill("Xác nhận mật khẩu", "1");
  await click("Tạo tài khoản");
  await click("Gửi lại mã");
  expect(screen.queryByText(/Mã mẫu/)).not.toBeInTheDocument();
  await fill("Mã xác thực", "12abcd");
  await click("Xác nhận");
  expect(screen.getByRole("alert")).toHaveTextContent("Nhập đủ 6 chữ số");
  await user.clear(screen.getByLabelText("Mã xác thực"));
  await fill("Mã xác thực", "019234");
  await click("Xác nhận");
  await fill("Tên doanh nghiệp", "Minh An");
  await user.selectOptions(
    screen.getByLabelText("Lĩnh vực hoạt động"),
    "Dịch vụ",
  );
  await user.selectOptions(screen.getByLabelText("Quy mô nhân sự"), "1–10");
  await fill("Địa chỉ không gian làm việc", "an-phat");
  await click("Tạo doanh nghiệp");
  expect(await screen.findByText(/Tên này đã được dùng/)).toBeVisible();
  await fill("Địa chỉ không gian làm việc", "-2");
  await click("Tạo doanh nghiệp");
  expect(await screen.findByText("an-phat-2.fraudguard.top")).toBeVisible();
  expect(screen.getByText("Chủ doanh nghiệp")).toBeVisible();
});

test("invited member confirms the assigned role", async () => {
  window.history.replaceState({}, "", "/login?invite=an-phat");
  const { click, fill } = actions();
  render(<LoginPage />);
  expect(screen.getByLabelText("Email")).toHaveAttribute("readonly");
  await fill("Mật khẩu", "example1");
  await click("Đăng nhập");
  await click("Chấp nhận lời mời");
  expect(screen.getByText("Chuyên viên phân tích")).toBeVisible();
});

test("returns from password recovery with empty password", async () => {
  const { click, fill } = actions();
  render(<LoginPage />);
  await fill("Email", "anh@example.com");
  await click("Quên mật khẩu?");
  await click("Gửi mã xác thực");
  await fill("Mã xác thực", "123456");
  await click("Xác nhận");
  await fill("Mật khẩu mới", "example1");
  await fill("Xác nhận mật khẩu", "example1");
  await click("Đặt lại mật khẩu");

  expect(screen.getByLabelText("Mật khẩu")).toHaveValue("");
  await fill("Mật khẩu", "example1");
  await click("Đăng nhập");
  expect(navigate).toHaveBeenCalledWith({ to: "/dashboard", replace: true });
});
test("blocks local login and invitation shortcuts outside development", async () => {
  vi.stubEnv("DEV", false);
  window.history.replaceState({}, "", "/login?invite=an-phat");
  const { click, fill } = actions();
  render(<LoginPage />);
  await fill("Email", "anh@example.com");
  await fill("Mật khẩu", "example1");
  await click("Đăng nhập");
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "tạm thời không khả dụng",
  );
  expect(navigate).not.toHaveBeenCalled();
  expect(screen.queryByText("Không gian làm việc")).not.toBeInTheDocument();
});
