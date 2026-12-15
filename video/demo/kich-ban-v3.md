# Video tổng duyệt – bài thuyết trình bán kết · bản 3 (sửa theo phản biện lần 2)

**Bản 3 dồn sức vào bốn chỗ bị chấm thấp: Phát hiện, Thị trường, Tài chính và Gọi vốn.** Cách nói chuyển từ liệt kê những gì còn thiếu sang ba ý: đội đã làm gì, đã phát hiện gì, và sẽ kiểm chứng bằng cách nào. Bản trước lưu ở `kich-ban-v1.md` và `kich-ban-v2.md`.

**Tổng thời lượng:** ≈ 9:31 (150 từ/phút). Còn 29 giây dự phòng trong giới hạn 10 phút.

**Định vị:** DứaTex Hub là mạng lưới cung ứng nguyên liệu dệt may từ xơ dứa. Tách xơ phân tán tại vùng trồng, bông hóa tập trung, kiểm soát chất lượng bằng dữ liệu.

## 1. Đối soát phản biện lần 2

| Điểm bị hỏi | Kết quả kiểm tra (nguồn: `model/financial_model.py`, thuyết minh) | Xử lý |
| --- | --- | --- |
| Hệ số 1,18 hay 1/0,82? | Mô hình định nghĩa hao hụt = (vào − ra)/ra = 18%, tức **1,18 kg xơ thô cho 1 kg thành phẩm**. Tính theo đầu vào, tỷ lệ này tương ứng hao hụt khoảng 15,3%. Bảng điều hành cũng ghi đúng "Hao hụt (vào − ra)/ra". | Lời nói dùng "1,18 kg xơ thô cho mỗi kg thành phẩm", không nói "hao hụt 18%". Mô hình giữ nguyên. |
| 13.960 gồm gì? | Chi phí nhà máy riêng 13.960 đ/kg gồm điện 5.021, nhân công 3.667, vận chuyển 2.000, vật tư 2.222, bao bì 1.050 (bảng tính tác giả [3]). Con số 7.714 là chi phí chế biến tác giả công bố, chỉ gồm điện và nhân công. BGK suy ra khoản "khác 6.246" chính là chênh lệch giữa hai số này. | Cảnh 4 chỉ dùng 13.960. Bảng tách 5 khoản đưa vào slide phụ. |
| "Lãi gộp" hay "số dư đảm phí" | Con số trong bài là giá bán + phế phẩm − chi phí biến đổi, nên gọi đúng là **số dư đảm phí**. | Lời nói đổi sang "số dư đảm phí". Slide 4, slide 16, thuyết minh mục 2.3 và 6.3, và nhãn "Lãi gộp/kg" trên bảng điều hành cần đổi theo (mục 6). |
| 70.000 đ/kg trong lời nói | Phản biện đúng: đưa một giả định chưa kiểm chứng để bảo vệ một giả định khác thì không thêm độ tin cậy. | **Bỏ khỏi lời nói.** Bảng dự toán từ dưới lên chỉ để ở slide phụ. |
| Công suất trạm cho 324 tấn | BGK giả định tỷ lệ tự làm 60%, nhưng mô hình dùng **50% cho năm 2028** và 60% từ năm 2029. 2028: 324 × 1,18 × 50% ≈ **191 t xơ thô**, tương đương ≈ **13.400 t lá**. Năm 2028 có 8 máy; với 50 kg/ca và 300 ngày, cần **2 ca** (công suất 240 t, dùng 80%). 2029: ≈ 306 t xơ thô, ≈ 21.400 t lá; 12 máy × 2 ca = 360 t (dùng 85%). Nhu cầu lá dưới 1% diện tích 52.000 ha (thuyết minh mục II.6). Trạm thêm năm 2028–2029 (1 + 1 tỷ) lấy từ dòng tiền hoạt động. | Đưa vào cảnh 5. **Cần đội xác nhận** giả định 2 ca/ngày: thuyết minh chỉ ghi "2 người/máy/ca, ~50 kg/ca". |
| Mốc 3 hợp đồng / 250 t, trong khi mỗi khách 54 t | Đúng là lệch: 250 / 3 ≈ 83 t/khách. | Lời nói đổi thành "ít nhất **5** nhà máy, tổng 250 t" (5 × 54 = 270). **Cần đội đồng ý**, vì H1 trong thuyết minh và bảng điều hành đang ghi "≥3". |
| Vốn lưu động lấy từ đâu | Mô hình tính vốn lưu động = 1,5 tháng chi phí biến đổi: 3,6 tỷ (2027), 10,8 tỷ (2028). Phần tăng 7,2 tỷ năm 2028 lấy từ dòng tiền hoạt động. Đáy tiền theo tuần ở trang `/dong-tien` cần ứng thêm ≈ 6,9 tỷ, lớn hơn hạn mức dự phòng 5 tỷ. | Lời nói nêu đủ các nguồn và **đề xuất nâng hạn mức lên khoảng 7 tỷ**, bảo đảm bằng hàng tồn kho. **Cần đội đồng ý** trước khi sửa thuyết minh (đang ghi ~5 tỷ). |
| Bỏ mất quyền lợi nhà đầu tư | Thuyết minh mục III.3 có đủ: ~40% sau hai đợt, cổ tức 40% lợi nhuận sau thuế từ 2029 (~12,5 tỷ đến 2031), bội số vốn 2,6–3,3 lần (P/E 6–8 cuối 2031), ba đường thoái vốn. Kiểm tra lại: 12,5 + 40% × 6 × 27,4 ≈ 78 tỷ, tức 2,6 lần. | **Đưa lại vào cảnh 14.** Định giá 45 tỷ trước đầu tư nói rõ là "mức đề xuất để đàm phán". |
| Cổng giải ngân thiếu pháp lý và tài chính | Thuyết minh hiện ghi 3 điều kiện. | Lời nói dùng **5 cổng**: đầu ra, giá thành, chất lượng, pháp lý, tài chính. **Cần đội đồng ý**, vì phải sửa thuyết minh mục III.1 và slide 11. |
| Độ nhạy theo sản lượng | Chạy mô hình với sản lượng từ 2028 bằng 50% kế hoạch: NPV +1,4 tỷ, IRR 14,3%, hoàn vốn 4,1 năm. Với 70%: NPV 14,2 tỷ. Với 80%: NPV 20,6 tỷ (đã có trong thuyết minh). Kịch bản chậm 6–12 tháng chưa có trong mô hình. | Cảnh 13 nêu kịch bản 50%. Thuyết minh nên thêm dòng 50% và 70%. |
| Demo "một lô từ đầu đến cuối" | Đúng là chưa nối: lô tạo ở `/tram` không phải lô hiện ở biểu đồ trạm hay ở nhà máy. | Bỏ câu "một lô". Demo đi theo **dòng chi phí**: lô → trạm/tuần → tác động lên số dư đảm phí → cổng. Câu "dữ liệu mô phỏng" chuyển lên đầu. |
| Thanh trượt "tác động lên số dư đảm phí" | `/dieu-hanh` đã có sẵn thanh trượt "Giá thành xơ thô tự làm". Kéo thanh này thì số dư đảm phí/kg, NPV, IRR và thời gian hoàn vốn tính lại ngay. | Thêm vào demo, không cần viết code mới. |

