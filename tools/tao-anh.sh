#!/bin/sh
# Tạo ảnh qua Codex CLI (GPT-6 Luna Light). Dùng: tools/tao-anh.sh <file-ra.png> "<mô tả>" [ảnh-tham-chiếu...]
# Codex chỉ việc vẽ; script tự lấy ảnh trong ~/.codex/generated_images (Codex chép file hay lỗi trên Windows).
set -e
CODEX=${CODEX:-$(command -v codex)}
[ $# -ge 2 ] || { echo "Dùng: $0 <file-ra.png> \"<mô tả>\" [ảnh-tham-chiếu...]" >&2; exit 2; }
mkdir -p "$(dirname "$1")"; out=$(cd "$(dirname "$1")" && pwd)/$(basename "$1"); prompt=$2; shift 2
n=$#
while [ "$n" -gt 0 ]; do
  ref=$(cd "$(dirname "$1")" && pwd)/$(basename "$1"); shift
  set -- "$@" -i "$ref"; n=$((n-1))
done
log="$out.log"
printf '%s\n' "Dùng công cụ tạo ảnh có sẵn để tạo đúng MỘT ảnh rồi dừng ngay. Không chép file, không chạy lệnh, không vẽ bằng code. Không chữ, logo, watermark trong ảnh. Mô tả: $prompt" |
  "$CODEX" exec -m gpt-6-luna -c model_reasoning_effort="low" -s read-only --skip-git-repo-check -C "$(dirname "$out")" "$@" - >"$log" 2>&1 || true
sid=$(grep -oE "session id: [0-9a-f-]+" "$log" | head -1 | awk '{print $3}')
img=$(ls -t "$HOME/.codex/generated_images/$sid"/*.png 2>/dev/null | head -1)
[ -n "$sid" ] && [ -n "$img" ] || { echo "LỖI không có ảnh, xem $log" >&2; exit 1; }
cp "$img" "$out"; rm -f "$log"; echo "$out"
