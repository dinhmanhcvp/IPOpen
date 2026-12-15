# Video tổng duyệt – bài thuyết trình bán kết · bản 5 (sửa theo phản biện lần 4)

**Bản 5 chốt cấu trúc, chỉ sửa số liệu và lời theo phản biện lần 4.** Sau bản này, công sức nên dồn vào bằng chứng và luyện Q&A, không viết lại lời nữa.

Ba sửa chính:
- Giải thích rõ lộ trình **tự làm 50% (2028) → 60% (từ 2029)**.
- Demo chạy đúng **năm 2028**.
- Phần gọi vốn có lại **mục đích sử dụng vốn** và **phương án thoái vốn**.

Các bản trước lưu ở `kich-ban-v1.md` đến `kich-ban-v4.md`. Bảng đối chiếu đầy đủ với hồ sơ gốc BTC nằm trong `kich-ban-v4.md` mục 1.

**Tổng thời lượng:** ≈ 9:20 theo số chữ, cộng khoảng 15 giây cho ba chỗ nói chậm; còn khoảng 25 giây dự phòng trong 10 phút.

## 1. Xử lý phản biện lần 4

Mọi con số dưới đây đều được tính lại từ `run()` và `kpiTree()`.

| Điểm | Kiểm tra | Xử lý |
| --- | --- | --- |
| 50% hay 60% | Đúng như phản biện tính. Mô hình dùng tự làm 50% năm 2028 và 60% từ 2029. Số dư đảm phí: 21.140 (mua 100%) → **74.240** (50%) → **84.860** (60%). | Cảnh 4 nói đủ ba mức. Slide 4 có ba cột. |
| Demo dùng năm 2030 nhưng nói sản lượng 324 t | Đúng, hai thứ không khớp. Chọn năm 2028 trong ô "Năm" sẽ đặt lại về tự làm 50%. Bấm "Xơ thô 200k" thì số dư đổi **74.240 → 56.540**. Chênh 17.700 × 324 t = **5,73 tỷ/năm**. | Cảnh 10 chọn năm 2028 và nói "hơn 5,7 tỷ". Đổi nhãn "Lãi gộp/kg" thành "Số dư đảm phí/kg" (mục 7). |
| Công suất 8 máy | 8 máy × 50 kg × 2 ca × 300 ngày × 85% = **204 t**, so với nhu cầu 191 t, tức dùng **93,7%** công suất. Mức dự phòng mỏng, và máy mini chưa ra mắt. | Không đưa vào lời nói. Thêm slide phụ công suất (mục 7). |
| Gọi vốn thiếu mục đích dùng vốn | Đúng, bản 4 cắt mất phần này. | Cảnh 14 nói lại 5 tỷ và 25 tỷ dùng vào việc gì. Hạn mức 9 tỷ tách riêng khỏi vốn cổ phần (cảnh 12). |
| Nguồn cho chi phí mở rộng, nhà xưởng, lắp đặt | Mô hình: trạm 1,5 tỷ (2027, trong 5 tỷ đợt 1) + 1 tỷ (2028) + 1 tỷ (2029) lấy từ dòng tiền hoạt động (16,8 tỷ năm 2028). Nhà xưởng là đi thuê, 1,2 tỷ/năm nằm trong chi phí cố định 3,84 tỷ. Vốn lưu động nhà máy lấy từ dòng tiền cộng hạn mức. **Chi phí lắp đặt** thì hồ sơ VietFiber không ghi rõ có nằm trong gói 25 tỷ hay không. | Đưa vào slide phụ sử dụng vốn. Đội hỏi VietFiber về chi phí lắp đặt (mục 6). |
| 12,5 tỷ cổ tức | Lợi nhuận sau thuế 2029–2031 = 23,7 + 27,4 + 27,4 = **78,4 tỷ**, lớn hơn mức 78,1 tỷ cần có. 16% × 78,4 = **12,55 tỷ**. | Giữ con số. Nói rõ đây là "kịch bản cơ sở". |
| Thiếu phương án thoái vốn | Đúng. | Cảnh 14 thêm "chuyển nhượng cho nhà đầu tư chiến lược ngành dệt may". |
| "Ít nhất 5 nhà máy" mà không nói sản lượng | Đúng, 5 nhà máy mua 20 t thì vô nghĩa. | Cảnh 7 và 11: **≥5 khách, tổng cam kết ≥250 t/năm, giá đáp ứng mô hình**. |
| Pháp lý chia hai thời điểm | Hợp lý. | Cảnh 11: quyền dùng công nghệ cho thí điểm thống nhất **trước khi vận hành**; hợp đồng chuyển giao toàn phần ký **trước đợt 2**. |
| Bộc lộ công nghệ tại P4G | Rủi ro tính mới. | Không nói trên sân khấu. Đưa vào Q&A và phụ lục rà soát (mục 8). |
| Giá trị cho khách chưa quy ra tiền | Đúng. | Cảnh 6: 8 lần chạy thử sẽ đo giờ dừng máy, nhân công và phế liệu. Bảng tổng chi phí của khách ghi vào việc cần làm. |
| 54 t là xơ dứa hay cúi ghép | Thuyết minh: 54 t là **xơ dứa**. Cúi ghép của dự án là 100% xơ dứa, nhà máy tự pha ở công đoạn ghép và kéo sợi, nên hai đại lượng bằng nhau. | Cảnh 7 nói "54 tấn xơ dứa". |
| "Trung lập" chưa phải lợi thế | Đúng. | Cảnh 8: DứaTex chỉ bán nguyên liệu B2B, không làm sợi, vải hay thời trang, nên không cạnh tranh với khách. |
| Văn phong | Đồng ý cả 8 câu đề xuất. | Đã thay, và dùng lời mở đầu do phản biện đề xuất. |
| Nói chậm ở 3 chỗ | Hợp lý. | Mục 4 đánh dấu các chỗ cần nói chậm. |