## 2. Thời lượng

Bảng được tính lại sau khi viết, theo 150 từ/phút và 0,5 giây chuyển cảnh; demo cố định 65 giây.

| Khối | Phản biện đề xuất | Bản 3 | Cảnh |
| --- | --- | --- | --- |
| Mở đầu và vấn đề | 45 s | 54 s | 1–2 |
| Sáng chế và pháp lý | 30 s | 24 s | 3 |
| Phát hiện, giải pháp, sản phẩm | 120 s | 106 s | 4–6 |
| Thị trường và cạnh tranh | 80 s | 72 s | 7–8 |
| Mô hình và lợi ích cho VietFiber | 45 s | 34 s | 9 |
| Nền tảng số và demo | 65 s | 65 s | 10 |
| Lộ trình, tài chính, rủi ro | 110 s | 116 s | 11–13 |
| Gọi vốn | 45 s | 60 s | 14 |
| Đội ngũ và kết | 30 s | 41 s | 15 |
| **Tổng** | 570 s | **571 s ≈ 9:31** | |

## 3. Khung hình (giữ như bản 1)

- Slide chiếu toàn màn hình như máy chiếu.
- Thẻ tên người nói hiện 3 giây mỗi lần đổi người.
- Đồng hồ "mm:ss / 10:00" ở góc.
- Chỉ có giọng nói, không nhạc.
- Đoạn demo là trình duyệt toàn màn hình, nhãn "MÔ PHỎNG · DỮ LIỆU GIẢ ĐỊNH" luôn hiện.

