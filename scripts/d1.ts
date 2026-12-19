// คำสั่ง D1 ของ Gear Up: เรียก cf CLI ให้ โดยอ่าน id ของ D1 จาก cloudflare.config.ts
// ใช้เหมือนกันบน Mac และ Windows (ไม่ผ่าน Shell จึงไม่ต้องห่วงเรื่องเครื่องหมายคำพูด)
//
//   node scripts/d1.ts migrate --local    สร้างตาราง (migrations/) ใน D1 ในเครื่อง
//   node scripts/d1.ts seed --local       ใส่ข้อมูลตัวอย่าง (seed/0001_sample.sql)
//   node scripts/d1.ts staff --local      สร้างบัญชีคุณภูมิ (admin) และคุณขวัญ (staff) รหัสสำหรับลอง
//   node scripts/d1.ts staff --remote     สร้างสองบัญชีบน Cloudflare โดยถามรหัสใหม่ของแต่ละคน
//   ใช้ --remote แทน --local เมื่อทำกับ D1 บน Cloudflare (ต้อง cf auth login และใส่ id จริงก่อน)
import { spawnSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { createInterface } from "node:readline/promises"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import config from "../cloudflare.config.ts"
import { DEV_STAFF } from "../src/auth/staff.ts"
import { staffSql } from "./staff-sql.ts"

const [command, where] = process.argv.slice(2)
if (!["migrate", "seed", "staff"].includes(command) || !["--local", "--remote"].includes(where)) {
  console.error("ใช้: node scripts/d1.ts <migrate|seed|staff> <--local|--remote>")
  process.exit(1)
}
const local = where === "--local"
// cloudflare.config.ts เป็นฟังก์ชันของ mode: เรียกแบบ production เพื่ออ่าน id
const resolved = typeof config === "function" ? await config({ mode: "production", isPreview: false } as never) : config
const id = (resolved.worker.env.DB as { id?: string }).id
if (!id) {
  console.error("ยังไม่มี id ของ DB ใน cloudflare.config.ts")
  process.exit(1)
}

// เรียก cf ด้วย Node ตัวเดียวกับที่รันสคริปต์นี้ ไม่ผ่าน Shell
const require = createRequire(import.meta.url)
const cfBin = join(dirname(require.resolve("cf/package.json")), "bin", "cf")
function cf(args: string[]) {
  const result = spawnSync(process.execPath, [cfBin, ...args, ...(local ? ["--local"] : [])], { stdio: "inherit" })
  if (result.status !== 0) process.exit(result.status ?? 1)
}

if (command === "migrate") cf(["d1", "migrations", "apply", id])
if (command === "seed") cf(["d1", "raw", id, `--sql=${readFileSync("seed/0001_sample.sql", "utf8")}`])
// บน Cloudflare ห้ามใช้รหัสสำหรับลอง (อยู่บน GitHub ใครก็เห็น): ถามรหัสใหม่ของแต่ละคน
async function askPasswords(): Promise<Record<string, string>> {
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  const passwords: Record<string, string> = {}
  for (const account of DEV_STAFF) {
    let password = ""
    while (password.length < 12) password = (await rl.question(`รหัสใหม่ของ${account.name} (${account.email}) อย่างน้อย 12 ตัว: `)).trim()
    passwords[account.email] = password
  }
  rl.close()
  return passwords
}
if (command === "staff") cf(["d1", "raw", id, `--sql=${await staffSql(local ? {} : await askPasswords())}`])