## 2. Kết quả đối chiếu hồ sơ BTC (từ bản 4)

Bản 4 đã sửa hai lỗi so với hồ sơ gốc:
- 81% → **95,6%** (xơ thô cộng tiêu hao = 306.800 trên biến phí 320.760).
- Chủ đơn là **ThS. Trần Thị Mỹ Hải**, VietFiber là đơn vị triển khai.

Hồ sơ gốc còn cho biết:
- Gói 25 tỷ gồm 16 hạng mục thiết bị, nhiều máy đã qua sử dụng, công suất 1,5 t/ngày.
- Máy tách xơ mini "sắp ra đời", tức chưa có sẵn.
- Cúi ghép giúp nhà máy sợi bỏ qua cung bông và chải thô (theo VietFiber).

## 3. Thời lượng

Tính theo 150 từ/phút, 0,5 giây chuyển cảnh, demo cố định 65 giây. Đây là ước tính theo số chữ; số đọc thành lời sẽ dài hơn, nên cần bấm giờ khi tập thật.

| Khối | Bản 5 | Cảnh |
| --- | --- | --- |
| Mở đầu và vấn đề | 61 s | 1–2 |
| Sáng chế | 26 s | 3 |
| Phát hiện, giải pháp, sản phẩm | 103 s | 4–6 |
| Thị trường và cạnh tranh | 80 s | 7–8 |
| Mô hình và VietFiber | 30 s | 9 |
| Demo | 65 s | 10 |
| Lộ trình, tài chính, rủi ro | 105 s | 11–13 |
| Gọi vốn | 52 s | 14 |
| Đội ngũ và kết | 37 s | 15 |
| **Tổng** | **560 s ≈ 9:20** | |

**Theo người:** Hiệp 2:31 · Khánh 1:27 · Giang 2:27 · Mạnh 1:05 · Vũ 1:50.

## 4. Khung hình, phân vai, nhịp nói