Phân vai (đề xuất):
- Hiệp: mở đầu, gọi vốn và kết.
- Khánh: sáng chế, giải pháp và sản phẩm.
- Giang: phát hiện, thị trường và mô hình.
- Mạnh: demo.
- Vũ: lộ trình và tài chính.

---

## 4. Kịch bản từng cảnh

### Cảnh 1 · Slide 1 "DứaTex Hub" · 0:00–0:26 · Hiệp
**Hình:** Slide bìa. Thẻ tên "Kiều Thế Hiệp · Trưởng nhóm".
> Kính thưa ban giám khảo, kính thưa tác giả sáng chế. Chúng em là đội IT Hust, Đại học Bách khoa Hà Nội. Phân tích mô hình của VietFiber, chúng em thấy một nghịch lý: công nghệ bông hóa chế biến rất rẻ, nhưng xơ thô mua vào chiếm tới 81% chi phí biến đổi. DứaTex Hub ra đời để giải bài toán đó.

### Cảnh 2 · Slide 2 "Vấn đề" · 0:26–0:54 · Hiệp
**Hình:** Slide vấn đề. *(Sửa dòng EU trên slide, mục 6.)*
> Theo ước tính của VietFiber, lá dứa đang bị đốt bỏ tương ứng khoảng 63.000 tấn xơ mỗi năm. Chúng em không nhắm thay bông đại trà. Phân khúc thử nghiệm đầu tiên là nhà máy sợi làm hàng dệt kim cần nguồn gốc nguyên liệu rõ ràng, nhất là hàng đi EU, nơi quy định hộ chiếu số cho dệt may dự kiến thông qua năm 2027.

### Cảnh 3 · Slide 3 "Sáng chế" · 0:54–1:18 · Khánh
**Hình:** Slide sáng chế. Thẻ tên "Bùi Xuân Khánh · Công nghệ xơ & QC".
> Nền tảng là đơn sáng chế 1-2026-06654 của VietFiber, đã công bố và đang thẩm định nội dung. Chúng em đề xuất nhận quyền sử dụng qua hợp đồng chuyển giao. Hợp đồng ghi rõ phạm vi độc quyền theo địa bàn, quyền với cải tiến phát sinh, và cách xử lý nếu đơn không được cấp bằng.

### Cảnh 4 · Slide 4 "Phát hiện" · 1:18–2:00 · Giang
**Hình:** Slide 4 với **bảng cầu nối** hai cột "Mua 100% xơ thô" và "Tự làm 60%", gồm các dòng: doanh thu 341.900 → xơ thô × 1,18 → chi phí nhà máy 13.960 → số dư đảm phí. Thẻ tên "Lê Trường Giang · Thị trường". *(Cần sửa slide.)*
> Chúng em bắt đầu từ bảng hòa vốn của chính VietFiber. Mỗi ki-lô-gam cúi ghép bán 338.000 đồng, cộng 3.900 đồng phế phẩm. Mỗi ki-lô-gam thành phẩm cần 1,18 ki-lô-gam xơ thô; mua ngoài giá 260.000 thì xơ thô đã hết 306.800 đồng. Trừ thêm 13.960 đồng chi phí nhà máy, số dư đảm phí chỉ còn 21.140 đồng mỗi ki-lô-gam. Nếu tự làm 60% xơ thô với giá thành 170.000 đồng, giá xơ thô bình quân còn 206.000, và số dư đảm phí lên 84.860 đồng, gấp khoảng bốn lần. 170.000 là giả định cơ sở, phải đo được thực tế trước khi giải ngân.

