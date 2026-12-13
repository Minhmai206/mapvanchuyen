# Điều phối đội xe dân sự

## Chạy ứng dụng trên Windows

1. Cài Node.js 18 trở lên.
2. Mở PowerShell trong thư mục dự án.
3. Điền `TOMTOM_API_KEY` và `GROQ_API_KEY` trong file `.env`; model Groq mặc định là `openai/gpt-oss-20b`. Tính năng AI tra cứu web nguồn chính thức cần thêm `BRAVE_SEARCH_API_KEY`.
4. Chạy `node server.js` (khởi động lại sau mỗi lần đổi key).
5. Mở `http://127.0.0.1:8765` trong trình duyệt để dùng đầy đủ tính năng.

Nếu mở bằng Live Server hoặc `file://`, ứng dụng vẫn thử gọi trực tiếp Open-Meteo và OSRM cho geocoding/định tuyến cơ bản. Phân tích giao thông, hạ tầng, trạm nhiên liệu và AI cần `node server.js`. Máy chủ chỉ lắng nghe trên máy của bạn (`127.0.0.1`), không ghi key vào log; `.env` chỉ được đọc bởi máy chủ và bị loại khỏi Git. Khi đặt key trong `.env`, chúng không được gửi xuống trình duyệt.

## Triển khai lên Vercel

Ứng dụng dùng một Vercel Function tại `api/index.mjs`; rewrite trong `vercel.json` chuyển mọi đường dẫn `/api/*` tới function này và giữ lại endpoint/query gốc. Phần giao diện tĩnh được phục vụ từ `index.html`. `server.js` xuất handler dùng chung và chỉ mở máy chủ cục bộ khi chạy trực tiếp bằng Node. Function được đặt thời lượng tối đa 60 giây để phục vụ các truy vấn bản đồ có fallback.

