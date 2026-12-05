<?php

declare(strict_types=1);

use Illuminate\Foundation\Application;
use Illuminate\Http\Request;

header('Content-Type: application/json; charset=utf-8');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
    exit;
}

$basePath = dirname(__DIR__);
$envPath = $basePath . '/.env';

function readEnvToken(string $envFile): string
{
    if (! is_file($envFile)) {
        return '';
    }

    $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];
    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === '' || str_starts_with($trimmed, '#')) {
            continue;
        }
        if (str_starts_with($trimmed, 'DEPLOY_WEBHOOK_TOKEN=')) {
            $val = substr($trimmed, strlen('DEPLOY_WEBHOOK_TOKEN='));
            return trim($val, " \t\n\r\0\x0B\"'");
        }
    }

    return '';
}

$expectedToken = readEnvToken($envPath);
$providedToken = (string) ($_SERVER['HTTP_X_DEPLOY_TOKEN'] ?? '');

if ($expectedToken === '' || $providedToken === '' || ! hash_equals($expectedToken, $providedToken)) {
    http_response_code(403);
    echo json_encode(['ok' => false, 'error' => 'Invalid or unconfigured deploy token.']);
    exit;
}

// Clear stale bootstrap cache files BEFORE loading autoloader/providers
$cacheDir = $basePath . '/bootstrap/cache';
if (is_dir($cacheDir)) {
    foreach (glob($cacheDir . '/*.php') ?: [] as $cacheFile) {
        @unlink($cacheFile);
    }
}

// Extract production vendor.zip if uploaded by CI
$vendorZip = $basePath . '/vendor.zip';
if (is_file($vendorZip) && class_exists(ZipArchive::class)) {
    $zip = new ZipArchive();
    if ($zip->open($vendorZip) === true) {
        $zip->extractTo($basePath);
        $zip->close();
        @unlink($vendorZip);
    } else {
        http_response_code(500);
        echo json_encode(['ok' => false, 'error' => 'Failed to open vendor.zip']);
        exit;
    }
}

// Boot Laravel cleanly and dispatch to stateless /_deploy/run controller
require $basePath . '/vendor/autoload.php';

/** @var Application $app */
$app = require_once $basePath . '/bootstrap/app.php';

$request = Request::create('/_deploy/run', 'POST', $_POST, $_COOKIE, [], $_SERVER);
$request->headers->set('X-Deploy-Token', $providedToken);
$request->headers->set('Accept', 'application/json');

$app->handleRequest($request);
