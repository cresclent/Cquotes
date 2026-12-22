export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const profile = url.searchParams.get("profile");
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
  const limit = 5;
  const offset = (page - 1) * limit;

  if (!profile) {
    return Response.json({ error: "profile required" }, { status: 400 });
  }

  try {
    const settingRow = await env.DB
      .prepare("SELECT value FROM settings WHERE key = ?")
      .bind(`${profile}_clips_sort`)
      .first();
    const defaultSort = settingRow?.value || "asc";

    const sortParam = url.searchParams.get("sort");
    const sort = sortParam === "desc" || sortParam === "asc" ? sortParam : defaultSort;
    const order = sort === "desc" ? "DESC" : "ASC";

    const countRow = await env.DB
      .prepare("SELECT COUNT(*) AS total FROM clips WHERE profile = ?")
      .bind(profile)
      .first();
    const total = countRow?.total ?? 0;

    const { results } = await env.DB
      .prepare(
        `WITH RankedClips AS (
           SELECT id, url, speaker, author, created_at,
                  ROW_NUMBER() OVER (PARTITION BY profile ORDER BY created_at ASC, id ASC) as row_num
           FROM clips
           WHERE profile = ?
         )
         SELECT id, url, speaker, author, created_at, row_num
         FROM RankedClips
         ORDER BY created_at ${order}, id ${order}
         LIMIT ${limit} OFFSET ${offset}`
      )
      .bind(profile)
      .all();

    return Response.json({
      rows: results,
      total,
      page,
      limit,
      sort,
      pages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}