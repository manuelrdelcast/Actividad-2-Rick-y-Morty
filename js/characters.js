let db;
let currentPage = 1;
let currentSearchTerm = ''; 

const DB_NAME = 'RickAndMortyLocalDB';
const DB_VERSION = 1;

document.addEventListener('DOMContentLoaded', () => {
    initIndexedDB();
});

// ==========================================
// 1. INICIALIZACIÓN DE INDEXEDDB
// ==========================================
function initIndexedDB() {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onupgradeneeded = (event) => {
        const localDb = event.target.result;
        // Creamos personajes si no existe
        if (!localDb.objectStoreNames.contains('characters')) {
            localDb.createObjectStore('characters', { keyPath: 'id' });
        }
        // Creamos episodios por si el usuario entra aquí primero
        if (!localDb.objectStoreNames.contains('episodes')) {
            localDb.createObjectStore('episodes', { keyPath: 'id' });
        }
    }
    
    request.onsuccess = (event) => {
        db = event.target.result;
        loadCharactersPage(currentPage, currentSearchTerm);
        setupEvents();
    };
}

// ==========================================
// 2. EVENTOS DEL DOM Y BUSCADOR
// ==========================================
function setupEvents() {
    const loadMoreBtn = document.getElementById('loadMoreBtn');
    const searchInput = document.getElementById('searchCharacter');

    if (loadMoreBtn) {
        loadMoreBtn.addEventListener('click', () => {
            currentPage++;
            loadCharactersPage(currentPage, currentSearchTerm);
        });
    }

    if (searchInput) {
        let timeout;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => {
                currentSearchTerm = e.target.value; // Se pasa el valor original
                currentPage = 1;
                loadCharactersPage(currentPage, currentSearchTerm, true);
            }, 400);
        });
    }
}

// ==========================================
// 3. CARGA DE DATOS (API / LOCAL)
// ==========================================
async function loadCharactersPage(page, searchTerm = '', isNewSearch = false) {
    const loadMoreBtn = document.getElementById('loadMoreBtn');
    if (loadMoreBtn) loadMoreBtn.disabled = false;

    const cleanSearchTerm = searchTerm.trim();

    // Buscar primero en caché local usando la clave unificada en minúsculas
    const localData = await getCharactersFromLocalQuery(page, cleanSearchTerm.toLowerCase());

    if (localData && localData.length > 0) {
        renderTable(localData, !isNewSearch);
    } else {
        try {
            let url = `https://rickandmortyapi.com/api/character/?page=${page}`;
            if (cleanSearchTerm) {
                url += `&name=${encodeURIComponent(cleanSearchTerm)}`;
            }

            const response = await fetch(url);
            if (!response.ok) throw new Error("No se encontraron registros");
            const data = await response.json();

            const recordsToSave = data.results.map(char => ({
                ...char,
                queryKey: `${cleanSearchTerm.toLowerCase()}_p${page}`
            }));

            await saveCharactersToLocal(recordsToSave);
            renderTable(recordsToSave, !isNewSearch);
        } catch (error) {
            console.warn("Búsqueda finalizada o sin conexión:", error);
            if (isNewSearch) {
                document.querySelector('#charactersTable tbody').innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">No se encontraron personajes que coincidan.</td></tr>';
            } else {
                alert("Has llegado al final de los resultados disponibles.");
            }
            if (loadMoreBtn) loadMoreBtn.disabled = true;
        }
    }
}

