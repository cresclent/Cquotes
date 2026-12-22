export async function onRequestGet({ request, env }) {
    const url = new URL(request.url);
    const id = parseInt(url.searchParams.get("id"), 10);

    if (!Number.isInteger(id)) {
        return Response.json({ error: "valid id required" }, { status: 400 });
    }

    try {
        const row = await env.DB.prepare(
            "SELECT id, url, speaker, author, created_at FROM clips WHERE id = ?"
        ).bind(id).first();

        if (!row) {
            return Response.json({ row: null });
        }

        return Response.json({ row });
    } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
    }
}