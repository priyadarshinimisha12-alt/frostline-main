import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!process.env.DATABASE_URL) {
    return Response.json(
      {
        ok: false,
        configured: false,
        message: "DATABASE_URL is not configured (optional persistence layer).",
      },
      { status: 503 },
    );
  }

  try {
    const { db } = await import("@/db");
    await db.execute(sql`select 1`);
    return Response.json({ ok: true, configured: true });
  } catch {
    return Response.json({ ok: false, configured: true }, { status: 500 });
  }
}
