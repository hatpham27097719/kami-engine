# NNUE cho Kami (v22-nnue)

Thay **hàm đánh giá** (`evalRed`: vật chất, PST, mobility, an toàn tướng, 21 hệ số tune) bằng một mạng nhỏ.
Search, bảng băm, luật lặp nước, JNI, `KamiEngine.java`, BOOK1/Book Học **giữ nguyên**. Không có mạng thì engine tự dùng hàm đánh giá cũ (kết quả giống hệt v21, đã kiểm).

## Mạng
- Đầu vào: 1260 đặc trưng = (cùng/khác phe) × 7 loại quân × 90 ô, tính từ góc nhìn của **từng phe** (bàn cờ xoay 180° cho Đen).
- `1260 → 256` (accumulator int16, cập nhật tăng dần trong `mk/um`) cho mỗi phe → ghép [bên đang đi, bên kia] = 512 → CReLU → `32` → CReLU → `1`.
- Đầu ra × `outScale` (K, tự dò khi huấn luyện, ~400) = centipawn (cùng thang với engine cũ: tốt ≈ 100, xe ≈ 650). Kẹp ±4000. Phạt đang bị chiếu ±80 giữ như cũ.
- Lượng tử hoá: `ftw/ftb` ×255 (int16), `w1` ×64 (int8), `w2` ×64 (int16). Tệp `nnue.bin` ≈ 662 KB.
- Định dạng tệp (little-endian): `"KNN1"`, version=1, nIn=1260, nH=256, nL1=32, outScale (int32), 8 byte dự phòng (header 32 byte); rồi `ftb[256] i16`, `ftw[1260][256] i16`, `b1[32] i32`, `w1t[512][32] i8`, `w2[32] i16`, `b2 i32`.
- Đổi cỡ lớp ẩn: biên dịch với `-DKAMI_NN_H=512` **và** đổi `NN_H` trong `nnue/nnue_ref.py`; mạng khác cỡ bị engine từ chối nạp (không crash).

## Một vòng (workflow `NNUE - sinh du lieu, huan luyen, so sanh`)
1. **Sinh dữ liệu** (`kami_gen`): engine tự đấu, mở ván bằng 6–8 nước ngẫu nhiên, độ sâu cố định. Chỉ ghi vị trí yên tĩnh (không bị chiếu, nước tốt nhất không ăn quân, |điểm| ≤ 1500). Nhãn = điểm search + kết quả ván. 48 byte/vị trí.
   Đo trên 1 nhân x86: ~50 vị trí/giây ở độ sâu 8, ~210 ở độ sâu 6. Runner GitHub 4 nhân, 6 máy × 120 phút ≈ vài triệu vị trí (xem log để biết số thật).
2. **Huấn luyện** (`train.py`, PyTorch CPU): loss = MSE giữa `sigmoid(đầu ra)` và `λ·sigmoid(điểm/K) + (1-λ)·kết quả` (λ = 0.75). Tự dò K, chia 2% làm tập kiểm tra, lưu bản val tốt nhất, in sai lệch sau lượng tử hoá.
3. **Kiểm tra** `check_net.py`: C++ phải ra đúng từng điểm như tham chiếu numpy, và accumulator tăng dần phải khớp tính lại.
4. **Đấu thử** (`arena.py`): mạng mới (B) với mốc (A) cùng mã nguồn engine. Chỉ giữ mạng mới khi Elo dương và lớn hơn ~2 lần sai số.

### Trình tự dùng
| Vòng | `use_net` | Việc |
|---|---|---|
| 1 | `false` | Dữ liệu do hàm đánh giá tay sinh ra. Mạng học lại hàm tay + search, nên mức mạnh gần v21. |
| 2, 3, … | `true` | Upload `nnue.bin` vào gốc repo → engine dùng mạng sinh dữ liệu tốt hơn → huấn luyện tiếp (`prev_run` để gộp dữ liệu cũ, `resume=true` để tiếp tục từ `nnue/ckpt.pt` nếu bạn đã chép `ckpt.pt` vào thư mục `nnue/`). |

Khi một mạng thắng rõ: upload `nnue.bin` vào **gốc repo** → `build-so` tự chạy, nhúng mạng vào `.so` (mục "Nhung mang NNUE" trong log) → thay 2 file `.so` trong Native Library Manager.

## Dùng trong app
- Nhúng sẵn trong `.so` (cách chính, không phải sửa app): xong là engine tự dùng mạng. `KamiEngine.nnueActive()` cho biết đang dùng mạng.
- Tuỳ chọn: `KamiEngine.loadNnue("/đường/dẫn/nnue.bin")` (chép từ assets ra `getFilesDir()`), `KamiEngine.setNnue(false)` để về hàm tay (so sánh tốc độ/sức mạnh trên máy thật). Chỉ gọi khi **không** đang tìm nước.

## Chạy trên máy / Termux
```
g++ -O3 -ffp-contract=off -std=c++17 -pthread nnue/gen.cpp engine.cpp -o kami_gen
./kami_gen --out data.bin --minutes 30 --depth 8 --hce            # vòng 1
./kami_gen --out data.bin --minutes 30 --depth 8 --nnue nnue.bin  # vòng sau
pip install numpy torch
python3 nnue/train.py --data "data*.bin" --out out --minutes 60
python3 nnue/arena.py --a - --b out/nnue.bin --games 100 --ms 100   # "-" = hàm tay
```

## Lưu ý trung thực
- `train.py` (phần PyTorch) **chưa chạy thử trong môi trường soạn gói** (không có torch ở đó). Các phần còn lại đã chạy: C++ ↔ numpy khớp từng điểm, accumulator tăng dần, đọc/ghi dữ liệu, lượng tử hoá, search/arena với mạng. Nếu lần đầu chạy `train` lỗi, gửi log để sửa.
- Mạng chưa được huấn luyện thì **không có Elo nào để báo**. Con số chỉ có sau bước `match`.
- Tốc độ: bản v22-nnue đầu tiên chỉ đạt ~35% tốc độ node của hàm tay trên điện thoại. Đã thử và **bỏ**: lazy eval cho mạng (đo A/B 300 ván: lz=250 thua 71 Elo, lz=400 thua 40 Elo) nên mặc định `lz=0` (tắt; vẫn chỉnh được bằng `nnueSetLazy` / `nnue.bin,lz=N` trong arena). Đã giữ: accumulator chỉ cập nhật khi cần chấm điểm. Đo trên x86 cho thấy ~90% thời gian chấm điểm nằm ở lớp 512→32, nên v22-nnue viết lại lớp này bằng NEON (tích vô hướng u8×u8 với trọng số +128, kết quả **giống hệt từng bit** nhánh scalar). Trên arm64 có thêm nhánh **UDOT (dotprod)**: tự nhận biết CPU lúc chạy (`getauxval`), 16 phép nhân-cộng mỗi lệnh. Khi nạp mạng, engine tự so từng nhánh với scalar trên dữ liệu ngẫu nhiên; lệch thì lùi một bậc (UDOT → NEON → scalar). `KamiEngine.nnueSimdLevel()` trả 0 = scalar, 1 = NEON, 2 = NEON + UDOT. Nhánh NEON chỉ kiểm thử được bằng bộ giả lập `nnue/nnue_neon_shim.h` trên x86 (bit-exact với numpy), chưa chạy trên thiết bị ARM thật trước khi đo ở app.
- Các hằng số trong search (futility, null-move, aspiration, QDELTA) vẫn là giá trị cũ; có thể cần chỉnh lại sau khi có mạng thật.
