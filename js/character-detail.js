const DB_NAME = 'RickAndMortyLocalDB';
const DB_VERSION = 1;
let db;

document.addEventListener('DOMContentLoaded', () => {
    // 1. Obtener el ID desde la URL (?id=X)
    const urlParams = new URLSearchParams(window.location.search);
    const characterId = parseInt(urlParams.get('id'));

    if (!characterId) {
        window.location.href = 'characters.html';
        return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = (event) => {
        console.error("Error al abrir IndexedDB:", event.target.error);
        showErrorUI();
    };

    request.onsuccess = (event) => {
        db = event.target.result;
        getCharacterDetails(characterId);
    };
});

// ==========================================
// CONSULTAR DETALLE EN INDEXEDDB
// ==========================================
function getCharacterDetails(id) {
    const transaction = db.transaction(['characters'], 'readonly');
    const store = transaction.objectStore('characters');
    const request = store.get(id); 

    request.onsuccess = () => {
        const char = request.result;
        if (char) {
            renderDetailCard(char);
        } else {
            showErrorUI("El personaje no se encontró en el almacenamiento local.");
        }
    };

    request.onerror = () => showErrorUI();
}

// ==========================================
// RENDERIZAR LA TARJETA COMPLETA (UI)
// ==========================================
function renderDetailCard(char) {
    const cardContainer = document.getElementById('characterDetailCard');

    let statusBadge = 'bg-secondary';
    if (char.status === 'Alive') statusBadge = 'bg-success';
    if (char.status === 'Dead') statusBadge = 'bg-danger';

    cardContainer.innerHTML = `
        <div class="position-relative mb-4">
            <img src="${char.image}" alt="${char.name}" class="img-fluid rounded-4 shadow-sm" style="max-height: 300px; width: 100%; object-fit: cover;">
            <span class="position-absolute top-0 start-0 m-3 badge ${statusBadge} fs-6 shadow-sm">${char.status}</span>
        </div>
        <h1 class="h2 mb-3 fw-bold">${char.name}</h1>
        <hr class="my-4 opacity-25">
        <div class="row g-3 text-start">
            <div class="col-6">
                <small class="text-muted d-block">Especie</small>
                <span class="fw-semibold">${char.species}</span>
            </div>
            <div class="col-6">
                <small class="text-muted d-block">Género</small>
                <span class="fw-semibold">${char.gender}</span>
            </div>
            <div class="col-12">
                <small class="text-muted d-block">Origen</small>
                <span class="fw-semibold">${char.origin?.name || 'Desconocido'}</span>
            </div>
            <div class="col-12">
                <small class="text-muted d-block">Última Ubicación Conocida</small>
                <span class="fw-semibold">${char.location?.name || 'Desconocida'}</span>
            </div>
        </div>
    `;
}

function showErrorUI(message = "Ocurrió un error al cargar los detalles.") {
    const cardContainer = document.getElementById('characterDetailCard');
    cardContainer.innerHTML = `
        <div class="alert alert-danger my-4" role="alert">
            ${message}
        </div>
        <a href="characters.html" class="btn btn-primary">Volver al listado</a>
    `;
}