### Cảnh 5 · Slide 5 "Giải pháp" · 2:00–2:36 · Khánh
**Hình:** Slide năm bước từ lá đến cúi ghép. Góc phải thêm ô "2028: 191 t xơ thô · 13.400 t lá · 8 máy × 2 ca". *(Cần sửa slide.)*
> Xơ khô chỉ nặng bằng một phần bảy mươi lá. Tách xơ ngay tại hợp tác xã thì không phải chở lá tươi đi xa và bỏ được khâu trung gian. Chúng em đã tính bài toán công suất. Năm 2028 cần tự làm khoảng 190 tấn xơ thô, tức khoảng 13.400 tấn lá, chưa tới 1% diện tích dứa cả nước. Với máy tách xơ mini khoảng 50 ki-lô-gam một ca, cần 8 máy chạy hai ca. Trạm mở thêm được trả bằng dòng tiền hoạt động.

### Cảnh 6 · Slide 6 "Sản phẩm" · 2:36–3:03 · Khánh
**Hình:** Slide sản phẩm. *Nếu tác giả cho mẫu, cầm lên sân khấu: xơ thô, xơ bông hóa, cúi ghép.*
> Sản phẩm là cúi ghép, tức dải xơ đã chải, đóng thùng theo chuẩn máy kéo sợi, để nhà máy pha 10 đến 30% với bông hoặc modal. Giá chào 338.000 đồng mỗi ki-lô-gam, đúng giá mục tiêu của tác giả. Chỉ tiêu kéo sợi, khả năng chạy trên dây chuyền của khách và mức giá chấp nhận được kiểm chứng cùng lúc trong năm 2027.

### Cảnh 7 · Slide 7 "Thị trường" · 3:03–3:44 · Giang
**Hình:** Slide thị trường. *(Bỏ "0,3%" khỏi tiêu đề; thêm dải 5 bước tiếp cận khách.)*
> Nhu cầu được tính từ khách hàng. Một nhà máy chạy sợi pha 20% dứa cần khoảng 54 tấn xơ mỗi năm. Sáu nhà máy như vậy là 324 tấn của năm 2028. Cách đi tìm: lập danh sách nhà máy sợi có dòng dệt kim xuất khẩu, làm việc với bộ phận kỹ thuật và thu mua, gửi 20 bộ mẫu, chạy thử 8 lô trên máy của khách, rồi chuyển thành đơn hàng thử có thanh toán. Mốc đầu ra trước khi xây nhà máy là hợp đồng khung với ít nhất năm nhà máy, tổng 250 tấn mỗi năm.

### Cảnh 8 · Slide 8 "Đối thủ" · 3:44–4:15 · Giang
**Hình:** Slide định vị.
> Thị trường này đã có người đi trước: Bảo Lân và Ecofa sản xuất sợi, vải từ lá dứa từ năm 2024. Ngoài ra còn bông hữu cơ, lyocell, viscose và xơ tái chế. DứaTex không cạnh tranh bằng thương hiệu; chúng em là nhà cung cấp nguyên liệu trung lập. Lợi thế phải xây và đo được là giá thành xơ thô, mạng lưới hợp tác xã, và dữ liệu chất lượng theo từng lô.

### Cảnh 9 · Slide 9 "Mô hình" · 4:15–4:49 · Giang
**Hình:** Slide ba thỏa thuận với VietFiber.
> VietFiber tập trung vào thế mạnh công nghệ và chuyển giao kỹ thuật. DứaTex đảm nhiệm phát triển vùng nguyên liệu, tổ chức đầu ra và kiểm soát hiệu quả vận hành. Với VietFiber, doanh thu đến theo từng bước: khoảng 4,3 tỷ phí gia công năm 2027, bán máy tách xơ mini từ quý 1, và gói chuyển giao 25 tỷ khi đạt mốc. Hợp đồng ghi rõ địa bàn của mỗi bên để hai bên không cạnh tranh nhau. Mời bạn Mạnh.

### Cảnh 10 · Slide 10 → DEMO · 4:49–5:54 · Mạnh
**Hình:** 5 giây slide 10, sau đó là trình duyệt DứaTex OS. Thẻ tên "Đinh Tiến Mạnh · Nền tảng số". Demo đi theo **dòng chi phí**: từ lô ở trạm lên giá thành từng trạm, rồi tới số dư đảm phí và cổng giải ngân.

