const SECRETS = {
  ceranick: "MOD_SECRET_CERANICK",
  dorkusgiganticus: "MOD_SECRET_DORKUS",
  cresclent: "MOD_SECRET_CRES",
  josh__mr: "MOD_SECRET_JOSH__MR",
};

export async function onRequest({ request, env }) {
  if (request.method !== "DELETE" && request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const url = new URL(request.url);
  const id = parseInt(url.searchParams.get("id"), 10);
  const profile = url.searchParams.get("profile");

  if (!Number.isInteger(id)) {
    return Response.json({ error: "id required" }, { status: 400 });
  }
  if (!profile || !SECRETS[profile]) {
    return Response.json({ error: "unknown profile" }, { status: 400 });
  }

  const secret = request.headers.get("x-mod-secret");
  if (!secret || secret !== env[SECRETS[profile]]) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await env.DB
      .prepare("DELETE FROM quotes WHERE id = ? AND profile = ?")
      .bind(id, profile)
      .run();

    return Response.json({ ok: true });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}