// สร้าง SQL ของบัญชีพนักงานสองคน (src/auth/staff.ts) ให้ scripts/d1.ts staff ส่งไป D1
// ให้ Better Auth สร้างบัญชีใน SQLite ในหน่วยความจำ (Hash รหัสผ่านแบบเดียวกับแอป)
// แล้วคัดแถวในตาราง user และ account ออกมาเป็น INSERT ชุดเดียวกันใช้ได้ทั้ง D1 ในเครื่องและบน Cloudflare
// INSERT OR IGNORE: รันซ้ำได้ บัญชีที่มีอยู่แล้วจะถูกข้าม
import { readFileSync } from "node:fs"
import { DatabaseSync } from "node:sqlite"
import { betterAuth } from "better-auth"
import { authOptions } from "../src/auth/auth.ts"
import { createStaffAccount, DEV_STAFF } from "../src/auth/staff.ts"

// passwords: อีเมล → รหัสผ่าน ใช้แทนรหัสสำหรับลองในเครื่อง (ตอนส่งบัญชีขึ้น Cloudflare)
export async function staffSql(passwords: Record<string, string> = {}): Promise<string> {
  const db = new DatabaseSync(":memory:")
  db.exec(readFileSync("migrations/0000_auth.sql", "utf8"))
  const options = authOptions(null as never, { secret: "x".repeat(32), baseURL: "http://localhost" })
  const auth = betterAuth({ ...options, database: db })
  for (const account of DEV_STAFF) {
    await createStaffAccount(auth as never, { ...account, password: passwords[account.email] ?? account.password })
  }

  const quote = (v: unknown) => (v === null ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replaceAll("'", "''")}'`)
  const lines: string[] = []
  for (const table of ["user", "account"]) {
    for (const row of db.prepare(`SELECT * FROM "${table}"`).all() as Record<string, unknown>[]) {
      const cols = Object.keys(row).map((c) => `"${c}"`).join(", ")
      lines.push(`INSERT OR IGNORE INTO "${table}" (${cols}) VALUES (${Object.values(row).map(quote).join(", ")});`)
    }
  }
  return lines.join("\n")
}
