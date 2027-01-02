import { useState } from "react";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TableCell, TableRow } from "@/components/ui/table";
import {
  BackLink,
  Decision,
  History,
  ListTable,
  Missing,
  PageTitle,
  rowLink,
  rowStyle,
  Section,
} from "./parts";
import { planActions, type Plan, type PlanAction } from "./platform";
import { format, money } from "./shared";
import { Status } from "./state-badge";
import { useAdmin } from "./store";

const sale = (plan: Plan) =>
  plan.selling
    ? { label: "Đang bán", dot: "bg-[#0ab367]" }
    : { label: "Ngừng bán", dot: "bg-[#8494a9]" };

export function PlanListPage() {
  const { plans, organizations } = useAdmin();
  return (
    <>
      <PageTitle
        action={
          <Button asChild size="sm" className="max-md:h-11">
            <Link to="/admin/plans/$planId" params={{ planId: "new" }}>
              <Plus />
              Tạo gói
            </Link>
          </Button>
        }
      >
        Gói dịch vụ
      </PageTitle>
      <ListTable
        columns={[
          "Gói",
          "Giá mỗi tháng",
          "Thành viên",
          "Dòng dữ liệu",
          "Đang dùng",
          "Trạng thái",
        ]}
      >
        {plans.map((plan) => (
          <TableRow key={plan.id} className={rowStyle}>
            <TableCell>
              <Link
                to="/admin/plans/$planId"
                params={{ planId: plan.id }}
                className={rowLink}
              >
                {plan.name}
              </Link>
            </TableCell>
            <TableCell>
              {money(plan.price)}
              <span className="text-muted-foreground md:hidden"> / tháng</span>
            </TableCell>
            <TableCell className="text-muted-foreground">
              {format(plan.seats)}
              <span className="md:hidden"> thành viên</span>
            </TableCell>
            <TableCell className="text-muted-foreground">
              {format(plan.rows)}
              <span className="md:hidden"> dòng dữ liệu</span>
            </TableCell>
            <TableCell className="text-muted-foreground">
              {organizations.filter((o) => o.planId === plan.id).length} doanh
              nghiệp
            </TableCell>
            <TableCell>
              <Status {...sale(plan)} />
            </TableCell>
          </TableRow>
        ))}
      </ListTable>
    </>
  );
}

const whole = (empty: string, least: number) =>
  z
    .string()
    .trim()
    .min(1, empty)
    .regex(/^\d+$/, "Chỉ nhập chữ số.")
    .transform(Number)
    .refine((n) => n >= least, `Nhập số từ ${least} trở lên.`)
    .refine(Number.isSafeInteger, "Số quá lớn.");
const schema = (taken: string[]) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(1, "Nhập tên gói.")
      .refine(
        (name) => !taken.includes(name.toLocaleLowerCase("vi")),
        "Tên gói này đã có.",
      ),
    price: whole("Nhập giá mỗi tháng.", 0),
    seats: whole("Nhập số thành viên.", 1),
    rows: whole("Nhập số dòng dữ liệu.", 1),
  });
const fields = [
  ["name", "Tên gói"],
  ["price", "Giá mỗi tháng (₫)"],
  ["seats", "Số thành viên tối đa"],
  ["rows", "Số dòng dữ liệu mỗi tháng"],
] as const;

