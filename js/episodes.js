let db;
let currentEpisodePage = 1;
let currentEpisodeSearch = '';

const DB_NAME = 'RickAndMortyLocalDB';
const DB_VERSION = 1;

document.addEventListener('DOMContentLoaded', () => {
    initEpisodesDB();
});

// ==========================================
// 1. INICIALIZACIÓN DE INDEXEDDB
// ==========================================
function initEpisodesDB() {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onupgradeneeded = (event) => {
        const localDb = event.target.result;
        // Creamos episodios si no existe
        if (!localDb.objectStoreNames.contains('episodes')) {
            localDb.createObjectStore('episodes', { keyPath: 'id' });
        }
        // Creamos personajes por si el usuario entra aquí primero
        if (!localDb.objectStoreNames.contains('characters')) {
            localDb.createObjectStore('characters', { keyPath: 'id' });
        }
    };
    
    request.onsuccess = (event) => {
        db = event.target.result;
        loadEpisodesPage(currentEpisodePage, currentEpisodeSearch);
        setupEpisodeEvents();
    };
}

// ==========================================
// 2. EVENTOS DEL DOM Y BUSCADOR
// ==========================================
function setupEpisodeEvents() {
    const loadMoreEpisodesBtn = document.getElementById('loadMoreEpisodesBtn');
    const searchInput = document.getElementById('searchEpisode');

    if (loadMoreEpisodesBtn) {
        loadMoreEpisodesBtn.addEventListener('click', () => {
            currentEpisodePage++;
            loadEpisodesPage(currentEpisodePage, currentEpisodeSearch);
        });
    }

    if (searchInput) {
        let timeout;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => {
                currentEpisodeSearch = e.target.value;
                currentEpisodePage = 1;
                loadEpisodesPage(currentEpisodePage, currentEpisodeSearch, true);
            }, 400);
        });
    }
}

// ==========================================
// 3. CARGA DE DATOS (API / LOCAL)
// ==========================================
async function loadEpisodesPage(page, searchTerm = '', isNewSearch = false) {
    const loadMoreEpisodesBtn = document.getElementById('loadMoreEpisodesBtn');
    if (loadMoreEpisodesBtn) loadMoreEpisodesBtn.disabled = false;

    const cleanSearchTerm = searchTerm.trim();

    const localData = await getEpisodesFromLocalQuery(page, cleanSearchTerm.toLowerCase());

    if (localData && localData.length > 0) {
        renderEpisodesTable(localData, !isNewSearch);
    } else {
        try {
            let url = `https://rickandmortyapi.com/api/episode/?page=${page}`;
            if (cleanSearchTerm) {
                url += `&name=${encodeURIComponent(cleanSearchTerm)}`;
            }

            const response = await fetch(url);
            if (!response.ok) throw new Error("No se encontraron registros");
            const data = await response.json();

            const recordsToSave = data.results.map(ep => ({
                ...ep,
                queryKey: `${cleanSearchTerm.toLowerCase()}_p${page}`
            }));

            await saveEpisodesToLocal(recordsToSave);
            renderEpisodesTable(recordsToSave, !isNewSearch);
        } catch (error) {
            console.warn("Búsqueda finalizada o sin conexión:", error);
            if (isNewSearch) {
                document.querySelector('#episodesTable tbody').innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">No se encontraron episodios que coincidan.</td></tr>';
            } else {
                alert("Has llegado al final de los resultados disponibles.");
            }
            if (loadMoreEpisodesBtn) loadMoreEpisodesBtn.disabled = true;
        }
    }
}

