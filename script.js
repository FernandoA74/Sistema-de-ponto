let isLoginMode = false;
let currentUser = null;

const passwordRegex = /^(?=.*[0-9])(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{6,}$/;

window.onload = function() {
    const savedUser = localStorage.getItem('sessionUser');
    if (savedUser) {
        login(savedUser);
    }
};

function toggleAuth() {
    isLoginMode = !isLoginMode;
    document.getElementById('auth-title').innerText = isLoginMode ? 'Login' : 'Criar Conta';
    document.getElementById('auth-btn').innerText = isLoginMode ? 'Entrar' : 'Registar';
    document.getElementById('toggle-auth').innerHTML = isLoginMode ? 
        'Não tem conta? <span onclick="toggleAuth()" style="cursor:pointer; color:blue;">Registe-se</span>' : 
        'Já tem conta? <span onclick="toggleAuth()" style="cursor:pointer; color:blue;">Faça Login</span>';
}

document.getElementById('auth-form').addEventListener('submit', function(e) {
    e.preventDefault();
    const user = document.getElementById('username').value;
    const pass = document.getElementById('password').value;
    let users = JSON.parse(localStorage.getItem('users')) || {};

    if (!isLoginMode) {
        if (!passwordRegex.test(pass)) {
            alert("A password não cumpre os requisitos: 6 caracteres, 1 número e 1 símbolo.");
            return;
        }
        if (users[user]) {
            alert("Utilizador já existe!");
            return;
        }
        users[user] = pass;
        localStorage.setItem('users', JSON.stringify(users));
        alert("Conta criada com sucesso!");
        toggleAuth();
    } else {
        if (users[user] && users[user] === pass) {
            localStorage.setItem('sessionUser', user);
            login(user);
        } else {
            alert("Credenciais inválidas.");
        }
    }
});

function login(username) {
    currentUser = username;
    document.getElementById('auth-container').classList.add('hidden');
    document.getElementById('main-container').classList.remove('hidden');
    
    const header = document.getElementById('main-header');
    if(header) header.style.display = 'flex';

    document.getElementById('user-display').innerText = username;
    const headerName = document.getElementById('header-user-name');
    const initials = document.getElementById('initials');
    
    if(headerName) headerName.innerText = username;
    if(initials) initials.innerText = username.charAt(0).toUpperCase();

    atualizarTabela();
}

function registarPonto(tipo) {
    const agora = new Date();
    const dataStr = agora.toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' });
    const horaStr = agora.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
    
    let registros = JSON.parse(localStorage.getItem('ponto_logs')) || [];
    let registroHoje = registros.find(r => r.user === currentUser && r.data === agora.toLocaleDateString() && !r.saida);

    if (tipo === 'Entrada') {
        if (registroHoje) {
            alert("Já registou uma entrada hoje!");
            return;
        }
        // Guardamos a data completa para lógica, mas formatada para exibição
        registros.push({ 
            user: currentUser, 
            data: agora.toLocaleDateString(), 
            dataExibicao: dataStr, 
            entrada: horaStr, 
            saida: null 
        });
    } else {
        if (!registroHoje) {
            alert("Não existe registo de entrada aberto.");
            return;
        }
        registroHoje.saida = horaStr;
    }

    localStorage.setItem('ponto_logs', JSON.stringify(registros));
    atualizarTabela();
}

function atualizarTabela() {
    const registros = JSON.parse(localStorage.getItem('ponto_logs')) || [];
    const tbody = document.getElementById('logs-body');
    if(!tbody) return;
    
    tbody.innerHTML = '';
    // Mostra os mais recentes primeiro
    registros.reverse().forEach(r => {
        const row = `<tr>
            <td>${r.user}</td>
            <td>${r.dataExibicao || r.data}</td>
            <td>${r.entrada}</td>
            <td>${r.saida || '--:--'}</td>
        </tr>`;
        tbody.innerHTML += row;
    });
}

function logout() {
    localStorage.removeItem('sessionUser');
    currentUser = null;
    document.getElementById('auth-container').classList.remove('hidden');
    document.getElementById('main-container').classList.add('hidden');
    const header = document.getElementById('main-header');
    if(header) header.style.display = 'none';
    document.getElementById('auth-form').reset();
}