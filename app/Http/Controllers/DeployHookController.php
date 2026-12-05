<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schema;
use ZipArchive;

class DeployHookController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $expectedToken = (string) config('app.deploy_webhook_token', '');
        $providedToken = (string) $request->header('X-Deploy-Token', '');

        if ($expectedToken === '' || $providedToken === '' || ! hash_equals($expectedToken, $providedToken)) {
            abort(403, 'Invalid or unconfigured deploy token.');
        }

        $log = [];

        $vendorZip = base_path('vendor.zip');
        if (is_file($vendorZip) && class_exists(ZipArchive::class)) {
            $zip = new ZipArchive();
            if ($zip->open($vendorZip) === true) {
                $zip->extractTo(base_path());
                $zip->close();
                @unlink($vendorZip);
                $log['vendor_extract'] = 'Extracted vendor.zip';
            }
        }

        Artisan::call('config:clear');
        $log['config_clear'] = trim(Artisan::output());

        Artisan::call('route:clear');
        $log['route_clear'] = trim(Artisan::output());

        Artisan::call('view:clear');
        $log['view_clear'] = trim(Artisan::output());

        Artisan::call('package:discover', ['--ansi' => true]);
        $log['package_discover'] = trim(Artisan::output());

        Artisan::call('migrate', ['--force' => true]);
        $log['migrate'] = trim(Artisan::output());

        // Safe initial seed only if requested and no users exist yet.
        if ($request->boolean('seed_if_empty') && Schema::hasTable('users') && User::query()->count() === 0) {
            Artisan::call('db:seed', ['--force' => true]);
            $log['seed'] = trim(Artisan::output());
        }

        Artisan::call('config:cache');
        $log['config_cache'] = trim(Artisan::output());

        Artisan::call('route:cache');
        $log['route_cache'] = trim(Artisan::output());

        Artisan::call('view:cache');
        $log['view_cache'] = trim(Artisan::output());

        return response()->json([
            'ok' => true,
            'timestamp' => now('Asia/Dhaka')->toIso8601String(),
            'log' => $log,
        ]);
    }
}
