export async function onRequestGet({ request, env }) {
    const url = new URL(request.url);
    const profile = url.searchParams.get("profile");
    const index = parseInt(url.searchParams.get("index"), 10);

    if (!profile) {
        return Response.json({ error: "profile required" }, { status: 400 });
    }
    if (!Number.isInteger(index) || index < 1) {
        return Response.json({ error: "valid index required" }, { status: 400 });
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

        const row = await env.DB
            .prepare(
                `WITH RankedClips AS (
           SELECT id, url, speaker, author, created_at,
                  ROW_NUMBER() OVER (PARTITION BY profile ORDER BY created_at ASC, id ASC) as row_num
           FROM clips
           WHERE profile = ?
         )
         SELECT id, url, speaker, author, created_at, row_num
         FROM RankedClips
         WHERE row_num = ?
         ORDER BY created_at ${order}, id ${order}`
            )
            .bind(profile, index)
            .first();

        if (!row) {
            return Response.json({ row: null });
        }

        return Response.json({ row, sort });
    } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
    }
}