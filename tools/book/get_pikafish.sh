#!/usr/bin/env bash
# Tải Pikafish (bản release Linux) hoặc tự build. In ra 2 dòng cuối: PIKAFISH=<đường dẫn> và NNUE=<đường dẫn hoặc rỗng>
set -u
D="${1:-$PWD/pikafish-bin}"; mkdir -p "$D"; cd "$D"
echo "== Liệt kê asset của bản release mới nhất"
gh api repos/official-pikafish/Pikafish/releases/latest --jq '.tag_name, (.assets[]|.name)' || true
URLS=$(gh api repos/official-pikafish/Pikafish/releases/latest --jq '.assets[].browser_download_url' 2>/dev/null || true)
for u in $URLS; do
  n=$(basename "$u"); echo "tải $n"; curl -sL -o "$n" "$u" || true
  case "$n" in
    *.zip) unzip -oq "$n" || true;;
    *.7z) 7z x -y "$n" >/dev/null || true;;
    *.tar.gz|*.tgz|*.tar.xz) tar xf "$n" || true;;
  esac
done
# tìm file chạy được trên Linux
BIN=""
for f in $(find . -type f \( -iname 'pikafish*' -o -iname 'Pikafish*' \) ! -iname '*.nnue' ! -iname '*.zip' ! -iname '*.7z' ! -iname '*.tar*' ! -iname '*.exe' ! -iname '*.md' ! -iname '*.txt' | sort); do
  chmod +x "$f" 2>/dev/null
  if echo uci | timeout 20 "$f" 2>/dev/null | grep -q uciok; then BIN="$(readlink -f "$f")"; echo "dùng $f"; break; fi
done
if [ -z "$BIN" ]; then
  echo "== Không có bản chạy được -> build từ mã nguồn"
  git clone --depth 1 https://github.com/official-pikafish/Pikafish.git src-pf || exit 1
  ( cd src-pf/src && make -j4 build ARCH=x86-64-avx2 ) || ( cd src-pf/src && make -j4 build ARCH=x86-64 ) || exit 1
  BIN="$(readlink -f src-pf/src/pikafish)"
fi
NN="$(find . -iname '*.nnue' | head -1)"; [ -n "$NN" ] && NN="$(readlink -f "$NN")"
echo "kiểm tra:"; printf 'uci\nisready\nposition startpos\ngo depth 10\n' | (cd "$(dirname "$BIN")" && timeout 60 "$BIN") | tail -3
echo "PIKAFISH=$BIN"; echo "NNUE=$NN"
