using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MurMur.API.Migrations
{
    /// <inheritdoc />
    public partial class ThemCamXucBinhLuanVaThongBao : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "ck_thong_bao_loai_va_doi_tuong",
                table: "thong_bao");

            migrationBuilder.CreateTable(
                name: "cam_xuc_binh_luan",
                columns: table => new
                {
                    ma_binh_luan = table.Column<Guid>(type: "uuid", nullable: false),
                    ma_nguoi_dung = table.Column<Guid>(type: "uuid", nullable: false),
                    bieu_tuong = table.Column<string>(type: "character varying(16)", maxLength: 16, nullable: false),
                    ngay_tao = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("pk_cam_xuc_binh_luan", x => new { x.ma_binh_luan, x.ma_nguoi_dung });
                    table.CheckConstraint("ck_cam_xuc_binh_luan_bieu_tuong", "CHAR_LENGTH(BTRIM(bieu_tuong)) > 0");
                    table.ForeignKey(
                        name: "fk_cam_xuc_binh_luan_binh_luan",
                        column: x => x.ma_binh_luan,
                        principalTable: "binh_luan",
                        principalColumn: "ma_binh_luan",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "fk_cam_xuc_binh_luan_nguoi_dung",
                        column: x => x.ma_nguoi_dung,
                        principalTable: "nguoi_dung",
                        principalColumn: "ma_nguoi_dung",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.AddCheckConstraint(
                name: "ck_thong_bao_loai_va_doi_tuong",
                table: "thong_bao",
                sql: "(loai_thong_bao = 'theo_doi' AND ma_bai_viet IS NULL AND ma_binh_luan IS NULL AND ma_luot_chia_se IS NULL) OR (loai_thong_bao = 'thich_bai_viet' AND ma_bai_viet IS NOT NULL AND ma_binh_luan IS NULL AND ma_luot_chia_se IS NULL) OR (loai_thong_bao IN ('binh_luan_bai_viet', 'tra_loi_binh_luan', 'cam_xuc_binh_luan') AND ma_bai_viet IS NOT NULL AND ma_binh_luan IS NOT NULL AND ma_luot_chia_se IS NULL) OR (loai_thong_bao = 'chia_se_bai_viet' AND ma_bai_viet IS NOT NULL AND ma_binh_luan IS NULL AND ma_luot_chia_se IS NOT NULL)");

            migrationBuilder.CreateIndex(
                name: "ix_cam_xuc_binh_luan_ma_binh_luan",
                table: "cam_xuc_binh_luan",
                column: "ma_binh_luan");

            migrationBuilder.CreateIndex(
                name: "IX_cam_xuc_binh_luan_ma_nguoi_dung",
                table: "cam_xuc_binh_luan",
                column: "ma_nguoi_dung");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "cam_xuc_binh_luan");

            migrationBuilder.DropCheckConstraint(
                name: "ck_thong_bao_loai_va_doi_tuong",
                table: "thong_bao");

            migrationBuilder.AddCheckConstraint(
                name: "ck_thong_bao_loai_va_doi_tuong",
                table: "thong_bao",
                sql: "(loai_thong_bao = 'theo_doi' AND ma_bai_viet IS NULL AND ma_binh_luan IS NULL AND ma_luot_chia_se IS NULL) OR (loai_thong_bao = 'thich_bai_viet' AND ma_bai_viet IS NOT NULL AND ma_binh_luan IS NULL AND ma_luot_chia_se IS NULL) OR (loai_thong_bao IN ('binh_luan_bai_viet', 'tra_loi_binh_luan') AND ma_bai_viet IS NOT NULL AND ma_binh_luan IS NOT NULL AND ma_luot_chia_se IS NULL) OR (loai_thong_bao = 'chia_se_bai_viet' AND ma_bai_viet IS NOT NULL AND ma_binh_luan IS NULL AND ma_luot_chia_se IS NOT NULL)");
        }
    }
}
