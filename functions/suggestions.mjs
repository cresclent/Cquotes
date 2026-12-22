export async function onRequestGet({ request, env }) {
    const url = new URL(request.url);
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
    const limit = 20;
    const offset = (page - 1) * limit;

    try {
        const countRow = await env.DB
            .prepare("SELECT COUNT(*) AS total FROM suggestions")
            .first();

        const total = countRow?.total ?? 0;

        const { results } = await env.DB
            .prepare(
                `SELECT id, name, text, created_at
         FROM suggestions
         ORDER BY created_at DESC
         LIMIT ${limit} OFFSET ${offset}`
            )
            .all();

        return Response.json({
            rows: results,
            total,
            page,
            limit,
            pages: Math.max(1, Math.ceil(total / limit)),
        });
    } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
    }
}

export async function onRequestPost({ request, env }) {
    let body;
    try {
        body = await request.json();
    } catch {
        return Response.json({ error: "Bad JSON" }, { status: 400 });
    }

    const { name, text } = body;

    const trimmedName = (name || "").trim();
    const trimmedText = (text || "").trim();

    if (!trimmedName || !trimmedText) {
        return Response.json({ error: "Name and suggestion required" }, { status: 400 });
    }

    try {
        const row = await env.DB
            .prepare(
                `INSERT INTO suggestions (name, text)
         VALUES (?, ?)
         RETURNING id, name, text, created_at`
            )
            .bind(trimmedName, trimmedText)
            .first();

        return Response.json(row, { status: 201 });
    } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
    }
}

export async function onRequestDelete({ request, env }) {
    const secret = request.headers.get("x-mod-secret");
    if (!secret || secret !== env.MOD_SECRET_SUGGEST) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const id = parseInt(url.searchParams.get("id"), 10);

    if (!Number.isInteger(id)) {
        return Response.json({ error: "id required" }, { status: 400 });
    }

    try {
        await env.DB
            .prepare("DELETE FROM suggestions WHERE id = ?")
            .bind(id)
            .run();

        return Response.json({ ok: true });
    } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
    }
}