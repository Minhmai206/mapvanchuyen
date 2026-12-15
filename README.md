# Điều phối đội xe dân sự

## Chạy ứng dụng trên Windows

1. Cài Node.js 18 trở lên.
2. Mở PowerShell trong thư mục dự án.
3. Điền `TOMTOM_API_KEY` và `GROQ_API_KEY` trong file `.env`; model Groq mặc định là `openai/gpt-oss-20b`. AI tra cứu chiều rộng/chiều cao dùng tìm kiếm web tích hợp của Groq, không cần khóa Brave riêng.
4. Chạy `node server.js` (khởi động lại sau mỗi lần đổi key).
5. Mở `http://127.0.0.1:8765` trong trình duyệt để dùng đầy đủ tính năng.

Nếu mở bằng Live Server hoặc `file://`, ứng dụng vẫn thử gọi trực tiếp Open-Meteo và OSRM cho geocoding/định tuyến cơ bản. Phân tích giao thông, hạ tầng, trạm nhiên liệu và AI cần `node server.js`. Máy chủ chỉ lắng nghe trên máy của bạn (`127.0.0.1`), không ghi key vào log; `.env` chỉ được đọc bởi máy chủ và bị loại khỏi Git. Khi đặt key trong `.env`, chúng không được gửi xuống trình duyệt.

## Triển khai lên Vercel

Ứng dụng dùng một Vercel Function tại `api/index.mjs`; rewrite trong `vercel.json` chuyển mọi đường dẫn `/api/*` tới function này và giữ lại endpoint/query gốc. Phần giao diện tĩnh được phục vụ từ `index.html`. `server.js` xuất handler dùng chung và chỉ mở máy chủ cục bộ khi chạy trực tiếp bằng Node. Function được đặt thời lượng tối đa 60 giây để phục vụ các truy vấn bản đồ có fallback.

Import repo GitHub vào Vercel, dùng cấu hình framework Other và giữ root directory ở thư mục dự án. Không cần build command riêng. Thêm `TOMTOM_API_KEY`, `GROQ_API_KEY` và tùy chọn `GROQ_MODEL` trong Project Settings → Environment Variables cho các môi trường cần dùng. AI tra cứu đường sử dụng browser search tích hợp của Groq, không cần `BRAVE_SEARCH_API_KEY`. Không tải `.env` lên GitHub. Trình duyệt kiểm tra `/api/health` trên cùng origin, kể cả tên miền Vercel; nếu endpoint không phản hồi thì cần kiểm tra deployment và rewrite trong `vercel.json`. Sau deploy, kiểm tra `/api/health`, `/api/config`, tìm tuyến, giao thông, trạm nhiên liệu và AI; các dịch vụ bên ngoài vẫn cần key hợp lệ và có thể bị giới hạn theo gói.

## Giao thông trực tiếp