Khung hình giữ như bản 3. Phân vai sửa lại cho khớp slide đội ngũ và thuyết minh (Giang là CFO, Vũ là CMO; bản 1–5 trước đây giao ngược):
- Hiệp: mở đầu, gọi vốn và kết.
- Khánh: sáng chế, giải pháp và sản phẩm.
- Giang (CFO): phát hiện, lộ trình và tài chính.
- Mạnh: demo.
- Vũ (CMO): thị trường, cạnh tranh và mô hình.

**Nói chậm, dừng 1 giây sau mỗi con số** ở ba chỗ, đánh dấu ⏸ trong lời:
- Cảnh 4: cấu trúc chi phí.
- Cảnh 6: giá trị cho nhà máy.
- Cảnh 14: đề nghị đầu tư.

Ba chỗ này cộng thêm khoảng 15 giây so với ước tính.

---

## 5. Kịch bản từng cảnh

### Cảnh 1 · Slide 1 "DứaTex Hub" · 0:00–0:32 · Hiệp
**Hình:** Slide bìa, dòng chủ đơn đã sửa. Thẻ tên "Kiều Thế Hiệp · Trưởng nhóm".
> Kính thưa ban giám khảo, kính thưa tác giả sáng chế. Chúng em là đội IT Hust, Đại học Bách khoa Hà Nội. Khi phân tích bảng hòa vốn của tác giả, chúng em nhận thấy một nghịch lý: gần 96% biến phí nằm ở nguyên liệu đầu vào. Liệu có thể nâng giá trị thương mại của sáng chế bằng cách tổ chức lại chuỗi cung ứng? Đó chính là bài toán DứaTex Hub tập trung giải quyết.

### Cảnh 2 · Slide 2 "Vấn đề" · 0:32–1:01 · Hiệp
**Hình:** Slide vấn đề.
> Hai đầu của chuỗi cung ứng vẫn chưa được kết nối hiệu quả. Ở vùng trồng, lá dứa bị đốt bỏ; theo ước tính của VietFiber, nguồn lá đó tương ứng khoảng 63.000 tấn xơ mỗi năm. Ở nhà máy, ngành dệt cần nguyên liệu có nguồn gốc rõ ràng cho hàng xuất khẩu sang EU, nơi quy định hộ chiếu số dệt may dự kiến thông qua năm 2027.

### Cảnh 3 · Slide 3 "Sáng chế" · 1:01–1:27 · Khánh
**Hình:** Slide sáng chế, có ảnh trích Công báo. Thẻ tên "Bùi Xuân Khánh · Công nghệ xơ & QC".
> Nền tảng là đơn sáng chế 1-2026-06654 của ThS. Trần Thị Mỹ Hải, tác giả đồng thời là chủ đơn; công nghệ do VietFiber triển khai. Đơn đã công bố và đang thẩm định nội dung. Chúng em đề xuất nhận quyền sử dụng qua hợp đồng chuyển giao, ghi rõ phạm vi khai thác và cách xử lý nếu đơn không được cấp bằng.

### Cảnh 4 · Slide 4 "Phát hiện" · 1:27–2:09 · Giang
**Hình:** Bảng cầu nối gồm ba cột: "Mua 100%: 21.140" · "Tự làm 50% (2028): 74.240" · "Tự làm 60% (từ 2029): 84.860". Chân slide ghi: "số dư đảm phí = doanh thu − chi phí biến đổi; nguồn: bảng hòa vốn VietFiber; giá thành xơ thô tự làm 170.000 đ/kg là giả định cơ sở". Thẻ tên "Lê Trường Giang · CFO – Tài chính".
> ⏸ Đây là bảng hòa vốn của tác giả. Mỗi ki-lô-gam bán 338.000 đồng, cộng 3.900 đồng phế phẩm. Mua xơ thô 260.000 đồng, cộng 18% tiêu hao, riêng nguyên liệu đã là 306.800 đồng. Sau khi trừ toàn bộ biến phí, mỗi ki-lô-gam chỉ còn khoảng 21.000 đồng số dư đảm phí. Nếu tự làm xơ thô với giá thành 170.000 đồng, năm 2028 tự làm một nửa, số dư lên hơn 74.000 đồng. Từ 2029 tự làm 60%, con số này gần 85.000 đồng, khoảng bốn lần mô hình mua ngoài. Giá thành 170.000 phải được đo thực tế trước khi giải ngân.

