let currentUser = null;

// --- PROTEÇÃO DE ROTA ---
window.onload = function() {
    const savedUser = localStorage.getItem('sessionUser');
    if (!savedUser) {
        window.location.href = 'login.html';
        return;
    }
    login(savedUser);
};

function login(username) {
    currentUser = username;
    document.getElementById('main-container').classList.remove('hidden');

    const header = document.getElementById('main-header');
    if (header) header.style.display = 'flex';

    document.getElementById('user-display').innerText = username;

    const headerName = document.getElementById('header-user-name');
    const initials = document.getElementById('initials');
    if (headerName) headerName.innerText = username;
    if (initials) initials.innerText = username.charAt(0).toUpperCase();

    atualizarTabela();
}

// --- POP-UP DE LOGOUT ---
function mostrarPopupLogout() {
    document.getElementById('logout-modal').classList.remove('hidden');
}

function fecharPopupLogout() {
    document.getElementById('logout-modal').classList.add('hidden');
}

function confirmarLogout() {
    localStorage.removeItem('sessionUser');
    currentUser = null;
    window.location.href = 'login.html';
}

// --- REGISTAR PONTO ---
async function registarPonto(tipo) {
    const acao = tipo === 'Entrada' ? 'entrada' : 'saida';

    try {
        const res = await fetch('api/ponto.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ acao: acao, username: currentUser })
        });
        const data = await res.json();

        if (data.sucesso) {
            if (acao === 'saida') {
                alert(`Trabalhaste hoje ${data.horas} horas`);
            }
            atualizarTabela();
        } else {
            alert(data.erro || "Erro ao registar ponto.");
        }
    } catch {
        alert("Erro de ligação ao servidor.");
    }
}

// --- TABELA ---
async function atualizarTabela() {
    const tbody = document.getElementById('logs-body');
    if (!tbody) return;

    try {
        const res = await fetch('api/ponto.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ acao: 'historico', username: currentUser })
        });
        const data = await res.json();

        tbody.innerHTML = '';

        if (data.sucesso && data.logs.length > 0) {
            data.logs.forEach(r => {
                const dataFormatada = new Date(r.data).toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit' });
                const entrada = r.entrada ? r.entrada.slice(0, 5) : '--:--';
                const saida = r.saida ? r.saida.slice(0, 5) : '--:--';
                const horas = r.horas_trabalhadas ? r.horas_trabalhadas + 'h' : '--';

                const row = `<tr>
                    <td>${currentUser}</td>
                    <td>${dataFormatada}</td>
                    <td>${entrada}</td>
                    <td>${saida}</td>
                    <td>${horas}</td>
                </tr>`;
                tbody.innerHTML += row;
            });
        } else {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:#999;">Sem registos</td></tr>';
        }
    } catch {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:red;">Erro ao carregar histórico</td></tr>';
    }
}

// --- LIMPAR HISTÓRICO ---
async function limparHistorico() {
    if (confirm("Tem a certeza que deseja apagar todo o histórico?")) {
        try {
            const res = await fetch('api/ponto.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ acao: 'limpar', username: currentUser })
            });
            const data = await res.json();
            if (data.sucesso) {
                atualizarTabela();
            } else {
                alert(data.erro || "Erro ao limpar histórico.");
            }
        } catch {
            alert("Erro de ligação ao servidor.");
        }
    }
}
