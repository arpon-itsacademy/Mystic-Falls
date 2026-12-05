<?php

namespace App\Exceptions;

use RuntimeException;

class SlotUnavailableException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly array $refreshedSlots = []
    ) {
        parent::__construct($message);
    }
}
