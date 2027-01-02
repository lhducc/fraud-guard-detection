import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import {
  decide,
  initialCases,
  type ActionName,
  type VerificationCase,
} from "./cases";
import {
  describeChange,
  initialOrganizations,
  initialPayments,
  initialPlans,
  organizationActions,
  planActions,
  record,
  type Organization,
  type OrganizationAction,
  type Payment,
  type Plan,
  type PlanAction,
  type PlanValues,
} from "./platform";
import { type Event } from "@/components/workspace/parts";

export type LogEntry = Event & { key: string; target: string; to: string };
/** Every write returns false when it was not saved. */
export type Admin = {
  cases: VerificationCase[];
  organizations: Organization[];
  plans: Plan[];
  payments: Payment[];
  log: LogEntry[];
  submitCase: (id: string, action: ActionName, reason: string) => boolean;
  submitOrganization: (
    slug: string,
    action: OrganizationAction,
    reason: string,
  ) => boolean;
  submitPlan: (id: string, action: PlanAction, reason: string) => boolean;
  /** Creates a plan when no id is given. Returns the saved plan's id. */
  savePlan: (values: PlanValues, id?: string) => string | false;
};
export const AdminContext = createContext<Admin | undefined>(undefined);
export function useAdmin() {
  const admin = useContext(AdminContext);
  if (!admin) throw new Error("useAdmin needs the admin layout");
  return admin;
}

export function useAdminStore(): Admin {
  const [cases, setCases] = useState(initialCases);
  const [organizations, setOrganizations] = useState(() =>
    initialOrganizations(cases),
  );
  const [plans, setPlans] = useState(() => initialPlans());
  const [payments] = useState(() => initialPayments());

  const submitCase = useCallback<Admin["submitCase"]>((id, action, reason) => {
    // TODO(API): verifications.decide - Record the decision, reason and reviewer, and reject stale case versions
    if (!import.meta.env.DEV) return false;
    setCases((all) =>
      all.map((c) => (c.id === id ? decide(c, action, reason) : c)),
    );
    return true;
  }, []);
  const submitOrganization = useCallback<Admin["submitOrganization"]>(
    (slug, action, reason) => {
      // TODO(API): organizations.suspend - Suspend or restore one workspace and its sessions, with a reason
      if (!import.meta.env.DEV) return false;
      const event = record(organizationActions[action].event, reason);
      setOrganizations((all) =>
        all.map((o) =>
          o.slug === slug
            ? {
                ...o,
                suspended: action === "suspend",
                events: [event, ...o.events],
              }
            : o,
        ),
      );
      return true;
    },
    [],
  );
  const submitPlan = useCallback<Admin["submitPlan"]>((id, action, reason) => {
    // TODO(API): plans.availability - Stop or resume selling a plan
    if (!import.meta.env.DEV) return false;
    const event = record(planActions[action].event, reason);
    setPlans((all) =>
      all.map((p) =>
        p.id === id
          ? { ...p, selling: action === "sell", events: [event, ...p.events] }
          : p,
      ),
    );
    return true;
  }, []);
  const savePlan = useCallback<Admin["savePlan"]>((values, id) => {
    // TODO(API): plans.save - Create or update a plan and decide how changes reach current subscribers
    if (!import.meta.env.DEV) return false;
    if (!id) {
      const created = "goi-" + Date.now();
      setPlans((all) => [
        ...all,
        {
          ...values,
          id: created,
          selling: true,
          events: [record("Tạo gói dịch vụ")],
        },
      ]);
      return created;
    }
    setPlans((all) =>
      all.map((p) => {
        const change = p.id === id && describeChange(p, values);
        return change
          ? {
              ...p,
              ...values,
              events: [record("Sửa gói dịch vụ", change), ...p.events],
            }
          : p;
      }),
    );
    return id;
  }, []);

  // The log reads each record's own history, so the two never disagree.
  const log = useMemo(() => {
    const entries = (events: Event[], target: string, to: string): LogEntry[] =>
      events
        .filter((e) => e.actor !== "Người đăng ký")
        .map((e) => ({
          ...e,
          // Counted from the oldest, so a key survives new entries on top.
          key: to + "#" + (events.length - events.indexOf(e)),
          target,
          to,
        }));
    return [
      ...cases.flatMap((c) =>
        entries(c.events, c.declared.legalName, "/admin/verifications/" + c.id),
      ),
      ...organizations.flatMap((o) =>
        entries(o.events, o.name, "/admin/organizations/" + o.slug),
      ),
      ...plans.flatMap((p) =>
        entries(p.events, "Gói " + p.name, "/admin/plans/" + p.id),
      ),
    ].sort((a, b) => b.at - a.at);
  }, [cases, organizations, plans]);

  return useMemo(
    () => ({
      cases,
      organizations,
      plans,
      payments,
      log,
      submitCase,
      submitOrganization,
      submitPlan,
      savePlan,
    }),
    [
      cases,
      organizations,
      plans,
      payments,
      log,
      submitCase,
      submitOrganization,
      submitPlan,
      savePlan,
    ],
  );
}