### Cảnh 5 · Slide 5 "Giải pháp" · 2:09–2:36 · Khánh
**Hình:** Slide năm bước, có ô "2028: ~190 t xơ thô tự làm · ~13.400 t lá · 8 máy × 2 ca".
> Xơ khô chỉ nặng bằng một phần bảy mươi lá, nên tách xơ ngay tại hợp tác xã thì không phải chở lá tươi đi xa. Theo hướng trạm vệ tinh của tác giả, chúng em dùng máy tách xơ mini VietFiber đang phát triển. Năm 2028 cần khoảng 190 tấn xơ thô tự làm, tức khoảng 13.400 tấn lá: 8 máy chạy hai ca.

### Cảnh 6 · Slide 6 "Sản phẩm" · 2:36–3:10 · Khánh
**Hình:** Slide sản phẩm. *Nếu có mẫu thì cầm lên: xơ thô, xơ bông hóa, cúi ghép.* Chân slide ghi: "Khả năng bỏ qua công đoạn phụ thuộc dây chuyền và kết quả chạy thử".
> ⏸ Sản phẩm là cúi ghép: dải xơ đã chải và ghép, đóng thùng theo chuẩn máy kéo sợi. Theo hồ sơ của VietFiber, nhà máy sợi được bỏ qua dây chuyền cung bông và máy chải thô, hai công đoạn khó nhất với xơ dứa, lại đỡ dừng máy vệ sinh và tránh lẫn xơ. Trong 8 lần chạy thử trên dây chuyền của khách, chúng em sẽ quy lợi ích đó ra tiền: giờ dừng máy, nhân công và phế liệu tiết kiệm được.

### Cảnh 7 · Slide 7 "Thị trường" · 3:10–3:53 · Vũ
**Hình:** Slide thị trường; chân slide ghi "Số khách là mục tiêu, chưa phải kết quả". Thẻ tên "Đỗ Đình Vũ · CMO – Thị trường".
> Giả thuyết của chúng em là nhà máy mua vì ba lý do: bỏ được công đoạn khó, có thêm dòng sợi pha để chào nhãn hàng, và có hồ sơ nguồn gốc theo lô. Một nhà máy chạy sợi pha 20% dứa cần khoảng 54 tấn xơ dứa mỗi năm; sáu nhà máy là 324 tấn của năm 2028. Lộ trình bán hàng: gửi 20 bộ mẫu, chạy thử 8 lô, rồi đơn hàng thử có thanh toán. Điều kiện trước khi xây nhà máy là hợp đồng khung với ít nhất năm nhà máy, tổng cam kết tối thiểu 250 tấn mỗi năm.

### Cảnh 8 · Slide 8 "Đối thủ" · 3:53–4:30 · Vũ
**Hình:** Slide cạnh tranh; tiêu đề "Chỉ bán nguyên liệu, không cạnh tranh với khách"; chân slide tách "Đang có" và "Sẽ xây".
> Thị trường đã có người đi trước: Bảo Lân và Ecofa sản xuất sợi, vải từ lá dứa từ năm 2024, bên cạnh các xơ thay thế như lyocell và viscose. DứaTex chỉ bán nguyên liệu cho doanh nghiệp, không làm sợi, vải hay thời trang, nên không cạnh tranh với chính khách hàng của mình. Hôm nay chúng em có phương án và công cụ đo. Lợi thế lâu dài phải xây trong ba năm tới: hợp đồng vùng nguyên liệu, quy trình QC, và quan hệ với nhà máy sợi.

### Cảnh 9 · Slide 9 "Mô hình" · 4:30–5:00 · Vũ
**Hình:** Slide ba thỏa thuận với VietFiber.
> VietFiber lo công nghệ; DứaTex lo vùng nguyên liệu, đầu ra và hiệu quả vận hành. Với VietFiber, doanh thu đến từng bước: khoảng 4,3 tỷ phí gia công năm 2027, rồi gói chuyển giao 25 tỷ khi đạt mốc. Chúng em đề xuất hợp đồng ghi rõ phạm vi khai thác của mỗi bên, và thanh toán gói 25 tỷ theo tiến độ bàn giao và nghiệm thu công suất. Mời bạn Mạnh.