Ứng dụng chỉ tô màu các đoạn giao thông đã nhận được dữ liệu trên tuyến đang chọn; không bật lớp giao thông toàn bản đồ. Khi có khóa hợp lệ, xe con dùng chế độ định tuyến ô tô; xe tải nặng/siêu trường dùng chế độ xe tải và áp dụng tải trọng, chiều cao. Tối đa ba phương án được tính, tuyến nhanh nhất hiển thị trước. Cao tốc không bị loại trừ, nhưng cũng không bị ép buộc nếu phương án khác nhanh/phù hợp hơn. Nếu dịch vụ định tuyến theo loại xe không dùng được, ứng dụng dùng tuyến dự phòng và cảnh báo rằng tải trọng/chiều cao có thể chưa được lọc. Dữ liệu tốc độ và thời gian dự kiến lấy từ dịch vụ giao thông trực tiếp. Tra cứu trạm dùng dịch vụ tìm kiếm, sau đó dự phòng bằng dữ liệu bản đồ. Tạo key tại [MyTomTom API Keys](https://my.tomtom.com/keys), bật quyền Traffic, Routing và Search trong project, rồi điền key vào `TOMTOM_API_KEY` trong `.env`. Có thể nhập key trong ứng dụng làm phương án thay thế; key đó chỉ lưu trong local storage của trình duyệt. Không chép key vào mã nguồn hoặc commit. Key đã chia sẻ trong chat/email cần được thu hồi và thay mới. Giới hạn miễn phí và điều khoản có thể thay đổi; kiểm tra bảng [TomTom pricing](https://docs.tomtom.com/pricing).

Key giả lập không thể xác thực. Khi TomTom trả về 401/403, ứng dụng báo rõ lỗi xác thực và dừng các truy vấn Flow còn lại để tránh lặp request bằng key không hợp lệ.

## Nhiều điểm dừng và hồ sơ xe

Thêm tối đa 8 điểm dừng trung gian giữa A và B, rồi dùng nút mũi tên để đổi thứ tự hoặc gọi chức năng tối ưu. Chức năng tối ưu dùng OSRM Trip để đề xuất thứ tự theo quãng đường; thứ tự này không xét kích thước xe hay giao thông trực tiếp. Sau khi tìm các phương án, bản đồ và chỉ dẫn chỉ hiện khi chọn một tuyến, và chỉ vẽ tuyến đã chọn. Nếu TomTom được cấu hình, tuyến được tính theo thông số xe tải mà dịch vụ hỗ trợ. Hãy kiểm tra tuyến thực tế trước khi khởi hành.

Hồ sơ phương tiện được lưu trong `localStorage` của trình duyệt trên thiết bị hiện tại; hồ sơ không đồng bộ lên máy chủ hoặc thiết bị khác. Hồ sơ lưu loại xe, tải trọng, chiều cao và thông số nhiên liệu; hồ sơ đã lưu xuất hiện trực tiếp trong danh sách “Loại phương tiện”.

## Lưu và chia sẻ lộ trình

Sau khi tìm tuyến và chọn phương án, nhập tên rồi bấm “Lưu tuyến đang chọn và tạo mã”. Danh sách tên/mã được lưu trên thiết bị hiện tại; mã `RT1-...` chứa điểm đi, điểm đến, các điểm dừng, thời gian xuất phát và thông số xe để có thể sao chép sang thiết bị khác. Nhập mã vào ô tải lộ trình để tính lại tuyến, tự chọn phương án phù hợp nhất với tuyến đã lưu và mở toàn bộ chỉ dẫn. Vì mã lưu thông tin đầu vào chứ không phải bản chụp tuyến đường, kết quả có thể thay đổi nếu dữ liệu hoặc dịch vụ định tuyến thay đổi.

## Trợ lý AI

Trợ lý AI xuất hiện trong chi tiết tuyến sau khi chọn tuyến. Báo cáo chuyến đi tổng hợp quãng đường, thời gian, lộ trình, giao thông và nhiên liệu đã tải. Câu hỏi cùng dữ liệu tuyến đã tổng hợp được gửi tới dịch vụ AI; tọa độ GPS không được gửi. AI không tự tạo điểm trên bản đồ hoặc thay đổi tuyến. Phản hồi có thể sai và không thay thế biển báo hoặc xác minh thực địa. Chỉ cần điền `GROQ_API_KEY` trong `.env`; có thể đổi model bằng `GROQ_MODEL`.

Bấm tên đường trong danh sách để AI tra cứu chiều rộng mặt đường và chiều cao tĩnh không bằng Groq Browser Search (`openai/gpt-oss-20b`). Chỉ hiển thị số đo có URL nguồn chính thức; nếu không tìm được số đo, giao diện trả về “Dữ liệu chưa được cập nhật trên hệ thống quốc gia.” Ứng dụng chỉ gửi tên đường, không gửi tọa độ tuyến. Cần `GROQ_API_KEY`, không cần `BRAVE_SEARCH_API_KEY`. Thông tin AI có thể sai, hãy mở nguồn và xác minh trước khi sử dụng.

## Nguồn dữ liệu và giới hạn

- Bản đồ: Leaflet, MapLibre GL JS và ô bản đồ OpenStreetMap (cần ghi công OpenStreetMap).
- Địa điểm: Open-Meteo; tuyến cơ sở: OSRM. Tên đường và chiều dài từng đoạn lấy từ bước chỉ dẫn tuyến. Điểm dừng nghỉ tìm qua Photon với Overpass dự phòng, lọc gần tuyến tối đa 2 km và hiển thị khoảng lệch.
- Chiều rộng/chiều cao đường, cầu và hầm được tra riêng bằng AI từ các trang chính thức được tìm thấy; ứng dụng không còn hiển thị các thẻ OSM/Overpass hoặc thông báo lỗi của những truy vấn đó trong chi tiết đường. Nếu không có số đo kèm nguồn, ứng dụng báo chưa được cập nhật trên hệ thống quốc gia. Cổng [Cục Đường bộ Việt Nam](https://drvn.gov.vn/) và [Thông tư 12/2025/TT-BXD](https://vanban.chinhphu.vn/?classid=1&docid=214491&orggroupid=4&pageid=27160) không thay thế bộ dữ liệu đo đạc theo từng đoạn đường.
- Nhiên liệu được ước tính từ mức tiêu hao và dự trữ đã nhập. Nếu đủ nhiên liệu để đến đích mà vẫn giữ mức dự trữ, trạm không được truy vấn hoặc hiển thị. Nếu thiếu, ứng dụng chỉ xét trạm có tên nằm trong tầm nhiên liệu còn lại ước tính; ưu tiên trạm bám tuyến, không hiển thị trạm ngoài tầm. AI xếp hạng tối đa ba trạm, còn khi AI không khả dụng ứng dụng dùng thứ tự dự phòng theo độ bám tuyến và quãng tiếp cận ước tính. Bấm tên trạm trong danh sách để đưa bản đồ tới vị trí đó. Khoảng cách tiếp cận trạm ngoài tuyến là ước tính đường vòng từ khoảng cách bản đồ, không thay thế chỉ đường thực tế.
- Giao thông thời gian thực yêu cầu TomTom key và kết nối Internet. Flow được lấy tại thời điểm phân tích; thời gian đi cho giờ xuất phát tương lai là ước tính của dịch vụ, không phải dự báo bảo đảm.
- Mức tiêu hao, nhiên liệu hiện có, dung tích bình và dự trữ là dữ liệu do người dùng nhập; kết quả không thay thế số đo thực tế hoặc xác minh tuyến đường.