function PlanForm({ plan, users }: { plan?: Plan; users: number }) {
  const { plans, savePlan } = useAdmin();
  const navigate = useNavigate();
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const taken = plans
    .filter((p) => p !== plan)
    .map((p) => p.name.toLocaleLowerCase("vi"));
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    mode: "onTouched",
    resolver: zodResolver(schema(taken)),
    defaultValues: {
      name: plan?.name ?? "",
      price: String(plan?.price ?? ""),
      seats: String(plan?.seats ?? ""),
      rows: String(plan?.rows ?? ""),
    },
  });
  return (
    <form
      noValidate
      className="grid gap-4"
      onChange={() => setMessage(undefined)}
      onSubmit={handleSubmit((values) => {
        const id = savePlan(values, plan?.id);
        if (!id) {
          setMessage({
            ok: false,
            text: "Chưa lưu được gói. Vui lòng thử lại sau.",
          });
          return;
        }
        if (!plan) {
          void navigate({ to: "/admin/plans", replace: true });
          return;
        }
        reset({
          name: values.name,
          price: String(values.price),
          seats: String(values.seats),
          rows: String(values.rows),
        });
        setMessage({ ok: true, text: "Đã cập nhật gói " + values.name + "." });
      })}
    >
      {plan && users > 0 && (
        <p className="rounded-md bg-[#fff4e0] p-3 text-[#6b4000]">
          {users} doanh nghiệp đang dùng gói này.
        </p>
      )}
      <div className="grid gap-4 @2xl/main:grid-cols-2">
        {fields.map(([name, label]) => (
          <div key={name} className="grid content-start gap-1.5">
            <label htmlFor={name} className="font-medium">
              {label}
            </label>
            <Input
              id={name}
              className="max-md:h-11"
              inputMode={name === "name" ? "text" : "numeric"}
              autoComplete="off"
              required
              aria-invalid={!!errors[name]}
              aria-describedby={name + "-error"}
              {...register(name)}
            />
            <p
              id={name + "-error"}
              role="alert"
              className="text-destructive empty:hidden"
            >
              {errors[name]?.message}
            </p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" className="min-h-11" disabled={plan && !isDirty}>
          {plan ? "Lưu thay đổi" : "Tạo gói"}
        </Button>
        <p
          role="status"
          className={message?.ok ? "text-[#08784a]" : "text-destructive"}
        >
          {message?.text}
        </p>
      </div>
    </form>
  );
}

export function PlanPage() {
  const { planId } = useParams({ strict: false }) as { planId?: string };
  const { plans, organizations, submitPlan } = useAdmin();
  const back = <BackLink to="/admin/plans">Gói dịch vụ</BackLink>;
  if (planId === "new")
    return (
      <>
        {back}
        <PageTitle>Tạo gói dịch vụ</PageTitle>
        <div className="max-w-3xl">
          <Section title="Thông tin gói">
            <PlanForm users={0} />
          </Section>
        </div>
      </>
    );
  const plan = plans.find((p) => p.id === planId);
  if (!plan)
    return (
      <Missing to="/admin/plans" back="Gói dịch vụ">
        Không tìm thấy gói
      </Missing>
    );
  const users = organizations.filter((o) => o.planId === plan.id);
  const action: PlanAction = plan.selling ? "stop" : "sell";
  return (
    <>
      {back}
      <div className="grid gap-2">
        <PageTitle>{"Gói " + plan.name}</PageTitle>
        <Status {...sale(plan)} />
      </div>
      <div className="grid items-start gap-4 @4xl/main:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid min-w-0 gap-4">
          <Section title="Thông tin gói">
            <PlanForm key={plan.id} plan={plan} users={users.length} />
          </Section>
          <Section title="Doanh nghiệp đang dùng">
            {users.length ? (
              <ul className="-my-3 divide-y">
                {users.map((org) => (
                  <li key={org.slug} className="py-3">
                    <Link
                      to="/admin/organizations/$slug"
                      params={{ slug: org.slug }}
                      className="font-medium text-primary hover:underline"
                    >
                      {org.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">
                Chưa có doanh nghiệp nào dùng gói này.
              </p>
            )}
          </Section>
        </div>
        <div className="grid min-w-0 gap-4">
          <Decision
            key={plan.id}
            title="Mở bán"
            target={"gói " + plan.name}
            choices={[{ name: action, ...planActions[action] }]}
            submit={(name, reason) => submitPlan(plan.id, name, reason)}
          />
          <History events={plan.events} />
        </div>
      </div>
    </>
  );
}