### Cảnh 10 · Slide 10 → DEMO · 5:00–6:05 · Mạnh
**Hình:** 8 giây slide 10, sau đó là trình duyệt. Thẻ tên "Đinh Tiến Mạnh · Nền tảng số".

| Giây | Màn hình và thao tác | Lời nói |
| --- | --- | --- |
| 5:00–5:08 | Slide 10 | > Phần mềm giúp chúng em trả lời một câu: mô hình có thật sự sinh lời hay không. Mọi số trên màn hình là dữ liệu mô phỏng. |
| 5:08–5:20 | `/tram`: chọn hộ, cân 420 kg lá, bấm "Tạo lô"; phiếu lô có QR. | > Tại trạm, mỗi lần nhận lá được cân, ghi giá và gắn mã lô. Từ đây chi phí đi theo lô. |
| 5:20–5:35 | `/dieu-hanh`: biểu đồ giá thành xơ thô theo trạm × tuần; trỏ vào trạm B. | > Chi phí các lô cộng thành giá thành xơ thô của từng trạm theo tuần. Trạm B đã vượt mốc 200.000 đồng, nên được cảnh báo ngay. |
| 5:35–5:55 | `/dieu-hanh`, khung "Giả định": chọn năm **2028**, bấm "Xơ thô 200k". Ô "Số dư đảm phí/kg · 2028" đổi **74.240 → 56.540** (nhãn đã đổi trong DứaTex OS). | > Trong công cụ mô phỏng năm 2028, giá thành xơ thô lên 200.000 đồng thì số dư mỗi ki-lô-gam giảm khoảng 17.700 đồng. Với 324 tấn, đó là hơn 5,7 tỷ đồng mỗi năm. |
| 5:55–6:05 | `/dieu-hanh`: bảng H1–H5. | > Đây là bảng theo dõi các điều kiện giải ngân dành cho nhà đầu tư, đo bằng dữ liệu vận hành. Mời bạn Giang. |

*Không đưa vào demo:* trợ lý AI, CO₂, chế độ ngoại tuyến, hao hụt nhà máy. Quay sẵn đoạn demo này thành video dự phòng.

### Cảnh 11 · Slide 11 "Lộ trình" · 6:05–6:53 · Giang
**Hình:** Slide lộ trình với 5 cổng.
> Năm 2027 là năm chứng minh: thuê VietFiber gia công, chạy 2 trạm thí điểm. 25 tỷ đợt 2 chỉ giải ngân khi qua đủ năm cổng. Đầu ra: ít nhất năm khách ký hợp đồng khung, tổng cam kết từ 250 tấn mỗi năm, ở mức giá đáp ứng mô hình. Giá thành: xơ thô không quá 200.000 đồng qua nhiều lô. Chất lượng: chạy thử đạt trên dây chuyền khách. Pháp lý: quyền dùng công nghệ cho thí điểm thống nhất trước khi vận hành, hợp đồng chuyển giao ký trước đợt 2. Tài chính: ngân hàng chấp thuận hạn mức vốn lưu động. Nếu chưa đủ, dự án tiếp tục ở quy mô thí điểm.

### Cảnh 12 · Slide 12 "Tài chính" · 6:53–7:24 · Giang
**Hình:** Slide tài chính có dòng vốn lưu động. Chân slide ghi: "Hạn mức tín dụng tách riêng khỏi vốn cổ phần; lãi vay chưa tính trong mô hình".
> Năm 2028 nhà máy chạy 60% công suất: doanh thu 110,8 tỷ, lợi nhuận sau thuế 13,8 tỷ. Vốn lưu động khoảng 10,8 tỷ, phần tăng thêm lấy từ dòng tiền hoạt động. Tại thời điểm nhu cầu tiền mặt cao nhất, dự án cần ứng khoảng 6,9 tỷ. Vì vậy, ngoài vốn cổ phần, chúng em đề xuất một hạn mức tín dụng riêng khoảng 9 tỷ cho vận hành, còn đệm hơn 2 tỷ.

