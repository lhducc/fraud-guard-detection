import { adminActor, systemActor } from "./actors";
import { day, formatDate, formatTime } from "@/lib/format";
import { type Choice, type Event } from "@/components/workspace/parts";

export type CaseStatus =
  "review" | "info" | "waiting" | "verified" | "rejected" | "revoked";
export type PostReview = "pending" | "flagged" | "confirmed" | "overturned";
export type Result = "pass" | "fail" | "unknown";
export type Identity = {
  legalName: string;
  address: string;
  representative: string;
};
export type VerificationCase = {
  id: string;
  tax: string;
  slug: string;
  declared: Identity;
  applicant: { name: string; title: string; email: string };
  lookup: {
    outcome: "found" | "missing" | "unavailable";
    at: number;
    record?: Identity;
  };
  checks: { label: string; result: Result; note: string }[];
  documents: { name: string; kind: string; at: number }[];
  status: CaseStatus;
  /** Set while the latest approval was automatic. */
  postReview?: PostReview;
  deadline?: number;
  /** Newest first. Earlier entries are never changed or removed. */
  events: Event[];
};

export const outcomes = {
  found: "Tìm thấy",
  missing: "Không tìm thấy",
  unavailable: "Nguồn không phản hồi",
};
export const states = {
  review: { label: "Chờ duyệt", dot: "bg-[#1689fd]" },
  info: { label: "Chờ bổ sung", dot: "bg-[#ff9c06]" },
  waiting: { label: "Chưa nộp giấy tờ", dot: "bg-[#8494a9]" },
  verified: { label: "Đã xác minh", dot: "bg-[#0ab367]" },
  rejected: { label: "Từ chối", dot: "bg-[#ee2338]" },
  revoked: { label: "Đã thu hồi", dot: "bg-[#ee2338]" },
  pending: { label: "Chờ hậu kiểm", dot: "bg-[#1689fd]" },
  flagged: { label: "Cần điều tra", dot: "bg-[#ff9c06]" },
  confirmed: { label: "Đã xác nhận", dot: "bg-[#0ab367]" },
  overturned: { label: "Đã thu hồi", dot: "bg-[#ee2338]" },
};
export type State = keyof typeof states;

export const views = {
  queue: {
    title: "Hồ sơ chờ duyệt",
    empty: "Không còn hồ sơ nào chờ duyệt.",
    states: ["review", "info", "waiting"],
  },
  "post-review": {
    title: "Hậu kiểm",
    empty: "Chưa có doanh nghiệp nào được duyệt tự động.",
    states: ["pending", "flagged", "confirmed", "overturned"],
  },
  resolved: {
    title: "Đã xử lý",
    empty: "Chưa có hồ sơ nào được xử lý.",
    states: ["verified", "rejected", "revoked"],
  },
} satisfies Record<string, { title: string; empty: string; states: State[] }>;
export type View = keyof typeof views;
export const viewNames = Object.keys(views) as View[];

/** The one state shown in lists: post-review replaces a settled status. */
export function stateOf(item: VerificationCase): State {
  const open = (views.queue.states as State[]).includes(item.status);
  return open ? item.status : (item.postReview ?? item.status);
}
export function viewOf(item: VerificationCase): View {
  const state = stateOf(item);
  return viewNames.find((v) => (views[v].states as State[]).includes(state))!;
}

const normalize = (text: string) =>
  text.trim().replace(/\s+/g, " ").toLocaleLowerCase("vi");
export function compare(item: VerificationCase) {
  const fields: [keyof Identity, string][] = [
    ["legalName", "Tên pháp lý"],
    ["address", "Địa chỉ"],
    ["representative", "Người đại diện"],
  ];
  return fields.map(([key, label]) => {
    const declared = item.declared[key];
    const found = item.lookup.record?.[key];
    const result: Result = !found
      ? "unknown"
      : normalize(found) === normalize(declared)
        ? "pass"
        : "fail";
    return { label, declared, found, result };
  });
}
export const unresolved = (item: VerificationCase) =>
  [...compare(item), ...item.checks].filter((c) => c.result !== "pass").length;

