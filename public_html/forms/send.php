<?php
/**
 * Hill Preparatory School: the one server-side file.
 * GET  send.php?token  -> { ok, token }
 * POST send.php        -> { ok, reference?, confirmation } or { ok:false, message, errors? }
 * Settings live in forms/.env (see .env.example).
 */
declare(strict_types=1);

require __DIR__ . '/lib/PHPMailer/Exception.php';
require __DIR__ . '/lib/PHPMailer/PHPMailer.php';
require __DIR__ . '/lib/PHPMailer/SMTP.php';

use PHPMailer\PHPMailer\PHPMailer;

ini_set('display_errors', '0');
date_default_timezone_set('Africa/Kampala');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function reply(int $status, array $body): never
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

set_exception_handler(function (Throwable $e): void {
    error_log('HPS form error: ' . $e->getMessage());
    reply(500, ['ok' => false, 'message' => 'Your message was not sent because of a problem on our side.']);
});

/* ---------- Settings ---------- */
function env(string $key, string $default = ''): string
{
    static $v = null;
    if ($v === null) {
        $v = [];
        foreach (@file(__DIR__ . '/.env', FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $line) {
            if ($line[0] === '#' || !str_contains($line, '=')) continue;
            [$k, $x] = explode('=', $line, 2);
            $v[trim($k)] = trim(trim($x), "\"'");
        }
    }
    return ($v[$key] ?? '') !== '' ? $v[$key] : $default;
}

function storage(string $sub = ''): string
{
    $dir = rtrim(env('STORAGE_DIR', dirname(__DIR__, 2) . '/hps-private'), '/\\') . ($sub ? "/$sub" : '');
    if (!is_dir($dir) && !mkdir($dir, 0700, true) && !is_dir($dir)) {
        throw new RuntimeException('Storage folder cannot be created');
    }
    return $dir;
}

/** Read, change and save a small JSON file while holding a lock. */
function locked_json(string $file, callable $change): mixed
{
    $h = fopen($file, 'c+');
    if (!$h || !flock($h, LOCK_EX)) throw new RuntimeException('Cannot lock ' . basename($file));
    $data = json_decode(stream_get_contents($h) ?: '[]', true) ?: [];
    $result = $change($data);
    ftruncate($h, 0);
    rewind($h);
    fwrite($h, json_encode($data));
    fflush($h);
    flock($h, LOCK_UN);
    fclose($h);
    return $result;
}

/* ---------- Session and CSRF token ---------- */
session_name('hps_form');
session_set_cookie_params([
    'httponly' => true, 'samesite' => 'Strict', 'path' => '/forms/',
    'secure' => ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https',
]);
session_start();

if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['token'])) {
    if (empty($_SESSION['token']) || time() - $_SESSION['issued'] > 7200) {
        $_SESSION['token'] = bin2hex(random_bytes(32));
        $_SESSION['issued'] = time();
    }
    reply(200, ['ok' => true, 'token' => $_SESSION['token']]);
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: GET, POST');
    reply(405, ['ok' => false, 'message' => 'Method not allowed.']);
}
if (!$_POST && (int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) {
    reply(413, ['ok' => false, 'message' => 'The files are too large. Send up to 3 files of 5 MB each.']);
}

/* ---------- Form definitions: name => [label, kind, required, options] ---------- */
const CLASSES = ['Nursery', 'P.1', 'P.2', 'P.3', 'P.4', 'P.5', 'P.6'];
const SERVICES = [
    'none' => 'No particular service', 'speech' => 'Speech therapy', 'music' => 'Music therapy',
    'occupational' => 'Occupational therapy', 'aqua' => 'Aqua therapy', 'assessment' => 'Academic assessment',
    'counselling' => 'Guidance and counselling', 'transcribing' => 'Transcribing', 'home-visits' => 'Home visits',
    'outreach' => 'Outreach programmes', 'pre-vocational' => 'Pre-vocational skills',
];
$forms = [
    'apply' => ['Application', [
        'child_name' => ['Child’s full name', 'text', true],
        'child_dob' => ['Date of birth', 'dob', true],
        'child_gender' => ['Gender', 'choice', true, ['Girl', 'Boy']],
        'class' => ['Class applying for', 'choice', true, CLASSES],
        'term' => ['Preferred start term', 'choice', true, ['Term 1', 'Term 2', 'Term 3', 'Not sure yet']],
        'previous_school' => ['Current or previous school', 'text', false],
        'needs' => ['Learning, health or developmental needs', 'choice', false, ['Yes', 'No', 'Prefer to discuss in person']],
        'needs_details' => ['Details of needs', 'long', false],
        'parent_name' => ['Parent or guardian', 'text', true],
        'relationship' => ['Relationship to the child', 'text', true],
        'phone' => ['Phone', 'phone', true],
        'whatsapp' => ['WhatsApp', 'phone', false],
        'email' => ['Email', 'email', true],
        'area' => ['Home area', 'text', false],
        'heard' => ['How they heard about the school', 'text', false],
    ]],
    'visit' => ['Visit or assessment request', [
        'visit_type' => ['Type', 'choice', true, ['School tour', 'Academic assessment']],
        'service' => ['Service of interest', 'choice', false, array_keys(SERVICES)],
        'name' => ['Parent’s name', 'text', true],
        'phone' => ['Phone', 'phone', true],
        'email' => ['Email', 'email', true],
        'child_age' => ['Child’s age', 'text', false],
        'class' => ['Child’s class', 'choice', false, CLASSES],
        'date' => ['Preferred date', 'weekday', true],
        'time' => ['Preferred time', 'choice', true, ['Morning', 'Afternoon']],
        'notes' => ['Notes', 'long', false],
    ]],
    'pledge' => ['Sponsorship or partnership enquiry', [
        'name' => ['Name or organisation', 'text', true],
        'supporter_type' => ['Type of supporter', 'choice', true, ['Individual', 'Company', 'Church', 'NGO', 'Alumni']],
        'phone' => ['Phone', 'phone', true],
        'email' => ['Email', 'email', true],
        'interest' => ['Interest', 'choice', true, ['Sponsor a child', 'Fund a project', 'Give in kind', 'Other']],
        'pledge' => ['Approximate pledge', 'text', false],
        'contact_method' => ['Preferred contact method', 'choice', true, ['Phone call', 'WhatsApp', 'Email']],
        'message' => ['Message', 'long', false],
    ]],
    'volunteer' => ['Volunteer or school practice application', [
        'name' => ['Name', 'text', true],
        'phone' => ['Phone', 'phone', true],
        'email' => ['Email', 'email', true],
        'volunteer_type' => ['Type', 'choice', true, ['Volunteer', 'Student teacher']],
        'institution' => ['Institution', 'text', false],
        'area' => ['Area of interest', 'choice', true, ['Classroom', 'Special Needs Centre', 'Therapy support', 'Sports', 'Music and drama']],
        'dates' => ['Available dates', 'text', true],
        'motivation' => ['Motivation', 'long', true],
        'safeguarding' => ['Agrees to a safeguarding check', 'tick', true],
    ]],
    'contact' => ['Website message', [
        'name' => ['Name', 'text', true],
        'phone' => ['Phone', 'phone', false],
        'email' => ['Email', 'email', true],
        'topic' => ['Topic', 'choice', true, ['admissions', 'therapy', 'sponsorship', 'volunteering', 'general']],
        'message' => ['Message', 'long', true],
    ]],
    'updates' => ['Parent updates sign-up', [
        'name' => ['Parent’s name', 'text', true],
        'whatsapp' => ['WhatsApp', 'phone', false],
        'email' => ['Email', 'email', false],
        'class' => ['Child’s class', 'choice', false, CLASSES],
    ]],
];

$type = is_string($_POST['form'] ?? null) ? $_POST['form'] : '';
if (!isset($forms[$type])) reply(400, ['ok' => false, 'message' => 'Unknown form.']);
[$title, $fields] = $forms[$type];

/* ---------- Spam and forgery checks ---------- */
$token = is_string($_POST['token'] ?? null) ? $_POST['token'] : '';
if (empty($_SESSION['token']) || !hash_equals($_SESSION['token'], $token) || time() - $_SESSION['issued'] > 7200) {
    reply(403, ['ok' => false, 'code' => 'token', 'message' => 'This page was open for a long time. Please send again.']);
}
if (($_POST['website'] ?? '') !== '') reply(400, ['ok' => false, 'message' => 'Your message could not be accepted.']);
if (time() - $_SESSION['issued'] < 3) reply(429, ['ok' => false, 'message' => 'That was very quick. Wait a few seconds, then send again.']);

/* ---------- Field checks ---------- */
$errors = [];
$data = [];
foreach ($fields as $name => $rule) {
    [$label, $kind, $required] = $rule;
    $raw = $_POST[$name] ?? '';
    $value = is_string($raw) ? trim(str_replace("\0", '', $raw)) : '';
    if ($kind !== 'long') $value = preg_replace('/\s+/u', ' ', $value) ?? '';
    if ($value === '') {
        if ($required) $errors[$name] = "$label is needed.";
        $data[$name] = '';
        continue;
    }
    if (!preg_match('//u', $value) || strlen($value) > ($kind === 'long' ? 8000 : 400)) {
        $errors[$name] = "$label is too long or contains characters we cannot read.";
        continue;
    }
    $day = in_array($kind, ['dob', 'weekday'], true) ? DateTimeImmutable::createFromFormat('!Y-m-d', $value) : null;
    $validDay = $day && $day->format('Y-m-d') === $value;
    $today = new DateTimeImmutable('today');
    $error = match ($kind) {
        'email' => filter_var($value, FILTER_VALIDATE_EMAIL) ? '' : 'Enter an email address like name@example.com.',
        'phone' => preg_match('/^\+?[\d\s()\-]{9,20}$/', $value) && preg_match_all('/\d/', $value) >= 9 ? '' : 'Enter a phone number like 0772 000000.',
        'choice' => in_array($value, $rule[3], true) ? '' : "Choose an option for $label.",
        'tick' => $value === 'yes' ? '' : "$label is needed.",
        'dob' => $validDay && $day < $today && $day > $today->modify('-25 years') ? '' : 'Enter a date of birth in the past.',
        'weekday' => $validDay && $day > $today && (int) $day->format('N') < 6 ? '' : 'Choose a weekday after today.',
        default => '',
    };
    if ($error) $errors[$name] = $error;
    $data[$name] = $value;
}
if ($type === 'updates' && !($data['whatsapp'] ?? '') && !($data['email'] ?? '')) {
    $errors['whatsapp'] = 'Enter a WhatsApp number or an email address.';
}
if ($type === 'volunteer' && ($data['volunteer_type'] ?? '') === 'Student teacher' && !($data['institution'] ?? '')) {
    $errors['institution'] = 'Enter the name of your institution.';
}
if (($_POST['consent'] ?? '') !== 'yes') $errors['consent'] = 'Tick the box to agree before sending.';

/* ---------- Uploads ---------- */
$files = [];
$up = $_FILES['files'] ?? null;
if ($up && in_array($type, ['apply', 'volunteer'], true) && is_array($up['name'])) {
    foreach ($up['error'] as $i => $code) {
        if ($code === UPLOAD_ERR_NO_FILE) continue;
        if ($code !== UPLOAD_ERR_OK || $up['size'][$i] > 5 * 1024 * 1024) {
            $errors['files'] = 'Each file must be 5 MB or smaller.';
            continue;
        }
        $tmp = $up['tmp_name'][$i];
        $mime = class_exists('finfo') ? (new finfo(FILEINFO_MIME_TYPE))->file($tmp) : '';
        $head = (string) file_get_contents($tmp, false, null, 0, 8);
        $ext = match (true) {
            str_starts_with($head, '%PDF-') && in_array($mime, ['application/pdf', ''], true) => 'pdf',
            str_starts_with($head, "\xFF\xD8\xFF") && in_array($mime, ['image/jpeg', ''], true) => 'jpg',
            $head === "\x89PNG\r\n\x1a\n" && in_array($mime, ['image/png', ''], true) => 'png',
            default => '',
        };
        if (!$ext) {
            $errors['files'] = 'Files must be PDF, JPG or PNG.';
            continue;
        }
        $files[] = [$tmp, $ext];
    }
    if (count($files) > 3) $errors['files'] = 'Send 3 files at most.';
}
if ($errors) reply(422, ['ok' => false, 'message' => 'Please check the highlighted answers.', 'errors' => $errors]);

/* ---------- Rate limit (per address, per hour) ---------- */
$who = hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|hps');
$allowed = locked_json(storage() . '/rate.json', function (array &$seen) use ($who): bool {
    $now = time();
    foreach ($seen as $k => $times) {
        $seen[$k] = array_values(array_filter($times, fn ($t) => $t > $now - 3600));
        if (!$seen[$k]) unset($seen[$k]);
    }
    if (count($seen[$who] ?? []) >= (int) env('RATE_LIMIT', '5')) return false;
    if (count($seen["$who-failed"] ?? []) >= 20) return false;
    $seen[$who][] = $now;
    return true;
});
if (!$allowed) reply(429, ['ok' => false, 'message' => 'Several messages have come from your connection in the last hour. Please call or WhatsApp us instead.']);

/* ---------- Reference number ----------
   A failed email leaves a gap in the numbers. That is deliberate: the mail server may have accepted the
   message before the connection dropped, and reusing its number could give two children the same one. */
$reference = '';
if ($type === 'apply') {
    $year = date('Y');
    $n = locked_json(storage() . '/counter.json', function (array &$c) use ($year): int {
        return $c[$year] = ($c[$year] ?? 0) + 1;
    });
    $reference = sprintf('HPS-%s-%04d', $year, $n);
}

/* ---------- Email ---------- */
function mailer(): PHPMailer
{
    if (env('SMTP_HOST') === '' || env('MAIL_FROM') === '') throw new RuntimeException('Email is not set up in forms/.env');
    $m = new PHPMailer(true);
    $m->isSMTP();
    $m->Host = env('SMTP_HOST');
    $m->Port = (int) env('SMTP_PORT', '587');
    $m->Timeout = 15;
    $m->SMTPSecure = in_array(env('SMTP_SECURE'), ['tls', 'ssl'], true) ? env('SMTP_SECURE') : '';
    $m->SMTPAutoTLS = $m->SMTPSecure !== '';
    $m->SMTPAuth = env('SMTP_USER') !== '';
    $m->Username = env('SMTP_USER');
    $m->Password = env('SMTP_PASS');
    $m->CharSet = 'UTF-8';
    $m->XMailer = ' ';
    $m->setFrom(env('MAIL_FROM'), env('APP_NAME', 'Hill Preparatory School'));
    $m->isHTML(true);
    return $m;
}
$e = fn (string $s): string => nl2br(htmlspecialchars($s, ENT_QUOTES, 'UTF-8'));
$page = fn (string $h, string $body): string => '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#191c2b;max-width:600px">'
    . '<p style="background:#17479d;color:#fff;padding:16px 20px;margin:0 0 20px;font-size:18px"><strong>Hill Preparatory School</strong></p>'
    . "<h1 style=\"font-size:22px;color:#12357a\">$h</h1>$body</div>";

$stored = [];
try {
    foreach ($files as [$tmp, $ext]) {
        $to = storage('uploads') . '/' . bin2hex(random_bytes(16)) . ".$ext";
        if (!move_uploaded_file($tmp, $to)) throw new RuntimeException('Upload could not be stored');
        chmod($to, 0600);
        $stored[] = $to;
    }
    $rows = '';
    foreach ($data as $name => $value) {
        if ($value === '') continue;
        if ($name === 'service') $value = SERVICES[$value];
        $rows .= '<tr><th align="left" valign="top" style="padding:6px 16px 6px 0">' . $e($fields[$name][0]) . '</th><td style="padding:6px 0">' . $e($value) . '</td></tr>';
    }
    $inbox = $type === 'contact' ? env('INBOX_CONTACT_' . strtoupper($data['topic'])) : env('INBOX_' . strtoupper($type));
    $m = mailer();
    $m->addAddress($inbox ?: env('INBOX_DEFAULT'));
    if (!empty($data['email'])) $m->addReplyTo($data['email']);
    $m->Subject = $title . ($reference ? " $reference" : '');
    $m->Body = $page($e($title . ($reference ? " $reference" : '')), "<table>$rows</table>");
    foreach ($stored as $i => $path) $m->addAttachment($path, 'document-' . ($i + 1) . '.' . pathinfo($path, PATHINFO_EXTENSION));
    $m->send();
} catch (Throwable $x) {
    foreach ($stored as $path) @unlink($path);
    error_log('HPS form mail error: ' . $x->getMessage());
    try { // our fault, so it does not use up the sender's hourly messages (up to 20 failures)
        locked_json(storage() . '/rate.json', function (array &$seen) use ($who): void {
            array_pop($seen[$who]);
            $seen["$who-failed"][] = time();
        });
    } catch (Throwable $y) {
        error_log('HPS rate limit error: ' . $y->getMessage());
    }
    reply(502, ['ok' => false, 'message' => 'Your message was not sent because our email service did not respond.']);
}

/* The sender's copy uses fixed wording only, so the form cannot be used to send someone else's text. */
$confirmed = false;
if (!empty($data['email'])) {
    $next = [
        'apply' => 'We have received your application. Please keep your reference number. The school will call you to arrange an assessment visit.',
        'visit' => 'We have received your request. It is not confirmed yet: the school will call or WhatsApp you to agree the date and time.',
        'pledge' => 'Thank you for offering to support our children. Our team will contact you to agree the details. Please do not send money before they do.',
        'volunteer' => 'We have received your application. The school will contact you about the next step.',
        'contact' => 'We have received your message and the school will reply to you.',
        'updates' => 'You are signed up for term dates, events and reminders. To stop, reply to this email or call the school.',
    ][$type];
    try {
        $c = mailer();
        $c->addAddress($data['email']);
        $c->Subject = 'We received your message' . ($reference ? " ($reference)" : '');
        $c->Body = $page('Thank you', "<p>$next</p>" . ($reference ? "<p>Reference number: <strong>$reference</strong></p>" : '')
            . '<p>Questions? Call ' . $e(env('SCHOOL_PHONE')) . '.</p><p>If you did not send this, you can ignore this email.</p>');
        $c->send();
        $confirmed = true;
    } catch (Throwable $x) {
        error_log('HPS confirmation email error: ' . $x->getMessage());
    }
}

/* ---------- CSV log. Details of a child's needs go by email only, never into the log. ---------- */
try {
    $log = storage('logs') . "/$type.csv";
    $h = fopen($log, 'a');
    if (!$h || !flock($h, LOCK_EX)) throw new RuntimeException('CSV log cannot be opened');
    unset($data['needs'], $data['needs_details']);
    clearstatcache();
    if (filesize($log) === 0) fputcsv($h, array_merge(['received', 'reference'], array_keys($data), ['files']), ',', '"', '');
    $safe = fn (string $s): string => preg_match('/^[=+\-@\t\r]/', $s) ? "'" . $s : $s; // stops spreadsheet formulas
    fputcsv($h, array_map($safe, array_merge([date('Y-m-d H:i'), $reference], array_values($data), [(string) count($stored)])), ',', '"', '');
    fclose($h);
} catch (Throwable $x) {
    error_log('HPS log error: ' . $x->getMessage()); // the email has already reached the school
}

reply(200, ['ok' => true, 'reference' => $reference, 'confirmation' => $confirmed]);
