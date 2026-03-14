<?php
// Simple DB config for XAMPP
$DB_HOST = '127.0.0.1';
$DB_PORT = 3306;
$DB_NAME = 'studentmarket';
$DB_USER = 'admin';
$DB_PASS = '1234';

function db(): mysqli {
    static $conn = null;
    global $DB_HOST, $DB_PORT, $DB_NAME, $DB_USER, $DB_PASS;
    if ($conn === null) {
        $conn = mysqli_init();
        $conn->options(MYSQLI_OPT_CONNECT_TIMEOUT, 5);
        if (!$conn->real_connect($DB_HOST, $DB_USER, $DB_PASS, $DB_NAME, $DB_PORT)) {
            http_response_code(500);
            die('Database connection failed: ' . htmlspecialchars($conn->connect_error));
        }
        $conn->set_charset('utf8mb4');
    }
    return $conn;
}

function h($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }

?>