| Giây | Màn hình và thao tác | Lời nói |
| --- | --- | --- |
| 4:49–4:54 | Slide 10 | > Phần mềm giúp chúng em trả lời một câu: mô hình này có thật sự sinh lời hay không. Mọi số trên màn hình là dữ liệu mô phỏng. |
| 4:54–5:09 | `/tram`: chọn hộ, cân 420 kg lá, bấm "Tạo lô". Phiếu lô có mã QR hiện ra. | > Tại trạm, mỗi lần nhận lá được cân, ghi giá mua và gắn mã lô. Từ đây mọi chi phí đi theo lô. |
| 5:09–5:27 | `/dieu-hanh`: biểu đồ "Giá thành xơ thô theo trạm × tuần" với các vạch 170k, 200k, 217,5k. Trỏ vào trạm B. | > Chi phí các lô được cộng thành giá thành xơ thô của từng trạm theo tuần. Trạm B đã vượt mốc 200.000 đồng, nên được cảnh báo ngay, không đợi cuối năm. |
| 5:27–5:44 | `/dieu-hanh`, cây chỉ số: kéo thanh "Giá thành xơ thô tự làm" từ 170.000 lên 200.000. Số dư/kg, NPV và thời gian hoàn vốn đổi ngay. | > Nếu giá thành cả mạng lưới lên 200.000, bảng tính ngay số dư đảm phí mỗi ki-lô-gam, giá trị hiện tại ròng và thời gian hoàn vốn còn bao nhiêu. |
| 5:44–5:54 | `/dieu-hanh`: bảng H1–H5. | > Và đây là thứ nhà đầu tư xem: từng điều kiện giải ngân, đo bằng dữ liệu vận hành. Mời bạn Vũ. |

*Không đưa vào demo:* trợ lý AI, CO₂, chế độ ngoại tuyến, cảnh báo hao hụt ở nhà máy. Chỉ mở các phần này nếu bị hỏi ở Q&A.

### Cảnh 11 · Slide 11 "Lộ trình" · 5:54–6:36 · Vũ
**Hình:** Slide lộ trình, đổi khung "3 mốc" thành **5 cổng**. Thẻ tên "Đỗ Đình Vũ · Tài chính". *(Cần sửa slide.)*
> Năm 2027 là năm chứng minh: thuê VietFiber gia công, chạy 2 trạm thí điểm, chưa xây nhà máy. 25 tỷ đợt 2 chỉ được giải ngân khi qua đủ năm cổng. Đầu ra: hợp đồng khung có cam kết giá và sản lượng. Giá thành: xơ thô không quá 200.000 đồng, đo qua nhiều lô. Chất lượng: cúi ghép chạy thử đạt trên dây chuyền của khách. Pháp lý: hợp đồng chuyển giao và quyền khai thác đã ký. Tài chính: đã có hạn mức vốn lưu động cho năm 2028. Thiếu một cổng thì dự án giữ quy mô gia công.

### Cảnh 12 · Slide 12 "Tài chính" · 6:36–7:18 · Vũ
**Hình:** Slide tài chính, thêm dòng vốn lưu động. *(Cần sửa slide.)*
> Mô hình dùng giả định thận trọng: khung 5 năm, không cộng giá trị cuối kỳ. Năm 2028 nhà máy chạy 60% công suất, doanh thu 110,8 tỷ, lợi nhuận sau thuế 13,8 tỷ. Vốn lưu động tính bằng 1,5 tháng chi phí biến đổi, năm 2028 khoảng 10,8 tỷ; phần tăng thêm 7,2 tỷ lấy từ dòng tiền hoạt động. Lúc căng nhất, khi nhà máy mới chạy mà tiền hàng chưa về, cần ứng tới khoảng 6,9 tỷ. Vì vậy chúng em cần hạn mức tín dụng khoảng 7 tỷ, bảo đảm bằng hàng tồn kho đã có hồ sơ lô.