### Cảnh 13 · Slide 13 "Độ nhạy" + slide 15 "Rủi ro" · 7:24–7:50 · Giang
**Hình:** Slide độ nhạy có dòng sản lượng 50%; sau đó slide rủi ro.
> Giá bán giảm 9,9%, hoặc xơ thô tự làm lên 217.500 đồng, thì NPV về 0. Nếu sản lượng chỉ đạt một nửa, NPV còn dương 1,4 tỷ, hoàn vốn 4,1 năm, với chi phí cố định giữ nguyên. Giá giảm 5% cùng lúc với xơ thô 200.000 thì dự án không đạt mức sinh lời 12%. Khi đó chúng em chưa xây nhà máy.

### Cảnh 14 · Slide 14 "Gọi vốn" · 7:50–8:43 · Hiệp
**Hình:** Slide gọi vốn có hai khối "Đợt 1 – 5 tỷ" và "Đợt 2 – 25 tỷ", thêm ô riêng "Hạn mức tín dụng ~9 tỷ (không phải vốn cổ phần)". Dải chữ nhỏ để giám khảo tự đọc: "định giá trước đầu tư 45 tỷ (đề xuất đàm phán) · đợt 1 ≈10%, đủ hai đợt ≈40% · chia 40% lợi nhuận từ 2029 · P/E 6–8 · kịch bản, không phải cam kết".
> ⏸ Chúng em đề xuất huy động 30 tỷ đồng vốn cổ phần, khoảng 40% cổ phần, giải ngân hai đợt. 5 tỷ đầu tiên cho hai trạm thí điểm, vốn lưu động, kiểm nghiệm và phát triển khách hàng. 25 tỷ tiếp theo dành cho gói chuyển giao: thiết bị nhà máy 45 tấn mỗi tháng, quyền khai thác công nghệ và đào tạo, chỉ giải ngân khi qua đủ năm cổng. Theo kịch bản cơ sở, nhà đầu tư nhận khoảng 12,5 tỷ cổ tức đến 2031, và bội số vốn 2,6 đến 3,3 lần nếu chuyển nhượng cổ phần cho nhà đầu tư chiến lược ngành dệt may. Điều quan trọng nhất: trước khi hiệu quả được chứng minh, vốn giải ngân được giới hạn ở 5 tỷ.

### Cảnh 15 · Slide 16 "Đội ngũ" · 8:43–9:20 · Hiệp
**Hình:** Slide đội ngũ có câu chốt. Đồng hồ dừng ở câu "cảm ơn".
> Đội ngũ gồm bốn thành viên Công nghệ thông tin và một thành viên ngành Hóa; khi vận hành, chúng em bổ sung cố vấn ngành dệt và giám đốc sản xuất ngành sợi. DứaTex Hub không tạo ra một sáng chế khác. Chúng em giúp sáng chế hiện có được khai thác hiệu quả hơn: chi phí kiểm soát được, đầu ra xác thực được, vốn được bảo vệ. Làm nhỏ, đo thật, chỉ mở rộng khi đã chứng minh được hiệu quả. Chúng em xin trân trọng cảm ơn.

---

## 6. Việc đội phải quyết hoặc cung cấp (tôi không tự điền)

