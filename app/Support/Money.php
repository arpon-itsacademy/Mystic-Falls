<?php

namespace App\Support;

final class Money
{
    public static function formatBdt(int $poisha, bool $showDecimalsIfNonZero = true): string
    {
        $negative = $poisha < 0;
        $abs = abs($poisha);
        $bdt = intdiv($abs, 100);
        $rem = $abs % 100;

        $formattedInt = self::formatSouthAsianInteger($bdt);

        if ($rem > 0 && $showDecimalsIfNonZero) {
            $value = $formattedInt . '.' . str_pad((string) $rem, 2, '0', STR_PAD_LEFT);
        } else {
            $value = $formattedInt;
        }

        return ($negative ? '-৳' : '৳') . $value;
    }

    public static function bdtToPoisha(string|int|float $bdt): int
    {
        if (is_int($bdt)) {
            return $bdt * 100;
        }

        $str = trim((string) $bdt);
        if ($str === '' || ! preg_match('/^-?\d+(?:\.\d{1,2})?$/', $str)) {
            return (int) round(((float) $bdt) * 100);
        }

        $negative = str_starts_with($str, '-');
        if ($negative) {
            $str = substr($str, 1);
        }

        [$whole, $frac] = array_pad(explode('.', $str, 2), 2, '');
        $frac = str_pad(substr($frac, 0, 2), 2, '0', STR_PAD_RIGHT);

        $poisha = ((int) $whole * 100) + (int) $frac;

        return $negative ? -$poisha : $poisha;
    }

    public static function poishaToBdtInput(int $poisha): string
    {
        $rem = abs($poisha) % 100;
        $whole = intdiv(abs($poisha), 100);
        $sign = $poisha < 0 ? '-' : '';

        if ($rem === 0) {
            return $sign . $whole;
        }

        return $sign . $whole . '.' . str_pad((string) $rem, 2, '0', STR_PAD_LEFT);
    }

    private static function formatSouthAsianInteger(int $number): string
    {
        $str = (string) $number;
        if (strlen($str) <= 3) {
            return $str;
        }

        $lastThree = substr($str, -3);
        $rest = substr($str, 0, -3);
        $rest = preg_replace('/\B(?=(\d{2})+(?!\d))/', ',', $rest);

        return $rest . ',' . $lastThree;
    }
}
