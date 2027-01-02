import { useState, useEffect, useRef } from "react";
import { ArrowLeft, Building2, ChevronRight } from "lucide-react";
import { Credentials, type Mode, type Profile } from "./credentials";
import { Next } from "./next";
import { Organization, type Company } from "./organization";
import "./account.css";

const owner = "Chủ doanh nghiệp";
type Workspace = { company: string; slug: string; role: string };
// TODO(API): organizations.list - Load memberships for the signed-in account
const memberships: Workspace[] = import.meta.env.DEV
  ? [
      {
        company: "Công ty An Phát",
        slug: "an-phat",
        role: "Chuyên viên phân tích",
      },
      { company: "Công ty Hoàng Gia", slug: "hoang-gia", role: owner },
    ]
  : [];
const titles = {
  login: "Đăng nhập",
  register: "Tạo tài khoản",
  forgot: "Quên mật khẩu",
  reset: "Mật khẩu mới",
  verify: "Xác thực email",
  recovery: "Xác thực email",
  organization: "Thông tin doanh nghiệp",
  invite: "Lời mời tham gia",
  choose: "Chọn doanh nghiệp",
  workspace: "Không gian làm việc",
};
type Step = keyof typeof titles;

function Verification({
  email,
  next,
  back,
}: {
  email: string;
  next: () => void;
  back: () => void;
}) {
  const [code, setCode] = useState("");
  const [invalid, setInvalid] = useState(false);
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        // TODO(API): auth.verify - Verify the code for registration or recovery
        if (import.meta.env.DEV && /^\d{6}$/.test(code)) next();
        else setInvalid(true);
      }}
    >
      <p>
        Nhập mã xác thực cho <strong>{email}</strong>.
      </p>
      <div>
        <label htmlFor="otp">Mã xác thực</label>
        <input
          id="otp"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="6 chữ số"
          aria-invalid={invalid}
          aria-describedby="code-error"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setInvalid(false);
          }}
        />
        <p id="code-error" role="alert">
          {invalid ? "Nhập đủ 6 chữ số." : ""}
        </p>
      </div>
      <Next>Xác nhận</Next>
      <div className="label-row">
        <button type="button" onClick={back}>
          Quay lại
        </button>
        <button
          type="button"
          onClick={() => {
            // TODO(API): auth.resend - Request another verification code
            document.getElementById("otp")?.focus();
            setCode("");
            setInvalid(false);
          }}
        >
          Gửi lại mã
        </button>
      </div>
    </form>
  );
}

