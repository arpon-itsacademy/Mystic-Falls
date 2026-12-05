<?php

namespace App\Support;

use InvalidArgumentException;

final class PhoneNormalizer
{
    /**
     * Normalize a Bangladeshi mobile number to 8801XXXXXXXXX (13 digits).
     */
    public static function normalizeBdMobile(string $raw): string
    {
        $digits = preg_replace('/\D+/', '', trim($raw)) ?? '';

        if (str_starts_with($digits, '00880')) {
            $digits = substr($digits, 2);
        }

        if (strlen($digits) === 11 && str_starts_with($digits, '01')) {
            $digits = '88' . $digits;
        } elseif (strlen($digits) === 10 && str_starts_with($digits, '1')) {
            $digits = '880' . $digits;
        }

        if (! preg_match('/^8801[3-9]\d{8}$/', $digits)) {
            throw new InvalidArgumentException('Please enter a valid Bangladeshi mobile number (e.g. 017XXXXXXXX or +88017XXXXXXXX).');
        }

        return $digits;
    }

    public static function isValidBdMobile(string $raw): bool
    {
        try {
            self::normalizeBdMobile($raw);

            return true;
        } catch (InvalidArgumentException) {
            return false;
        }
    }
}
