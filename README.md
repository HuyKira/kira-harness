# Kira Harness

<p align="center">
  <img src="https://kiraai.vn/images/logo.png" alt="Kira AI Logo" width="120" height="120" />
</p>

<p align="center">
  <strong>Nền tảng AI agent mã nguồn mở tích hợp sẵn <a href="https://kiraai.vn">Kira AI</a> dành cho cộng đồng Việt Nam</strong>
</p>

> **Ghi nhận kế thừa:** **Kira Harness** được xây dựng và kế thừa từ dự án mã nguồn mở [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (giấy phép [MIT](LICENSE)), tuỳ biến lại để tích hợp sâu với hệ sinh thái [Kira AI](https://kiraai.vn), hỗ trợ tiếng Việt mặc định và bổ sung sẵn các công cụ dành cho người dùng Việt Nam.

## Tính năng nổi bật

- **Tích hợp sẵn [Kira AI](https://kiraai.vn):** Kết nối trực tiếp tới `https://kiraai.vn/api/v1`, tự động đồng bộ toàn bộ hơn 100 mô hình chat từ [`https://kiraai.vn/api/v1/models`](https://kiraai.vn/api/v1/models) (bao gồm các mô hình miễn phí có nhãn `(Free)`).
- **Đăng nhập nhanh với kiraai.vn:** Hỗ trợ đăng nhập 1 chạm qua trình duyệt (`Đăng nhập với kiraai.vn`), đăng nhập bằng email/mật khẩu hoặc nhập trực tiếp `KIRA_API_KEY`; hỗ trợ chọn hoặc tạo mới API Key ngay trong popup.
- **Theo dõi số dư và hạn mức trực quan:** Hiển thị hồ sơ tài khoản, số dư VND, thanh phần trăm còn lại của **Tokens Kira** và **Tokens free trong ngày** kèm danh sách mô hình áp dụng.
- **Tạo ảnh mặc định với Kira AI (`@deepseek-ai/dsh-kira-image`):** Cài sẵn plugin **Tạo ảnh** (có thể bật/tắt ngay trên trang Plugin), tự động nạp toàn bộ mô hình tạo ảnh đang hoạt động từ `kiraai.vn` (Kira Image, Nano Banana, GPT Image, Qwen Image, Agnes Image…), hỗ trợ cả tạo ảnh mới và chỉnh sửa theo ảnh tham chiếu (`image-to-image`), lệnh `/kira-image` và tool cho agent.
- **Giao diện tiếng Việt mặc định:** Toàn bộ giao diện Web và Desktop được dịch đầy đủ sang tiếng Việt và đặt làm ngôn ngữ mặc định (có thể chuyển sang English, 中文, 日本語… trong **Cài đặt → Chung → Ngôn ngữ**).
- **Kiến trúc plugin linh hoạt (Cordis):** Kế thừa đầy đủ sức mạnh của DeepSeek Harness — đa phiên làm việc, không gian làm việc cục bộ (`Documents/kira-harness/default-workspace`), terminal, trình xem tệp, MCP, kỹ năng (skills), tác vụ tự động và subagent.

## Yêu cầu hệ thống

- **Node.js:** `^24.22.3` hoặc `>= 26.0.0`
- **pnpm:** `11.x` (khuyến nghị `corepack enable`)
- Tài khoản hoặc API Key tại [https://kiraai.vn](https://kiraai.vn)

## Cài đặt và chạy nhanh

### 1. Clone dự án và cài đặt thư viện

```sh
git clone https://github.com/HuyKira/kira-harness.git
cd kira-harness
pnpm install
pnpm run build:artifacts
```

### 2. Khởi chạy giao diện Web

```sh
pnpm kira web
```

Giao diện Web sẽ mở tại `http://127.0.0.1:3080` (dùng thêm `--no-open` nếu không muốn tự mở trình duyệt).

Chế độ phát triển (tự động build lại client khi sửa mã nguồn):

```sh
pnpm run dev:web
```

Chạy nhanh một tác vụ ở chế độ dòng lệnh (headless):

```sh
pnpm kira --profile headless "Mô tả công việc bạn muốn thực hiện"
```

### 3. Kết nối tài khoản Kira AI

Sau khi mở giao diện Web:

1. Bấm **Tài khoản và Cài đặt** ở góc dưới bên trái → chọn **Đăng nhập**.
2. Chọn **Đăng nhập với kiraai.vn** để liên kết tự động và chọn/tạo API Key, hoặc đăng nhập bằng email/mật khẩu, hoặc bấm **Thêm API Key** để dán trực tiếp khóa `kira_...`.
3. Ngoài ra, bạn cũng có thể cấu hình qua biến môi trường:

```sh
export KIRA_API_KEY="kira_your_api_key"
```

## Ghi nhận và bản quyền

- Dự án này kế thừa kiến trúc lõi và hệ sinh thái plugin từ **[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)** của đội ngũ DeepSeek.
- Phát hành theo giấy phép **[MIT](LICENSE)** — giữ nguyên bản quyền gốc của DeepSeek và mở cho cộng đồng tự do sử dụng, đóng góp và phát triển tiếp.
