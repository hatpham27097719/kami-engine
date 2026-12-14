# Chạy các vòng NNUE – hướng dẫn tham chiếu (đọc một lần, dùng mãi)

## 1. Tình trạng đến vòng 3
| Vòng | So với | Kết quả (cùng thời gian/nước, 200 ms) |
|---|---|---|
| 1 | hàm tay cũ | +80 Elo (±23) |
| 2 | mạng vòng 1 | +65 Elo (±22) |
| 3 | mạng vòng 2 | **+96 Elo (±19)**, 169 thắng – 87 thua – 48 hoà / 304 ván |

Log huấn luyện vòng 3: 12,6 triệu vị trí, 60 epoch trong 116 phút (~1,9 phút/epoch), `val` giảm đều 0,0065 → 0,00619 (chưa bão hoà, không có cảnh báo tràn int16). Mức tăng chưa giảm dần, nên cứ chạy tiếp.

## 2. Mỗi vòng làm đúng 6 bước
1. **Sao lưu**: copy `nnue.bin` hiện tại thành `nets/nnue-rN.bin` (N = số vòng đã xong) để quay lại được.
2. Bảo đảm `nnue.bin` ở **gốc repo** là mạng tốt nhất hiện tại (nó là mốc A và là mạng sinh dữ liệu).
3. Actions → `NNUE - sinh du lieu, huan luyen, so sanh` → Run với bảng ở mục 3.
4. Chờ xong (~4h50 với cài đặt chuẩn). Trong **Summary**: log `train` và dòng `Elo(B - A)`.
5. Quyết định theo mục 4. Nếu dùng: tải artifact `nnue-result` → giải nén → upload `nnue.bin` vào gốc repo (ghi đè) → `build-so` tự chạy → tải `kamiengine-so` → thay 2 file `.so` → mở "Đo tốc độ", kiểm tra dòng `Danh gia: NNUE (...)` → đánh thử vài ván.
6. Ghi lại **ID run** (dãy số cuối URL của trang run) để điền `prev_run` ở vòng sau.

## 3. Cài đặt chuẩn (≈ 4h50, tối đa ~5h)
| Ô | Giá trị | Ghi chú |
|---|---|---|
| `shards` | 12 | các máy chạy song song: gấp đôi dữ liệu mà không tăng thời gian chờ |
| `minutes` | 140 | thời gian sinh dữ liệu mỗi máy |
| `depth` | 8 | nhãn tốt hơn nhưng chậm: độ sâu 9 chỉ nên thử khi đã có nhiều vòng |
| `use_net` | `true` | **bắt buộc** từ vòng 2. Kiểm tra log `gen` có dòng `nhan danh gia: NNUE` |
| `prev_run` | ID run vòng trước | gộp dữ liệu vòng trước (còn hạn 30 ngày). Chỉ nhận 1 ID. Để trống nếu bị lỗi tải |
| `train_minutes` | 140 | giới hạn thời gian huấn luyện; lịch học vẫn giảm dần đúng theo thời gian |
| `epochs` | 60 | dừng khi đủ epoch hoặc hết giờ, cái nào đến trước |
| `match_games` / `match_ms` | 300 / 200 | đấu mạng mới (B) với `nnue.bin` hiện tại (A) |
| `games` | để trống | điền `games/*.txt` khi muốn nhập kho ván cờ (mục 7) |

Thời gian ≈ `minutes` + ~5 phút dựng máy + huấn luyện (≤ `train_minutes` + ~10 phút nạp dữ liệu/xuất mạng) + đấu thử ~25–35 phút. Dữ liệu càng nhiều thì mỗi epoch càng lâu (vòng 3: ≈ 0,15 phút/epoch cho mỗi triệu vị trí), nên nếu hết giờ trước 60 epoch thì mạng vẫn học đủ vì lịch học giảm theo thời gian.
Muốn chạy ngắn hơn (~3h): `shards` 12, `minutes` 90, `train_minutes` 90, không `prev_run`.

## 4. Đọc kết quả `match` và quyết định
| Elo(B − A) | Việc cần làm |
|---|---|
| ≥ 2 × sai số (với 300 ván thường ≥ +40) | **Dùng mạng mới** (bước 5) |
| từ 0 đến 2 × sai số | Chưa kết luận: upload mạng mới vào repo dưới tên `nets/cand.bin`, chạy `NNUE - so sanh A/B` với `a` = `nnue.bin`, `b` = `nets/cand.bin`, `games` = 600 |
| âm | Bỏ, giữ mạng cũ; chạy lại vòng với dữ liệu khác (đổi cài đặt hoặc chạy lại) |

