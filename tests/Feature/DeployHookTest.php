<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DeployHookTest extends TestCase
{
    use RefreshDatabase;

    public function test_deploy_hook_rejects_missing_or_wrong_token(): void
    {
        config(['app.deploy_webhook_token' => 'secret-deploy-token-123']);

        $this->postJson('/_deploy/run')->assertForbidden();
        $this->postJson('/_deploy/run', [], ['X-Deploy-Token' => 'wrong-token'])->assertForbidden();
    }

    public function test_deploy_hook_runs_migrations_with_valid_token(): void
    {
        config(['app.deploy_webhook_token' => 'secret-deploy-token-123']);

        $this->postJson('/_deploy/run', [], ['X-Deploy-Token' => 'secret-deploy-token-123'])
            ->assertOk()
            ->assertJsonPath('ok', true);

        // Clear cached routes/config generated during the test so other tests stay clean
        $this->artisan('optimize:clear');
    }
}