### Cảnh 13 · Slide 13 "Độ nhạy" + slide 15 "Rủi ro" · 7:18–7:50 · Vũ
**Hình:** Slide độ nhạy, thêm dòng sản lượng 50%; sau đó slide rủi ro. *(Cần sửa slide.)*
> Giá bán giảm 9,9%, hoặc xơ thô tự làm lên 217.500 đồng, thì giá trị hiện tại ròng về 0. Nếu sản lượng chỉ đạt một nửa kế hoạch, dự án vẫn dương 1,4 tỷ nhưng hoàn vốn kéo dài lên 4,1 năm. Giá giảm 5% cùng lúc với xơ thô 200.000 thì dự án không đạt mức sinh lời 12%. Khi đó chúng em chưa xây nhà máy, mà đổi vùng nguyên liệu hoặc cải tiến trạm trước.

### Cảnh 14 · Slide 14 "Gọi vốn" · 7:50–8:50 · Hiệp
**Hình:** Slide gọi vốn, thêm ô quyền lợi nhà đầu tư. *(Cần sửa slide.)*
> Chúng em gọi 30 tỷ đồng vốn cổ phần, chia hai đợt, đổi lấy khoảng 40% cổ phần. Định giá trước đầu tư 45 tỷ là mức đề xuất để đàm phán. Đợt 1 là 5 tỷ cho trạm, vốn lưu động thí điểm và kiểm nghiệm. Đợt 2 là 25 tỷ cho gói chuyển giao của VietFiber: thiết bị nhà máy 45 tấn mỗi tháng, quyền sử dụng sáng chế và đào tạo. Nhà đầu tư nhận cổ tức 40% lợi nhuận sau thuế từ 2029, khoảng 12,5 tỷ đến 2031. Nếu năm 2031 doanh nghiệp được định giá 6 đến 8 lần lợi nhuận, bội số vốn khoảng 2,6 đến 3,3 lần. Thoái vốn qua nhà đầu tư chiến lược ngành dệt hoặc vòng gọi vốn cho nhà máy thứ hai. Trước khi mô hình được chứng minh, khoản tiền chịu rủi ro chỉ là 5 tỷ.

### Cảnh 15 · Slide 16 "Đội ngũ" · 8:50–9:31 · Hiệp
**Hình:** Slide đội ngũ, đổi câu chốt (mục 6). Đồng hồ dừng ở câu "cảm ơn".
> Đội gồm bốn thành viên Công nghệ thông tin và một thành viên ngành Hóa; đã có mô hình tài chính và DứaTex OS chạy được. Khi vận hành, chúng em bổ sung cố vấn ngành dệt và một giám đốc sản xuất ngành sợi. DứaTex Hub không tạo ra một sáng chế khác. Chúng em giúp sáng chế hiện có được khai thác hiệu quả hơn: chi phí kiểm soát được, đầu ra xác thực được, vốn được bảo vệ. Làm nhỏ, đo thật, chỉ mở rộng khi đã chứng minh được hiệu quả. Chúng em xin trân trọng cảm ơn.

---

## 5. Việc đội phải quyết hoặc cung cấp trước ngày thi (tôi không tự điền)

| # | Việc | Ở đâu trong bài |
| --- | --- | --- |
| 1 | **Khách hàng cụ thể:** tên các nhà máy sợi đã hoặc sẽ liên hệ, và bất kỳ trao đổi nào với họ (ngày, người, nội dung). Hồ sơ hiện chưa có tên khách nào, nên tôi không tự điền. | Cảnh 7; Q&A |
| 2 | **Đồng ý mốc "≥5 nhà máy, 250 t"** thay cho "≥3". Nếu đồng ý thì sửa H1 trong thuyết minh và bảng điều hành. | Cảnh 7, 11 |
| 3 | **Đồng ý 5 cổng giải ngân** (thêm pháp lý và tài chính). Nếu đồng ý thì sửa thuyết minh mục III.1 và slide 11. | Cảnh 11 |
| 4 | **Đồng ý hạn mức tín dụng khoảng 7 tỷ** thay cho ~5 tỷ. Nếu đồng ý thì sửa thuyết minh (II.6.4, III.2, bảng Q&A) và hằng số `FUNDING.creditLine` của trang `/dong-tien`. | Cảnh 11, 12 |
| 5 | **Xác nhận tách xơ 2 ca/ngày** là khả thi tại hợp tác xã (nhân công, chiếu sáng, phơi). | Cảnh 5 |
| 6 | **Tỷ lệ cổ phần theo từng đợt** (đợt 1 bao nhiêu %, đợt 2 bao nhiêu %) và bảng cổ đông sau giao dịch. Phần 10% cho VietFiber luôn ghi "đề xuất, cần thống nhất với tác giả". | Slide phụ |
| 7 | Mẫu sản phẩm thật; phân vai; file giọng mẫu 20–40 giây mỗi người, kèm lời đồng ý. | Cảnh 6; video |

