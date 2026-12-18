function escapeHTML(str = "") {
    return String(str)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
}

function renderSites(container, sites, emptyMessage) {
    if (!sites || sites.length === 0) {
        container.innerHTML = `<p>${escapeHTML(emptyMessage)}</p>`;
        return;
    }

    container.innerHTML = sites
        .map(
            (site) => `
                <div class="someLink">
                    <h3><a href="${escapeHTML(site.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(site.name)}</a></h3>
                    <p>${escapeHTML(site.description)}</p>
                </div>
            `
        )
        .join("");
}

function setupHomeRedirect(searchInput, searchButton) {
    function goToResults() {
        if (!searchInput) return;
        const query = searchInput.value.trim();
        const target = query
            ? `results.html?q=${encodeURIComponent(query)}`
            : "results.html";
        window.location.href = target;
    }

    const searchForm = searchInput ? searchInput.closest("form") : null;
    if (searchForm) {
        searchForm.addEventListener("submit", (event) => {
            event.preventDefault();
            goToResults();
        });
    } else {
        if (searchButton) {
            searchButton.addEventListener("click", goToResults);
        }
        if (searchInput) {
            searchInput.addEventListener("keydown", (event) => {
                if (event.key === "Enter") {
                    event.preventDefault();
                    goToResults();
                }
            });
        }
    }
}

async function loadDirectory() {
    const searchInput = document.getElementById("searchInput");
    const searchButton = document.getElementById("searchButton");
    const container = document.querySelector(".directory");

    if (!container) {
        setupHomeRedirect(searchInput, searchButton);
        return;
    }

    let data;
    try {
        const response = await fetch("/JSON/websites.json");
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        data = await response.json();
    } catch (error) {
        container.innerHTML = "<p>Could not load websites list.</p>";
        console.error(error);
        return;
    }

    const categories = data.categories || {};
    const allSites = Object.entries(categories).flatMap(([categoryName, sites]) =>
        (Array.isArray(sites) ? sites : []).map((site) => ({
            ...site,
            category: categoryName
        }))
    );

    const params = new URLSearchParams(window.location.search);
    const currentCat = (params.get("cat") || "").trim();
    const initialQuery = (params.get("q") || "").trim();

    if (searchInput && initialQuery) {
        searchInput.value = initialQuery;
    }

    function updateView(queryText, shouldUpdateUrl = true) {
        const query = queryText.trim();

        if (shouldUpdateUrl) {
            const nextUrl = new URL(window.location.href);
            if (query) {
                nextUrl.searchParams.set("q", query);
            } else {
                nextUrl.searchParams.delete("q");
            }
            window.history.replaceState({}, "", nextUrl);
        }

        if (query && typeof Fuse !== "undefined") {
            const pool = currentCat ? (categories[currentCat] || []) : allSites;
            const fuse = new Fuse(pool, {
                keys: ["name", "description", "category"],
                threshold: 0.35,
                ignoreLocation: true
            });
            const matches = fuse.search(query).map((result) => result.item);
            renderSites(container, matches, `No results found for "${query}".`);
            return;
        }

        if (currentCat) {
            const catSites = categories[currentCat];
            renderSites(container, catSites, "Category not found or empty!");
            return;
        }
    }

    updateView(initialQuery, false);

    if (searchButton && searchInput) {
        searchButton.addEventListener("click", () => updateView(searchInput.value, true));
        searchInput.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                updateView(searchInput.value, true);
            }
        });
    }
}

loadDirectory();