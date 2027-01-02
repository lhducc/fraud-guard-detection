import { useState, useEffect, useRef } from "react";
import { ArrowLeft, Building2, ChevronRight, Info } from "lucide-react";
import { Credentials, type Mode, type Profile } from "./credentials";
import { Next } from "./next";
import { Organization, type Company } from "./organization";
import "./account.css";

const owner = "Chủ doanh nghiệp";
type Workspace = { company: string; slug: string; role: string };
const sample: [Workspace, Workspace] = [
  {
    company: "Công ty An Phát",
    slug: "an-phat",
    role: "Chuyên viên phân tích",
  },
  { company: "Công ty Hoàng Gia", slug: "hoang-gia", role: owner },
];
const invitedEmail = "minhanh@example.com";
const titles = {
  login: "Đăng nhập",
  register: "Tạo tài khoản",
  forgot: "Quên mật khẩu",
  reset: "Mật khẩu mới",
  verify: "Xác thực email",
  recovery: "Xác thực email",
  done: "Đã thử đặt lại mật khẩu",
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
  const [attempt, setAttempt] = useState(0);
  const [invalid, setInvalid] = useState(false);
  const expected = String(123456 + (attempt % 876544));
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (code === expected) next();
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
          aria-describedby="hint code-error"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setInvalid(false);
          }}
        />
        <p id="code-error" role="alert">
          {invalid ? "Mã chưa đúng. Hãy nhập mã mẫu mới nhất." : ""}
        </p>
        <p id="hint" role="status">
          {attempt ? "Mã mẫu mới" : "Mã mẫu"} <strong>{expected}</strong>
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
            setAttempt(attempt + 1);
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
  const invited =
    new URLSearchParams(window.location.search).get("invite") === "demo";
  const [step, go] = useState<Step>(start);
  const [profile, setProfile] = useState<Profile>({
    email: invited ? invitedEmail : "",
    name: "",
  });
  const [company, setCompany] = useState<Company>();
  const [active, setActive] = useState(sample[0]);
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
      ? sample.slice(invited && !joined ? 1 : 0)
      : joined
        ? [sample[0]]
        : []),
  ];
  function open(item: (typeof sample)[number]) {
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
          go("forgot");
        }}
        submit={(value) => {
          setProfile(value);
          go(
            mode === "login"
              ? invited
                ? "invite"
                : "choose"
              : mode === "register"
                ? "verify"
                : mode === "forgot"
                  ? "recovery"
                  : "done",
          );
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
                  (invited ? "?invite=demo" : "")
                }
              >
                {login ? "Đăng ký" : "Đăng nhập"}
              </a>
            </div>
            <a
              className="account-invite"
              href={invited ? "/" + step : "?invite=demo"}
            >
              {invited ? "Hủy lời mời mẫu" : "Thử lời mời mẫu"}
            </a>
          </>
        );
      }
      case "forgot":
        return (
          <>
            <p>Nhập email tài khoản để nhận mã đặt lại mật khẩu.</p>
            {credentials(step)}
            <button onClick={() => go("login")}>Về đăng nhập</button>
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
      case "done":
        return (
          <>
            <p>Bạn đã hoàn tất mô phỏng. Mật khẩu thật không thay đổi.</p>
            <Next onClick={() => go("login")}>Về đăng nhập</Next>
          </>
        );
      case "invite":
        return (
          <>
            <p>
              {profile.email} được mời tham gia{" "}
              <strong>{sample[0].company}</strong> với vai trò{" "}
              <strong>{sample[0].role}</strong>.
            </p>
            <Next
              onClick={() => {
                setJoined(true);
                open(sample[0]);
              }}
            >
              Chấp nhận lời mời
            </Next>
            <button
              onClick={() => go(start === "login" ? "choose" : "organization")}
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
            <a href="/login">Đăng xuất</a>
          </>
        );
      case "workspace":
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
            <a className="account-submit" href="/#ung-dung">
              Xem giao dịch mẫu
            </a>
            <div className="label-row">
              <button onClick={() => go("choose")}>Chọn doanh nghiệp</button>
              <a href="/login">Đăng xuất</a>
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
          <div className="account-note">
            <Info size={16} />
            <span>
              Bản thử giao diện. Chỉ dùng thông tin mẫu. Hệ thống không gửi
              email hay lưu mật khẩu.
            </span>
          </div>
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