## 6. Slide, thuyết minh và nền tảng cần sửa để khớp bài nói (chờ bạn đồng ý)

| Nơi | Sửa |
| --- | --- |
| Slide 2 | Dòng EU: "dự kiến thông qua năm 2027" |
| Slide 4 | Bảng cầu nối; đổi "lãi gộp" thành "số dư đảm phí"; ghi "1,18 kg xơ thô/kg thành phẩm" |
| Slide 5 | Ô công suất 2028 |
| Slide 7 | Bỏ "0,3%"; thêm 5 bước tiếp cận khách; mốc ≥5 nhà máy |
| Slide 11 | 5 cổng giải ngân |
| Slide 12 | Thêm doanh thu 2028 và vốn lưu động 10,8 tỷ |
| Slide 13 | Thêm kịch bản sản lượng 50% |
| Slide 14 | Thêm quyền lợi nhà đầu tư (40%, cổ tức, bội số, thoái vốn) |
| Slide 16 | Câu chốt mới, bỏ "lãi gộp 84.860 thay vì 21.140" |
| Slide phụ Q&A (sau slide 16) | Bảng cầu nối đầy đủ, 13.960 tách 5 khoản; dự toán xơ thô từ dưới lên ~70.000; bài toán công suất 2027–2029; nội dung gói 25 tỷ; bảng cổ đông; MOIC theo P/E; các mốc pháp lý (P4G, ngày ưu tiên, PCT, giải pháp hữu ích); stress test sản lượng 50/70/80%; danh mục việc chưa mô hình hóa (chậm 6–12 tháng, thanh toán 90 ngày, 10% không đạt QC) |
| Thuyết minh | Đổi thuật ngữ thành số dư đảm phí (mục 2.3, 6.3 và tóm tắt); sửa EU 2028 và 0,3%; thêm kịch bản sản lượng 50% và 70%; các mục 2–4 ở bảng trên nếu được duyệt |
| DứaTex OS | Đổi nhãn "Lãi gộp/kg" trên `/dieu-hanh` thành "Số dư đảm phí/kg" |

## 7. Câu hỏi khó cần tập trả lời (mỗi người phụ trách phần mình)

1. "Tại sao VietFiber cần DứaTex mà không nhận thẳng 30 tỷ?" → VietFiber bán công nghệ và máy; mở vùng nguyên liệu và đầu ra là việc tốn người và thời gian. DứaTex là khách mua máy mini và gói 25 tỷ, nên tác giả có doanh thu mà không phải gánh rủi ro thị trường.
2. "Nếu đối thủ cũng đặt máy tại vùng trồng?" → Lợi thế là hợp đồng hợp tác xã, dữ liệu lô và quan hệ khách hàng, chứ không phải bản thân cái máy.
3. "Chậm 6–12 tháng thì sao?" → Mô hình chưa chạy kịch bản này. Cần chạy trước ngày thi, hoặc trả lời thẳng là đang tính.
4. "Số liệu CO₂, QC xác thực thế nào?" → Phiếu thử phòng thí nghiệm gắn vào hồ sơ lô; QR chỉ dẫn tới hồ sơ, không tự chứng minh dữ liệu là đúng.

## 8. Sau khi duyệt

Clone giọng bằng VoiceStudio → đọc từng câu → kiểm chữ bằng Whisper → quay demo theo bảng ở cảnh 10 → dựng → xuất MP4 1080p.
