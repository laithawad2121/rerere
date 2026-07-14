<?php
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  http_response_code(405);
  echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
  exit;
}

$raw = file_get_contents('php://input');
$payload = json_decode($raw, true);

if (!is_array($payload)) {
  http_response_code(400);
  echo json_encode(['ok' => false, 'error' => 'Invalid JSON']);
  exit;
}

$to = 'LAIITHTT81@GMAIL.COM';
$kind = isset($payload['kind']) ? preg_replace('/[^a-zA-Z0-9_-]/', '', $payload['kind']) : 'website';
$subject = trim($payload['subject'] ?? 'Main WallPrint Website Anfrage');
$data = $payload['data'] ?? [];

function clean_value($value) {
  if (is_array($value)) {
    return implode(', ', array_map('clean_value', $value));
  }
  $value = strip_tags((string)$value);
  $value = str_replace(["\r", "\n"], [' ', ' '], $value);
  return trim($value);
}

function multiline_value($value) {
  if (is_array($value)) {
    return implode("\n", array_map('multiline_value', $value));
  }
  return trim(strip_tags((string)$value));
}

$lines = [];
$lines[] = 'Main WallPrint Website Anfrage';
$lines[] = 'Typ: ' . $kind;
$lines[] = 'Zeit: ' . date('Y-m-d H:i:s');
$lines[] = '';

if (isset($data['messageText'])) {
  $lines[] = multiline_value($data['messageText']);
  $lines[] = '';
}

if (is_array($data)) {
  $lines[] = '--- Daten ---';
  foreach ($data as $key => $value) {
    if ($key === 'files' || $key === 'messageText') continue;
    if (is_array($value)) {
      $value = json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
    $lines[] = clean_value($key) . ': ' . clean_value($value);
  }
}

$message = implode("\n", $lines);

// IMPORTANT:
// The email is sent TO the site owner's Gmail.
// If the website visitor entered an email address in the form, that visitor email is used as From and Reply-To.
$customerEmail = isset($data['email']) && filter_var($data['email'], FILTER_VALIDATE_EMAIL) ? trim($data['email']) : '';
$fromEmail = $customerEmail ?: 'LAIITHTT81@GMAIL.COM';
$replyTo = $customerEmail ?: 'LAIITHTT81@GMAIL.COM';

$headers = [];
$headers[] = 'MIME-Version: 1.0';
$headers[] = 'Content-Type: text/plain; charset=UTF-8';
$headers[] = 'From: Website Customer <' . $fromEmail . '>';
$headers[] = 'Reply-To: ' . $replyTo;
$headers[] = 'X-Mailer: PHP/' . phpversion();

$encodedSubject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
$sent = @mail($to, $encodedSubject, $message, implode("\r\n", $headers));

if (!$sent) {
  http_response_code(500);
  echo json_encode(['ok' => false, 'error' => 'mail_failed']);
  exit;
}

echo json_encode(['ok' => true]);
