import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Next } from "./next";

export type Mode = "register" | "login" | "forgot" | "reset";
export type Profile = { email: string; name: string };
const fields = {
  name: { label: "Họ và tên", placeholder: "Nguyễn Minh Anh", icon: UserRound },
  email: { label: "Email", placeholder: "ban@congty.vn", icon: Mail },
  password: {
    label: "Mật khẩu",
    placeholder: "Nhập mật khẩu",
    icon: LockKeyhole,
  },
  confirmation: {
    label: "Xác nhận mật khẩu",
    placeholder: "Nhập lại mật khẩu",
    icon: LockKeyhole,
  },
};
const labels: Record<Mode, string> = {
  login: "Đăng nhập",
  register: "Tạo tài khoản",
  forgot: "Gửi mã xác thực",
  reset: "Đặt lại mật khẩu",
};
const layouts: Record<Mode, (keyof typeof fields)[]> = {
  login: ["email", "password"],
  register: ["name", "email", "password", "confirmation"],
  forgot: ["email"],
  reset: ["password", "confirmation"],
};
function schema(mode: Mode) {
  const creating = mode === "register" || mode === "reset";
  return z
    .object({
      name:
        mode === "register"
          ? z.string().trim().min(1, "Nhập họ và tên.")
          : z.string().optional(),
      email:
        mode === "reset"
          ? z.string().optional()
          : z
              .string()
              .trim()
              .min(1, "Nhập địa chỉ email.")
              .pipe(z.email("Kiểm tra lại địa chỉ email.")),
      password:
        mode === "forgot"
          ? z.string().optional()
          : z
              .string()
              .min(
                creating ? 8 : 1,
                creating
                  ? "Dùng ít nhất 8 ký tự cho bản thử."
                  : "Nhập mật khẩu.",
              ),
      confirmation: creating
        ? z.string().min(1, "Nhập lại mật khẩu.")
        : z.string().optional(),
    })
    .refine(
      (value) =>
        !creating ||
        !value.confirmation ||
        value.password === value.confirmation,
      { path: ["confirmation"], message: "Hai mật khẩu chưa khớp." },
    );
}

export function Credentials({
  mode,
  profile,
  submit,
  forgot,
  invited,
}: {
  mode: Mode;
  profile: Profile;
  submit: (value: Profile) => void;
  forgot: (email: string) => void;
  invited: boolean;
}) {
  const [shown, setShown] = useState<
    Partial<Record<keyof typeof fields, boolean>>
  >({});
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<z.input<ReturnType<typeof schema>>>({
    resolver: zodResolver(schema(mode)),
    defaultValues: profile,
  });
  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit(({ email, name }) =>
        submit({ email: email ?? profile.email, name: name ?? "" }),
      )}
    >
      {layouts[mode].map((name) => {
        const { label, placeholder, icon: Icon } = fields[name];
        const secret = name === "password" || name === "confirmation";
        const error = errors[name];
        return (
          <div key={name}>
            <div className="label-row">
              <label htmlFor={name}>
                {name === "password" && mode === "reset"
                  ? "Mật khẩu mới"
                  : label}
              </label>
              {mode === "login" && name === "password" && (
                <button
                  type="button"
                  onClick={() => forgot(getValues("email") ?? "")}
                >
                  Quên mật khẩu?
                </button>
              )}
            </div>
            <div className="account-input">
              <Icon size={18} aria-hidden="true" />
              <input
                id={name}
                {...register(name)}
                type={
                  secret
                    ? shown[name]
                      ? "text"
                      : "password"
                    : name === "email"
                      ? "email"
                      : "text"
                }
                placeholder={
                  name === "password" && mode !== "login"
                    ? "Ít nhất 8 ký tự"
                    : placeholder
                }
                readOnly={invited && name === "email"}
                autoComplete={
                  secret
                    ? mode === "login"
                      ? "current-password"
                      : "new-password"
                    : name === "name"
                      ? "name"
                      : mode === "login"
                        ? "username"
                        : "email"
                }
                required
                aria-invalid={!!error}
                aria-describedby={error ? name + "-error" : undefined}
              />
              {secret && (
                <button
                  type="button"
                  aria-label={
                    (shown[name] ? "Ẩn " : "Hiện ") + label.toLowerCase()
                  }
                  onClick={() => setShown({ ...shown, [name]: !shown[name] })}
                >
                  {shown[name] ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              )}
            </div>
            {error && (
              <p id={name + "-error"} role="alert">
                {error.message}
              </p>
            )}
          </div>
        );
      })}
      <Next>{labels[mode]}</Next>
    </form>
  );
}
