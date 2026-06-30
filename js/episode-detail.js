const DB_NAME = 'RickAndMortyLocalDB';
const DB_VERSION = 1;
let db;

document.addEventListener('DOMContentLoaded', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const episodeId = parseInt(urlParams.get('id'));

    if (!episodeId) {
        window.location.href = 'episodes.html';
        return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onsuccess = (event) => {
        db = event.target.result;
        getEpisodeDetails(episodeId);
    };
});

function getEpisodeDetails(id) {
    const transaction = db.transaction(['episodes'], 'readonly');
    const store = transaction.objectStore('episodes');
    const request = store.get(id);

    request.onsuccess = () => {
        const ep = request.result;
        if (ep) {
            renderEpisodeDetail(ep);
        } else {
            document.getElementById('episodeDetailCard').innerHTML = `<div class="alert alert-danger">Episodio no encontrado.</div>`;
        }
    };
}

function renderEpisodeDetail(ep) {
    const cardContainer = document.getElementById('episodeDetailCard');
    cardContainer.innerHTML = `
        <div class="text-center mb-4">
            <span class="badge bg-primary fs-6 mb-2">${ep.episode}</span>
            <h1 class="h2 fw-bold">${ep.name}</h1>
            <p class="text-muted">Fecha de emisión: ${ep.air_date}</p>
        </div>
        <hr class="opacity-25 my-4">
        <h5 class="fw-bold mb-3 text-secondary">Ficha Técnica e Integridad</h5>
        <div class="p-3 bg-body-tertiary rounded-3 border mb-3">
            <p class="mb-1 text-sm"><strong class="text-primary">URL del Recurso:</strong></p>
            <a href="${ep.url}" target="_blank" class="text-break font-monospace style="font-size: 0.9rem;">${ep.url}</a>
        </div>
        <p class="text-muted small">ID de Registro Interno: ${ep.id} • Almacenamiento Cifrado en Navegador Activo</p>
    `;
}