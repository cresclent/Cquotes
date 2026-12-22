document.addEventListener("DOMContentLoaded", async () => {
    const container = document.getElementById("individual-quote");
    if (!container) return;

    const profile = window.location.pathname.split("/").filter(Boolean)[0] || null;
    const hash = window.location.hash.replace('#', '');
    const index = parseInt(hash, 10);

    if (!profile || !Number.isInteger(index) || index < 1) {
        container.innerHTML = `<p class="single-quote-text">Invalid quote number.</p>`;
        return;
    }

    try {
        const localSort = localStorage.getItem("sort_quotes");
        const sortParam = localSort ? `&sort=${localSort}` : "";

        const res = await fetch(`/get-quotes?profile=${profile}&limit=9999&page=1${sortParam}`);
        const data = await res.json();

        const quote = data.rows.find(q => q.row_num === index);

        if (!quote) {
            container.innerHTML = `<p class="single-quote-text">Quote #${index} not found.</p>`;
            return;
        }

        const speaker = quote.speaker ? ` - ${quote.speaker}` : "";
        const added = quote.author ? `added by ${quote.author}` : "";
        const date = new Date(quote.created_at).toLocaleDateString("en-GB");

        container.innerHTML = `
            <p class="single-quote-text">${index}. "${quote.text}${speaker}"</p>
            <div class="single-quote-meta">${added} · ${date}</div>
        `;

    } catch (err) {
        container.innerHTML = `<p class="single-quote-text" style="color:var(--danger-soft)">Error: ${err.message}</p>`;
    }
});