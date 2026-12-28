<?php

namespace App\Support;

use Carbon\CarbonInterface;

final class Dates
{
    /**
     * UTC ISO-8601 with milliseconds, e.g. "2026-12-22T09:00:00.000Z".
     */
    public static function utcIso(CarbonInterface $value): string
    {
        return $value->toImmutable()->utc()->format('Y-m-d\TH:i:s.v\Z');
    }

    /**
     * Nepal local ISO-8601 with an explicit offset, e.g. "2027-01-15T17:30:00+05:45".
     */
    public static function nepalIso(CarbonInterface $value): string
    {
        $timezone = (string) config('commerce.timezone', 'Asia/Kathmandu');

        return $value->toImmutable()->setTimezone($timezone)->toIso8601String();
    }
}
