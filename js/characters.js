document.addEventListener('DOMContentLoaded', async () => {
    const tableBody = document.querySelector('#charactersTable tbody');
    const searchInput = document.getElementById('searchCharacter');
    
    // Cargar datos iniciales
    const data = await fetchCharacters();
    let characters = data.results;

    function renderTable(chars) {
        tableBody.innerHTML = '';
        chars.forEach(char => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${char.id}</td>
                <td>${char.name}</td>
                <td>${char.species}</td>
                <td>${char.gender}</td>
                <td><button onclick="viewDetails(${char.id})">Ver Detalle</button></td>
            `;
            tableBody.appendChild(row);
        });
    }

    renderTable(characters);

    // Buscador en tiempo real
    searchInput.addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const filtered = characters.filter(char => char.name.toLowerCase().includes(term));
        renderTable(filtered);
    });
});

function viewDetails(id) {
    // Lógica para abrir el modal o la vista de detalle
    console.log('Viendo detalles del ID:', id);
}