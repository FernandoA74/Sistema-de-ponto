<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type");

require_once 'db.php';

$data = json_decode(file_get_contents("php://input"), true);
$acao = $data['acao'] ?? '';

// --- REGISTO ---
if ($acao === 'registar') {
    $username = trim($data['username'] ?? '');
    $password = $data['password'] ?? '';

    if (!$username || !$password) {
        echo json_encode(["sucesso" => false, "erro" => "Dados em falta."]);
        exit;
    }

    $stmt = $pdo->prepare("SELECT id FROM users WHERE username = ?");
    $stmt->execute([$username]);
    if ($stmt->fetch()) {
        echo json_encode(["sucesso" => false, "erro" => "Utilizador já existe."]);
        exit;
    }

    $hash = password_hash($password, PASSWORD_DEFAULT);
    $stmt = $pdo->prepare("INSERT INTO users (username, password) VALUES (?, ?)");
    $stmt->execute([$username, $hash]);

    echo json_encode(["sucesso" => true]);
}

// --- LOGIN ---
elseif ($acao === 'login') {
    $username = trim($data['username'] ?? '');
    $password = $data['password'] ?? '';

    $stmt = $pdo->prepare("SELECT * FROM users WHERE username = ?");
    $stmt->execute([$username]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        echo json_encode(["sucesso" => false, "erro" => "Utilizador não encontrado."]);
        exit;
    }

    if ($user['bloqueado']) {
        echo json_encode(["sucesso" => false, "erro" => "Conta bloqueada. Aguarda aprovação do administrador."]);
        exit;
    }

    if (password_verify($password, $user['password'])) {
        // Reset tentativas
        $pdo->prepare("UPDATE users SET tentativas = 0 WHERE id = ?")->execute([$user['id']]);
        echo json_encode(["sucesso" => true, "username" => $user['username']]);
    } else {
        $tentativas = $user['tentativas'] + 1;

        if ($tentativas >= 3) {
            // Bloquear conta
            $pdo->prepare("UPDATE users SET tentativas = ?, bloqueado = 1 WHERE id = ?")->execute([$tentativas, $user['id']]);

            // Criar ticket
            $pdo->prepare("INSERT INTO tickets (username, motivo) VALUES (?, ?)")
                ->execute([$username, 'Bloqueio por 3 tentativas falhadas']);

            echo json_encode(["sucesso" => false, "erro" => "Conta bloqueada após 3 tentativas. Contacta o administrador."]);
        } else {
            $pdo->prepare("UPDATE users SET tentativas = ? WHERE id = ?")->execute([$tentativas, $user['id']]);
            $restantes = 3 - $tentativas;
            echo json_encode(["sucesso" => false, "erro" => "Credenciais inválidas. Tens $restantes tentativa(s) restante(s)."]);
        }
    }
}

else {
    echo json_encode(["erro" => "Ação desconhecida."]);
}
?>
