const PROFILES = new Set([
    "ceranick",
    "dorkusgiganticus",
    "cresclent",
    "josh__mr",
]);

const CORS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
};

function textResponse(body, status = 200) {
    return new Response(body, {
        status,
        headers: { "Content-Type": "text/plain; charset=utf-8", ...CORS },
    });
}

export async function onRequestOptions() {
    return new Response(null, { status: 204, headers: CORS });
}

export async function onRequestGet({ request, env }) {
    const profile = new URL(request.url).searchParams.get("profile");

    if (!profile || !PROFILES.has(profile)) {
        return textResponse("unknown profile", 400);
    }

    try {
        const row = await env.DB
            .prepare("SELECT COUNT(*) AS total FROM quotes WHERE profile = ?")
            .bind(profile)
            .first();

        const total = row?.total ?? 0;
        if (total < 1) return textResponse("0", 200);

        const n = Math.floor(Math.random() * total) + 1;
        return textResponse(String(n));
    } catch (err) {
        return textResponse(`error: ${err.message}`, 500);
    }
}