type Action = Choice & {
  apply: (item: VerificationCase) => Partial<VerificationCase>;
};
export const actions = {
  approve: {
    label: "Duyệt",
    event: "Duyệt hồ sơ",
    field: "Ghi chú (không bắt buộc)",
    required: false,
    apply: () => ({ status: "verified" }),
  },
  request: {
    label: "Yêu cầu bổ sung",
    event: "Yêu cầu bổ sung giấy tờ",
    field: "Nội dung cần bổ sung",
    required: true,
    shared: true,
    apply: () => ({ status: "info" }),
  },
  reject: {
    label: "Từ chối",
    event: "Từ chối hồ sơ",
    field: "Lý do từ chối",
    required: true,
    shared: true,
    danger: true,
    apply: () => ({ status: "rejected" }),
  },
  confirm: {
    label: "Xác nhận kết quả",
    event: "Xác nhận kết quả duyệt tự động",
    field: "Ghi chú (không bắt buộc)",
    required: false,
    apply: () => ({ postReview: "confirmed" }),
  },
  flag: {
    label: "Chuyển điều tra",
    event: "Chuyển điều tra",
    field: "Điểm cần điều tra",
    required: true,
    apply: () => ({ postReview: "flagged" }),
  },
  revoke: {
    label: "Thu hồi xác minh",
    event: "Thu hồi xác minh",
    field: "Lý do thu hồi",
    required: true,
    shared: true,
    danger: true,
    apply: (item) => ({
      status: "revoked",
      postReview: item.postReview && "overturned",
    }),
  },
  reopen: {
    label: "Mở lại hồ sơ",
    event: "Mở lại hồ sơ",
    field: "Lý do mở lại",
    required: true,
    apply: () => ({ status: "review", postReview: undefined }),
  },
} satisfies Record<string, Action>;
export type ActionName = keyof typeof actions;
export const actionOf = (name: ActionName): Action => actions[name];

export function available(item: VerificationCase): ActionName[] {
  switch (stateOf(item)) {
    case "review":
    case "info":
      return ["approve", "request", "reject"];
    case "pending":
      return ["confirm", "flag", "revoke"];
    case "flagged":
      return ["confirm", "revoke"];
    case "confirmed":
    case "verified":
      return ["revoke"];
    case "rejected":
    case "revoked":
    case "overturned":
      return ["reopen"];
    case "waiting":
      return [];
  }
}
/** Applies a decision and records it on top of the existing history. */
export function decide(
  item: VerificationCase,
  name: ActionName,
  reason: string,
  at = Date.now(),
): VerificationCase {
  const action = actionOf(name);
  return {
    ...item,
    ...action.apply(item),
    events: [
      {
        at,
        actor: adminActor,
        title: action.event,
        reason: reason.trim() || undefined,
      },
      ...item.events,
    ],
  };
}

export const isLate = (item: VerificationCase, now = Date.now()) =>
  (item.status === "waiting" || item.status === "info") &&
  item.deadline !== undefined &&
  item.deadline < now;
export function timing(item: VerificationCase, now = Date.now()) {
  if (item.status === "waiting" || item.status === "info") {
    if (item.deadline === undefined) return "Chưa có hạn nộp";
    const days = Math.ceil(Math.abs(item.deadline - now) / day);
    return item.deadline < now
      ? `Quá hạn ${days} ngày`
      : `Còn ${days} ngày, đến ${formatDate(item.deadline)}`;
  }
  const latest = item.events[0];
  return latest ? formatTime(latest.at) : "";
}

const system = systemActor;
const active = {
  label: "Tình trạng hoạt động",
  result: "pass",
  note: "Đang hoạt động",
} as const;
const unique = {
  label: "Mã số thuế chưa thuộc workspace khác",
  result: "pass",
  note: "Chưa có workspace nào đã xác minh",
} as const;
const authority = {
  label: "Quyền đại diện của người đăng ký",
  result: "unknown",
  note: "Tra cứu mã số thuế không xác nhận được",
} as const;
const noStatus = {
  label: "Tình trạng hoạt động",
  result: "unknown",
  note: "Chưa có dữ liệu tra cứu",
} as const;

