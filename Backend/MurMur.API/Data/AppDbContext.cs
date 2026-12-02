using Microsoft.EntityFrameworkCore;
using MurMur.API.Models;
using MurMur.API.Data.Configurations;

namespace MurMur.API.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> tuyChon)
        : base(tuyChon)
    {
    }

    public DbSet<NguoiDung> NguoiDungs { get; set; }
    public DbSet<BaiViet> BaiViets { get; set; }
    public DbSet<AnhBaiViet> AnhBaiViets { get; set; }
    public DbSet<BinhLuan> BinhLuans { get; set; }
    public DbSet<CamXucBinhLuan> CamXucBinhLuans { get; set; }
    public DbSet<LuotThichBaiViet> LuotThichBaiViets { get; set; }
    public DbSet<LuotChiaSeBaiViet> LuotChiaSeBaiViets { get; set; }
    public DbSet<LuotTheoDoi> LuotTheoDois { get; set; }
    public DbSet<CuocTroChuyen> CuocTroChuyens { get; set; }

    public DbSet<ThanhVienCuocTroChuyen> ThanhVienCuocTroChuyens { get; set; }

    public DbSet<TinNhan> TinNhans { get; set; }

    public DbSet<TepTinNhan> TepTinNhans { get; set; }

    public DbSet<CamXucTinNhan> CamXucTinNhans { get; set; }

    public DbSet<CuocGoi> CuocGois { get; set; }

    public DbSet<CuocGoiThanhVien> CuocGoiThanhViens { get; set; }
    public DbSet<ThongBao> ThongBaos { get; set; }
    public DbSet<PhienXacThucOtp> PhienXacThucOtps { get; set; }

    protected override void OnModelCreating(ModelBuilder moHinh)
    {
        base.OnModelCreating(moHinh);

        moHinh.ApplyConfiguration(new CauHinhNguoiDung());
        CauHinhBaiViet(moHinh);
        CauHinhAnhBaiViet(moHinh);
        CauHinhBinhLuan(moHinh);
        CauHinhCamXucBinhLuan(moHinh);
        CauHinhLuotThich(moHinh);
        CauHinhLuotChiaSe(moHinh);
        CauHinhLuotTheoDoi(moHinh);
        CauHinhCuocTroChuyen(moHinh);
        CauHinhThanhVienCuocTroChuyen(moHinh);
        CauHinhTinNhan(moHinh);
        CauHinhTepTinNhan(moHinh);
        CauHinhCamXucTinNhan(moHinh);
        CauHinhCuocGoi(moHinh);
        CauHinhCuocGoiThanhVien(moHinh);
        CauHinhThongBao(moHinh);
        CauHinhPhienOtp(moHinh);
    }

    //private static void CauHinhNguoiDung(ModelBuilder moHinh)
    //{
    //    var e = moHinh.Entity<NguoiDung>();
    //    e.ToTable("nguoi_dung", t =>
    //    {
    //        t.HasCheckConstraint("ck_nguoi_dung_ten_dang_nhap_thuong", "ten_dang_nhap = LOWER(ten_dang_nhap) AND ten_dang_nhap ~ '^[a-z0-9_]{3,50}$'");
    //        t.HasCheckConstraint("ck_nguoi_dung_email_chuan_hoa", "dia_chi_email = LOWER(BTRIM(dia_chi_email))");
    //        t.HasCheckConstraint("ck_nguoi_dung_ho_ten", "CHAR_LENGTH(BTRIM(ho_ten)) BETWEEN 1 AND 100");
    //        t.HasCheckConstraint("ck_nguoi_dung_vai_tro", "vai_tro IN ('nguoi_dung', 'quan_tri')");
    //    });
    //    e.HasKey(x => x.MaNguoiDung);
    //    e.Property(x => x.MaNguoiDung).HasColumnName("ma_nguoi_dung").HasColumnType("uuid").HasDefaultValueSql("gen_random_uuid()");
    //    e.Property(x => x.TenDangNhap).HasColumnName("ten_dang_nhap").HasMaxLength(50).IsRequired();
    //    e.Property(x => x.DiaChiEmail).HasColumnName("dia_chi_email").HasMaxLength(255).IsRequired();
    //    e.Property(x => x.HoTen).HasColumnName("ho_ten").HasMaxLength(100).IsRequired();
    //    e.Property(x => x.TieuSu).HasColumnName("tieu_su").HasMaxLength(500);
    //    e.Property(x => x.DuongDanAnhDaiDien).HasColumnName("duong_dan_anh_dai_dien");
    //    e.Property(x => x.DuongDanAnhBia).HasColumnName("duong_dan_anh_bia");
    //    e.Property(x => x.VaiTro).HasColumnName("vai_tro").HasMaxLength(30).HasDefaultValue("nguoi_dung");
    //    e.Property(x => x.DangHoatDong).HasColumnName("dang_hoat_dong").HasDefaultValue(true);
    //    e.Property(x => x.ThoiDiemXacThucEmail).HasColumnName("thoi_diem_xac_thuc_email").HasColumnType("timestamp with time zone");
    //    e.Property(x => x.NgayTao).HasColumnName("ngay_tao").HasColumnType("timestamp with time zone").HasDefaultValueSql("now()");
    //    e.Property(x => x.NgayCapNhat).HasColumnName("ngay_cap_nhat").HasColumnType("timestamp with time zone").HasDefaultValueSql("now()");
    //    e.Property(x => x.ThoiDiemTruyCapCuoi).HasColumnName("thoi_diem_truy_cap_cuoi").HasColumnType("timestamp with time zone");
    //    e.HasIndex(x => x.TenDangNhap).IsUnique().HasDatabaseName("uq_nguoi_dung_ten_dang_nhap");
    //    e.HasIndex(x => x.DiaChiEmail).IsUnique().HasDatabaseName("uq_nguoi_dung_dia_chi_email");
    //}

    private static void CauHinhBaiViet(ModelBuilder moHinh)
    {
        var e = moHinh.Entity<BaiViet>();
        e.ToTable("bai_viet", t =>
        {
            t.HasCheckConstraint("ck_bai_viet_noi_dung", "noi_dung IS NULL OR CHAR_LENGTH(BTRIM(noi_dung)) BETWEEN 1 AND 500");
            t.HasCheckConstraint("ck_bai_viet_trang_thai_xoa", "(da_xoa = FALSE AND thoi_diem_xoa IS NULL) OR (da_xoa = TRUE AND thoi_diem_xoa IS NOT NULL)");
        });
        e.HasKey(x => x.MaBaiViet);
        e.Property(x => x.MaBaiViet).HasColumnName("ma_bai_viet").HasColumnType("uuid").HasDefaultValueSql("gen_random_uuid()");
        e.Property(x => x.MaNguoiDung).HasColumnName("ma_nguoi_dung").HasColumnType("uuid");
        e.Property(x => x.NoiDung).HasColumnName("noi_dung").HasColumnType("text");
        e.Property(x => x.DaXoa).HasColumnName("da_xoa").HasDefaultValue(false);
        e.Property(x => x.NgayTao).HasColumnName("ngay_tao").HasColumnType("timestamp with time zone").HasDefaultValueSql("now()");
        e.Property(x => x.NgayCapNhat).HasColumnName("ngay_cap_nhat").HasColumnType("timestamp with time zone").HasDefaultValueSql("now()");
        e.Property(x => x.ThoiDiemXoa).HasColumnName("thoi_diem_xoa").HasColumnType("timestamp with time zone");
        e.HasOne(x => x.NguoiDung).WithMany(x => x.BaiViets).HasForeignKey(x => x.MaNguoiDung).OnDelete(DeleteBehavior.Restrict).HasConstraintName("fk_bai_viet_nguoi_dung");
        e.HasIndex(x => new { x.MaNguoiDung, x.NgayTao }).HasDatabaseName("ix_bai_viet_nguoi_dung_ngay_tao").HasFilter("da_xoa = FALSE");
        e.HasIndex(x => x.NgayTao).HasDatabaseName("ix_bai_viet_ngay_tao").HasFilter("da_xoa = FALSE");
    }

    private static void CauHinhAnhBaiViet(ModelBuilder moHinh)
    {
        var e = moHinh.Entity<AnhBaiViet>();
        e.ToTable("anh_bai_viet", t =>
        {
            t.HasCheckConstraint("ck_anh_bai_viet_loai_noi_dung", "loai_noi_dung IN ('image/jpeg', 'image/png', 'image/webp')");
            t.HasCheckConstraint("ck_anh_bai_viet_kich_thuoc", "kich_thuoc_byte > 0 AND kich_thuoc_byte <= 5242880");
            t.HasCheckConstraint("ck_anh_bai_viet_thu_tu", "thu_tu_hien_thi BETWEEN 1 AND 5");
        });
        e.HasKey(x => x.MaAnhBaiViet);
        e.Property(x => x.MaAnhBaiViet).HasColumnName("ma_anh_bai_viet").HasColumnType("uuid").HasDefaultValueSql("gen_random_uuid()");
        e.Property(x => x.MaBaiViet).HasColumnName("ma_bai_viet").HasColumnType("uuid");
        e.Property(x => x.DuongDanLuuTru).HasColumnName("duong_dan_luu_tru").HasColumnType("text").IsRequired();
        e.Property(x => x.LoaiNoiDung).HasColumnName("loai_noi_dung").HasMaxLength(100).IsRequired();
        e.Property(x => x.KichThuocByte).HasColumnName("kich_thuoc_byte");
        e.Property(x => x.ThuTuHienThi).HasColumnName("thu_tu_hien_thi");
        e.Property(x => x.NgayTao).HasColumnName("ngay_tao").HasColumnType("timestamp with time zone").HasDefaultValueSql("now()");
        e.HasOne(x => x.BaiViet).WithMany(x => x.AnhBaiViets).HasForeignKey(x => x.MaBaiViet).OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_anh_bai_viet_bai_viet");
        e.HasIndex(x => x.DuongDanLuuTru).IsUnique().HasDatabaseName("uq_anh_bai_viet_duong_dan_luu_tru");
        e.HasIndex(x => new { x.MaBaiViet, x.ThuTuHienThi }).IsUnique().HasDatabaseName("uq_anh_bai_viet_bai_viet_thu_tu");
        e.HasIndex(x => x.MaBaiViet).HasDatabaseName("ix_anh_bai_viet_ma_bai_viet");
    }

    private static void CauHinhBinhLuan(ModelBuilder moHinh)
    {
        var e = moHinh.Entity<BinhLuan>();
        e.ToTable("binh_luan", t =>
        {
            t.HasCheckConstraint("ck_binh_luan_noi_dung", "CHAR_LENGTH(BTRIM(noi_dung)) BETWEEN 1 AND 1000");
            t.HasCheckConstraint("ck_binh_luan_khong_tu_lam_cha", "ma_binh_luan_cha IS NULL OR ma_binh_luan_cha <> ma_binh_luan");
            t.HasCheckConstraint("ck_binh_luan_trang_thai_xoa", "(da_xoa = FALSE AND thoi_diem_xoa IS NULL) OR (da_xoa = TRUE AND thoi_diem_xoa IS NOT NULL)");
        });
        e.HasKey(x => x.MaBinhLuan);
        e.HasAlternateKey(x => new { x.MaBinhLuan, x.MaBaiViet }).HasName("uq_binh_luan_ma_binh_luan_ma_bai_viet");
        e.Property(x => x.MaBinhLuan).HasColumnName("ma_binh_luan").HasColumnType("uuid").HasDefaultValueSql("gen_random_uuid()");
        e.Property(x => x.MaBaiViet).HasColumnName("ma_bai_viet").HasColumnType("uuid");
        e.Property(x => x.MaNguoiDung).HasColumnName("ma_nguoi_dung").HasColumnType("uuid");
        e.Property(x => x.MaBinhLuanCha).HasColumnName("ma_binh_luan_cha").HasColumnType("uuid");
        e.Property(x => x.NoiDung).HasColumnName("noi_dung").HasColumnType("text").IsRequired();
        e.Property(x => x.DaXoa).HasColumnName("da_xoa").HasDefaultValue(false);
        e.Property(x => x.NgayTao).HasColumnName("ngay_tao").HasColumnType("timestamp with time zone").HasDefaultValueSql("now()");
        e.Property(x => x.NgayCapNhat).HasColumnName("ngay_cap_nhat").HasColumnType("timestamp with time zone").HasDefaultValueSql("now()");
        e.Property(x => x.ThoiDiemXoa).HasColumnName("thoi_diem_xoa").HasColumnType("timestamp with time zone");
        e.HasOne(x => x.BaiViet).WithMany(x => x.BinhLuans).HasForeignKey(x => x.MaBaiViet).OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_binh_luan_bai_viet");
        e.HasOne(x => x.NguoiDung).WithMany(x => x.BinhLuans).HasForeignKey(x => x.MaNguoiDung).OnDelete(DeleteBehavior.Restrict).HasConstraintName("fk_binh_luan_nguoi_dung");
        e.HasOne(x => x.BinhLuanCha).WithMany(x => x.CacBinhLuanCon).HasForeignKey(x => new { x.MaBinhLuanCha, x.MaBaiViet }).HasPrincipalKey(x => new { x.MaBinhLuan, x.MaBaiViet }).OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_binh_luan_binh_luan_cha_cung_bai_viet");
        e.HasIndex(x => new { x.MaBaiViet, x.NgayTao }).HasDatabaseName("ix_binh_luan_bai_viet_ngay_tao").HasFilter("da_xoa = FALSE");
        e.HasIndex(x => x.MaBinhLuanCha).HasDatabaseName("ix_binh_luan_binh_luan_cha").HasFilter("ma_binh_luan_cha IS NOT NULL");
    }

    private static void CauHinhCamXucBinhLuan(ModelBuilder moHinh)
    {
        var e = moHinh.Entity<CamXucBinhLuan>();

        e.ToTable("cam_xuc_binh_luan", t =>
        {
            t.HasCheckConstraint(
                "ck_cam_xuc_binh_luan_bieu_tuong",
                "CHAR_LENGTH(BTRIM(bieu_tuong)) > 0"
            );
        });

        e.HasKey(x => new
        {
            x.MaBinhLuan,
            x.MaNguoiDung
        })
            .HasName("pk_cam_xuc_binh_luan");

        e.Property(x => x.MaBinhLuan)
            .HasColumnName("ma_binh_luan")
            .HasColumnType("uuid");

        e.Property(x => x.MaNguoiDung)
            .HasColumnName("ma_nguoi_dung")
            .HasColumnType("uuid");

        e.Property(x => x.BieuTuong)
            .HasColumnName("bieu_tuong")
            .HasMaxLength(16)
            .IsRequired();

        e.Property(x => x.NgayTao)
            .HasColumnName("ngay_tao")
            .HasColumnType("timestamp with time zone")
            .HasDefaultValueSql("now()");

        e.HasOne(x => x.BinhLuan)
            .WithMany(x => x.CamXucBinhLuans)
            .HasForeignKey(x => x.MaBinhLuan)
            .OnDelete(DeleteBehavior.Cascade)
            .HasConstraintName("fk_cam_xuc_binh_luan_binh_luan");

        e.HasOne(x => x.NguoiDung)
            .WithMany(x => x.CamXucBinhLuans)
            .HasForeignKey(x => x.MaNguoiDung)
            .OnDelete(DeleteBehavior.Cascade)
            .HasConstraintName("fk_cam_xuc_binh_luan_nguoi_dung");

        e.HasIndex(x => x.MaBinhLuan)
            .HasDatabaseName("ix_cam_xuc_binh_luan_ma_binh_luan");
    }

    private static void CauHinhLuotThich(ModelBuilder moHinh)
    {
        var e = moHinh.Entity<LuotThichBaiViet>();
        e.ToTable("luot_thich_bai_viet");
        e.HasKey(x => x.MaLuotThich);
        e.Property(x => x.MaLuotThich).HasColumnName("ma_luot_thich").HasColumnType("uuid").HasDefaultValueSql("gen_random_uuid()");
        e.Property(x => x.MaBaiViet).HasColumnName("ma_bai_viet").HasColumnType("uuid");
        e.Property(x => x.MaNguoiDung).HasColumnName("ma_nguoi_dung").HasColumnType("uuid");
        e.Property(x => x.NgayTao).HasColumnName("ngay_tao").HasColumnType("timestamp with time zone").HasDefaultValueSql("now()");
        e.Property(x => x.BieuTuong).HasColumnName("bieu_tuong").HasColumnType("text").IsRequired();
        e.HasOne(x => x.BaiViet).WithMany(x => x.LuotThichBaiViets).HasForeignKey(x => x.MaBaiViet).OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_luot_thich_bai_viet_bai_viet");
        e.HasOne(x => x.NguoiDung).WithMany(x => x.LuotThichBaiViets).HasForeignKey(x => x.MaNguoiDung).OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_luot_thich_bai_viet_nguoi_dung");
        e.HasIndex(x => new { x.MaBaiViet, x.MaNguoiDung }).IsUnique().HasDatabaseName("uq_luot_thich_bai_viet_nguoi_dung");
        e.HasIndex(x => x.MaNguoiDung).HasDatabaseName("ix_luot_thich_bai_viet_ma_nguoi_dung");
    }

    private static void CauHinhLuotChiaSe(ModelBuilder moHinh)
    {
        var e = moHinh.Entity<LuotChiaSeBaiViet>();
        e.ToTable("luot_chia_se_bai_viet", t =>
        {
            t.HasCheckConstraint("ck_luot_chia_se_loai_va_noi_dung", "(loai_chia_se = 'chia_se_lai' AND noi_dung_kem_theo IS NULL) OR (loai_chia_se = 'chia_se_kem_noi_dung' AND noi_dung_kem_theo IS NOT NULL AND CHAR_LENGTH(BTRIM(noi_dung_kem_theo)) BETWEEN 1 AND 500)");
        });
        e.HasKey(x => x.MaLuotChiaSe);
        e.HasAlternateKey(x => new { x.MaLuotChiaSe, x.MaBaiViet }).HasName("uq_luot_chia_se_ma_luot_chia_se_ma_bai_viet");
        e.Property(x => x.MaLuotChiaSe).HasColumnName("ma_luot_chia_se").HasColumnType("uuid").HasDefaultValueSql("gen_random_uuid()");
        e.Property(x => x.MaBaiViet).HasColumnName("ma_bai_viet").HasColumnType("uuid");
        e.Property(x => x.MaNguoiDung).HasColumnName("ma_nguoi_dung").HasColumnType("uuid");
        e.Property(x => x.LoaiChiaSe).HasColumnName("loai_chia_se").HasMaxLength(30).IsRequired();
        e.Property(x => x.NoiDungKemTheo).HasColumnName("noi_dung_kem_theo").HasColumnType("text");
        e.Property(x => x.NgayTao).HasColumnName("ngay_tao").HasColumnType("timestamp with time zone").HasDefaultValueSql("now()");
        e.HasOne(x => x.BaiViet).WithMany(x => x.LuotChiaSeBaiViets).HasForeignKey(x => x.MaBaiViet).OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_luot_chia_se_bai_viet_bai_viet");
        e.HasOne(x => x.NguoiDung).WithMany(x => x.LuotChiaSeBaiViets).HasForeignKey(x => x.MaNguoiDung).OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_luot_chia_se_bai_viet_nguoi_dung");
        e.HasIndex(x => new { x.MaBaiViet, x.MaNguoiDung }).IsUnique().HasDatabaseName("uq_luot_chia_se_repost").HasFilter("loai_chia_se = 'chia_se_lai'");
        e.HasIndex(x => new { x.MaNguoiDung, x.NgayTao }).HasDatabaseName("ix_luot_chia_se_nguoi_dung_ngay_tao");
        e.HasIndex(x => new { x.MaBaiViet, x.NgayTao }).HasDatabaseName("ix_luot_chia_se_bai_viet_ngay_tao");
    }

    private static void CauHinhLuotTheoDoi(ModelBuilder moHinh)
    {
        var e = moHinh.Entity<LuotTheoDoi>();
        e.ToTable("luot_theo_doi", t =>
        {
            t.HasCheckConstraint("ck_luot_theo_doi_khong_tu_theo_doi", "ma_nguoi_theo_doi <> ma_nguoi_duoc_theo_doi");
        });
        e.HasKey(x => new { x.MaNguoiTheoDoi, x.MaNguoiDuocTheoDoi }).HasName("pk_luot_theo_doi");
        e.Property(x => x.MaNguoiTheoDoi).HasColumnName("ma_nguoi_theo_doi").HasColumnType("uuid");
        e.Property(x => x.MaNguoiDuocTheoDoi).HasColumnName("ma_nguoi_duoc_theo_doi").HasColumnType("uuid");
        e.Property(x => x.NgayTao).HasColumnName("ngay_tao").HasColumnType("timestamp with time zone").HasDefaultValueSql("now()");
        e.HasOne(x => x.NguoiTheoDoi).WithMany(x => x.LuotDangTheoDoi).HasForeignKey(x => x.MaNguoiTheoDoi).OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_luot_theo_doi_nguoi_theo_doi");
        e.HasOne(x => x.NguoiDuocTheoDoi).WithMany(x => x.LuotDuocTheoDoi).HasForeignKey(x => x.MaNguoiDuocTheoDoi).OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_luot_theo_doi_nguoi_duoc_theo_doi");
        e.HasIndex(x => new { x.MaNguoiDuocTheoDoi, x.NgayTao }).HasDatabaseName("ix_luot_theo_doi_nguoi_duoc_theo_doi");
    }


    private static void CauHinhCuocTroChuyen(ModelBuilder moHinh)
    {
        var e = moHinh.Entity<CuocTroChuyen>();

        e.ToTable("cuoc_tro_chuyen", t =>
        {
            t.HasCheckConstraint(
                "ck_cuoc_tro_chuyen_loai_va_thanh_vien",
                """
            (
                loai_cuoc_tro_chuyen = 'ca_nhan'
                AND ma_nguoi_dung_thu_nhat IS NOT NULL
                AND ma_nguoi_dung_thu_hai IS NOT NULL
                AND ma_nguoi_dung_thu_nhat < ma_nguoi_dung_thu_hai
                AND ten_cuoc_tro_chuyen IS NULL
            )
            OR
            (
                loai_cuoc_tro_chuyen = 'nhom'
                AND ma_nguoi_dung_thu_nhat IS NULL
                AND ma_nguoi_dung_thu_hai IS NULL
                AND CHAR_LENGTH(
                    BTRIM(COALESCE(ten_cuoc_tro_chuyen, ''))
                ) BETWEEN 1 AND 100
            )
            """
            );
        });

        e.HasKey(x => x.MaCuocTroChuyen);

        e.Property(x => x.MaCuocTroChuyen)
            .HasColumnName("ma_cuoc_tro_chuyen")
            .HasColumnType("uuid")
            .HasDefaultValueSql("gen_random_uuid()");

        e.Property(x => x.MaNguoiDungThuNhat)
            .HasColumnName("ma_nguoi_dung_thu_nhat")
            .HasColumnType("uuid")
            .IsRequired(false);

        e.Property(x => x.MaNguoiDungThuHai)
            .HasColumnName("ma_nguoi_dung_thu_hai")
            .HasColumnType("uuid")
            .IsRequired(false);

        e.Property(x => x.LoaiCuocTroChuyen)
            .HasColumnName("loai_cuoc_tro_chuyen")
            .HasMaxLength(20)
            .HasDefaultValue("ca_nhan")
            .IsRequired();

        e.Property(x => x.TenCuocTroChuyen)
            .HasColumnName("ten_cuoc_tro_chuyen")
            .HasMaxLength(100)
            .HasColumnType("character varying(100)");

        e.Property(x => x.DuongDanAnhDaiDien)
            .HasColumnName("duong_dan_anh_dai_dien")
            .HasColumnType("text");

        e.Property(x => x.MaNguoiTao)
            .HasColumnName("ma_nguoi_tao")
            .HasColumnType("uuid")
            .IsRequired();

        e.Property(x => x.NgayTao)
            .HasColumnName("ngay_tao")
            .HasColumnType("timestamp with time zone")
            .HasDefaultValueSql("now()");

        e.Property(x => x.NgayCapNhat)
            .HasColumnName("ngay_cap_nhat")
            .HasColumnType("timestamp with time zone")
            .HasDefaultValueSql("now()");

        e.Property(x => x.ThoiDiemNguoiThuNhatDocDen)
            .HasColumnName("thoi_diem_nguoi_thu_nhat_doc_den")
            .HasColumnType("timestamp with time zone");

        e.Property(x => x.ThoiDiemNguoiThuHaiDocDen)
            .HasColumnName("thoi_diem_nguoi_thu_hai_doc_den")
            .HasColumnType("timestamp with time zone");

        // Hai khóa ngoại cũ dành cho chat cá nhân.
        e.HasOne(x => x.NguoiDungThuNhat)
            .WithMany(x => x.CuocTroChuyenThuNhat)
            .HasForeignKey(x => x.MaNguoiDungThuNhat)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("fk_cuoc_tro_chuyen_nguoi_thu_nhat");

        e.HasOne(x => x.NguoiDungThuHai)
            .WithMany(x => x.CuocTroChuyenThuHai)
            .HasForeignKey(x => x.MaNguoiDungThuHai)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("fk_cuoc_tro_chuyen_nguoi_thu_hai");

        // Người tạo cuộc trò chuyện.
        e.HasOne(x => x.NguoiTao)
            .WithMany()
            .HasForeignKey(x => x.MaNguoiTao)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("fk_cuoc_tro_chuyen_nguoi_tao");

        // Một cặp người dùng chỉ có một cuộc trò chuyện cá nhân.
        e.HasIndex(x => new
        {
            x.MaNguoiDungThuNhat,
            x.MaNguoiDungThuHai
        })
            .IsUnique()
            .HasDatabaseName("uq_cuoc_tro_chuyen_cap_nguoi_dung");

        e.HasIndex(x => new
        {
            x.MaNguoiDungThuNhat,
            x.NgayCapNhat
        })
            .HasDatabaseName("ix_cuoc_tro_chuyen_nguoi_thu_nhat");

        e.HasIndex(x => new
        {
            x.MaNguoiDungThuHai,
            x.NgayCapNhat
        })
            .HasDatabaseName("ix_cuoc_tro_chuyen_nguoi_thu_hai");

        e.HasMany(x => x.ThanhViens)
            .WithOne(x => x.CuocTroChuyen)
            .HasForeignKey(x => x.MaCuocTroChuyen)
            .OnDelete(DeleteBehavior.Cascade);

        e.HasMany(x => x.TinNhans)
            .WithOne(x => x.CuocTroChuyen)
            .HasForeignKey(x => x.MaCuocTroChuyen)
            .OnDelete(DeleteBehavior.Cascade);

        e.HasMany(x => x.CuocGois)
            .WithOne(x => x.CuocTroChuyen)
            .HasForeignKey(x => x.MaCuocTroChuyen)
            .OnDelete(DeleteBehavior.Cascade);
    }


    private static void CauHinhThanhVienCuocTroChuyen(
        ModelBuilder moHinh)
    {
        var e = moHinh.Entity<ThanhVienCuocTroChuyen>();

        e.ToTable("thanh_vien_cuoc_tro_chuyen", t =>
        {
            t.HasCheckConstraint(
                "ck_thanh_vien_cuoc_tro_chuyen_vai_tro",
                "vai_tro IN ('quan_tri', 'thanh_vien')"
            );
        });

        e.HasKey(x => new
        {
            x.MaCuocTroChuyen,
            x.MaNguoiDung
        })
            .HasName("pk_thanh_vien_cuoc_tro_chuyen");

        e.Property(x => x.MaCuocTroChuyen)
            .HasColumnName("ma_cuoc_tro_chuyen")
            .HasColumnType("uuid");

        e.Property(x => x.MaNguoiDung)
            .HasColumnName("ma_nguoi_dung")
            .HasColumnType("uuid");

        e.Property(x => x.VaiTro)
            .HasColumnName("vai_tro")
            .HasMaxLength(20)
            .HasDefaultValue("thanh_vien")
            .IsRequired();

        e.Property(x => x.NgayThamGia)
            .HasColumnName("ngay_tham_gia")
            .HasColumnType("timestamp with time zone")
            .HasDefaultValueSql("now()");

        e.Property(x => x.ThoiDiemDocDen)
            .HasColumnName("thoi_diem_doc_den")
            .HasColumnType("timestamp with time zone");

        e.Property(x => x.ThoiDiemRoi)
            .HasColumnName("thoi_diem_roi")
            .HasColumnType("timestamp with time zone");

        e.HasOne(x => x.CuocTroChuyen)
            .WithMany(x => x.ThanhViens)
            .HasForeignKey(x => x.MaCuocTroChuyen)
            .OnDelete(DeleteBehavior.Cascade)
            .HasConstraintName(
                "fk_thanh_vien_cuoc_tro_chuyen_cuoc_tro_chuyen");

        e.HasOne(x => x.NguoiDung)
            .WithMany()
            .HasForeignKey(x => x.MaNguoiDung)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName(
                "fk_thanh_vien_cuoc_tro_chuyen_nguoi_dung");

        e.HasIndex(x => x.MaNguoiDung)
            .HasDatabaseName(
                "ix_thanh_vien_cuoc_tro_chuyen_nguoi_dung")
            .HasFilter("thoi_diem_roi IS NULL");

        e.HasIndex(x => x.MaCuocTroChuyen)
            .HasDatabaseName(
                "ix_thanh_vien_cuoc_tro_chuyen_cuoc_tro_chuyen")
            .HasFilter("thoi_diem_roi IS NULL");
    }




    private static void CauHinhTinNhan(ModelBuilder moHinh)
    {
        var e = moHinh.Entity<TinNhan>();

        e.ToTable("tin_nhan", t =>
        {
            t.HasCheckConstraint(
                "ck_tin_nhan_noi_dung",
                """
            noi_dung IS NULL
            OR CHAR_LENGTH(BTRIM(noi_dung)) BETWEEN 1 AND 2000
            """
            );

            t.HasCheckConstraint(
                "ck_tin_nhan_trang_thai_xoa",
                """
            (da_xoa = FALSE AND thoi_diem_xoa IS NULL)
            OR
            (da_xoa = TRUE AND thoi_diem_xoa IS NOT NULL)
            """
            );

            t.HasCheckConstraint(
                "ck_tin_nhan_tra_loi_khong_tu",
                """
            ma_tin_nhan_tra_loi IS NULL
            OR ma_tin_nhan_tra_loi <> ma_tin_nhan
            """
            );
        });

        e.HasKey(x => x.MaTinNhan);

        // Khóa thay thế để tạo khóa ngoại kép:
        // (ma_tin_nhan, ma_cuoc_tro_chuyen).
        e.HasAlternateKey(x => new
        {
            x.MaTinNhan,
            x.MaCuocTroChuyen
        })
            .HasName("uq_tin_nhan_ma_tin_nhan_ma_cuoc");

        e.Property(x => x.MaTinNhan)
            .HasColumnName("ma_tin_nhan")
            .HasColumnType("uuid")
            .HasDefaultValueSql("gen_random_uuid()");

        e.Property(x => x.MaCuocTroChuyen)
            .HasColumnName("ma_cuoc_tro_chuyen")
            .HasColumnType("uuid");

        e.Property(x => x.MaNguoiGui)
            .HasColumnName("ma_nguoi_gui")
            .HasColumnType("uuid");

        e.Property(x => x.NoiDung)
            .HasColumnName("noi_dung")
            .HasColumnType("text")
            .IsRequired(false);

        e.Property(x => x.MaTinNhanTraLoi)
            .HasColumnName("ma_tin_nhan_tra_loi")
            .HasColumnType("uuid");

        e.Property(x => x.DaXoa)
            .HasColumnName("da_xoa")
            .HasDefaultValue(false);

        e.Property(x => x.NgayTao)
            .HasColumnName("ngay_tao")
            .HasColumnType("timestamp with time zone")
            .HasDefaultValueSql("now()");

        e.Property(x => x.ThoiDiemXoa)
            .HasColumnName("thoi_diem_xoa")
            .HasColumnType("timestamp with time zone");

        // Thuộc hội thoại.
        e.HasOne(x => x.CuocTroChuyen)
            .WithMany(x => x.TinNhans)
            .HasForeignKey(x => x.MaCuocTroChuyen)
            .OnDelete(DeleteBehavior.Cascade)
            .HasConstraintName("fk_tin_nhan_cuoc_tro_chuyen");

        // Người gửi.
        e.HasOne(x => x.NguoiGui)
            .WithMany(x => x.TinNhans)
            .HasForeignKey(x => x.MaNguoiGui)
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("fk_tin_nhan_nguoi_gui");

        // Người gửi phải có bản ghi thành viên trong đúng hội thoại.
        e.HasOne<ThanhVienCuocTroChuyen>()
            .WithMany()
            .HasForeignKey(x => new
            {
                x.MaCuocTroChuyen,
                x.MaNguoiGui
            })
            .HasPrincipalKey(x => new
            {
                x.MaCuocTroChuyen,
                x.MaNguoiDung
            })
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("fk_tin_nhan_nguoi_gui_thanh_vien");

        // Quan hệ trả lời tin nhắn:
        // tin nhắn gốc và tin nhắn trả lời phải cùng hội thoại.
        e.HasOne(x => x.TinNhanTraLoi)
            .WithMany(x => x.CacTinNhanTraLoi)
            .HasForeignKey(x => new
            {
                x.MaTinNhanTraLoi,
                x.MaCuocTroChuyen
            })
            .HasPrincipalKey(x => new
            {
                x.MaTinNhan,
                x.MaCuocTroChuyen
            })
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName(
                "fk_tin_nhan_tra_loi_cung_cuoc_tro_chuyen");

        e.HasIndex(x => new
        {
            x.MaCuocTroChuyen,
            x.NgayTao
        })
            .HasDatabaseName(
                "ix_tin_nhan_cuoc_tro_chuyen_ngay_tao");

        e.HasIndex(x => x.MaNguoiGui)
            .HasDatabaseName("ix_tin_nhan_nguoi_gui");
    }


    private static void CauHinhTepTinNhan(ModelBuilder moHinh)
    {
        var e = moHinh.Entity<TepTinNhan>();

        e.ToTable("tep_tin_nhan", t =>
        {
            t.HasCheckConstraint(
                "ck_tep_tin_nhan_loai_noi_dung",
                """
            loai_noi_dung IN (
                'image/jpeg',
                'image/png',
                'image/webp'
            )
            """
            );

            t.HasCheckConstraint(
                "ck_tep_tin_nhan_kich_thuoc",
                "kich_thuoc_byte > 0 AND kich_thuoc_byte <= 5242880"
            );

            t.HasCheckConstraint(
                "ck_tep_tin_nhan_thu_tu",
                "thu_tu_hien_thi BETWEEN 1 AND 5"
            );
        });

        e.HasKey(x => x.MaTepTinNhan);

        e.Property(x => x.MaTepTinNhan)
            .HasColumnName("ma_tep_tin_nhan")
            .HasColumnType("uuid")
            .HasDefaultValueSql("gen_random_uuid()");

        e.Property(x => x.MaTinNhan)
            .HasColumnName("ma_tin_nhan")
            .HasColumnType("uuid");

        e.Property(x => x.MaCuocTroChuyen)
            .HasColumnName("ma_cuoc_tro_chuyen")
            .HasColumnType("uuid");

        e.Property(x => x.DuongDanLuuTru)
            .HasColumnName("duong_dan_luu_tru")
            .HasColumnType("text")
            .IsRequired();

        e.Property(x => x.LoaiNoiDung)
            .HasColumnName("loai_noi_dung")
            .HasMaxLength(100)
            .IsRequired();

        e.Property(x => x.KichThuocByte)
            .HasColumnName("kich_thuoc_byte")
            .IsRequired();

        e.Property(x => x.ThuTuHienThi)
            .HasColumnName("thu_tu_hien_thi")
            .IsRequired();

        e.Property(x => x.NgayTao)
            .HasColumnName("ngay_tao")
            .HasColumnType("timestamp with time zone")
            .HasDefaultValueSql("now()");

        e.HasOne(x => x.TinNhan)
            .WithMany(x => x.TepTinNhans)
            .HasForeignKey(x => new
            {
                x.MaTinNhan,
                x.MaCuocTroChuyen
            })
            .HasPrincipalKey(x => new
            {
                x.MaTinNhan,
                x.MaCuocTroChuyen
            })
            .OnDelete(DeleteBehavior.Cascade)
            .HasConstraintName("fk_tep_tin_nhan_tin_nhan");

        e.HasIndex(x => x.DuongDanLuuTru)
            .IsUnique()
            .HasDatabaseName("uq_tep_tin_nhan_duong_dan");

        e.HasIndex(x => new
        {
            x.MaTinNhan,
            x.ThuTuHienThi
        })
            .IsUnique()
            .HasDatabaseName("uq_tep_tin_nhan_thu_tu");

        e.HasIndex(x => x.MaTinNhan)
            .HasDatabaseName("ix_tep_tin_nhan_ma_tin_nhan");
    }


    private static void CauHinhCamXucTinNhan(ModelBuilder moHinh)
    {
        var e = moHinh.Entity<CamXucTinNhan>();

        e.ToTable("cam_xuc_tin_nhan", t =>
        {
            t.HasCheckConstraint(
                "ck_cam_xuc_tin_nhan_bieu_tuong",
                "CHAR_LENGTH(BTRIM(bieu_tuong)) > 0"
            );
        });

        e.HasKey(x => new
        {
            x.MaTinNhan,
            x.MaNguoiDung
        })
            .HasName("pk_cam_xuc_tin_nhan");

        e.Property(x => x.MaTinNhan)
            .HasColumnName("ma_tin_nhan")
            .HasColumnType("uuid");

        e.Property(x => x.MaCuocTroChuyen)
            .HasColumnName("ma_cuoc_tro_chuyen")
            .HasColumnType("uuid");

        e.Property(x => x.MaNguoiDung)
            .HasColumnName("ma_nguoi_dung")
            .HasColumnType("uuid");

        e.Property(x => x.BieuTuong)
            .HasColumnName("bieu_tuong")
            .HasColumnType("text")
            .IsRequired();

        e.Property(x => x.NgayTao)
            .HasColumnName("ngay_tao")
            .HasColumnType("timestamp with time zone")
            .HasDefaultValueSql("now()");

        e.HasOne(x => x.TinNhan)
            .WithMany(x => x.CamXucTinNhans)
            .HasForeignKey(x => new
            {
                x.MaTinNhan,
                x.MaCuocTroChuyen
            })
            .HasPrincipalKey(x => new
            {
                x.MaTinNhan,
                x.MaCuocTroChuyen
            })
            .OnDelete(DeleteBehavior.Cascade)
            .HasConstraintName("fk_cam_xuc_tin_nhan_tin_nhan");

        e.HasOne(x => x.ThanhVien)
            .WithMany(x => x.CamXucTinNhans)
            .HasForeignKey(x => new
            {
                x.MaCuocTroChuyen,
                x.MaNguoiDung
            })
            .HasPrincipalKey(x => new
            {
                x.MaCuocTroChuyen,
                x.MaNguoiDung
            })
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("fk_cam_xuc_tin_nhan_thanh_vien");

        e.HasIndex(x => new
        {
            x.MaCuocTroChuyen,
            x.MaTinNhan
        })
            .HasDatabaseName(
                "ix_cam_xuc_tin_nhan_ma_cuoc_tro_chuyen");
    }


    private static void CauHinhCuocGoi(ModelBuilder moHinh)
    {
        var e = moHinh.Entity<CuocGoi>();

        e.ToTable("cuoc_goi", t =>
        {
            t.HasCheckConstraint(
                "ck_cuoc_goi_loai",
                "loai_cuoc_goi IN ('video', 'thoai')"
            );

            t.HasCheckConstraint(
                "ck_cuoc_goi_trang_thai",
                """
            trang_thai IN (
                'dang_chuong',
                'dang_dien_ra',
                'ket_thuc',
                'tu_choi',
                'bo_lo',
                'huy'
            )
            """
            );
        });

        e.HasKey(x => x.MaCuocGoi);

        // Khóa thay thế dùng cho FK kép từ cuoc_goi_thanh_vien.
        e.HasAlternateKey(x => new
        {
            x.MaCuocGoi,
            x.MaCuocTroChuyen
        })
            .HasName("uq_cuoc_goi_ma_va_cuoc_tro_chuyen");

        e.Property(x => x.MaCuocGoi)
            .HasColumnName("ma_cuoc_goi")
            .HasColumnType("uuid")
            .HasDefaultValueSql("gen_random_uuid()");

        e.Property(x => x.MaCuocTroChuyen)
            .HasColumnName("ma_cuoc_tro_chuyen")
            .HasColumnType("uuid");

        e.Property(x => x.MaNguoiGoi)
            .HasColumnName("ma_nguoi_goi")
            .HasColumnType("uuid");

        e.Property(x => x.TenPhongLiveKit)
            .HasColumnName("ten_phong_livekit")
            .HasMaxLength(150)
            .IsRequired();

        e.Property(x => x.LoaiCuocGoi)
            .HasColumnName("loai_cuoc_goi")
            .HasMaxLength(20)
            .HasDefaultValue("video")
            .IsRequired();

        e.Property(x => x.TrangThai)
            .HasColumnName("trang_thai")
            .HasMaxLength(30)
            .HasDefaultValue("dang_chuong")
            .IsRequired();

        e.Property(x => x.NgayTao)
            .HasColumnName("ngay_tao")
            .HasColumnType("timestamp with time zone")
            .HasDefaultValueSql("now()");

        e.Property(x => x.ThoiDiemBatDau)
            .HasColumnName("thoi_diem_bat_dau")
            .HasColumnType("timestamp with time zone");

        e.Property(x => x.ThoiDiemKetThuc)
            .HasColumnName("thoi_diem_ket_thuc")
            .HasColumnType("timestamp with time zone");

        e.HasOne(x => x.CuocTroChuyen)
            .WithMany(x => x.CuocGois)
            .HasForeignKey(x => x.MaCuocTroChuyen)
            .OnDelete(DeleteBehavior.Cascade)
            .HasConstraintName("fk_cuoc_goi_cuoc_tro_chuyen");

        // Người gọi phải là thành viên của cuộc trò chuyện.
        e.HasOne(x => x.ThanhVienNguoiGoi)
            .WithMany()
            .HasForeignKey(x => new
            {
                x.MaCuocTroChuyen,
                x.MaNguoiGoi
            })
            .HasPrincipalKey(x => new
            {
                x.MaCuocTroChuyen,
                x.MaNguoiDung
            })
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName("fk_cuoc_goi_nguoi_goi_thanh_vien");

        e.HasIndex(x => x.TenPhongLiveKit)
            .IsUnique()
            .HasDatabaseName("uq_cuoc_goi_ten_phong_livekit");

        e.HasIndex(x => new
        {
            x.MaCuocTroChuyen,
            x.NgayTao
        })
            .HasDatabaseName(
                "ix_cuoc_goi_cuoc_tro_chuyen_ngay_tao");
    }


    private static void CauHinhCuocGoiThanhVien(ModelBuilder moHinh)
    {
        var e = moHinh.Entity<CuocGoiThanhVien>();

        e.ToTable("cuoc_goi_thanh_vien", t =>
        {
            t.HasCheckConstraint(
                "ck_cuoc_goi_thanh_vien_trang_thai",
                """
            trang_thai IN (
                'duoc_moi',
                'dang_tham_gia',
                'tu_choi',
                'roi'
            )
            """
            );
        });

        e.HasKey(x => new
        {
            x.MaCuocGoi,
            x.MaNguoiDung
        })
            .HasName("pk_cuoc_goi_thanh_vien");

        e.Property(x => x.MaCuocGoi)
            .HasColumnName("ma_cuoc_goi")
            .HasColumnType("uuid");

        e.Property(x => x.MaCuocTroChuyen)
            .HasColumnName("ma_cuoc_tro_chuyen")
            .HasColumnType("uuid");

        e.Property(x => x.MaNguoiDung)
            .HasColumnName("ma_nguoi_dung")
            .HasColumnType("uuid");

        e.Property(x => x.TrangThai)
            .HasColumnName("trang_thai")
            .HasMaxLength(30)
            .HasDefaultValue("duoc_moi")
            .IsRequired();

        e.Property(x => x.ThoiDiemThamGia)
            .HasColumnName("thoi_diem_tham_gia")
            .HasColumnType("timestamp with time zone");

        e.Property(x => x.ThoiDiemRoi)
            .HasColumnName("thoi_diem_roi")
            .HasColumnType("timestamp with time zone");

        e.HasOne(x => x.CuocGoi)
            .WithMany(x => x.ThanhViens)
            .HasForeignKey(x => new
            {
                x.MaCuocGoi,
                x.MaCuocTroChuyen
            })
            .HasPrincipalKey(x => new
            {
                x.MaCuocGoi,
                x.MaCuocTroChuyen
            })
            .OnDelete(DeleteBehavior.Cascade)
            .HasConstraintName("fk_cuoc_goi_thanh_vien_cuoc_goi");

        e.HasOne(x => x.ThanhVien)
            .WithMany()
            .HasForeignKey(x => new
            {
                x.MaCuocTroChuyen,
                x.MaNguoiDung
            })
            .HasPrincipalKey(x => new
            {
                x.MaCuocTroChuyen,
                x.MaNguoiDung
            })
            .OnDelete(DeleteBehavior.Restrict)
            .HasConstraintName(
                "fk_cuoc_goi_thanh_vien_thanh_vien_chat");

        e.HasIndex(x => x.MaNguoiDung)
            .HasDatabaseName("ix_cuoc_goi_thanh_vien_nguoi_dung");
    }



    private static void CauHinhThongBao(ModelBuilder moHinh)
    {
        var e = moHinh.Entity<ThongBao>();
        e.ToTable("thong_bao", t =>
        {
            t.HasCheckConstraint("ck_thong_bao_khong_tu_thong_bao", "ma_nguoi_nhan <> ma_nguoi_thuc_hien");
            t.HasCheckConstraint("ck_thong_bao_loai_va_doi_tuong", "(loai_thong_bao = 'theo_doi' AND ma_bai_viet IS NULL AND ma_binh_luan IS NULL AND ma_luot_chia_se IS NULL) OR (loai_thong_bao = 'thich_bai_viet' AND ma_bai_viet IS NOT NULL AND ma_binh_luan IS NULL AND ma_luot_chia_se IS NULL) OR (loai_thong_bao IN ('binh_luan_bai_viet', 'tra_loi_binh_luan', 'cam_xuc_binh_luan') AND ma_bai_viet IS NOT NULL AND ma_binh_luan IS NOT NULL AND ma_luot_chia_se IS NULL) OR (loai_thong_bao = 'chia_se_bai_viet' AND ma_bai_viet IS NOT NULL AND ma_binh_luan IS NULL AND ma_luot_chia_se IS NOT NULL)");
        });
        e.HasKey(x => x.MaThongBao);
        e.Property(x => x.MaThongBao).HasColumnName("ma_thong_bao").HasColumnType("uuid").HasDefaultValueSql("gen_random_uuid()");
        e.Property(x => x.MaNguoiNhan).HasColumnName("ma_nguoi_nhan").HasColumnType("uuid");
        e.Property(x => x.MaNguoiThucHien).HasColumnName("ma_nguoi_thuc_hien").HasColumnType("uuid");
        e.Property(x => x.LoaiThongBao).HasColumnName("loai_thong_bao").HasMaxLength(50).IsRequired();
        e.Property(x => x.MaBaiViet).HasColumnName("ma_bai_viet").HasColumnType("uuid");
        e.Property(x => x.MaBinhLuan).HasColumnName("ma_binh_luan").HasColumnType("uuid");
        e.Property(x => x.MaLuotChiaSe).HasColumnName("ma_luot_chia_se").HasColumnType("uuid");
        e.Property(x => x.DaDoc).HasColumnName("da_doc").HasDefaultValue(false);
        e.Property(x => x.NgayTao).HasColumnName("ngay_tao").HasColumnType("timestamp with time zone").HasDefaultValueSql("now()");
        e.HasOne(x => x.NguoiNhan).WithMany(x => x.ThongBaosNhan).HasForeignKey(x => x.MaNguoiNhan).OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_thong_bao_nguoi_nhan");
        e.HasOne(x => x.NguoiThucHien).WithMany(x => x.ThongBaosThucHien).HasForeignKey(x => x.MaNguoiThucHien).OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_thong_bao_nguoi_thuc_hien");
        e.HasOne(x => x.BaiViet).WithMany(x => x.ThongBaos).HasForeignKey(x => x.MaBaiViet).OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_thong_bao_bai_viet");
        e.HasOne(x => x.BinhLuan).WithMany(x => x.ThongBaos).HasForeignKey(x => new { x.MaBinhLuan, x.MaBaiViet }).HasPrincipalKey(x => new { x.MaBinhLuan, x.MaBaiViet }).OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_thong_bao_binh_luan_cung_bai_viet");
        e.HasOne(x => x.LuotChiaSeBaiViet).WithMany(x => x.ThongBaos).HasForeignKey(x => new { x.MaLuotChiaSe, x.MaBaiViet }).HasPrincipalKey(x => new { x.MaLuotChiaSe, x.MaBaiViet }).OnDelete(DeleteBehavior.Cascade).HasConstraintName("fk_thong_bao_luot_chia_se_cung_bai_viet");
        e.HasIndex(x => new { x.MaNguoiNhan, x.NgayTao }).HasDatabaseName("ix_thong_bao_nguoi_nhan_ngay_tao");
        e.HasIndex(x => new { x.MaNguoiNhan, x.NgayTao }).HasDatabaseName("ix_thong_bao_nguoi_nhan_chua_doc").HasFilter("da_doc = FALSE");
    }

    private static void CauHinhPhienOtp(ModelBuilder moHinh)
    {
        var e = moHinh.Entity<PhienXacThucOtp>();
        e.ToTable("phien_xac_thuc_otp", t =>
        {
            t.HasCheckConstraint("ck_phien_otp_email_chuan_hoa", "dia_chi_email = LOWER(BTRIM(dia_chi_email))");
            t.HasCheckConstraint("ck_phien_otp_muc_dich", "muc_dich IN ('dang_ky', 'dang_nhap')");
            t.HasCheckConstraint("ck_phien_otp_so_lan_nhap", "so_lan_nhap_sai >= 0 AND so_lan_nhap_toi_da BETWEEN 1 AND 10 AND so_lan_nhap_sai <= so_lan_nhap_toi_da");
            t.HasCheckConstraint("ck_phien_otp_thoi_gian", "thoi_diem_het_han > ngay_tao AND thoi_diem_duoc_gui_lai >= ngay_tao");
        });
        e.HasKey(x => x.MaPhienOtp);
        e.Property(x => x.MaPhienOtp).HasColumnName("ma_phien_otp").HasColumnType("uuid").HasDefaultValueSql("gen_random_uuid()");
        e.Property(x => x.DiaChiEmail).HasColumnName("dia_chi_email").HasMaxLength(255).IsRequired();
        e.Property(x => x.MucDich).HasColumnName("muc_dich").HasMaxLength(30).IsRequired();
        e.Property(x => x.MaOtpDaBam).HasColumnName("ma_otp_da_bam").HasColumnType("text").IsRequired();
        e.Property(x => x.ThoiDiemHetHan).HasColumnName("thoi_diem_het_han").HasColumnType("timestamp with time zone");
        e.Property(x => x.SoLanNhapSai).HasColumnName("so_lan_nhap_sai").HasDefaultValue((short)0);
        e.Property(x => x.SoLanNhapToiDa).HasColumnName("so_lan_nhap_toi_da").HasDefaultValue((short)5);
        e.Property(x => x.ThoiDiemDuocGuiLai).HasColumnName("thoi_diem_duoc_gui_lai").HasColumnType("timestamp with time zone");
        e.Property(x => x.ThoiDiemDaSuDung).HasColumnName("thoi_diem_da_su_dung").HasColumnType("timestamp with time zone");
        e.Property(x => x.MaIpYeuCauDaBam).HasColumnName("ma_ip_yeu_cau_da_bam").HasColumnType("text");
        e.Property(x => x.NgayTao).HasColumnName("ngay_tao").HasColumnType("timestamp with time zone").HasDefaultValueSql("now()");
        e.HasIndex(x => new { x.DiaChiEmail, x.MucDich }).IsUnique().HasDatabaseName("uq_phien_otp_email_muc_dich_chua_su_dung").HasFilter("thoi_diem_da_su_dung IS NULL");
        e.HasIndex(x => new { x.DiaChiEmail, x.MucDich, x.NgayTao }).HasDatabaseName("ix_phien_otp_email_muc_dich_ngay_tao");
        e.HasIndex(x => new { x.MaIpYeuCauDaBam, x.NgayTao }).HasDatabaseName("ix_phien_otp_ip_ngay_tao").HasFilter("ma_ip_yeu_cau_da_bam IS NOT NULL");
    }
}