document.addEventListener("DOMContentLoaded", async () => {
    const container = document.getElementById("individual-clip");
    if (!container) return;

    const profile = window.location.pathname.split("/").filter(Boolean)[0] || null;
    const hash = window.location.hash.replace('#', '');
    const index = parseInt(hash, 10);

    if (!profile || !Number.isInteger(index) || index < 1) {
        container.innerHTML = `<p class="single-quote-text">Invalid clip number.</p>`;
        return;
    }

    try {
        const localSort = localStorage.getItem("sort_clips");
        const sortParam = localSort ? `&sort=${localSort}` : "";

        const res = await fetch(`/get-clip-by-number?profile=${profile}&index=${index}${sortParam}`);
        if (!res.ok) throw new Error(`fetch failed (${res.status})`);
        const data = await res.json();
        const clip = data.row;

        if (!clip) {
            container.innerHTML = `<p class="single-quote-text">Clip #${index} not found.</p>`;
            return;
        }

        const who = clip.speaker || "unknown";
        const added = clip.author ? `added by ${clip.author}` : "";
        const date = new Date(clip.created_at).toLocaleDateString("en-GB");

        const embed = typeof clipEmbed === "function"
            ? clipEmbed(clip.url)
            : `<p class="single-quote-text" style="color:var(--danger-soft)">Embed unavailable — <a href="${clip.url}" target="_blank" rel="noopener">open clip</a></p>`;

        container.innerHTML = `
            <p class="single-quote-meta" style="margin-bottom: 1rem;">#${index}</p>
            <div class="clip-embed" style="margin-bottom: 1rem;">${embed}</div>
            <div class="single-quote-meta">${who}${added ? " · " + added : ""} · ${date}</div>
        `;

    } catch (err) {
        container.innerHTML = `<p class="single-quote-text" style="color:var(--danger-soft)">Error: ${err.message}</p>`;
    }
});