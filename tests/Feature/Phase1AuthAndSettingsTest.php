<?php

namespace Tests\Feature;

use App\Models\SiteSetting;
use App\Models\User;
use App\Models\Venue;
use App\Support\Money;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class Phase1AuthAndSettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_admin_login(): void
    {
        $this->get(route('admin.dashboard'))->assertRedirect(route('admin.login'));
        $this->get(route('admin.users.index'))->assertRedirect(route('admin.login'));
        $this->get(route('admin.settings.edit'))->assertRedirect(route('admin.login'));
    }

    public function test_administrator_can_login_and_manage_users_and_settings(): void
    {
        $admin = User::factory()->create([
            'email' => 'admin@example.com',
            'password' => 'SecretPass123!',
            'role' => User::ROLE_ADMINISTRATOR,
            'is_active' => true,
        ]);

        $this->post(route('admin.login.store'), [
            'email' => 'admin@example.com',
            'password' => 'SecretPass123!',
        ])->assertRedirect(route('admin.dashboard'));

        $this->actingAs($admin)
            ->get(route('admin.dashboard'))
            ->assertOk();

        $this->actingAs($admin)
            ->get(route('admin.users.index'))
            ->assertOk();

        $this->actingAs($admin)
            ->post(route('admin.users.store'), [
                'name' => 'Manager One',
                'email' => 'manager1@example.com',
                'password' => 'ManagerPass123!',
                'role' => User::ROLE_BOOKING_MANAGER,
                'is_active' => true,
            ])
            ->assertRedirect(route('admin.users.index'));

        $this->assertDatabaseHas('users', [
            'email' => 'manager1@example.com',
            'role' => User::ROLE_BOOKING_MANAGER,
        ]);

        $this->actingAs($admin)
            ->put(route('admin.settings.update'), [
                'venue' => [
                    'name' => 'Mystic Falls Grand Hall',
                    'tagline' => 'Verified Tagline',
                    'description' => 'Updated venue description',
                    'floor_area_sqft' => 14000,
                    'table_count' => 50,
                    'seated_capacity' => 500,
                    'standing_capacity' => 700,
                    'address' => 'Dhaka 1229',
                    'directions' => 'Via Purbachal',
                    'phone' => '+8801711000000',
                    'email' => 'hello@mysticfalls.test',
                    'is_demo_content' => false,
                    'facilities' => [
                        ['name' => 'Central AC', 'description' => 'Full hall cooling'],
                    ],
                    'social_links' => [
                        ['platform' => 'facebook', 'label' => 'Facebook', 'url' => 'https://facebook.com/mysticfalls'],
                    ],
                ],
                'booking' => [
                    'pending_hold_minutes' => 90,
                    'admin_fee_label' => 'Service Fee',
                    'admin_fee_bdt' => '2500.50',
                    'default_discount_label' => 'Courtesy Discount',
                    'default_discount_bdt' => '500',
                ],
                'seo' => [
                    'default_title' => 'Mystic Falls Dhaka',
                    'title_suffix' => ' | Mystic Falls',
                    'meta_description' => 'Premier venue',
                ],
            ])
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $venue = Venue::current();
        $this->assertSame('Mystic Falls Grand Hall', $venue->name);
        $this->assertSame(14000, $venue->floor_area_sqft);
        $this->assertFalse($venue->is_demo_content);

        $resolved = SiteSetting::resolved();
        $this->assertSame(90, $resolved['booking']['pending_hold_minutes']);
        $this->assertSame(250050, $resolved['booking']['admin_fee_poisha']);
        $this->assertSame(50000, $resolved['booking']['default_discount_poisha']);
    }

    public function test_booking_manager_cannot_access_administrator_only_routes(): void
    {
        $manager = User::factory()->create([
            'role' => User::ROLE_BOOKING_MANAGER,
            'is_active' => true,
        ]);

        $this->actingAs($manager)
            ->get(route('admin.dashboard'))
            ->assertOk();

        $this->actingAs($manager)
            ->get(route('admin.users.index'))
            ->assertForbidden();

        $this->actingAs($manager)
            ->get(route('admin.settings.edit'))
            ->assertForbidden();

        $this->actingAs($manager)
            ->get(route('admin.sms.edit'))
            ->assertForbidden();
    }

    public function test_inactive_user_cannot_login(): void
    {
        User::factory()->create([
            'email' => 'disabled@example.com',
            'password' => 'SecretPass123!',
            'role' => User::ROLE_BOOKING_MANAGER,
            'is_active' => false,
        ]);

        $this->post(route('admin.login.store'), [
            'email' => 'disabled@example.com',
            'password' => 'SecretPass123!',
        ])->assertSessionHasErrors('email');

        $this->assertGuest();
    }

    public function test_money_helper_converts_without_floating_point_drift(): void
    {
        $this->assertSame(150075, Money::bdtToPoisha('1500.75'));
        $this->assertSame('৳1,50,000', Money::formatBdt(15000000));
        $this->assertSame('৳1,500.75', Money::formatBdt(150075));
    }

    public function test_create_admin_artisan_command_creates_administrator(): void
    {
        $this->artisan('mystic-falls:create-admin', [
            '--name' => 'CLI Admin',
            '--email' => 'cli-admin@example.com',
            '--password' => 'StrongPass#99',
        ])->assertExitCode(0);

        $this->assertDatabaseHas('users', [
            'email' => 'cli-admin@example.com',
            'role' => User::ROLE_ADMINISTRATOR,
            'is_active' => 1,
        ]);
    }

    public function test_first_time_admin_setup_works_only_when_no_users_exist(): void
    {
        $this->get(route('admin.login'))->assertRedirect(route('admin.setup'));

        $this->post(route('admin.setup.store'), [
            'name' => 'First Owner',
            'email' => 'owner@mysticfallsbd.com',
            'password' => 'OwnerPass#2026',
            'password_confirmation' => 'OwnerPass#2026',
        ])->assertRedirect(route('admin.dashboard'));

        $this->assertDatabaseHas('users', [
            'email' => 'owner@mysticfallsbd.com',
            'role' => User::ROLE_ADMINISTRATOR,
        ]);

        // Once a user exists, setup endpoint rejects further requests
        auth()->logout();
        $this->post(route('admin.setup.store'), [
            'name' => 'Second',
            'email' => 'second@mysticfallsbd.com',
            'password' => 'OwnerPass#2026',
            'password_confirmation' => 'OwnerPass#2026',
        ])->assertNotFound();
    }
}
