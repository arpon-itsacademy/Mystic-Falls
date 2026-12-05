<?php

namespace App\Console\Commands;

use App\Services\AvailabilityService;
use Illuminate\Console\Command;

class ExpirePendingBookingsCommand extends Command
{
    protected $signature = 'mystic-falls:expire-holds';

    protected $description = 'Expire pending booking holds whose hold window has elapsed.';

    public function handle(AvailabilityService $availabilityService): int
    {
        $count = $availabilityService->expireStaleHolds();
        $this->info("Expired {$count} stale pending hold(s).");

        return self::SUCCESS;
    }
}
