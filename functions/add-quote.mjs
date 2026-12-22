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

  const { profile, text, speaker, author } = body;

  if (!profile || !SECRETS[profile]) {
    return Response.json({ error: "unknown profile" }, { status: 400 });
  }

  const secret = request.headers.get("x-mod-secret");
  if (!secret || secret !== env[SECRETS[profile]]) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const trimmed = (text || "").trim();
  if (!trimmed) {
    return Response.json({ error: "Quote text required" }, { status: 400 });
  }

  try {
    const row = await env.DB
      .prepare(
        `INSERT INTO quotes (profile, text, speaker, author)
         VALUES (?, ?, ?, ?)
         RETURNING id, profile, text, speaker, author, created_at`
      )
      .bind(
        profile,
        trimmed,
        (speaker || "").trim() || null,
        (author || "").trim() || null
      )
      .first();

    return Response.json(row, { status: 201 });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}