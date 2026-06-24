<?php
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json");
header("Access-Control-Allow-Methods: POST");
header("Access-Control-Allow-Headers: Content-Type");

require_once 'db.php';

$data = json_decode(file_get_contents("php://input"), true);
$acao = $data['acao'] ?? '';
$username = trim($data['username'] ?? '');

// Buscar user_id
$stmt = $pdo->prepare("SELECT id FROM users WHERE username = ?");
$stmt->execute([$username]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$user) {
    echo json_encode(["sucesso" => false, "erro" => "Utilizador não encontrado."]);
    exit;
}

$user_id = $user['id'];
$hoje = date('Y-m-d');

// --- REGISTAR ENTRADA ---
if ($acao === 'entrada') {
    $stmt = $pdo->prepare("SELECT id FROM ponto_logs WHERE user_id = ? AND data = ?");
    $stmt->execute([$user_id, $hoje]);
    if ($stmt->fetch()) {
        echo json_encode(["sucesso" => false, "erro" => "Já registou entrada hoje."]);
        exit;
    }

    $hora = date('H:i');
    $pdo->prepare("INSERT INTO ponto_logs (user_id, data, entrada) VALUES (?, ?, ?)")
        ->execute([$user_id, $hoje, $hora]);

    echo json_encode(["sucesso" => true, "hora" => $hora]);
}

// --- REGISTAR SAÍDA ---
elseif ($acao === 'saida') {
    $stmt = $pdo->prepare("SELECT * FROM ponto_logs WHERE user_id = ? AND data = ?");
    $stmt->execute([$user_id, $hoje]);
    $log = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$log) {
        echo json_encode(["sucesso" => false, "erro" => "Precisa primeiro registar entrada."]);
        exit;
    }
    if ($log['saida']) {
        echo json_encode(["sucesso" => false, "erro" => "Já registou saída hoje."]);
        exit;
    }

    $hora = date('H:i');
    $entrada = new DateTime($log['entrada']);
    $saida = new DateTime($hora);
    $diff = $entrada->diff($saida);
    $horas = round($diff->h + $diff->i / 60, 2);

    $pdo->prepare("UPDATE ponto_logs SET saida = ?, horas_trabalhadas = ? WHERE id = ?")
        ->execute([$hora, $horas, $log['id']]);

    echo json_encode(["sucesso" => true, "horas" => $horas]);
}

// --- BUSCAR HISTÓRICO ---
elseif ($acao === 'historico') {
    $stmt = $pdo->prepare("SELECT * FROM ponto_logs WHERE user_id = ? ORDER BY data DESC");
    $stmt->execute([$user_id]);
    $logs = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode(["sucesso" => true, "logs" => $logs]);
}

// --- LIMPAR HISTÓRICO ---
elseif ($acao === 'limpar') {
    $pdo->prepare("DELETE FROM ponto_logs WHERE user_id = ?")->execute([$user_id]);
    echo json_encode(["sucesso" => true]);
}

else {
    echo json_encode(["erro" => "Ação desconhecida."]);
}
?>
