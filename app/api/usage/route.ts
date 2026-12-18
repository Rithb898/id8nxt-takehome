import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cleanUsage } from "@/lib/clean-usage";
export async function GET() {
  const input = await readFile(
    join(process.cwd(), "data/service-usage.json"),
    "utf8",
  );
  return Response.json(cleanUsage(JSON.parse(input)));
}
