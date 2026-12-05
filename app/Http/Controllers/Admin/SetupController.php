<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SiteSetting;
use App\Models\SmsSetting;
use App\Models\User;
use App\Models\Venue;
use App\Services\CmsContentService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;

class SetupController extends Controller
{
    public function create(): Response|RedirectResponse
    {
        if (User::query()->exists()) {
            return redirect()->route('admin.login');
        }

        return Inertia::render('Admin/Auth/Setup');
    }

    public function store(Request $request): RedirectResponse
    {
        if (User::query()->exists()) {
            abort(404);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'confirmed', Password::min(8)],
        ]);

        $admin = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
            'role' => User::ROLE_ADMINISTRATOR,
            'is_active' => true,
        ]);

        // Initialize default venue, settings, CMS pages, and SMS config safely
        Venue::current();
        foreach (SiteSetting::defaults() as $key => $value) {
            if (! SiteSetting::query()->where('key', $key)->exists()) {
                SiteSetting::setValue($key, $value, $key);
            }
        }
        CmsContentService::seedDefaultPages();
        SmsSetting::current();

        Auth::login($admin);
        $request->session()->regenerate();

        return redirect()->route('admin.dashboard')->with('success', 'Administrator account created and Mystic Falls initialized.');
    }
}