Mỗi 2–3 vòng, kiểm tra tổng mức tăng thật: `NNUE - so sanh A/B` với `a` = `-` (hàm tay), `b` = `nnue.bin`, `a_time` = 140 (hàm tay được thêm 40% thời gian, mô phỏng tốc độ điện thoại). Các con số này là tự đấu (mạng với mạng), chưa phải so với engine khác: hãy chơi thêm vài ván thật.

Đọc `train_log.txt`: `val` còn giảm ở epoch cuối → tăng `train_minutes`/dữ liệu; `val` phẳng sớm → không cần tăng. Dòng `luong tu hoa: sai lech trung binh X cp` nên dưới ~15; nếu có `CANH BAO: accumulator vuot int16` thì đừng dùng mạng đó.

## 5. Sự cố thường gặp
| Triệu chứng | Cách xử lý |
|---|---|
| `train` đỏ, `Killed`/exit 137 | thiếu RAM: bỏ `prev_run` hoặc hạ `shards` xuống 8 |
| `train` đỏ ở bước tải `prev_run` | dữ liệu hết hạn 30 ngày hoặc sai ID: để trống `prev_run` |
| `gen` ghi `HCE (ham tay)` dù `use_net=true` | chưa có `nnue.bin` ở gốc repo |
| `match` ra Elo ≈ 0 với A = B | `nnue.bin` ở gốc trùng mạng mới (bạn đã upload trước khi chạy xong) |
| `importdata` đỏ "KHONG tim thay file" | sai đường dẫn ô `games` (phải là đường dẫn trong repo, vd. `games/*.txt`, tên file không có dấu cách) |

## 6. Cải tiến còn lại (chưa làm, làm khi cần)
- **Lượng tử hoá mịn hơn** (không tốn tốc độ): log vòng 3 cho thấy sai lệch float→int trung bình 10,9 cp và loss tăng ~6%; trọng số lớp 512→32 có trung vị chỉ 3 bậc lượng tử nên khá thô. Có thể xuất lại mạng với thang mịn hơn.
- Mạng lớn hơn (`KAMI_NN_H=512`) hoặc nhỏ hơn: chỉ khi cần đổi giữa sức mạnh và tốc độ; phải huấn luyện lại từ đầu.
- Độ sâu sinh dữ liệu 9 khi các vòng bắt đầu bão hoà.

## 7. Thêm kho ván cờ có kết quả thắng/thua
Cách hoạt động: mỗi ván được phát lại; vị trí yên tĩnh được engine (dùng mạng hiện tại) tìm kiếm để lấy **điểm**; **kết quả** lấy từ ván thật. Dữ liệu được nhân ×3 và trộn vào dữ liệu tự đấu ở bước huấn luyện.
1. Chuẩn bị tệp văn bản, **mỗi ván một dòng**: `<kết quả> [@black] <nước> <nước> ...`
   - kết quả: `1-0` (Đỏ thắng), `0-1` (Đen thắng), `1/2-1/2` (hoà).
   - nước: toạ độ ICCS, ví dụ `h2e2 b9c7`: cột a–i trái sang phải theo phía Đỏ, hàng 0 là hàng dưới cùng của Đỏ, hàng 9 là hàng của Đen. Đỏ đi trước; ghi `@black` ngay sau kết quả nếu Đen đi trước.
   - Kho ở định dạng JSON của app (`moveHistory`): `python3 nnue/games_convert.py --fmt app kho.json > games/kho.txt`. Định dạng khác (PGN, DhtmlXQ, ký hiệu tiếng Việt/Trung…): gửi vài ván mẫu để thêm bộ chuyển đổi.
2. Upload các tệp vào thư mục `games/` của repo (repo public: nội dung ai cũng xem được).
3. **Chạy thử nhỏ** (~20 phút) để chắc định dạng đúng: `shards` 1, `minutes` 1, `train_minutes` 5, `epochs` 1, `match_games` 2, `games` = `games/*.txt`. Mở log job `importdata`, dòng cuối `XONG: ...`: số "ván có nước đi không hợp lệ" phải gần 0 (cao nghĩa là sai chiều bàn cờ hoặc định dạng, hãy gửi mẫu cho mình). Không dùng mạng chạy thử này.
4. Chạy vòng thật như mục 3 với ô `games` = `games/*.txt`. Thời gian nhập thêm: ~200 vị trí/giây trên 4 nhân ở độ sâu 8 (vài nghìn ván ≈ vài chục phút, chạy song song với sinh dữ liệu).
5. Ảnh hưởng: vài nghìn ván cho ~0,2–0,5 triệu vị trí, so với 12–25 triệu vị trí tự đấu thì chỉ vài phần trăm. Muốn tăng trọng lượng, sửa `REPEAT` trong `.github/workflows/nnue.yml` (đừng vượt ~5, dễ học thuộc lòng). Cách đánh giá duy nhất là bước `match` (nó đo hiệu quả của cả vòng, gồm phần kho ván).