| # | Việc |
| --- | --- |
| 1 | **Gọi ít nhất một nhà máy sợi trước 18/12**: hỏi kỹ thuật hoặc thu mua về tiêu chuẩn xơ đầu vào, quy trình duyệt vật liệu mới, mức giá chấp nhận được. Đây là bằng chứng giá trị nhất còn thiếu. |
| 2 | **Vùng và hợp tác xã cụ thể** cho 2 trạm thí điểm và cho 13.400 t lá năm 2028, kèm mùa vụ. |
| 3 | **Hỏi VietFiber:** mốc giao máy tách xơ mini, giá máy, năng suất đã đo; gói 25 tỷ có gồm **lắp đặt** không. |
| 4 | Đồng ý các đề xuất: **≥5 khách / ≥250 t/năm**; **5 cổng**; pháp lý chia hai thời điểm; hạn mức **~9 tỷ**; **2 ca/ngày**; trả 25 tỷ **theo nghiệm thu**; **cổ phần 10% / 40% cùng giá**. |
| 5 | Quyền của nhà đầu tư nếu dừng sau đợt 1; phương án nếu ngân hàng không cấp hạn mức; phương án nếu năm 2031 không thoái vốn được. |
| 6 | Có thêm lãi vay của hạn mức vào mô hình không. Nếu thêm thì sửa model, chạy lại, rồi cập nhật thuyết minh, slide và xlsx. |
| 7 | Rà soát những gì đã công bố tại P4G 2025 và cuộc thi 2024 so với yêu cầu bảo hộ của đơn; hỏi tác giả hoặc luật sư về thời hạn ân hạn tính mới theo Điều 60 Luật SHTT. |
| 8 | Mẫu sản phẩm thật; file giọng mẫu 20–40 giây mỗi người, kèm lời đồng ý cho clone giọng. |

## 7. Hồ sơ đã sửa cho khớp (15/12/2026)

Đã sửa toàn bộ các mục dưới đây. Thêm: slide 9 "Mô hình" đổi "3 mốc" thành "5 cổng"; hình minh họa phễu bán hàng và cổng giải ngân trong thuyết minh; DứaTex OS đổi mục tiêu phễu thành 5 hợp đồng và hạn mức tín dụng thành 9 tỷ. Hai slide phụ lục nằm sau slide 16 (PL 1, PL 2).

| Nơi | Sửa |
| --- | --- |
| Thuyết minh dòng 31 và 167; CONTEXT.md | 81% → 95,6% |
| Slide 1 (bìa) | Ghi chủ đơn là ThS. Trần Thị Mỹ Hải; VietFiber là đơn vị triển khai |
| Slide 4 "Phát hiện" | 81% → 95,6%; bảng ba cột 21.140 / 74.240 / 84.860; đổi sang thuật ngữ "số dư đảm phí" |
| Slide 10 | 81% → 95,6% |
| Slide 14 "Gọi vốn" | Hai khối sử dụng vốn; ô hạn mức tín dụng riêng; dải điều khoản; dòng thoái vốn |
| Slide 2, 5, 7, 11, 12, 13, 16 | EU 2027; ô công suất; ≥5 khách / 250 t; 5 cổng có pháp lý hai thời điểm; chân slide tín dụng; dòng sản lượng 50%; câu chốt |
| **DứaTex OS** | Đổi nhãn "Lãi gộp/kg" → "Số dư đảm phí/kg" (KpiDashboard, kpi.ts, trang `/dieu-hanh`) |
| Slide phụ Q&A | Bảng hòa vốn gốc; bóc tách giá thành 170.000; **công suất 8 máy → 204 t (dùng 93,7%)**, 12 máy năm 2029; **sử dụng vốn 5 tỷ** (trạm 1,5 · vốn lưu động 2,5 · mẫu, kiểm nghiệm, OS, bán hàng 0,6 · pháp lý, dự phòng 0,4) cùng nguồn cho trạm thêm và nhà xưởng; 16 thiết bị; cổ phần theo đợt; MOIC; mốc pháp lý; stress test |

## 8. Câu hỏi khó và hướng trả lời