// ==========================================
// 4. RENDERIZADO DE INTERFAZ
// ==========================================
function renderTable(charactersList, append = false) {
    const tableBody = document.querySelector('#charactersTable tbody');
    if (!append) tableBody.innerHTML = ''; 

    charactersList.forEach(char => {
        const row = document.createElement('tr');
        row.id = `row-char-${char.id}`;
        row.innerHTML = `
            <td>${char.id}</td>
            <td class="d-flex align-items-center gap-3">
                <img src="${char.image}" alt="${char.name}" class="rounded-circle shadow-sm" style="width: 40px; height: 40px; object-fit: cover;">
                <span id="name-txt-${char.id}">${char.name}</span>
            </td>
            <td><span id="species-txt-${char.id}">${char.species}</span></td>
            <td><span id="gender-txt-${char.id}">${char.gender}</span></td>
            <td>
                <div id="actions-container-${char.id}" class="d-flex gap-1 flex-row align-items-center">
                    <button class="btn btn-sm btn-outline-primary" onclick="window.location.href='character-detail.html?id=${char.id}'">Ver Detalle</button>
                    <button class="btn btn-sm btn-warning text-dark fw-bold" onclick="editCharacterInline(${char.id})">Editar</button>
                </div>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

// ==========================================
// 5. INDEXEDDB CONSULTAS (CORREGIDO)
// ==========================================
function saveCharactersToLocal(characters) {
    return new Promise((resolve) => {
        const transaction = db.transaction(['characters'], 'readwrite');
        const store = transaction.objectStore('characters');
        
        characters.forEach(char => {
            // Buscamos si el personaje ya existe en la base de datos
            const request = store.get(char.id);
            request.onsuccess = () => {
                const existing = request.result;
                // Si existe, conservamos sus etiquetas anteriores; si no, creamos un arreglo vacío
                const existingKeys = existing && existing.queryKeys ? existing.queryKeys : [];
                
                // Si venía de una versión anterior con 'queryKey' único, lo migramos
                if (existing && existing.queryKey && !existingKeys.includes(existing.queryKey)) {
                    existingKeys.push(existing.queryKey);
                }

                // Le agregamos la nueva etiqueta de la búsqueda actual (sin duplicar)
                if (!existingKeys.includes(char.queryKey)) {
                    existingKeys.push(char.queryKey);
                }

                char.queryKeys = existingKeys;
                store.put(char); // Guardamos la versión combinada
            };
        });
        
        transaction.oncomplete = () => resolve();
    });
}

function getCharactersFromLocalQuery(page, searchTerm) {
    return new Promise((resolve) => {
        const transaction = db.transaction(['characters'], 'readonly');
        const store = transaction.objectStore('characters');
        const request = store.getAll();

        request.onsuccess = () => {
            const allSaved = request.result;
            const searchPattern = `${searchTerm}_p${page}`;
            
            // Filtramos revisando si el arreglo queryKeys contiene nuestra búsqueda actual
            const matches = allSaved.filter(char => char.queryKeys && char.queryKeys.includes(searchPattern));
            
            // Ordenar por ID para que la tabla siempre se vea secuencial y limpia
            matches.sort((a, b) => a.id - b.id);
            resolve(matches);
        };
        request.onerror = () => resolve([]);
    });
}
// ==========================================
// 6. EDICIÓN EN FILA (INLINE EDITING)
// ==========================================
window.editCharacterInline = function(id) {
    const nameSpan = document.getElementById(`name-txt-${id}`);
    const speciesSpan = document.getElementById(`species-txt-${id}`);
    const genderSpan = document.getElementById(`gender-txt-${id}`);
    const actionsContainer = document.getElementById(`actions-container-${id}`);

    const currentName = nameSpan.innerText;
    const currentSpecies = speciesSpan.innerText;
    const currentGender = genderSpan.innerText;

    nameSpan.innerHTML = `<input type="text" id="input-name-${id}" class="form-control form-control-sm" value="${currentName}">`;
    speciesSpan.innerHTML = `<input type="text" id="input-species-${id}" class="form-control form-control-sm" value="${currentSpecies}">`;
    
    genderSpan.innerHTML = `
        <select id="input-gender-${id}" class="form-select form-select-sm">
            <option value="Male" ${currentGender === 'Male' ? 'selected' : ''}>Male</option>
            <option value="Female" ${currentGender === 'Female' ? 'selected' : ''}>Female</option>
            <option value="Genderless" ${currentGender === 'Genderless' ? 'selected' : ''}>Genderless</option>
            <option value="unknown" ${currentGender === 'unknown' ? 'selected' : ''}>unknown</option>
        </select>
    `;

    actionsContainer.innerHTML = `
        <button class="btn btn-sm btn-success" onclick="saveCharacterInline(${id})">Guardar</button>
        <button class="btn btn-sm btn-secondary" onclick="cancelCharacterEdit(${id}, '${currentName}', '${currentSpecies}', '${currentGender}')">X</button>
    `;
};

window.saveCharacterInline = function(id) {
    const nuevoNombre = document.getElementById(`input-name-${id}`).value.trim();
    const nuevaEspecie = document.getElementById(`input-species-${id}`).value.trim();
    const nuevoGenero = document.getElementById(`input-gender-${id}`).value;

    if (!nuevoNombre || !nuevaEspecie) {
        alert("Los campos no pueden quedar vacíos.");
        return;
    }

    // Buscamos directamente en IndexedDB para asegurar integridad sin depender de arrays globales
    const transaction = db.transaction(['characters'], 'readwrite');
    const store = transaction.objectStore('characters');
    const request = store.get(id);

    request.onsuccess = () => {
        const personaje = request.result;
        if (personaje) {
            personaje.name = nuevoNombre;
            personaje.species = nuevaEspecie;
            personaje.gender = nuevoGenero;
            
            store.put(personaje); // Actualizar registro
            
            transaction.oncomplete = () => {
                document.getElementById(`name-txt-${id}`).innerText = nuevoNombre;
                document.getElementById(`species-txt-${id}`).innerText = nuevaEspecie;
                document.getElementById(`gender-txt-${id}`).innerText = nuevoGenero;
                
                // Restablecer botones originales alineados
                document.getElementById(`actions-container-${id}`).innerHTML = `
                    <button class="btn btn-sm btn-outline-primary" onclick="window.location.href='character-detail.html?id=${id}'">Ver Detalle</button>
                    <button class="btn btn-sm btn-warning text-dark fw-bold" onclick="editCharacterInline(${id})">Editar</button>
                `;
            };
        }
    };
};

window.cancelCharacterEdit = function(id, name, species, gender) {
    document.getElementById(`name-txt-${id}`).innerText = name;
    document.getElementById(`species-txt-${id}`).innerText = species;
    document.getElementById(`gender-txt-${id}`).innerText = gender;
    
    // Restablecer botones originales alineados
    document.getElementById(`actions-container-${id}`).innerHTML = `
        <button class="btn btn-sm btn-outline-primary" onclick="window.location.href='character-detail.html?id=${id}'">Ver Detalle</button>
        <button class="btn btn-sm btn-warning text-dark fw-bold" onclick="editCharacterInline(${id})">Editar</button>
    `;
};