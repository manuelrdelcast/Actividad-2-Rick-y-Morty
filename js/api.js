const API_BASE_URL = 'https://rickandmortyapi.com/api';

async function fetchCharacters(page = 1) {
    try {
        const response = await fetch(`${API_BASE_URL}/character/?page=${page}`);
        if (!response.ok) throw new Error('Error en la red');
        return await response.json();
    } catch (error) {
        console.error('Error obteniendo personajes:', error);
        // Aquí podrías manejar la carga desde caché o IndexedDB si falla la red
    }
}

async function fetchEpisodes(page = 1) {
    try {
        const response = await fetch(`${API_BASE_URL}/episode/?page=${page}`);
        if (!response.ok) throw new Error('Error en la red');
        return await response.json();
    } catch (error) {
        console.error('Error obteniendo episodios:', error);
        // Aquí podrías manejar la carga desde caché o IndexedDB si falla la red
    }
}