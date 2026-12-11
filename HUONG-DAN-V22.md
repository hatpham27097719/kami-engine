# Hướng dẫn gộp v22 + NNUE (chỉ dùng điện thoại)

## A. Cập nhật repo GitHub của mày
1. Giải nén `kami-engine-v22.zip` trên điện thoại.
2. Mở repo → **Add file → Upload files** → chọn tất cả file/thư mục TRỪ `.github` → Commit (đè file cũ).
   File thay đổi so với v21: `engine.cpp`, `engine.h`, `jni_bridge.cpp`, `java/kami/engine/KamiEngine.java`, `tune/tgame.cpp`, `tune/tune.py`, `match/*`, `README.md`. File mới: `datagen.cpp`, `train.py`, `test_nn.cpp`, `HUONG-DAN-V22.md`.
   `tables.inc`, `tuned_params.h`, `tune/params_start.json` giữ nguyên của mày.
3. Workflow: **Add file → Create new file**, tên ô gõ `.github/workflows/nnue.yml`, dán nội dung file `nnue.yml` trong gói, Commit.
   `match.yml` đã sửa (thêm ô `nnue`): mở file cũ trong repo → ✏️ sửa → xoá hết → dán nội dung `match.yml` mới → Commit.
4. Actions → **build-so** → Run (kiểm tra perft, build .so). Phải xanh. Có thể thay `.so` trong app ngay: bản này chưa bật NNUE nên chạy như v21 + A + B.

## B. Chạy NNUE (làm sau, tốn ~12 giờ máy chủ, không tốn pin điện thoại)
Actions → **NNUE sinh du lieu - huan luyen - thu dau** → Run workflow → để mặc định → Run.
Xong: tải artifact `kami-nnue`, xem `ket-qua-dau.txt`.
- Nếu Elo dương rõ: báo tao, tao đưa bước nhét vào app.
- Nếu âm/gần 0: đừng dùng; chạy lại với nhiều dữ liệu hơn hoặc gửi tao `train.log`.

## C. Lưu ý
- Repo Public thì Actions miễn phí. Repo Private bị giới hạn 2000 phút/tháng (workflow này dùng ~3000 phút) nên dùng Public.
- Job `gen` chạy tối đa 300 phút; quá 6 giờ GitHub tự huỷ. Nếu một job bị huỷ, các job còn lại vẫn huấn luyện.
- Chưa thử ở quy mô thật trên GitHub (sandbox chỉ thử bản nhỏ): nếu job đỏ gửi tao log.
