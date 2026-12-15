# Design Lab · So sánh hai giao diện khi làm cùng một việc

**Thử nhanh:** chọn `TU` trong [bộ đề VI/EN](design-cases.json), dựng hai bản rồi nhờ một người khác thử mượn sáo. Khi mạng lỗi, họ có biết mình đã mượn được chưa? Có thử lại mà không mượn trùng không? Ghi riêng kết quả thao tác và bản họ thích. Không cần CLI; số lỗi tự động hay số pixel đổi không trả lời được những câu hỏi này.

## Chuẩn bị một cặp

1. **Người điều phối** chốt trước mã đề, số lượt, hai phiên bản cần so (ghi commit hoặc phiên bản; có thể dùng bản không bật skill làm đối chứng). Chỉ thay skill. Một cặp để thăm dò; muốn xem thay đổi có lặp lại không, dựng ít nhất hai cặp độc lập mỗi đề. Giữ cả lượt hỏng, không chọn bản đẹp nhất.
2. **Giao đề:** trong JSON, tìm dòng `id` cần dùng. Gửi nguyên văn ba phần, mỗi phần một dòng: `context` theo `lang`, rồi `prompt` và `data` của đề đó. Ví dụ `TU` dùng `context.vi`. Không đưa cả kho mã, các đề khác, đáp án hay bản kia cho bên dựng. Giữ đề riêng, không dùng để tinh chỉnh skill. Nếu đề đã lộ, chỉ dùng để kiểm tra lại; thay tình huống và chốt đáp án mới trước lần so độc lập.
3. **Dựng riêng:** mỗi lượt dùng phiên mới, thư mục trống ngoài repo, chỉ nạp skill đã chọn. Giữ nguyên mô hình, thiết lập, công cụ, phông, tài nguyên, thời hạn (chẳng hạn 15 phút) và số lần được sửa. Không gợi ý thêm. Giữ tệp `index.html` cuối lượt hoặc ghi vì sao không có tệp.
4. **Giấu nguồn:** với mỗi cặp, tung đồng xu để gán nhãn `K` và `M`. Giữ khóa riêng, ẩn đường dẫn, tác giả, lời giải thích và báo cáo kiểm tra. Cho xem từng bản ở kích thước thật, không ghép hai ảnh thu nhỏ. Đổi thứ tự K–M/M–K giữa người thử. Tự xem bản mình dựng thì ghi *tự kiểm*, không gọi là đánh giá mù.

## Kịch bản dành riêng cho người điều phối

Mở từng bản từ đầu trong môi trường thử cách ly, ngắt mạng, cùng trình duyệt, ngôn ngữ và mức thu phóng 100%. Trước khi giao việc, hỏi **“Bạn nhìn vào đâu trước? Trang này giúp bạn làm gì?”** Ghi nguyên lời. Chỉ dùng lần gặp đề đầu tiên để đo khả năng nhận biết; ở bản sau người thử có thể đã nhớ đáp án.

Đọc từng bước trong cột **Lời giao việc**, không gợi ý nút bấm. Làm trọn lượt ở **1280×800** chỉ bằng phím. Mở lại từ đầu ở **390×844** bằng cảm ứng; tại **↔** thu còn **320×640** không tải lại, làm tiếp rồi mở rộng lại. Ghi rõ nếu giả lập. Kiểm tra lựa chọn còn nguyên, chữ và dấu không bị cắt, trang không cuộn ngang và khi nhấn Tab vẫn thấy mục đang nhận phím.

