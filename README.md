# Kira Harness

<p align="center">
  <img src="https://kiraai.vn/images/logo.png" alt="Kira AI Logo" width="110" height="110" />
</p>

<p align="center">
  <strong>Nền tảng AI agent mã nguồn mở tích hợp sẵn <a href="https://kiraai.vn">Kira AI</a> dành cho cộng đồng Việt Nam</strong>
</p>

<p align="center">
  <a href="https://github.com/HuyKira/kira-harness/releases/latest">
    <img src="https://img.shields.io/github/v/release/HuyKira/kira-harness?label=T%E1%BA%A3i%20Desktop%20App&color=7c3aed" alt="Latest Release" />
  </a>
  <img src="https://img.shields.io/badge/macOS%20%7C%20Windows-Desktop%20App-0ea5e9" alt="Platforms" />
  <a href="https://kiraai.vn">
    <img src="https://img.shields.io/badge/Powered%20by-Kira%20AI-10b981" alt="Kira AI" />
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-f59e0b" alt="MIT License" />
  </a>
</p>

<p align="center">
  <img src="docs/assets/demo.gif" alt="Kira Harness Demo" width="100%" />
</p>

> **Ghi nhận kế thừa:** **Kira Harness** được xây dựng và kế thừa từ dự án mã nguồn mở [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (giấy phép [MIT](LICENSE)), tùy biến lại để tích hợp sâu với hệ sinh thái [Kira AI](https://kiraai.vn), hỗ trợ tiếng Việt mặc định và bổ sung bộ công cụ sáng tạo đa phương tiện cho người dùng Việt Nam.

---

## Tải xuống nhanh (khuyên dùng cho người mới)

### Cách 1: Tải Desktop App đóng gói sẵn (không cần cài Node.js)

Tải trực tiếp bộ cài mới nhất tại **[GitHub Releases](https://github.com/HuyKira/kira-harness/releases/latest)**:

| Hệ điều hành | Tệp cài đặt | Ghi chú mở lần đầu (bản cộng đồng chưa ký số) |
| --- | --- | --- |
| **macOS (Apple Silicon M1/M2/M3/M4)** | `kira-harness-*-mac-arm64-*.dmg` | Kéo vào **Applications**, mở Terminal chạy `xattr -cr "/Applications/Kira Harness.app"` (hoặc chuột phải → **Mở**) |
| **macOS (Intel)** | `kira-harness-*-mac-x64-*.dmg` | Tương tự như trên |
| **Windows 64-bit** | `kira-harness-*-win-x64-*.exe` | Ở màn hình SmartScreen bấm **More info** → **Run anyway** |

### Cách 2: Cài nhanh 1 dòng lệnh (cho lập trình viên)

**macOS / Linux:**
```bash
curl -fsSL https://raw.githubusercontent.com/HuyKira/kira-harness/main/scripts/install.sh | bash
```

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/HuyKira/kira-harness/main/scripts/install.ps1 | iex
```

Sau khi cài xong, chỉ cần gõ `kira` (hoặc `kira web`) ở bất kỳ đâu để mở giao diện tại `http://127.0.0.1:3080`.

*(Hỗ trợ thêm gói launcher `npx kira-harness` đặt tại [`tools/kira-harness-npx/`](tools/kira-harness-npx/).)*

---

## Ảnh chụp màn hình

| Giao diện chat tiếng Việt & nguồn trừ quota | Studio sáng tạo & Thư viện media |
| :---: | :---: |
| ![Giao diện chat tiếng Việt](docs/assets/hero-chat-vi.png) | ![Studio sáng tạo](docs/assets/media-gallery.png) |

| Quản lý gói tokens & chế độ khóa ví | Chuyển model dự phòng thông minh |
| :---: | :---: |
| ![Quản lý gói tokens](docs/assets/packages-and-account.png) | ![Chuyển model dự phòng](docs/assets/smart-fallback.png) |

---

## Tính năng nổi bật

- **Tích hợp sâu hệ sinh thái [Kira AI](https://kiraai.vn):** Tự động nạp hơn 100 mô hình chat từ [`https://kiraai.vn/api/v1/models`](https://kiraai.vn/api/v1/models), phân biệt rõ các model miễn phí `(Free)`.
- **Đăng nhập 1 chạm với `kiraai.vn`:** Hỗ trợ liên kết tài khoản qua trình duyệt, chọn hoặc tạo mới API Key ngay trong popup, hoặc đăng nhập bằng email/mật khẩu / `KIRA_API_KEY`.
- **Minh bạch nguồn trừ quota trực tiếp trong khung chat:** Thanh badge ngay dưới khung nhập hiển thị chính xác model hiện tại đang trừ vào **Gói tokens/requests**, **Hạn mức miễn phí**, **Tokens Kira** hay **Ví VNĐ / Khóa ví** — tự cập nhật sau mỗi lượt chat và bấm vào mở thẳng trang quản lý.
- **Quản lý gói tokens, chế độ khóa ví & nhận quà độc quyền:** Xem thanh tiến độ thời gian & hạn mức từng gói, bật/tắt chế độ **Khóa ví (Chỉ dùng gói)** để tránh phát sinh chi phí ngoài ý muốn, và nhận các gói quà **KIRA AI** dành riêng cho người dùng Kira Harness.
- **Chuyển model dự phòng thông minh:** Cấu hình 1–2 model dự phòng trong **Cài đặt → Mô hình**; khi model đang dùng quá tải (429/503) hoặc hết gói, hiện nút chuyển nhanh 1-click hoặc tự động đổi sang model dự phòng và gửi lại.
- **Bộ 4 studio sáng tạo & Thư viện media tập trung:**
  - **Tạo ảnh** (`@deepseek-ai/dsh-kira-image`, bật mặc định): tạo ảnh mới & chỉnh sửa ảnh tham chiếu (`image-to-image`).
  - **Thư viện media** (`@deepseek-ai/dsh-kira-gallery`, bật mặc định): duyệt, xem Lightbox, phát audio/video, tải về và xóa an toàn toàn bộ media trong workspace.
  - **Tạo giọng đọc TTS** (`@deepseek-ai/dsh-kira-tts`, bật trong mục Plugin): 30 giọng đọc Kira AI.
  - **Tạo video AI** (`@deepseek-ai/dsh-kira-video`, bật trong mục Plugin) & **Tạo video người que kèm Timeline Editor** (`@deepseek-ai/dsh-kira-stickman`, bật trong mục Plugin): quy trình 5 bước tự động + biên tập clip, tốc độ, chuyển cảnh FFmpeg và phụ đề ASS.
- **Giao diện tiếng Việt mặc định:** Dịch đầy đủ sang tiếng Việt và đặt làm mặc định (có thể chuyển sang English, 中文, 日本語… trong **Cài đặt → Chung → Ngôn ngữ**).
- **Kiến trúc plugin mạnh mẽ (Cordis):** Đa phiên làm việc, xóa vĩnh viễn phiên, terminal, trình xem mã nguồn/HTML trực tiếp, MCP, kỹ năng (skills), tác vụ tự động và subagent.

---

## Cài đặt thủ công từ mã nguồn (Development)

**Yêu cầu:** Node.js `^24.22.3` (hoặc `>= 26.0.0`), `pnpm 11.x`, tài khoản tại [kiraai.vn](https://kiraai.vn).

```sh
git clone https://github.com/HuyKira/kira-harness.git
cd kira-harness
pnpm install
pnpm run build:artifacts
pnpm kira web
```

- Chế độ phát triển (tự rebuild client khi sửa code): `pnpm run dev:web`
- Chạy một tác vụ dòng lệnh (headless): `pnpm kira --profile headless "Mô tả công việc"`
- Phát hành bộ cài Desktop tự động trên GitHub Releases: chỉ cần đẩy tag `git tag v1.0.0 && git push origin v1.0.0` (hoặc chạy tay workflow **Kira Harness Desktop Release** trong tab GitHub Actions).

---

## Ghi nhận và bản quyền

- Dự án kế thừa kiến trúc lõi và hệ sinh thái plugin từ **[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)** của đội ngũ DeepSeek.
- Phát hành theo giấy phép **[MIT](LICENSE)** — giữ nguyên bản quyền gốc và mở cho cộng đồng tự do sử dụng, đóng góp và phát triển tiếp.
