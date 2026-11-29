/** Aplica la 0037 (forma y referencia del cobro en facturas). Repetible. Va ANTES del despliegue. */
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";
import { config } from "dotenv";

config();
const dryRun = process.argv.includes("--dry-run");
if (!process.env.DATABASE_URL) throw new Error("Falta DATABASE_URL.");
const columns = ["paymentMethod", "paymentReference"];
const conn = await mysql.createConnection(process.env.DATABASE_URL);
try {
  const [[{ db }]] = await conn.query("SELECT DATABASE() AS db");
  console.log(`Base de datos: ${db}${dryRun ? " (dry-run)" : ""}`);
  const [existing] = await conn.query(
    "SELECT COLUMN_NAME AS name FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'invoices'"
  );
  if (!existing.length) throw new Error("No existe la tabla invoices en esta base.");
  const matches = columns.filter(c => existing.some(row => row.name === c)).length;
  if (matches === columns.length) console.log("0037 ya aplicada.");
  else if (matches) throw new Error("Migración 0037 parcial. Revisa el esquema antes de continuar.");
  else if (dryRun) console.log("0037 pendiente: añade dos columnas a invoices.");
  else {
    await conn.query(await readFile(new URL("../drizzle/0037_invoice_payment.sql", import.meta.url), "utf8"));
    console.log("0037 aplicada.");
  }
} finally {
  await conn.end();
}
