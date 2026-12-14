# Kami Engine V22 NNUE – hướng dẫn nhanh

## Gói này có gì
- Engine C++ có NNUE (mạng 1260→2×256→32→1), chạy được bằng hàm đánh giá tay cũ nếu **không** có `nnue.bin`.
- Tốc độ: accumulator cập nhật lười, NEON (arm64 + armv7), UDOT (dotprod) tự nhận biết CPU; mỗi nhánh tự so với bản scalar lúc nạp mạng, lệch thì tự lùi.
- Công cụ trong `nnue/`: sinh dữ liệu (`gen.cpp`), huấn luyện (`train.py`), đấu thử (`arena.py`, có chỉnh thời gian từng bên), kiểm tra (`check_net.py`), nhúng mạng (`bin2h.py`).
- Workflow GitHub: `build-so` (tạo .so, tự nhúng `nnue.bin` nếu có ở gốc repo), `nnue` (1 vòng: sinh dữ liệu → huấn luyện → đấu thử), `nnue-ab` (so sánh 2 cấu hình bất kỳ).

## Cách đưa vào repo
1. Giải nén, chép đè lên repo (giữ đường dẫn). **Giữ nguyên `nnue.bin` đang có trong repo** (gói này không chứa mạng).
2. Actions → `build-so` chạy xong → tải artifact `kamiengine-so` → thay `libkamiengine.so` (arm64-v8a, armeabi-v7a) trong Native Library Manager của Sketchware.

## Phía Sketchware cần sửa gì
| Thành phần | Có cần sửa? |
|---|---|
| `MAINACTIVITY`, `TACH_BOOK`, `ct_menu` (More Block / file Java) | **Không.** Chỉ gọi các hàm `KamiEngine` đã có từ trước (init, search, legalMoves, ponder*, setThreads, setHashMB, setFlags, evalRed, clearHash, ...), đều còn nguyên. |
| `KamiEngine.java` (cả bản trong repo `java/kami/engine/` lẫn bản trong thư mục Java của Sketchware) | **Tuỳ chọn.** Bản cũ chạy tốt với `.so` mới. Chỉ thay (cả hai chỗ phải giống nhau) nếu muốn gọi hàm mới `loadNnue / setNnue / nnueLoaded / nnueActive / nnueSimdLevel`. |
| `libkamiengine.so` | **Có** – đây là phần chứa NNUE. |

Chú ý: nếu thay `KamiEngine.java` mới thì nên thay luôn `jni_bridge.cpp` (đã có trong gói và được build vào `.so`); nếu `.so` cũ mà Java mới thì chỉ lỗi khi gọi hàm mới.

## Kiểm tra nhanh sau khi cài
- "Đo tốc độ" trong app: so với mốc hàm tay cũ 799 kn/s (1 luồng), NNUE bản này khoảng 570 kn/s trên máy thử.
- Trong code Sketchware (tuỳ chọn): `kami.engine.KamiEngine.nnueActive()` phải là `true`; `nnueSimdLevel()` = 0 scalar, 1 NEON, 2 NEON+UDOT.
- Tắt mạng để so sánh: `kami.engine.KamiEngine.setNnue(false)` (chỉ gọi khi không đang tìm nước).

## Vòng huấn luyện tiếp theo
**Xem `HUONG_DAN_CHAY_VONG.md`** (cài đặt chuẩn, cách đọc kết quả, sự cố thường gặp, nhập kho ván cờ). Tóm tắt:
Actions → `NNUE - sinh du lieu, huan luyen, so sanh` với `use_net=true`. Tải `nnue-result`, nếu bước đấu thử cho Elo dương rõ thì upload `nnue.bin` mới vào gốc repo (`build-so` tự chạy).
