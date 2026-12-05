<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

class CreateAdminCommand extends Command
{
    protected $signature = 'mystic-falls:create-admin
                            {--name= : Full name of the administrator}
                            {--email= : Email address of the administrator}
                            {--password= : Password (min 8 chars; prompted securely if omitted)}';

    protected $description = 'Create or promote an Administrator user securely for Mystic Falls.';

    public function handle(): int
    {
        $name = $this->option('name') ?: $this->ask('Administrator name');
        $email = $this->option('email') ?: $this->ask('Administrator email');
        $password = $this->option('password') ?: $this->secret('Administrator password (min 8 characters)');

        $validator = Validator::make([
            'name' => $name,
            'email' => $email,
            'password' => $password,
        ], [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'password' => ['required', 'string', Password::min(8)],
        ]);

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->error($error);
            }

            return self::FAILURE;
        }

        $user = User::updateOrCreate(
            ['email' => $email],
            [
                'name' => $name,
                'password' => $password,
                'role' => User::ROLE_ADMINISTRATOR,
                'is_active' => true,
            ]
        );

        $this->info("Administrator account ready: {$user->email} (ID {$user->id})");

        return self::SUCCESS;
    }
}
