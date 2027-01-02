import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Next } from "./next";

const organization = z.object({
  company: z.string().trim().min(1, "Nhập tên doanh nghiệp."),
  tax: z.string().trim(),
  industry: z.string().min(1, "Chọn lĩnh vực hoạt động."),
  size: z.string().min(1, "Chọn quy mô nhân sự."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9]+(-[a-z0-9]+)*$/,
      "Dùng chữ không dấu, số và dấu gạch nối.",
    )
    .max(63, "Tối đa 63 ký tự.")
    .refine(
      // TODO(API): organizations.address - Check workspace address availability
      (v) =>
        !import.meta.env.DEV ||
        !["app", "api", "admin", "www", "an-phat", "hoang-gia"].includes(v),
      "Tên này đã được dùng.",
    ),
  currency: z.string(),
  zone: z.string(),
});
export type Company = z.infer<typeof organization>;
const choices = {
  industry: ["Bán lẻ", "Sản xuất", "Dịch vụ", "Công nghệ", "Tài chính", "Khác"],
  size: ["1–10", "11–50", "51–200", "201–500", "Trên 500"],
  currency: ["VND", "USD", "EUR"],
  zone: ["Asia/Ho_Chi_Minh", "Asia/Singapore", "UTC"],
};
export function Organization({
  submit,
  initial,
}: {
  submit: (company: Company) => void;
  initial?: Company;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(organization), defaultValues: initial });
  function select(name: keyof typeof choices, label: string) {
    const required = name === "industry" || name === "size";
    return (
      <div>
        <label htmlFor={name}>{label}</label>
        <select
          id={name}
          {...register(name)}
          required={required}
          aria-invalid={!!errors[name]}
          aria-describedby={errors[name] ? name + "-error" : undefined}
        >
          {required && <option value="">Chọn</option>}
          {choices[name].map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
        {errors[name] && (
          <p id={name + "-error"} role="alert">
            {errors[name].message}
          </p>
        )}
      </div>
    );
  }
  return (
    <form method="post" noValidate onSubmit={handleSubmit(submit)}>
      <div>
        <label htmlFor="company">Tên doanh nghiệp</label>
        <input
          id="company"
          autoComplete="organization"
          placeholder="Công ty TNHH Minh An"
          {...register("company")}
          required
          aria-invalid={!!errors.company}
          aria-describedby="company-error"
        />
        <p id="company-error" role="alert">
          {errors.company?.message}
        </p>
      </div>
      <div>
        <label htmlFor="tax">Mã số thuế (nếu có)</label>
        <input id="tax" {...register("tax")} placeholder="Nhập mã số thuế" />
      </div>
      <div className="account-pair">
        {select("industry", "Lĩnh vực hoạt động")}
        {select("size", "Quy mô nhân sự")}
      </div>
      <div>
        <label htmlFor="slug">Địa chỉ không gian làm việc</label>
        <div className="account-input">
          <input
            id="slug"
            placeholder="minh-an"
            autoCapitalize="none"
            {...register("slug")}
            required
            aria-invalid={!!errors.slug}
            aria-describedby="slug-error"
          />
          <span>.fraudguard.top</span>
        </div>
        <p role="alert" id="slug-error">
          {errors.slug?.message}
        </p>
      </div>
      <div className="account-pair">
        {select("currency", "Tiền tệ")}
        {select("zone", "Múi giờ")}
      </div>
      <Next>Tạo doanh nghiệp</Next>
    </form>
  );
}