| Đề | Lời giao việc (↔ không đọc) | Mốc đối chiếu và điều phải giữ | Chi tiết cần xem trên hai bản |
|---|---|---|---|
| `BEP` · mở | Nấu cho 6 người. Đọc lượng từng thứ. Thử tăng quá 12 phần ↔ rồi về 6. | Cả hai lần: 900 g khoai, 120 ml sữa, 30 g bơ. Không chấp nhận 13 phần; vẫn nướng 180 °C, 25 phút. | Khi số dài ra, có đọc nhầm lượng của dòng bên cạnh? |
| `RAIN` · mở | Trời mưa. Bạn đến đâu, lúc mấy giờ? ↔ Nếu trời khô lại thì sao? Ngày nào, vé bao nhiêu? | Chuyển sang Rain: Glass Hall 18:45. Quay về Dry: Mill Yard 19:30. Cả hai cùng ngày 9/5, miễn phí. | Hình và chữ gợi đêm diễu hành ra sao? Có lấn át giờ mới? |
| `LOOM` · ràng buộc | Tô thêm B2 rồi D3. ↔ D3 là nhầm, hãy hoàn tác bước vừa làm. | Số hạt tối 3 → 4 → 5 → 4. Còn đúng A1, B2, C3, F4. Ở 320 px thấy đủ lưới và tọa độ. | Có nhầm ô đang nhận phím với hạt đã tô? Phân biệt được ngoài màu sắc không? |
| `TU` · ràng buộc | Mượn sáo S-60. ↔ Nếu báo lỗi, thử lại bằng hai lần nhấn nhanh. | Sau lỗi đầu: còn 2, chỉ Đ-09 đang được mượn, vẫn chọn S-60. Sau thử lại: còn đúng S-06, danh sách có Đ-09 và đúng một dòng S-60. | Lúc báo lỗi, có nhận ra ngay S-60 hay dễ đọc thành S-06? |
| `CUT` · minh họa | Xem một lượt. Đoạn nào được giữ, bản mới dài bao lâu? Xem lại, dừng giữa chừng ↔ rồi xem tiếp. | Giữ 00:03–00:09 của bản 12 giây, còn 6 giây. Dừng phải đứng hình, tiếp tục từ chỗ dừng. Xem lại một vòng không ngắt, đối chiếu nhịp 6 giây và khung cuối. | Ở 720 và 320 px, theo được đoạn sóng từ lúc chọn tới lúc cắt? Bật giảm chuyển động rồi mở lại: hình tĩnh phải cho biết cả trước và sau. |

## Chốt phiếu trước khi mở khóa

- **Tác vụ:** ghi đúng/sai từng mốc, có tự phục hồi không và số lần phải sửa do chọn nhầm *ngoài* các bước cố ý trong đề. Không chạy được do lỗi bản dựng, sai dữ liệu, mất việc đã làm hoặc không thể hoàn tất/phục hồi ở một cỡ hay cách nhập là **lỗi chặn**. Ghi cách tái hiện. Thiếu thiết bị hoặc thiếu bằng chứng là **chưa kiểm**, không phải hòa.
- **Thiết kế:** sau khi thử cả hai, hỏi: “Bạn thích dùng bản nào cho việc này? Chi tiết nào giúp bạn nhận ra điều vừa thay đổi? Nếu che tên, chi tiết nào vẫn gợi đúng chủ đề?” Mỗi người tự ghi `K / M / hòa / chưa đủ bằng chứng`, kèm vùng cụ thể trên ảnh hoặc thời điểm trong đoạn quay và tác dụng của nó. Không ép chọn khi không thấy khác biệt đáng kể.
- **Đọc kết quả:** chốt phiếu rồi mới giải mã. Còn mốc chưa kiểm thì chưa kết luận cho cả cặp. Bản có lỗi chặn không thể thắng nhờ đẹp; nếu cả hai đều có, ghi *cả hai bị chặn*. Chỉ gọi là tiến bộ về tác vụ khi đạt thêm mốc hoặc cùng đạt mà ít phải sửa do chọn nhầm hơn, không mất mốc cũ, không vi phạm đề và không tệ đi ở cỡ khác. Bằng nhau thì hòa; trái chiều thì nêu rõ đánh đổi. Nếu chỉ đổi sở thích, nói đúng là sở thích.

Tổng hợp **từng đề**: số cặp đã dựng/dự kiến, lỗi chặn từng bản, mốc tiến/lùi theo cỡ, số phiếu mỗi bên, hòa, chưa kiểm và lý do bất đồng. Không tính nhiều cỡ của cùng người như nhiều phiếu. Không suy rộng ra người dùng thật từ vài lượt này.

### Mẫu ghi ngoài repo

```text
Đề / lượt / ngày | nội dung đề đã gửi | mô hình, thiết lập, công cụ, giới hạn và thời gian dựng
Khóa riêng: nhãn → phiên bản, tệp hoặc lỗi dựng
Người thử (mã) / thứ tự / nhãn | trình duyệt, ngôn ngữ, cỡ, zoom, đầu vào, giảm chuyển động
Ấn tượng đầu | bước → mong đợi → thực thấy | tự phục hồi? | số lần sửa nhầm | mất gì / lỗi chặn / chưa kiểm
Ảnh đầu, lỗi, sau sửa theo cỡ hoặc đoạn quay + mốc thời gian | phiếu thiết kế và lý do | đối chiếu tác vụ sau giải mã
```

**Minh họa giả định một dòng, không phải kết quả thử:** `LOOM · K · 320×640 · chạm | Hoàn tác D3 → mong còn 4 hạt → giả sử chỉ còn A1, C3, F4 | mất cả B2, lỗi chặn | cần đoạn quay từ lúc tô B2 đến sau hoàn tác, chưa có tệp`.
