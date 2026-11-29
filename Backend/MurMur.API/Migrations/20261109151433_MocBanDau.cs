
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MurMur.API.Migrations
{
    public partial class MocBanDau : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Database da duoc tao truoc bang MurMur_Database.sql.
            // Khong can tao lai cac bang.
            // Migration nay chi danh dau moc ban dau cho EF Core.
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Khong xoa bang khi rollback migration baseline.
            // Database duoc tao va quan ly ban dau bang SQL thu cong.
        }
    }
}
