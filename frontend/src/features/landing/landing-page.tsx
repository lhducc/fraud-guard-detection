import { useState, useRef, useEffect } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ArrowRight,
  Menu,
  X,
  Plus,
  FileSpreadsheet,
  ScanLine,
  ClipboardCheck,
  ChevronRight,
  SearchCheck,
  Check,
} from "lucide-react";
import { Shield } from "./shield";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./landing.css";

const links = [
  ["tong-quan", "Tổng quan"],
  ["quy-trinh", "Cách hoạt động"],
  ["ung-dung", "Ứng dụng"],
  ["hoi-dap", "Hỏi đáp"],
] as const;
const steps = [
  {
    icon: FileSpreadsheet,
    title: "Chọn bảng giao dịch",
    description:
      "Bắt đầu với bảng kê đã xuất từ phần mềm kế toán. Đối chiếu tên cột với các trường như ngày chi, số tiền và người nhận.",
  },
  {
    icon: ScanLine,
    title: "Tìm khoản chi khác thường",
    description:
      "So sánh các khoản chi theo đối tác, số tiền và thời gian để tìm những giao dịch có dấu hiệu trùng lặp hoặc chênh lệch lớn.",
  },
  {
    icon: ClipboardCheck,
    title: "Xác minh bằng chứng từ",
    description:
      "Đối chiếu từng cảnh báo với hóa đơn và lịch sử thanh toán. Người phụ trách quyết định khoản nào cần kiểm tra thêm.",
  },
];
const questions = [
  [
    "Tôi cần chuẩn bị dữ liệu gì?",
    "Bạn có thể bắt đầu từ bảng giao dịch có ngày, số tiền và người nhận. Mã hóa đơn và nội dung chuyển khoản giúp phân biệt hai lần trả tiền cho cùng một đơn hàng với hai khoản chi riêng.",
  ],
  [
    "Một cảnh báo có đồng nghĩa với gian lận?",
    "Không. Ví dụ, hai giao dịch giống nhau có thể là hai đợt thanh toán theo hợp đồng. Kế toán cần đối chiếu chứng từ trước khi kết luận.",
  ],
  [
    "Khi nào nên kiểm tra một khoản chi trùng lặp?",
    "Hãy kiểm tra khi hai lần thanh toán có cùng người nhận, số tiền và mã hóa đơn. Đối chiếu ngày ghi sổ với lịch thanh toán trước khi liên hệ đối tác.",
  ],
  [
    "Làm sao để bắt đầu cùng đội ngũ?",
    "Tạo tài khoản bằng email công việc, xác thực email rồi điền thông tin doanh nghiệp. Nếu đã được mời, hãy mở liên kết trong email để vào đúng không gian làm việc.",
  ],
];
const examples = [
  {
    name: "Thanh toán trùng",
    id: "GD-1082",
    party: "Minh Phát",
    amount: "18.500.000",
    date: "28/12 · 14:32",
    note: "Cùng hóa đơn MP-082 đã có một khoản chi 18.500.000 ₫ lúc 14:27, chỉ 5 phút trước.",
    check: "Kiểm tra sao kê và số lần thanh toán trên hóa đơn MP-082.",
  },
  {
    name: "Chi phí đột biến",
    id: "GD-1081",
    party: "Taxi An Bình",
    amount: "3.600.000",
    date: "28/12 · 13:20",
    note: "Khoản chi cao gấp 8 lần mức trung vị 450.000 ₫ của 12 chuyến đi gần nhất.",
    check: "Đối chiếu lộ trình và số hành khách trên biên nhận.",
  },
  {
    name: "Chi ngoài giờ",
    id: "GD-1079",
    party: "Tân Việt",
    amount: "7.250.000",
    date: "27/12 · 02:15",
    note: "Lệnh chuyển tiền lúc 02:15 nằm ngoài khung giờ 08:00 – 18:00 của doanh nghiệp.",
    check: "Kiểm tra lịch thanh toán tự động và người phê duyệt lệnh.",
  },
];
function Brand() {
  return (
    <a href="#tong-quan" className="fg-brand">
      <img width="36" height="36" src="/mark.svg" alt="" />
      Fraud Guard
    </a>
  );
}

function Navigation() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) document.querySelector<HTMLAnchorElement>("#fg-nav a")?.focus();
  }, [open]);
  return (
    <header
      className="fg-header"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <Brand />
      <nav aria-label="Điều hướng chính" id="fg-nav" data-open={open}>
        {links.map(([url, title]) => (
          <a key={url} href={"#" + url} onClick={() => setOpen(false)}>
            {title}
          </a>
        ))}
      </nav>
      <div className="fg-account-links">
        <a href="/login">Đăng nhập</a>
        <a
          className="fg-btn fg-header-cta"
          href="/register"
          onClick={() => setOpen(false)}
        >
          Đăng ký <ArrowUpRight size={17} />
        </a>
      </div>
      <button
        type="button"
        className="fg-menu"
        ref={toggle}
        aria-expanded={open}
        aria-controls="fg-nav"
        aria-label={open ? "Đóng menu" : "Mở menu"}
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
    </header>
  );
}

