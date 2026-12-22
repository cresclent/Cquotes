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
    const raw = new URL(request.url).searchParams.get("profile") || "";
    const profile = raw.trim().replace(/^@/, "").toLowerCase();

    if (!profile) return textResponse("", 200);

    try {
        const exists = await env.DB
            .prepare(`
                SELECT 1 FROM clips  WHERE LOWER(profile) = ?
                UNION ALL
                SELECT 1 FROM quotes WHERE LOWER(profile) = ?
                LIMIT 1
            `)
            .bind(profile, profile)
            .first();

        if (!exists) return textResponse("", 200);
        return textResponse(` Here look they have a cquotes page!!! https://cquotes.pages.dev/${encodeURIComponent(profile)}`);
    } catch (err) {
        return textResponse(`error: ${err?.message ?? String(err)}`, 500);
    }
}