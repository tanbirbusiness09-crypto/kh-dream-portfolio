<?php
// Newsletter sign-up. Addresses are stored one folder above the public site folder, so they cannot be opened from the web.
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
function done($code, $ok) { http_response_code($code); echo json_encode(array('ok' => $ok)); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') done(405, false);
if (!empty($_POST['website'])) done(200, true);
$email = isset($_POST['email']) && is_string($_POST['email']) ? strtolower(trim($_POST['email'])) : '';
if (strlen($email) > 190 || !filter_var($email, FILTER_VALIDATE_EMAIL) || preg_match('/^[=+\-@]|[,;"\r\n]/', $email)) done(422, false);
$file = dirname(rtrim($_SERVER['DOCUMENT_ROOT'], '/')) . '/newsletter-subscribers.csv';
$h = @fopen($file, 'c+');
if (!$h) done(500, false);
flock($h, LOCK_EX);
$all = stream_get_contents($h);
if (strlen($all) > 5000000) { fclose($h); done(503, false); }
if (strpos("\n" . $all, "\n" . $email . ",") === false) {
  fseek($h, 0, SEEK_END);
  fwrite($h, $email . ',' . gmdate('Y-m-d H:i') . " UTC\n");
}
flock($h, LOCK_UN);
fclose($h);
done(200, true);
