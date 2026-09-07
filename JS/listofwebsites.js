async function loadDirectory() {
    const response = await fetch('/JSON/websites.json');
    const data = await response.json();
    
    const params = new URLSearchParams(window.location.search);
    const currentCat = params.get('cat'); 

    const container = document.querySelector('.directory');
    const sites = data.categories[currentCat];

    if (sites) {
        container.innerHTML = '';
        sites.forEach(site => {
            container.innerHTML += `
                <div class="someLink">
                    <h3><a href="${site.url}" target="_blank">${site.name}</a></h3>
                    <p>${site.description}</p>
                </div>
            `;
        });
    } else {
        container.innerHTML = '<p>Category not found or empty!</p>';
    }
}

loadDirectory();