function TransactionReview() {
  const [current, setCurrent] = useState(examples[0]!);
  const [reviewed, setReviewed] = useState<string[]>([]);
  const marked = reviewed.includes(current.id);
  return (
    <section id="ung-dung" className="fg-section fg-review">
      <div className="wrap">
        <p className="fg-kicker">Ứng dụng trong kế toán</p>
        <h2>Khoản chi nào cần xem lại?</h2>
        <div className="fg-window">
          <div className="fg-bar">
            <span>
              <SearchCheck size={20} /> Rà soát giao dịch
            </span>
            <small>
              {reviewed.length}/{examples.length} đã xem
            </small>
          </div>
          <div className="fg-work">
            <div className="fg-list" aria-label="Giao dịch cần rà soát">
              {examples.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  aria-pressed={current === item}
                  onClick={() => setCurrent(item)}
                >
                  <span>
                    {item.name}
                    <small>
                      {item.id} · {item.party}
                    </small>
                  </span>
                  {reviewed.includes(item.id) ? (
                    <Check aria-label="Đã xem" />
                  ) : (
                    <ChevronRight />
                  )}
                </button>
              ))}
            </div>
            <article aria-live="polite" key={current.id}>
              <div className="fg-line">
                <b>{current.party}</b>
                <small>{current.date}</small>
              </div>
              <strong>{current.amount} ₫</strong>
              <p>{current.note}</p>
              <p>
                <b>Cần đối chiếu</b> · {current.check}
              </p>
              <button
                className="fg-btn"
                type="button"
                aria-pressed={marked}
                onClick={() =>
                  setReviewed(
                    marked
                      ? reviewed.filter((id) => id !== current.id)
                      : [...reviewed, current.id],
                  )
                }
              >
                {marked ? "Bỏ đánh dấu" : "Đánh dấu đã xem"}
                <Check size={17} />
              </button>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
export function LandingPage() {
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (hash) document.getElementById(hash)?.scrollIntoView();
  }, []);
  return (
    <div className="fg" id="tong-quan">
      <a className="fg-skip" href="#noi-dung">
        Đến nội dung
      </a>
      <div className="fg-top wrap">
        <Navigation />
      </div>
      <main id="noi-dung">
        <section className="fg-hero" data-enter="">
          <div className="wrap">
            <div className="fg-copy">
              <p className="fg-kicker">Phân tích rủi ro tài chính</p>
              <h1>
                Nhìn thấu dòng tiền.
                <br />
                <span>Nhận diện rủi ro.</span>
              </h1>
              <p className="fg-subtitle">
                Fraud Guard giúp doanh nghiệp phát hiện giao dịch bất thường và
                đối chiếu từng khoản chi với dữ liệu gốc.
              </p>
              <div className="fg-actions">
                <a href="/register" className="fg-btn fg-primary">
                  Bắt đầu ngay <ArrowUpRight size={20} />
                </a>
                <a href="#quy-trinh" className="fg-btn">
                  Cách hoạt động <ArrowDown size={17} />
                </a>
              </div>
            </div>
            <Shield />
            <a href="#quy-trinh" className="fg-scroll">
              <span />
              Cuộn để khám phá
            </a>
          </div>
        </section>
        <section id="quy-trinh" className="fg-section fg-process">
          <div className="wrap">
            <p className="fg-kicker">Cách hoạt động</p>
            <h2>Từ bảng kê đến từng cảnh báo.</h2>
            <div className="fg-steps">
              {steps.map(({ icon: Icon, title, description }, i) => (
                <article key={title}>
                  <div>
                    <Icon size={36} strokeWidth={1.45} />
                    <span>0{i + 1}</span>
                  </div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
            <a className="fg-textlink" href="#ung-dung">
              Xem cách rà soát <ArrowRight size={18} />
            </a>
          </div>
        </section>
        <TransactionReview />
        <section className="fg-section fg-faq" id="hoi-dap">
          <div className="wrap">
            <div>
              <p className="fg-kicker">Hỏi đáp</p>
              <h2>Câu hỏi thường gặp</h2>
            </div>
            <div>
              {questions.map(([q, a]) => (
                <details key={q}>
                  <summary>
                    {q}
                    <Plus size={20} />
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer className="wrap">
        <Brand />
        <a href="#tong-quan">
          Về đầu trang <ArrowUp size={16} />
        </a>
      </footer>
    </div>
  );
}