Import repo GitHub vào Vercel, dùng cấu hình framework Other và giữ root directory ở thư mục dự án. Không cần build command riêng. Thêm `TOMTOM_API_KEY`, `GROQ_API_KEY`, `BRAVE_SEARCH_API_KEY` và tùy chọn `GROQ_MODEL` trong Project Settings → Environment Variables cho các môi trường cần dùng. Brave key dùng cho AI tra cứu web nguồn chính thức; tạo key tại [Brave Search API](https://brave.com/search/api/). Trang hiện công bố tối đa 20 USD tín dụng gọi miễn phí mỗi tháng; hạn mức/điều khoản có thể thay đổi. Không tải `.env` lên GitHub. Trình duyệt kiểm tra `/api/health` trên cùng origin, kể cả tên miền Vercel; nếu endpoint không phản hồi thì cần kiểm tra deployment và rewrite trong `vercel.json`. Sau deploy, kiểm tra `/api/health`, `/api/config`, tìm tuyến, giao thông, trạm nhiên liệu và AI; các dịch vụ bên ngoài vẫn cần key hợp lệ và có thể bị giới hạn theo gói.

## Giao thông trực tiếp

Ứng dụng chỉ tô màu các đoạn giao thông đã nhận được dữ liệu trên tuyến đang chọn; không bật lớp giao thông toàn bản đồ. Khi có khóa hợp lệ, xe con dùng chế độ định tuyến ô tô; xe tải nặng/siêu trường dùng chế độ xe tải và áp dụng tải trọng, chiều cao. Tối đa ba phương án được tính, tuyến nhanh nhất hiển thị trước. Cao tốc không bị loại trừ, nhưng cũng không bị ép buộc nếu phương án khác nhanh/phù hợp hơn. Nếu dịch vụ định tuyến theo loại xe không dùng được, ứng dụng dùng tuyến dự phòng và cảnh báo rằng tải trọng/chiều cao có thể chưa được lọc. Dữ liệu tốc độ và thời gian dự kiến lấy từ dịch vụ giao thông trực tiếp. Tra cứu trạm dùng dịch vụ tìm kiếm, sau đó dự phòng bằng dữ liệu bản đồ. Tạo key tại [MyTomTom API Keys](https://my.tomtom.com/keys), bật quyền Traffic, Routing và Search trong project, rồi điền key vào `TOMTOM_API_KEY` trong `.env`. Có thể nhập key trong ứng dụng làm phương án thay thế; key đó chỉ lưu trong local storage của trình duyệt. Không chép key vào mã nguồn hoặc commit. Key đã chia sẻ trong chat/email cần được thu hồi và thay mới. Giới hạn miễn phí và điều khoản có thể thay đổi; kiểm tra bảng [TomTom pricing](https://docs.tomtom.com/pricing).

Key giả lập không thể xác thực. Khi TomTom trả về 401/403, ứng dụng báo rõ lỗi xác thực và dừng các truy vấn Flow còn lại để tránh lặp request bằng key không hợp lệ.

## Nhiều điểm dừng và hồ sơ xe

Thêm tối đa 8 điểm dừng trung gian giữa A và B, rồi dùng nút mũi tên để đổi thứ tự hoặc gọi chức năng tối ưu. Chức năng tối ưu dùng OSRM Trip để đề xuất thứ tự theo quãng đường; thứ tự này không xét kích thước xe hay giao thông trực tiếp. Sau khi tìm các phương án, bản đồ và chỉ dẫn chỉ hiện khi chọn một tuyến, và chỉ vẽ tuyến đã chọn. Nếu TomTom được cấu hình, tuyến được tính theo thông số xe tải mà dịch vụ hỗ trợ. Hãy kiểm tra tuyến thực tế trước khi khởi hành.

Hồ sơ phương tiện được lưu trong `localStorage` của trình duyệt trên thiết bị hiện tại; hồ sơ không đồng bộ lên máy chủ hoặc thiết bị khác. Hồ sơ lưu loại xe, tải trọng, chiều cao và thông số nhiên liệu; hồ sơ đã lưu xuất hiện trực tiếp trong danh sách “Loại phương tiện”.

## Trợ lý AI

Trợ lý AI xuất hiện trong chi tiết tuyến sau khi chọn tuyến. Sau khi kiểm tra nhiên liệu, ứng dụng tự thu thập giao thông và công trình nếu chưa có dữ liệu, rồi tổng hợp báo cáo chuyến đi. Báo cáo có quãng đường, thời gian, lộ trình, tốc độ trung bình ước tính hoặc mẫu tốc độ trực tiếp nếu có, kế hoạch nhiên liệu và lưu ý từ dữ liệu công trình. Có thể tạo lại báo cáo bằng nút tương ứng. Các nút tóm tắt công trình và nhiên liệu gửi cho AI những dữ liệu đã tải; AI không tự tạo điểm trên bản đồ hoặc thay đổi tuyến. Câu hỏi và thông tin tuyến đã tổng hợp được gửi tới dịch vụ AI; tọa độ GPS không được gửi. Phản hồi AI được làm sạch định dạng Markdown, nhưng AI có thể sai và không thay thế biển báo hoặc xác minh thực địa. Chỉ cần điền `GROQ_API_KEY` trong `.env`; có thể đổi model bằng `GROQ_MODEL`.

Bấm một tên đường trong danh sách để mở dữ liệu OSM, sau đó chọn “AI tra cứu nguồn chính thức” để tìm kết quả web từ các tên miền `.gov.vn` và `chinhphu.vn`. Ứng dụng gửi tên đường (không gửi tọa độ tuyến) tới Brave Search API và dùng Groq tổng hợp các đoạn trích; nguồn và liên kết được hiển thị để đối chiếu. Tra cứu này cần cả `BRAVE_SEARCH_API_KEY` và `GROQ_API_KEY`. Nếu không tìm thấy nguồn có số đo đúng công trình/đoạn đường thì hệ thống phải báo chưa xác minh, không suy ra số đo từ quy định chung. Kết quả tìm kiếm/AI không thay thế hồ sơ kỹ thuật, biển báo hoặc xác nhận của đơn vị quản lý.

## Nguồn dữ liệu và giới hạn

- Bản đồ: Leaflet, MapLibre GL JS và ô bản đồ OpenStreetMap (cần ghi công OpenStreetMap).
- Địa điểm: Open-Meteo; tuyến cơ sở: OSRM.
- Tên đường và chiều dài từng đoạn: các bước chỉ dẫn từ dịch vụ định tuyến. Cầu, hầm, công trình đang thi công, giao cắt đường sắt và kích thước có gắn thẻ được tra từ OpenStreetMap/Overpass; khi Overpass lỗi, chi tiết tên đường dùng Photon/OpenStreetMap dự phòng. Điểm nghỉ tìm qua Photon với Overpass dự phòng, lọc gần tuyến tối đa 2 km và hiển thị khoảng lệch. Đây là dữ liệu cộng đồng có thể thiếu, cũ hoặc chưa xác minh; chiều rộng/chiều cao không có dữ liệu không đồng nghĩa là không có giới hạn. Luôn đối chiếu biển báo và nguồn chính thức trước khi đi.
- Bấm tên đường trong danh sách để tra thẻ OSM khớp tên và gần tuyến, xem liên kết tới đối tượng nguồn. Kết quả Photon gần tuyến nhưng không khớp chính xác tên được ghi là ứng viên và không gán số đo. [Cổng Cục Đường bộ Việt Nam](https://drvn.gov.vn/) là cổng thông tin; [Thông tư 12/2025/TT-BXD](https://vanban.chinhphu.vn/?classid=1&docid=214491&orggroupid=4&pageid=27160) quy định khổ giới hạn/tải trọng, nhưng không phải API dữ liệu tọa độ kích thước từng công trình. Ứng dụng chưa kết nối cơ sở dữ liệu chính thức theo tuyến; không thể cam kết OSM là số liệu chuẩn/pháp lý.
- Nhiên liệu được ước tính từ mức tiêu hao và dự trữ đã nhập. Nếu đủ nhiên liệu để đến đích mà vẫn giữ mức dự trữ, trạm không được truy vấn hoặc hiển thị. Nếu thiếu, ứng dụng chỉ xét trạm có tên nằm trong tầm nhiên liệu còn lại ước tính; ưu tiên trạm bám tuyến, không hiển thị trạm ngoài tầm. AI xếp hạng tối đa ba trạm, còn khi AI không khả dụng ứng dụng dùng thứ tự dự phòng theo độ bám tuyến và quãng tiếp cận ước tính. Bấm tên trạm trong danh sách để đưa bản đồ tới vị trí đó. Khoảng cách tiếp cận trạm ngoài tuyến là ước tính đường vòng từ khoảng cách bản đồ, không thay thế chỉ đường thực tế.
- Giao thông thời gian thực yêu cầu TomTom key và kết nối Internet. Flow được lấy tại thời điểm phân tích; thời gian đi cho giờ xuất phát tương lai là ước tính của dịch vụ, không phải dự báo bảo đảm.
- Mức tiêu hao, nhiên liệu hiện có, dung tích bình và dự trữ là dữ liệu do người dùng nhập; kết quả không thay thế số đo thực tế hoặc xác minh tuyến đường.
