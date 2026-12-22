<?php
// ✅ Security & error handling
error_reporting(E_ALL);
ini_set('display_errors', 0); // disable in prod; use error_log()
header('Content-Type: application/json; charset=utf-8');

// ✅ Database config — use PDO for security & portability
$pdo = new PDO(
    'mysql:host=' . getenv('DB_HOST') . ';dbname=' . getenv('DB_NAME') . ';charset=utf8mb4',
    getenv('DB_USER'),
    getenv('DB_PASS'),
    [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC
    ]
);

// ✅ Read raw JSON input (avoids reliance on headers)
$input = file_get_contents('php://input');
if (!$input) {
    http_response_code(400);
    echo "2"; // Unable to parse payload
    exit;
}

$data = json_decode($input, true);
if (json_last_error() !== JSON_ERROR_NONE || !isset($data['records']) || !is_array($data['records'])) {
    http_response_code(400);
    echo "2"; // Parse error
    exit;
}

$records = $data['records'];
if (empty($records)) {
    echo "1"; // Incomplete data
    exit;
}

// ✅ Prepared statement — prevents SQL injection
$stmt = $pdo->prepare("
    REPLACE INTO location_cache 
    (lc_hash, lc_id, lc_address, lc_latitude, lc_longitude) 
    VALUES (?, ?, ?, ?, ?)
");

$errorCount = 0;

foreach ($records as $record) {
    // ✅ Validate & sanitize
    $hash   = trim($record['lc_hash'] ?? '');
    $id     = trim($record['lc_id'] ?? '');
    $addr   = trim($record['lc_addr'] ?? $record['lc_address'] ?? '');
    $lat    = filter_var($record['lc_latitude'] ?? '', FILTER_VALIDATE_FLOAT);
    $lng    = filter_var($record['lc_longitude'] ?? '', FILTER_VALIDATE_FLOAT);

    // Skip invalid records
    if (!$hash || !$addr || $lat === false || $lng === false) {
        $errorCount++;
        continue;
    }

    try {
        $stmt->execute([$hash, $id, $addr, $lat, $lng]);
    } catch (PDOException $e) {
        // Log error (optional)
        error_log("DB error: " . $e->getMessage() . " | Query: REPLACE $hash");
        $errorCount++;
    }
}

// ✅ Return success unless *all* failed
if ($errorCount === count($records)) {
    echo "3"; // All records failed
} else {
    echo "0"; // Success (partial or full)
}
?>