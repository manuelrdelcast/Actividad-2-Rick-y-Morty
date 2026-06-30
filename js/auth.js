document.addEventListener('DOMContentLoaded', () => {
    // === CAPTURA DE FORMULARIOS ===
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const recoverForm = document.getElementById('recoverForm');
    const logoutBtn = document.getElementById('logoutBtn');

    // Inicializar la "Base de Datos" simulada en LocalStorage si no existe
    if (!localStorage.getItem('users')) {
        localStorage.setItem('users', JSON.stringify([]));
    }

    // ==========================================
    // 1. PROCESAR REGISTRO (Solo si está en register.html)
    // ==========================================
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const name = document.getElementById('regName').value.trim();
            const email = document.getElementById('regEmail').value.trim().toLowerCase();
            const password = document.getElementById('regPassword').value;

            const users = JSON.parse(localStorage.getItem('users'));

            // Validar duplicados
            const userExists = users.find(user => user.email === email);
            if (userExists) {
                alert('Este correo electrónico ya se encuentra registrado.');
                return;
            }

            // Guardar usuario
            users.push({ name, email, password });
            localStorage.setItem('users', JSON.stringify(users));

            alert('¡Registro exitoso! Redireccionando al inicio de sesión...');
            // Navegación nativa mediante JS hacia el Login
            window.location.href = 'index.html';
        });
    }

    // ==========================================
    // 2. PROCESAR LOGIN (Solo si está en index.html)
    // ==========================================
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const email = document.getElementById('loginEmail').value.trim().toLowerCase();
            const password = document.getElementById('loginPassword').value;

            const users = JSON.parse(localStorage.getItem('users'));
            const validUser = users.find(user => user.email === email && user.password === password);

            if (validUser) {
                localStorage.setItem('session_active', 'true');
                localStorage.setItem('logged_user', JSON.stringify({ name: validUser.name, email: validUser.email }));
                
                // Redireccionar a la pantalla de personajes
                window.location.href = 'characters.html';
            } else {
                alert('Credenciales incorrectas. Por favor, verifica tu correo y contraseña.');
            }
        });
    }

    // ==========================================
    // 3. PROCESAR RECUPERACIÓN (Solo si está en password-recovery.html)
    // ==========================================
    if (recoverForm) {
        recoverForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const email = document.getElementById('recoverEmail').value.trim().toLowerCase();
            const users = JSON.parse(localStorage.getItem('users'));
            const userExists = users.find(user => user.email === email);

            if (userExists) {
                alert(`Se ha enviado un enlace de restauración al correo: ${email}.\n(Simulación: Su contraseña es "${userExists.password}")`);
            } else {
                alert('El correo electrónico ingresado no coincide con ningún usuario registrado.');
            }

            window.location.href = 'index.html';
        });
    }

    // ==========================================
    // 4. LÓGICA GLOBAL DE CERRAR SESIÓN
    // ==========================================
    // Al estar fuera de los "if" anteriores, se ejecutará en cualquier página 
    // (como characters.html o episodes.html) que contenga el botón 'logoutBtn'
    if (logoutBtn) {
        logoutBtn.addEventListener('click', (e) => {
            e.preventDefault();

            const confirmLogout = confirm('¿Estás seguro de que deseas cerrar sesión?');
            
            if (confirmLogout) {
                // Limpiar banderas
                localStorage.removeItem('session_active');
                localStorage.removeItem('logged_user');

                // Redireccionar al login
                window.location.href = 'index.html';
            }
        });
    }
});