| Câu hỏi | Hướng trả lời |
| --- | --- |
| Vì sao nhà máy chấp nhận 338.000 đ/kg? | Bỏ qua cung bông và chải thô; có dòng sợi pha; có hồ sơ lô. Lợi ích quy ra tiền sẽ đo trong 8 lần chạy thử. Ngưỡng hòa vốn NPV là 304.400 (H1). |
| Căn cứ giá thành 170.000? | Dự toán từ dưới lên (slide phụ). Mốc giải ngân là ≤200.000 đo qua nhiều lô. |
| 8 máy có đủ trong mùa vụ? | 204 t công suất so với 191 t nhu cầu, dùng 93,7%. Dự phòng mỏng, nên năm 2028 vẫn mua 50% từ ngoài; thiếu thì mua thêm. Mùa vụ cần đội trả lời (mục 6, việc 2). |
| Vì sao VietFiber cần DứaTex? | VietFiber mạnh công nghệ. DứaTex lo vùng nguyên liệu, đầu ra, đo lường; mang lại 4,3 tỷ phí gia công rồi gói 25 tỷ. Phương án mua 100% xơ thô của tác giả cho lợi nhuận sau thuế 2028 là 2,35 tỷ. |
| Đơn không được cấp bằng thì sao? | Hợp đồng chuyển giao bí quyết và thiết bị vẫn có hiệu lực; điều khoản xử lý đã đề xuất ghi vào hợp đồng (cảnh 3). |
| Đã bộc lộ tại P4G 2025 thì sao? | Đội đang rà soát với tác giả (mục 6, việc 7). Không khẳng định khi chưa có ý kiến luật sư. |
| Vì sao cần 5 tỷ cho thí điểm? | Trạm và máy 1,5 · vốn lưu động 2,5 · mẫu, kiểm nghiệm, OS, bán hàng 0,6 · pháp lý, dự phòng 0,4. |
| Ngân hàng không cấp 9 tỷ thì sao? | Đây là một cổng: thiếu thì chưa giải ngân đợt 2. Phương án thay thế chờ đội quyết (mục 6, việc 5). |
| Định giá 45 tỷ dựa vào đâu? | Là mức đề xuất để đàm phán; NPV cơ sở 33,4 tỷ chưa tính giá trị cuối kỳ. Nói thẳng là chưa có giao dịch so sánh. |
| Năm 2031 không thoái vốn được? | Nhà đầu tư vẫn nhận cổ tức (~12,5 tỷ đến 2031, tiếp tục sau đó); hai phương án khác là sáng lập viên mua lại theo giá trị sổ sách điều chỉnh, hoặc gọi vòng mới cho nhà máy thứ hai. |
| Lãi vay hạn mức? | Chưa có trong mô hình (mục 6, việc 6). |
| 54 t là xơ dứa hay cúi ghép? | Là xơ dứa; cúi ghép của dự án là 100% xơ dứa. |
| DứaTex thêm gì ngoài đề xuất của VietFiber? | Mô hình tài chính, mạng trạm đo được giá thành theo lô, DứaTex OS, cơ chế giải ngân theo cổng, và việc bán hàng. |

## 9. Checklist trước vòng thi

| Việc | Trạng thái |
| --- | --- |
| Lộ trình 50% → 60% thống nhất trong lời nói | Xong trong kịch bản; slide 4 chờ sửa |
| Thống nhất số liệu giữa Excel, slide và DứaTex OS | Chờ duyệt mục 7 |
| Kiểm cổ tức 12,5 tỷ và bội số vốn | Xong (12,55 tỷ) |
| Khôi phục ≥250 t/năm | Xong |
| Khôi phục sử dụng vốn 5 tỷ / 25 tỷ | Xong |
| Phương án thoái vốn | Xong |
| Bảng giá thành 170.000 | Cần làm slide phụ |
| Bảng công suất và vùng nguyên liệu | Công suất có số; vùng chờ đội |
| Minh chứng pháp lý, danh mục chuyển giao | Công báo và 16 thiết bị đã có; P4G chờ rà soát |
| Bài toán lợi ích kinh tế của khách | Chờ cuộc gọi nhà máy và chạy thử |
| Mẫu vật lý, video demo dự phòng | Chờ đội; video demo làm cùng bước quay |
| Luyện phản biện, bấm giờ thật | Chờ đội |

## 10. Sau khi duyệt

Clone giọng bằng VoiceStudio → đọc từng câu → kiểm chữ bằng Whisper → quay demo (đồng thời làm video dự phòng) → dựng → xuất MP4 1080p.
