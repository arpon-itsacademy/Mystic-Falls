<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('mystic-falls:expire-holds')->everyMinute();
