export async function onRequestGet({ request, env }) {
  const profile = new URL(request.url).searchParams.get("profile");
  if (!profile) {
    return Response.json({ error: "profile required" }, { status: 400 });
  }

  try {
    const row = await env.DB
      .prepare(
        `SELECT id, text, speaker, author, created_at
         FROM quotes
         WHERE profile = ?
         ORDER BY RANDOM()
         LIMIT 1`
      )
      .bind(profile)
      .first();

    if (!row) {
      return Response.json({ row: null, position: null });
    }

    const posRow = await env.DB
      .prepare(
        `SELECT COUNT(*) AS position
         FROM quotes
         WHERE profile = ?
           AND (created_at < ? OR (created_at = ? AND id <= ?))`
      )
      .bind(profile, row.created_at, row.created_at, row.id)
      .first();

    return Response.json({ row, position: posRow?.position ?? null });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}