// ==========================================
// 4. RENDERIZADO DE INTERFAZ
// ==========================================
function renderEpisodesTable(episodesList, append = false) {
    const tableBody = document.querySelector('#episodesTable tbody');
    if (!append) tableBody.innerHTML = ''; 

    episodesList.forEach(ep => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${ep.id}</td>
            <td><span id="name-ep-txt-${ep.id}">${ep.name}</span></td>
            <td><span id="date-ep-txt-${ep.id}">${ep.air_date}</span></td>
            <td>${ep.episode}</td>
            <td>
                <a href="${ep.url}" target="_blank" class="btn btn-sm btn-outline-info">API Link 🔗</a>
            </td>
            <td>
                <div id="actions-ep-container-${ep.id}" class="d-flex gap-1 flex-row align-items-center">
                    <button class="btn btn-sm btn-outline-primary" onclick="window.location.href='episode-detail.html?id=${ep.id}'">Ver Detalle</button>
                    <button class="btn btn-sm btn-warning text-dark fw-bold" onclick="editEpisodeInline(${ep.id})">Editar</button>
                </div>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

// ==========================================
// 5. INDEXEDDB CONSULTAS (CORREGIDO)
// ==========================================
function saveEpisodesToLocal(episodes) {
    return new Promise((resolve) => {
        const transaction = db.transaction(['episodes'], 'readwrite');
        const store = transaction.objectStore('episodes');
        
        episodes.forEach(ep => {
            const request = store.get(ep.id);
            request.onsuccess = () => {
                const existing = request.result;
                const existingKeys = existing && existing.queryKeys ? existing.queryKeys : [];
                
                if (existing && existing.queryKey && !existingKeys.includes(existing.queryKey)) {
                    existingKeys.push(existing.queryKey);
                }

                if (!existingKeys.includes(ep.queryKey)) {
                    existingKeys.push(ep.queryKey);
                }

                ep.queryKeys = existingKeys;
                store.put(ep); 
            };
        });
        
        transaction.oncomplete = () => resolve();
    });
}

function getEpisodesFromLocalQuery(page, searchTerm) {
    return new Promise((resolve) => {
        const transaction = db.transaction(['episodes'], 'readonly');
        const store = transaction.objectStore('episodes');
        const request = store.getAll();

        request.onsuccess = () => {
            const allSaved = request.result;
            const searchPattern = `${searchTerm}_p${page}`;
            
            const matches = allSaved.filter(ep => ep.queryKeys && ep.queryKeys.includes(searchPattern));
            
            // Ordenar por ID para mantener consistencia
            matches.sort((a, b) => a.id - b.id);
            resolve(matches);
        };
        request.onerror = () => resolve([]);
    });
}

// ==========================================
// 6. EDICIÓN EN FILA (INLINE EDITING)
// ==========================================
window.editEpisodeInline = function(id) {
    const nameSpan = document.getElementById(`name-ep-txt-${id}`);
    const dateSpan = document.getElementById(`date-ep-txt-${id}`);
    const actionsContainer = document.getElementById(`actions-ep-container-${id}`);

    const currentName = nameSpan.innerText;
    const currentDate = dateSpan.innerText;

    nameSpan.innerHTML = `<input type="text" id="input-epname-${id}" class="form-control form-control-sm" value="${currentName}">`;
    dateSpan.innerHTML = `<input type="text" id="input-epdate-${id}" class="form-control form-control-sm" value="${currentDate}">`;

    actionsContainer.innerHTML = `
        <button class="btn btn-sm btn-success" onclick="saveEpisodeInline(${id})">Guardar</button>
        <button class="btn btn-sm btn-secondary" onclick="cancelEpisodeEdit(${id}, '${currentName}', '${currentDate}')">X</button>
    `;
};

window.saveEpisodeInline = function(id) {
    const nuevoNombre = document.getElementById(`input-epname-${id}`).value.trim();
    const nuevaFecha = document.getElementById(`input-epdate-${id}`).value.trim();

    if (!nuevoNombre || !nuevaFecha) {
        alert("Los campos no pueden quedar vacíos.");
        return;
    }

    const transaction = db.transaction(['episodes'], 'readwrite');
    const store = transaction.objectStore('episodes');
    const request = store.get(id);

    request.onsuccess = () => {
        const episodio = request.result;
        if (episodio) {
            episodio.name = nuevoNombre;
            episodio.air_date = nuevaFecha;
            
            store.put(episodio);
            
            transaction.oncomplete = () => {
                document.getElementById(`name-ep-txt-${id}`).innerText = nuevoNombre;
                document.getElementById(`date-ep-txt-${id}`).innerText = nuevaFecha;
                
                document.getElementById(`actions-ep-container-${id}`).innerHTML = `
                    <button class="btn btn-sm btn-outline-primary" onclick="window.location.href='episode-detail.html?id=${id}'">Ver Detalle</button>
                    <button class="btn btn-sm btn-warning text-dark fw-bold" onclick="editEpisodeInline(${id})">Editar</button>
                `;
            };
        }
    };
};

window.cancelEpisodeEdit = function(id, name, date) {
    document.getElementById(`name-ep-txt-${id}`).innerText = name;
    document.getElementById(`date-ep-txt-${id}`).innerText = date;
    
    document.getElementById(`actions-ep-container-${id}`).innerHTML = `
        <button class="btn btn-sm btn-outline-primary" onclick="window.location.href='episode-detail.html?id=${id}'">Ver Detalle</button>
        <button class="btn btn-sm btn-warning text-dark fw-bold" onclick="editEpisodeInline(${id})">Editar</button>
    `;
};