function AccountPage({ start }: { start: "register" | "login" }) {
  // TODO(API): invitations.resolve - Resolve an invitation and its intended recipient
  const invited =
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).get("invite") === "an-phat";
  const [unavailable, setUnavailable] = useState(false);
  const [step, go] = useState<Step>(start);
  const [profile, setProfile] = useState<Profile>({
    email: invited ? "minhanh@example.com" : "",
    name: "",
  });
  const [company, setCompany] = useState<Company>();
  const [active, setActive] = useState<Workspace | undefined>(memberships[0]);
  const [joined, setJoined] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    document.title = titles[step] + " | Fraud Guard";
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step]);
  const workspaces = [
    ...(company ? [{ ...company, role: owner }] : []),
    ...(start === "login"
      ? memberships.slice(invited && !joined ? 1 : 0)
      : joined
        ? memberships.slice(0, 1)
        : []),
  ];
  // TODO(API): auth.logout - End the session and clear account-scoped data
  const logout = <a href="/login">Đăng xuất</a>;
  function open(item: Workspace) {
    // TODO(API): organizations.select - Verify membership and load the active workspace
    setActive(item);
    go("workspace");
  }
  function credentials(mode: Mode) {
    return (
      <Credentials
        key={mode}
        mode={mode}
        profile={profile}
        invited={invited}
        forgot={(email) => {
          setProfile({ ...profile, email });
          setUnavailable(false);
          go("forgot");
        }}
        submit={(value) => {
          if (!import.meta.env.DEV) {
            setUnavailable(true);
            return;
          }
          setProfile(value);
          switch (mode) {
            case "login":
              // TODO(API): auth.login - Authenticate and restore the active workspace
              go(invited ? "invite" : "workspace");
              break;
            case "register":
              // TODO(API): auth.register - Register the account and request email verification
              go("verify");
              break;
            case "forgot":
              // TODO(API): auth.recover - Request a password recovery code
              go("recovery");
              break;
            case "reset":
              // TODO(API): auth.reset - Set a new password after verification
              go("login");
              break;
          }
        }}
      />
    );
  }
  function content() {
    switch (step) {
      case "login":
      case "register": {
        const login = step === "login";
        return (
          <>
            <p>
              {invited
                ? "Tham gia Công ty An Phát với vai trò Chuyên viên phân tích."
                : login
                  ? "Tiếp tục làm việc cùng đội ngũ của bạn."
                  : "Đăng ký để tạo không gian làm việc cho doanh nghiệp."}
            </p>
            {credentials(step)}
            <div className="account-switch">
              {login ? "Chưa có tài khoản?" : "Đã có tài khoản?"}{" "}
              <a
                href={
                  (login ? "/register" : "/login") +
                  (invited ? "?invite=an-phat" : "")
                }
              >
                {login ? "Đăng ký" : "Đăng nhập"}
              </a>
            </div>
          </>
        );
      }
      case "forgot":
        return (
          <>
            <p>Nhập email tài khoản để nhận mã đặt lại mật khẩu.</p>
            {credentials(step)}
            <button
              onClick={() => {
                setUnavailable(false);
                go("login");
              }}
            >
              Về đăng nhập
            </button>
          </>
        );
      case "verify":
      case "recovery":
        return (
          <Verification
            email={profile.email}
            back={() => go(step === "verify" ? "register" : "forgot")}
            next={() =>
              go(
                step === "recovery"
                  ? "reset"
                  : invited
                    ? "invite"
                    : "organization",
              )
            }
          />
        );
      case "reset":
        return (
          <>
            <p>Chọn mật khẩu mới cho {profile.email}.</p>
            {credentials(step)}
          </>
        );
      case "invite":
        return (
          <>
            <p>
              {profile.email} được mời tham gia{" "}
              <strong>{memberships[0]?.company}</strong> với vai trò{" "}
              <strong>{memberships[0]?.role}</strong>.
            </p>
            <Next
              onClick={() => {
                // TODO(API): invitations.accept - Accept and load the assigned membership
                if (memberships[0]) {
                  setJoined(true);
                  open(memberships[0]);
                }
              }}
            >
              Chấp nhận lời mời
            </Next>
            <button
              onClick={() => {
                // TODO(API): invitations.decline - Decline the pending invitation
                go(start === "login" ? "choose" : "organization");
              }}
            >
              Từ chối lời mời
            </button>
          </>
        );
      case "organization":
        return (
          <>
            <p>
              Chào {profile.name || profile.email}, bạn sẽ là chủ doanh nghiệp
              trong không gian mới.
            </p>
            <Organization
              initial={company}
              submit={(value) => {
                // TODO(API): organizations.save - Create or update the organization
                setCompany(value);
                open({ ...value, role: owner });
              }}
            />
            {workspaces.length > 0 && (
              <button onClick={() => go("choose")}>Quay lại</button>
            )}
          </>
        );
      case "choose":
        return (
          <>
            <p>{profile.email}</p>
            {workspaces.map((item) => (
              <button
                key={item.slug}
                className="account-option"
                onClick={() => open(item)}
              >
                <Building2 />
                <span>
                  {item.company}
                  <small>{item.role}</small>
                </span>
                <ChevronRight />
              </button>
            ))}
            {!company && (
              <Next onClick={() => go("organization")}>
                Tạo doanh nghiệp mới
              </Next>
            )}
            {logout}
          </>
        );
      case "workspace":
        if (!active) return null;
        // TODO(API): transactions.list - Load transactions for the active workspace
        return (
          <>
            <p>
              {profile.name && profile.name + " · "}
              {profile.email}
            </p>
            <div className="account-summary">
              <strong>{active.company}</strong>
              <p>{active.slug}.fraudguard.top</p>
              <p>{active.role}</p>
              {company?.slug === active.slug && company && (
                <>
                  {company.tax && <p>Mã số thuế {company.tax}</p>}
                  <p>
                    {company.industry} · {company.size} nhân sự
                  </p>
                  <p>
                    {company.currency} · {company.zone}
                  </p>
                  <button onClick={() => go("organization")}>
                    Sửa thông tin
                  </button>
                </>
              )}
            </div>
            <details className="account-transactions">
              <summary>Xem giao dịch</summary>
              <p>Chưa có giao dịch nào.</p>
            </details>
            <div className="label-row">
              <button onClick={() => go("choose")}>Chọn doanh nghiệp</button>
              {logout}
            </div>
          </>
        );
    }
  }
  return (
    <main className="account">
      <aside className="account-art">
        <a href="/" className="account-logo">
          <img src="/mark.svg" alt="" />
          Fraud Guard
        </a>
        <div className="account-orbit">
          <img src="/shield.webp" alt="" />
        </div>
        <div>
          Nhìn thấu dòng tiền.
          <br />
          <span>Nhận diện rủi ro.</span>
        </div>
      </aside>
      <section className="account-panel">
        <a className="account-back" href="/">
          <ArrowLeft size={16} />
          Trang chủ
        </a>
        <div className="account-body">
          <h1 ref={heading} tabIndex={-1}>
            {titles[step]}
          </h1>
          {content()}
          {unavailable && (
            <p role="alert">
              Dịch vụ tài khoản tạm thời không khả dụng. Vui lòng thử lại sau.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
export function LoginPage() {
  return <AccountPage start="login" />;
}
export function RegisterPage() {
  return <AccountPage start="register" />;
}
