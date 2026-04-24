using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ValoDoc.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddFunctionProfileFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "Descripcion",
                table: "Roles",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(500)",
                oldMaxLength: 500,
                oldNullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Competencias",
                table: "Roles",
                type: "nvarchar(4000)",
                maxLength: 4000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Controles",
                table: "Roles",
                type: "nvarchar(4000)",
                maxLength: 4000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Objetivo",
                table: "Roles",
                type: "nvarchar(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ReportaA",
                table: "Roles",
                type: "nvarchar(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Responsabilidades",
                table: "Roles",
                type: "nvarchar(4000)",
                maxLength: 4000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Tareas",
                table: "Roles",
                type: "nvarchar(4000)",
                maxLength: 4000,
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "VigenteDesde",
                table: "Roles",
                type: "datetimeoffset",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "VigenteHasta",
                table: "Roles",
                type: "datetimeoffset",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Competencias",
                table: "Roles");

            migrationBuilder.DropColumn(
                name: "Controles",
                table: "Roles");

            migrationBuilder.DropColumn(
                name: "Objetivo",
                table: "Roles");

            migrationBuilder.DropColumn(
                name: "ReportaA",
                table: "Roles");

            migrationBuilder.DropColumn(
                name: "Responsabilidades",
                table: "Roles");

            migrationBuilder.DropColumn(
                name: "Tareas",
                table: "Roles");

            migrationBuilder.DropColumn(
                name: "VigenteDesde",
                table: "Roles");

            migrationBuilder.DropColumn(
                name: "VigenteHasta",
                table: "Roles");

            migrationBuilder.AlterColumn<string>(
                name: "Descripcion",
                table: "Roles",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "nvarchar(1000)",
                oldMaxLength: 1000,
                oldNullable: true);
        }
    }
}
