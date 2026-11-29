# MurMur API — Codebase Memory

> **Stack**: ASP.NET Core 8 · PostgreSQL (EF Core Npgsql) · SignalR · Supabase Storage · Brevo Email · JWT Auth · OTP · Rate Limiting

---

## 1. Architecture Overview

```
MurMur.API/
├── Controllers/      # HTTP entry points
├── Models/           # EF Core entities
├── DTOs/             # Request / Response shapes (by domain)
├── Services/         # Business logic (interface + impl)
├── Hubs/             # SignalR ChatHub
├── Middleware/       # XuLyLoiMiddleware (global error handler)
├── Helpers/          # NgoaiLeNghiepVu, TenNhomSignalR, SuKienChat
├── Options/          # CauHinhJwt, CauHinhBrevo, CauHinhOtp, CauHinhSupabase
└── Data/             # AppDbContext
```

**Base URL (dev)**: `http://localhost:5173` (frontend) ↔ `https://localhost:xxxx` (API)  
**CORS Policy**: `MurMurFrontend` — allows `http://localhost:5173` with credentials.  
**SignalR Hub**: `GET /hubs/chat` (requires JWT Bearer)  
**Health**: `GET /health` · `GET /ready`

---

## 2. Authentication — `api/xac-thuc`

### Flow

1. `POST /api/xac-thuc/dang-ky/gui-otp` → send OTP to email
2. `POST /api/xac-thuc/dang-ky/xac-thuc-otp` → verify OTP → account created
3. `POST /api/xac-thuc/dang-nhap` → returns `AccessToken` + `NguoiDung`
4. `GET /api/xac-thuc/toi` _[Authorize]_ → current user

### Request DTOs

```
DangKyOtpDTO    { TenDangNhap, DiaChiEmail, HoTen, MatKhau, XacNhanMatKhau }
XacThucOtpDTO   { DiaChiEmail, MaOtp }  // 6-digit numeric
DangNhapDTO     { DiaChiEmail, MatKhau }
```

### Response DTOs

```
KetQuaDangNhapDTO { AccessToken, ThoiDiemHetHan, NguoiDung: NguoiDungXacThucDTO }
NguoiDungXacThucDTO { MaNguoiDung, TenDangNhap, DiaChiEmail, HoTen, VaiTro, DuongDanAnhDaiDien? }
```

**JWT Claim**: `ma_nguoi_dung` (Guid) · fallback: `sub`

---

## 3. User — `api/nguoi-dung`

| Method | Endpoint                           | Auth     | Description                    |
| ------ | ---------------------------------- | -------- | ------------------------------ |
| GET    | `/api/nguoi-dung/tim-kiem?q=`      | Optional | Search users                   |
| GET    | `/api/nguoi-dung/{tenDangNhap}`    | Optional | Public profile                 |
| PUT    | `/api/nguoi-dung/toi/ho-so`        | ✓        | Update profile                 |
| PUT    | `/api/nguoi-dung/toi/anh-dai-dien` | ✓        | Upload avatar (multipart, 6MB) |
| PUT    | `/api/nguoi-dung/toi/anh-bia`      | ✓        | Upload cover (multipart, 6MB)  |
| DELETE | `/api/nguoi-dung/toi/anh-dai-dien` | ✓        | Remove avatar                  |
| DELETE | `/api/nguoi-dung/toi/anh-bia`      | ✓        | Remove cover                   |

```
HoSoNguoiDungDTO { MaNguoiDung, TenDangNhap, HoTen, TieuSu?, AnhDaiDienUrl?, AnhBiaUrl?,
                   NgayThamGia, SoNguoiTheoDoi, SoDangTheoDoi, LaTaiKhoanCuaToi, DangTheoDoi }
```

---

## 4. Posts — `api/bai-viet`