function samples(now: number): VerificationCase[] {
  const ago = (days: number) => now - days * day;
  const registered = (at: number) => ({
    at,
    actor: "Người đăng ký",
    title: "Gửi đăng ký doanh nghiệp",
  });
  const submitted = (at: number) => ({
    at,
    actor: "Người đăng ký",
    title: "Nộp giấy tờ xác minh",
  });
  const provisional = (at: number, reason: string) => ({
    at,
    actor: system,
    title: "Mở workspace tạm thời",
    reason,
  });
  const automatic = (at: number) => ({
    at,
    actor: system,
    title: "Duyệt tự động",
    reason: "Thông tin khai báo khớp với dữ liệu tra cứu.",
  });
  const certificate = (at: number) => ({
    name: "giay-chung-nhan-dkdn.pdf",
    kind: "Giấy chứng nhận đăng ký doanh nghiệp",
    at,
  });
  const delegation = (at: number) => ({
    name: "giay-uy-quyen.pdf",
    kind: "Giấy ủy quyền",
    at,
  });
  const delta: Identity = {
    legalName: "Công ty TNHH Thương mại Sông Xanh",
    address: "12 Nguyễn Trãi, Quận 1, TP. Hồ Chí Minh",
    representative: "Trần Quốc Bảo",
  };
  const bakery: Identity = {
    legalName: "Công ty TNHH Bánh Mộc Lan",
    address: "45 Lê Lợi, Hải Châu, Đà Nẵng",
    representative: "Lê Thị Mộc",
  };
  const logistics: Identity = {
    legalName: "Công ty Cổ phần Vận tải Bắc Hà",
    address: "88 Phạm Hùng, Nam Từ Liêm, Hà Nội",
    representative: "Nguyễn Văn Hà",
  };
  const software: Identity = {
    legalName: "Công ty TNHH Phần mềm Lá Phong",
    address: "20 Võ Văn Ngân, Thủ Đức, TP. Hồ Chí Minh",
    representative: "Phạm Thu Phong",
  };
  const furniture: Identity = {
    legalName: "Công ty TNHH Nội thất Gỗ Việt Tân",
    address: "7 Trần Phú, Thủ Dầu Một, Bình Dương",
    representative: "Đỗ Minh Tân",
  };
  const clinic: Identity = {
    legalName: "Công ty TNHH Thiết bị Y tế Tâm Sáng",
    address: "150 Lý Thường Kiệt, Ninh Kiều, Cần Thơ",
    representative: "Vũ Hoài Tâm",
  };
  return [
    {
      id: "HS-0248",
      tax: "0319000241",
      slug: "song-xanh",
      declared: delta,
      applicant: {
        name: "Ngô Hải Yến",
        title: "Kế toán trưởng",
        email: "yen@example.com",
      },
      lookup: { outcome: "missing", at: ago(3) },
      checks: [
        noStatus,
        unique,
        {
          ...authority,
          result: "pass",
          note: "Có giấy ủy quyền, cần đối chiếu chữ ký",
        },
      ],
      documents: [certificate(ago(1.2)), delegation(ago(1.2))],
      status: "review",
      deadline: ago(-4),
      events: [
        submitted(ago(1.2)),
        provisional(ago(3), "Nguồn tra cứu không có mã số thuế này."),
        registered(ago(3)),
      ],
    },
    {
      id: "HS-0246",
      tax: "0401000352",
      slug: "moc-lan",
      declared: bakery,
      applicant: {
        name: "Lê Thị Mộc",
        title: "Giám đốc",
        email: "moc@example.com",
      },
      lookup: {
        outcome: "found",
        at: ago(4),
        record: { ...bakery, address: "9 Hùng Vương, Hải Châu, Đà Nẵng" },
      },
      checks: [
        active,
        {
          ...unique,
          result: "fail",
          note: "Một workspace đã xác minh đang dùng mã số thuế này",
        },
        authority,
      ],
      documents: [certificate(ago(2))],
      status: "review",
      deadline: ago(-3),
      events: [
        submitted(ago(2)),
        provisional(ago(4), "Mã số thuế đã thuộc một workspace khác."),
        registered(ago(4)),
      ],
    },
    {
      id: "HS-0243",
      tax: "0109000464",
      slug: "bac-ha",
      declared: logistics,
      applicant: {
        name: "Bùi Anh Thư",
        title: "Trưởng phòng tài chính",
        email: "thu@example.com",
      },
      lookup: { outcome: "unavailable", at: ago(6) },
      checks: [noStatus, unique, authority],
      documents: [certificate(ago(4))],
      status: "info",
      deadline: ago(-1.5),
      events: [
        {
          at: ago(2.5),
          actor: adminActor,
          title: "Yêu cầu bổ sung giấy tờ",
          reason:
            "Cần giấy ủy quyền của người đại diện cho người đăng ký tài khoản.",
        },
        submitted(ago(4)),
        provisional(ago(6), "Nguồn tra cứu không phản hồi."),
        registered(ago(6)),
      ],
    },
    {
      id: "HS-0239",
      tax: "3702000575",
      slug: "viet-tan",
      declared: furniture,
      applicant: {
        name: "Đỗ Minh Tân",
        title: "Giám đốc",
        email: "tan@example.com",
      },
      lookup: { outcome: "missing", at: ago(9) },
      checks: [noStatus, unique, authority],
      documents: [],
      status: "waiting",
      deadline: ago(1.5),
      events: [
        provisional(ago(9), "Nguồn tra cứu không có mã số thuế này."),
        registered(ago(9)),
      ],
    },
    {
      id: "HS-0247",
      tax: "0316000685",
      slug: "la-phong",
      declared: software,
      applicant: {
        name: "Phạm Thu Phong",
        title: "Giám đốc",
        email: "phong@example.com",
      },
      lookup: { outcome: "found", at: ago(1), record: software },
      checks: [active, unique, authority],
      documents: [],
      status: "verified",
      postReview: "pending",
      events: [automatic(ago(1)), registered(ago(1))],
    },
    {
      id: "HS-0245",
      tax: "1801000796",
      slug: "tam-sang",
      declared: clinic,
      applicant: {
        name: "Hoàng Gia Linh",
        title: "Nhân viên hành chính",
        email: "linh@example.com",
      },
      lookup: { outcome: "found", at: ago(5), record: clinic },
      checks: [active, unique, authority],
      documents: [],
      status: "verified",
      postReview: "flagged",
      events: [
        {
          at: ago(2),
          actor: adminActor,
          title: "Chuyển điều tra",
          reason:
            "Người đăng ký không phải người đại diện và chưa có giấy ủy quyền.",
        },
        automatic(ago(5)),
        registered(ago(5)),
      ],
    },
    {
      id: "HS-0236",
      tax: "0315000808",
      slug: "hoa-binh-minh",
      declared: {
        legalName: "Công ty TNHH Dịch vụ Hoa Bình Minh",
        address: "31 Cách Mạng Tháng Tám, Quận 3, TP. Hồ Chí Minh",
        representative: "Đặng Bình Minh",
      },
      applicant: {
        name: "Đặng Bình Minh",
        title: "Giám đốc",
        email: "minh@example.com",
      },
      lookup: { outcome: "missing", at: ago(12) },
      checks: [
        noStatus,
        unique,
        {
          ...authority,
          result: "pass",
          note: "Người đăng ký là người đại diện trên giấy tờ",
        },
      ],
      documents: [certificate(ago(10))],
      status: "verified",
      events: [
        {
          at: ago(8),
          actor: adminActor,
          title: "Duyệt hồ sơ",
          reason: "Giấy chứng nhận khớp với thông tin khai báo.",
        },
        submitted(ago(10)),
        provisional(ago(12), "Nguồn tra cứu không có mã số thuế này."),
        registered(ago(12)),
      ],
    },
    {
      id: "HS-0212",
      tax: "0401000352",
      slug: "banh-moc-lan",
      declared: { ...bakery, address: "9 Hùng Vương, Hải Châu, Đà Nẵng" },
      applicant: {
        name: "Trịnh Khánh An",
        title: "Kế toán trưởng",
        email: "an@example.com",
      },
      lookup: {
        outcome: "found",
        at: ago(40),
        record: { ...bakery, address: "9 Hùng Vương, Hải Châu, Đà Nẵng" },
      },
      checks: [
        active,
        unique,
        { ...authority, result: "pass", note: "Có giấy ủy quyền" },
      ],
      documents: [certificate(ago(39)), delegation(ago(39))],
      status: "verified",
      events: [
        {
          at: ago(38),
          actor: adminActor,
          title: "Duyệt hồ sơ",
          reason: "Giấy ủy quyền và giấy chứng nhận hợp lệ.",
        },
        submitted(ago(39)),
        registered(ago(40)),
      ],
    },
  ];
}
// TODO(API): verifications.list - Load verification cases with stored lookup results and decision history
export const initialCases = (): VerificationCase[] =>
  import.meta.env.DEV ? samples(Date.now()) : [];
