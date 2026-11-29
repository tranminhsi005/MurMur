
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using MurMur.API.Models;

namespace MurMur.API.Data.Configurations;

public class CauHinhNguoiDung : IEntityTypeConfiguration<NguoiDung>
{
    public void Configure(EntityTypeBuilder<NguoiDung> e)
    {
        // =====================================
        // TABLE
        // =====================================

        e.ToTable("nguoi_dung", t =>
        {
            t.HasCheckConstraint(
                "ck_nguoi_dung_ten_dang_nhap_thuong",
                "ten_dang_nhap = LOWER(ten_dang_nhap) AND ten_dang_nhap ~ '^[a-z0-9_]{3,50}$'"
            );

            t.HasCheckConstraint(
                "ck_nguoi_dung_email_chuan_hoa",
                "dia_chi_email = LOWER(BTRIM(dia_chi_email))"
            );

            t.HasCheckConstraint(
                "ck_nguoi_dung_ho_ten",
                "CHAR_LENGTH(BTRIM(ho_ten)) BETWEEN 1 AND 100"
            );

            t.HasCheckConstraint(
                "ck_nguoi_dung_vai_tro",
                "vai_tro IN ('nguoi_dung', 'quan_tri')"
            );
        });

        // =====================================
        // PRIMARY KEY
        // =====================================

        e.HasKey(x => x.MaNguoiDung);

        e.Property(x => x.MaNguoiDung)
            .HasColumnName("ma_nguoi_dung")
            .HasColumnType("uuid")
            .HasDefaultValueSql("gen_random_uuid()");

        // =====================================
        // BASIC INFORMATION
        // =====================================

        e.Property(x => x.TenDangNhap)
            .HasColumnName("ten_dang_nhap")
            .HasMaxLength(50)
            .IsRequired();

        e.Property(x => x.DiaChiEmail)
            .HasColumnName("dia_chi_email")
            .HasMaxLength(255)
            .IsRequired();

        e.Property(x => x.HoTen)
            .HasColumnName("ho_ten")
            .HasMaxLength(100)
            .IsRequired();

        // =====================================
        // PASSWORD HASH
        // =====================================

        e.Property(x => x.MatKhauDaBam)
            .HasColumnName("mat_khau_da_bam")
            .HasColumnType("text")
            .IsRequired(false);

        // =====================================
        // PROFILE
        // =====================================

        e.Property(x => x.TieuSu)
            .HasColumnName("tieu_su")
            .HasMaxLength(500);

        e.Property(x => x.DuongDanAnhDaiDien)
            .HasColumnName("duong_dan_anh_dai_dien")
            .HasColumnType("text");

        e.Property(x => x.DuongDanAnhBia)
            .HasColumnName("duong_dan_anh_bia")
            .HasColumnType("text");

        // =====================================
        // ACCOUNT STATUS
        // =====================================

        e.Property(x => x.VaiTro)
            .HasColumnName("vai_tro")
            .HasMaxLength(30)
            .HasDefaultValue("nguoi_dung")
            .IsRequired();

        e.Property(x => x.DangHoatDong)
            .HasColumnName("dang_hoat_dong")
            .HasDefaultValue(true)
            .IsRequired();

        e.Property(x => x.ThoiDiemXacThucEmail)
            .HasColumnName("thoi_diem_xac_thuc_email")
            .HasColumnType("timestamp with time zone");

        // =====================================
        // TIMESTAMPS
        // =====================================

        e.Property(x => x.NgayTao)
            .HasColumnName("ngay_tao")
            .HasColumnType("timestamp with time zone")
            .HasDefaultValueSql("now()");

        e.Property(x => x.NgayCapNhat)
            .HasColumnName("ngay_cap_nhat")
            .HasColumnType("timestamp with time zone")
            .HasDefaultValueSql("now()");

        e.Property(x => x.ThoiDiemTruyCapCuoi)
            .HasColumnName("thoi_diem_truy_cap_cuoi")
            .HasColumnType("timestamp with time zone");

        // =====================================
        // UNIQUE INDEX
        // =====================================

        e.HasIndex(x => x.TenDangNhap)
            .IsUnique()
            .HasDatabaseName("uq_nguoi_dung_ten_dang_nhap");

        e.HasIndex(x => x.DiaChiEmail)
            .IsUnique()
            .HasDatabaseName("uq_nguoi_dung_dia_chi_email");
    }
}
