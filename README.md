# CMS-decaf

Trang quản trị nội dung (CMS) cho hệ thống tra cứu pháp luật Việt Nam. Đây là một ứng dụng web **riêng biệt** với trang công khai [`decaf/`](../decaf) — cả hai cùng đọc/ghi dữ liệu thông qua backend dùng chung tại [`BE-decaf/my-node-app`](../BE-decaf/my-node-app).

## Chạy cục bộ

Yêu cầu backend (`BE-decaf/my-node-app`) đang chạy trước (mặc định `http://localhost:4790`).

```powershell
npm install
npm run dev     # http://localhost:5175
```

Đặt `VITE_API_URL` trong `.env.development` (hoặc biến môi trường khi build) nếu backend chạy ở địa chỉ khác.

## Tính năng

- **Nhận diện website**: chỉnh dòng giới thiệu và tên hiển thị cạnh logo trên trang công khai.
- **Mục nhanh**: thêm/sửa/xóa các mục hiển thị bên dưới ô tìm kiếm trang chủ, hoặc khôi phục về mặc định.
- **Văn bản pháp luật**: thêm/sửa/xóa văn bản pháp luật cùng danh sách điều khoản của từng văn bản.

Mọi thay đổi được lưu ngay trên backend và hiển thị tức thì trên trang công khai (sau khi tải lại trang).