| Method | Endpoint                                           | Auth     | Description                                 |
| ------ | -------------------------------------------------- | -------- | ------------------------------------------- |
| POST   | `/api/bai-viet`                                    | ✓        | Create post (multipart, 35MB, images array) |
| GET    | `/api/bai-viet/bang-tin?trang=1&kichThuocTrang=10` | ✓        | News feed                                   |
| GET    | `/api/bai-viet/nguoi-dung/{tenDangNhap}`           | Optional | User posts                                  |
| GET    | `/api/bai-viet/{maBaiViet:guid}`                   | Optional | Post detail                                 |
| PUT    | `/api/bai-viet/{maBaiViet:guid}`                   | ✓        | Update content                              |
| DELETE | `/api/bai-viet/{maBaiViet:guid}`                   | ✓        | Soft-delete                                 |

```
BaiVietResponseDTO {
  MaBaiViet, NoiDung?, NgayTao, NguoiDang: NguoiDungDTO,
  DanhSachAnh: [{ MaAnh, DuongDanAnh, ThuTuHienThi }],
  SoLuotThich, SoBinhLuan, SoLuotChiaSe,
  DaThich, DaChiaSeLai, TongSoCamXuc, BieuTuongCamXucCuaToi?,
  ThongKeCamXuc: [{ BieuTuong, SoLuong }]
}
```

---

## 5. Interactions

### Comments

- `POST /api/bai-viet/{id}/binh-luan` — `TaoBinhLuanDTO { NoiDung, MaBinhLuanCha? }`
- `GET /api/bai-viet/{id}/binh-luan` — threaded with `CacCauTraLoi[]`
- `PUT /api/binh-luan/{id}` · `DELETE /api/binh-luan/{id}`

### Likes/Reactions

- `POST /api/bai-viet/{id}/thich` — body `{ bieuTuong }` (emoji string)
- `DELETE /api/bai-viet/{id}/thich` — unlike

### Shares

- `POST /api/bai-viet/{id}/chia-se` · `DELETE /api/chia-se/{id}`

---

## 6. Follow — `api/theo-doi`

- `POST /api/theo-doi/{tenDangNhap}` → follow
- `DELETE /api/theo-doi/{tenDangNhap}` → unfollow
- `GET /api/theo-doi/{tenDangNhap}/nguoi-theo-doi` → followers
- `GET /api/theo-doi/{tenDangNhap}/dang-theo-doi` → following

---

## 7. Notifications — `api/thong-bao` _(Authorize)_

- `GET /api/thong-bao?chiChuaDoc=false` · `GET /api/thong-bao/chua-doc/dem`
- `PUT /api/thong-bao/{id}/da-doc` · `PUT /api/thong-bao/da-doc-tat-ca`
- `DELETE /api/thong-bao/{id}`

```
ThongBaoResponseDTO {
  MaThongBao, TenNguoiThucHien, HoTenNguoiThucHien, DuongDanAnhDaiDien?,
  LoaiThongBao, NoiDungHienThi, MaBaiViet?, MaBinhLuan?, DaDoc, NgayTao
}
```

---

## 8. Chat — `/hubs/chat` (SignalR) + REST

**Client → Server**: `GuiTinNhan`, `XoaTinNhan`, `CapNhatCamXucTinNhan`  
**Server → Client**: `NhanTinNhan`, `TinNhanBiXoa`, `CamXucTinNhanCapNhat`, `NguoiDungOnline`, `NguoiDungOffline`

REST: Create conv, list convs, get messages, add/remove members, leave group, update group info, mark-read.

---

## 9. Error Convention

```json
{ "thanh_cong": false, "thong_bao": "..." }
```

HTTP status set by `NgoaiLeNghiepVu.MaTrangThaiHttp`.

---

## 10. Frontend Integration Notes

| Concern          | Detail                                                         |
| ---------------- | -------------------------------------------------------------- |
| Auth header      | `Authorization: Bearer {accessToken}`                          |
| Token storage    | `localStorage["accessToken"]`                                  |
| SignalR connect  | `{ accessTokenFactory: () => token }`                          |
| Multipart upload | avatar/cover field name = `tep`; post images = `anh` (array)   |
| Pagination       | `trang` (1-based) + `kichThuocTrang`                           |
| Reactions        | free-form emoji unicode string in `bieuTuong` field            |
| Images base path | Supabase Storage public URL in `DuongDanAnh` / `AnhDaiDienUrl` |
