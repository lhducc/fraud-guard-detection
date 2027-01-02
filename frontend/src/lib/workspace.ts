export const owner = "Chủ doanh nghiệp";
export type Workspace = { company: string; slug: string; role: string };
// TODO(API): organizations.list - Load memberships for the signed-in account
export const memberships: Workspace[] = import.meta.env.DEV
  ? [
      {
        company: "Công ty An Phát",
        slug: "an-phat",
        role: "Chuyên viên phân tích",
      },
      { company: "Công ty Hoàng Gia", slug: "hoang-gia", role: owner },
    ]
  : [];
