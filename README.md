# kami-engine-v22 – engine Cờ Tướng Kami (C++ thuần) + công cụ chỉnh trọng số

App Kami **v21** chỉ dùng engine C++ (`libkamiengine.so` + `kami/engine/KamiEngine.java`), **không còn engine JS dự phòng**.
Nếu `.so` không nạp được, app báo "chưa nạp engine C++" và chỉ đi nước ăn quân đơn giản, nên luôn kiểm tra `.so` có trong app.

## Thư mục
| Đường dẫn | Việc |
|---|---|
| `engine.cpp`, `engine.h`, `tables.inc` | **Engine** (tìm kiếm, đánh giá). Nâng cấp engine sửa ở đây |
| `jni_bridge.cpp` | Cầu JNI cho lớp `kami.engine.KamiEngine` (đừng đổi tên hàm `Java_kami_engine_KamiEngine_*`) |
| `java/kami/engine/KamiEngine.java` | Lớp Java dùng trong Sketchware (đúng tên file `KamiEngine.java`, package `kami.engine`) |
| `tuned_params.h` | (tuỳ chọn) trọng số đã tune. **Có file này cạnh `engine.cpp` là engine tự dùng**; xoá = về trọng số gốc |
| `tune/` | Công cụ tune (`tune.py`, `apply_params.py`, `tgame.cpp`) – dùng chung `engine.cpp` ở thư mục cha |
| `.github/workflows/` | `build-so.yml` (build `.so`), `tune.yml` (chỉnh trọng số), `validate.yml` (kiểm chứng) |
| `tools/` | Dữ liệu so khớp với engine JS cũ (chỉ chạy được khi chưa có `tuned_params.h`) |

## Dùng trên GitHub (upload toàn bộ nội dung gói vào gốc repo)
1. **Build `.so`:** Actions → `build-so` → Run workflow → tải artifact `kamiengine-so` (`arm64-v8a/`, `armeabi-v7a/`).
   Có `tuned_params.h` ở gốc repo thì `.so` mang trọng số đã tune; log bước đầu in nội dung file để xác nhận.
2. **Tune:** Actions → `Chinh trong so Kami` → Run workflow (mặc định 4 giờ, 200 ms/nước, kiểm chứng 400 ván).
   - Chạy lần đầu: để trống `start` hoặc không có file `params_start.json`, đặt `a0=0.03`, `c0=0.10`.
   - Chạy tiếp: tải `params_best.json` của lần trước, đổi tên `params_start.json`, upload vào thư mục `tune/`; `a0=0.01–0.015`, `c0=0.04–0.06`.
   - Kết quả: artifact `ket-qua-chinh` gồm `params_best.json`, `tuned_params.h`, `validate_result.txt` (dòng Elo và sai số).
3. **Đưa vào app:** upload `tuned_params.h` vào **gốc repo** (cạnh `engine.cpp`) → `build-so` tự chạy lại → thay 2 file `.so` trong Native Library Manager.
4. **Kiểm chứng riêng:** `validate.yml` đấu trọng số gốc với một file trọng số (đổi `params`, `games`, `ms`).
   Chỉ tin kết quả dương rõ (lớn hơn sai số ~2 lần). Elo tự đấu thường lớn hơn mức tăng thật.

Nếu thư mục dự án nằm trong thư mục con của repo, workflow phải nằm ở `.github/workflows/` của **gốc repo** và đổi `working-directory` (`.` trong `build-so.yml`, `tune` trong `tune.yml`/`validate.yml`) thành `thu-muc-con` / `thu-muc-con/tune`.

## Tune trên máy tính / Termux
```
cd tune
python3 tune.py run --hours 1 --ms 100 --a0 0.03 --c0 0.10    # chỉnh, lưu params_best.json sau mỗi vòng
python3 tune.py validate --games 100 --ms 200 --params params_best.json
python3 apply_params.py params_best.json                       # ghi tuned_params.h (tune/ và thư mục engine)
```
Cần `g++` và Python 3. 21 hệ số (tên trong `tune.py`, biến `NAMES`), mỗi hệ số nhân với giá trị gốc (1.0), giới hạn 0.5–1.8.

## Build `.so` tại máy (tuỳ chọn)
`ANDROID_NDK_HOME=/duong/dan/ndk ./build_ndk.sh` (nếu có) hoặc dùng lệnh `cmake` như trong `build-so.yml`. Đừng đổi `-ffp-contract=off` trong `CMakeLists.txt`.

## Gắn vào Sketchware Pro
1. Native Library Manager: thêm `libkamiengine.so` (`arm64-v8a`, nên thêm cả `armeabi-v7a`).
2. Thêm `KamiEngine.java` (package `kami.engine`). File Java của app (MAIN / TACH_BOOK v21) đã gọi sẵn `KamiEngine`, không cần sửa thêm.
3. Mẹo kiểm tra: nhấn giữ vùng nhật ký nước đi để mở bảng đo tốc độ; dòng "Engine C++ (.so): DANG DUNG" xác nhận `.so` đã nạp.

## Ghi chú
- `KamiEngine.VERSION = "v21"`; API Java không đổi so với 9.17 (đã có `evalRed`).
- Kiểm thử host: `kami_test` (perft), `kami_mt` (đa luồng), `kami_bench`. CI chạy perft luôn; phần so khớp với JS chỉ chạy khi chưa có `tuned_params.h`.
- Engine tune nhận hệ số tại thời điểm chạy (`KAMI_TUNE`); khi build `.so` có `tuned_params.h`, hệ số được "nướng" vào lúc khởi động.

---
## v22: NNUE (đánh giá bằng mạng nơ-ron, tuỳ chọn) – làm hoàn toàn trên điện thoại
Mặc định **tắt** → engine chạy y như v21 (có B: kéo dài thời gian khi điểm tụt, và A: PST xe). NNUE chỉ bật khi app gọi `KamiEngine.enableNnue(đường_dẫn_kami.nnue)`.

Thêm mới: `datagen.cpp` (tự đấu sinh dữ liệu), `train.py` (huấn luyện, numpy), `test_nn.cpp` (kiểm NN khớp numpy), workflow `nnue.yml`, `match.yml` có thêm ô `nnue`, 3 hàm JNI + 3 hàm Java (`enableNnue`, `disableNnue`, `nnueActive`). `match/base` = engine v22 không NN, `match/cand` = engine có NN.

### Chạy 1 lần (mọi thứ trên GitHub)
1. Upload toàn bộ nội dung thư mục này lên repo (xem HUONG-DAN-V22.md để thao tác bằng điện thoại, nhớ tạo tay `.github/workflows/nnue.yml` nếu upload không nhận thư mục ẩn).
2. Actions → **NNUE sinh du lieu - huan luyen - thu dau** → Run workflow (mặc định 300 phút sinh dữ liệu, H=128, 30 epoch, 200 ván thử).
3. Chờ ~12 giờ. Tải artifact **kami-nnue**: `kami.nnue`, `train.log`, `ket-qua-dau.txt`.
4. Đọc `ket-qua-dau.txt`: dòng `Elo(cand - base) = +X (sai so ~ ±Y)`. Chỉ dùng nếu X dương và > 2×Y (khuyên: chạy lại `match.yml` 400 ván, ô `nnue` = tên file đã upload vào `tune/`).
5. Dùng trong app: copy `kami.nnue` vào thư mục files của app, sau khi `KamiEngine.init` gọi `KamiEngine.enableNnue(path)`; build `.so` mới bằng `build-so` (đã có 21 hàm JNI, kiểm ≥18 vẫn qua) và dùng JS index-v22 (watchdog mới).
