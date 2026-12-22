const SECRETS = {
    ceranick: "MOD_SECRET_CERANICK",
    dorkusgiganticus: "MOD_SECRET_DORKUS",
    cresclent: "MOD_SECRET_CRES",
    josh__mr: "MOD_SECRET_JOSH__MR",
};

export async function onRequestPost({ request, env }) {
    let body;
    try {
        body = await request.json();
    } catch {
        return Response.json({ error: "Bad JSON" }, { status: 400 });
    }

    const { profile, type, sort } = body;

    if (!profile || !SECRETS[profile]) {
        return Response.json({ error: "unknown profile" }, { status: 400 });
    }
    if (type !== "quotes" && type !== "clips") {
        return Response.json({ error: "invalid type" }, { status: 400 });
    }
    if (sort !== "asc" && sort !== "desc") {
        return Response.json({ error: "invalid sort" }, { status: 400 });
    }

    const secret = request.headers.get("x-mod-secret");
    if (!secret || secret !== env[SECRETS[profile]]) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const key = `${profile}_${type}_sort`;
        await env.DB
            .prepare(
                `INSERT INTO settings (key, value) 
         VALUES (?, ?) 
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`
            )
            .bind(key, sort)
            .run();

        return Response.json({ ok: true });
    } catch (err) {
        return Response.json({ error: err.message }, { status: 500 });
    }
}