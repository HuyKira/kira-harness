#!/usr/bin/env bash
set -euo pipefail

REPO_URL="${KIRA_HARNESS_REPO:-https://github.com/HuyKira/kira-harness.git}"
INSTALL_DIR="${KIRA_HARNESS_HOME:-$HOME/.kira-harness}"
BIN_DIR="$HOME/.local/bin"

printf '\n\033[1;35m=== Cài đặt Kira Harness (https://kiraai.vn) ===\033[0m\n\n'

# 1. Check git
if ! command -v git >/dev/null 2>&1; then
  echo "Lỗi: Chưa cài đặt git. Hãy cài git trước rồi chạy lại lệnh này."
  exit 1
fi

# 2. Check Node.js >= 24
if ! command -v node >/dev/null 2>&1; then
  echo "Lỗi: Chưa cài đặt Node.js. Kira Harness yêu cầu Node.js >= 24."
  echo "  • macOS: brew install node@24"
  echo "  • Linux / nvm: nvm install 24 && nvm use 24"
  exit 1
fi

NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_MAJOR" -lt 24 ]; then
  echo "Lỗi: Node.js hiện tại là v$(node -v). Kira Harness yêu cầu Node.js >= 24."
  echo "  • Nâng cấp bằng nvm: nvm install 24 && nvm use 24"
  exit 1
fi

# 3. Ensure pnpm
if ! command -v pnpm >/dev/null 2>&1; then
  echo "Đang kích hoạt pnpm..."
  if command -v corepack >/dev/null 2>&1; then
    corepack enable || true
    corepack prepare pnpm@11.28.5 --activate || npm install -g pnpm@11.28.5
  else
    npm install -g pnpm@11.28.5
  fi
fi

# 4. Clone or update repository
if [ -d "$INSTALL_DIR/.git" ]; then
  echo "Đang cập nhật Kira Harness tại $INSTALL_DIR..."
  git -C "$INSTALL_DIR" pull --ff-only
else
  echo "Đang tải mã nguồn Kira Harness vào $INSTALL_DIR..."
  git clone --depth 1 "$REPO_URL" "$INSTALL_DIR"
fi

# 5. Install dependencies and build
echo "Đang cài đặt thư viện..."
cd "$INSTALL_DIR"
pnpm install

echo "Đang biên dịch Kira Harness..."
pnpm run build:artifacts

# 6. Install global `kira` launcher
mkdir -p "$BIN_DIR"
cat > "$BIN_DIR/kira" <<EOF
#!/usr/bin/env bash
set -euo pipefail
cd "$INSTALL_DIR"
if [ \$# -eq 0 ]; then
  exec pnpm kira web
else
  exec pnpm kira "\$@"
fi
EOF
chmod +x "$BIN_DIR/kira"

# Ensure ~/.local/bin is in PATH
case ":$PATH:" in
  *":$BIN_DIR:"*) ;;
  *)
    for rc in "$HOME/.zshrc" "$HOME/.bashrc"; do
      if [ -f "$rc" ] && ! grep -q "$BIN_DIR" "$rc"; then
        printf '\nexport PATH="%s:$PATH"\n' "$BIN_DIR" >> "$rc"
      fi
    done
    ;;
esac

printf '\n\033[1;32m✔ Cài đặt Kira Harness thành công!\033[0m\n'
echo "  • Chạy giao diện Web:  kira web   (hoặc chỉ cần gõ: kira)"
echo "  • Mở lại terminal nếu lệnh 'kira' chưa nhận PATH."
echo "  • Tài liệu & API Key:  https://kiraai.vn"
echo ""
