<?php

namespace App\Support;

use App\Models\BlockedDate;
use App\Models\Booking;
use App\Models\Property;
use Carbon\Carbon;

class IcalService
{
    public static function generateFeed(Property $property): string
    {
        $lines = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//StayNest//Calendar Sync//EN',
            'CALSCALE:GREGORIAN',
            'METHOD:PUBLISH',
            'X-WR-CALNAME:'.self::escape($property->title),
        ];

        $dtStamp = now()->utc()->format('Ymd\THis\Z');
        $bookedDates = [];

        $bookings = Booking::where('property_id', $property->id)
            ->whereIn('status', ['processing', 'confirmed', 'upcoming'])
            ->get();

        foreach ($bookings as $booking) {
            if (! $booking->check_in || ! $booking->check_out) {
                continue;
            }
            $start = $booking->check_in->format('Ymd');
            $end = $booking->check_out->format('Ymd');

            $lines[] = 'BEGIN:VEVENT';
            $lines[] = 'UID:booking-'.$booking->code.'@staynest';
            $lines[] = 'DTSTAMP:'.$dtStamp;
            $lines[] = 'DTSTART;VALUE=DATE:'.$start;
            $lines[] = 'DTEND;VALUE=DATE:'.$end;
            $lines[] = 'SUMMARY:'.self::escape('Reserved ('.$booking->code.')');
            $lines[] = 'STATUS:CONFIRMED';
            $lines[] = 'END:VEVENT';

            $cursor = $booking->check_in->copy();
            while ($cursor->lt($booking->check_out)) {
                $bookedDates[$cursor->toDateString()] = true;
                $cursor->addDay();
            }
        }

        $blockedDates = BlockedDate::where('property_id', $property->id)
            ->orderBy('date')
            ->pluck('date');

        foreach ($blockedDates as $date) {
            $iso = Carbon::parse($date)->toDateString();
            if (isset($bookedDates[$iso])) {
                continue;
            }
            $d = Carbon::parse($iso);
            $lines[] = 'BEGIN:VEVENT';
            $lines[] = 'UID:blocked-'.$property->id.'-'.$d->format('Ymd').'@staynest';
            $lines[] = 'DTSTAMP:'.$dtStamp;
            $lines[] = 'DTSTART;VALUE=DATE:'.$d->format('Ymd');
            $lines[] = 'DTEND;VALUE=DATE:'.$d->copy()->addDay()->format('Ymd');
            $lines[] = 'SUMMARY:Blocked (StayNest)';
            $lines[] = 'STATUS:CONFIRMED';
            $lines[] = 'END:VEVENT';
        }

        $lines[] = 'END:VCALENDAR';

        return implode("\r\n", $lines)."\r\n";
    }

    /**
     * Parse RFC 5545 VEVENT ranges into future YYYY-MM-DD blocked night strings.
     *
     * @return string[]
     */
    public static function parseBlockedDates(string $ics): array
    {
        // Unfold continuation lines per RFC 5545
        $unfolded = preg_replace('/\r?\n[ \t]/', '', $ics) ?? $ics;
        $lines = preg_split('/\r?\n/', $unfolded) ?: [];

        $today = Carbon::today();
        $dates = [];
        $inEvent = false;
        $dtStart = null;
        $dtEnd = null;

        foreach ($lines as $rawLine) {
            $line = trim($rawLine);
            if (strcasecmp($line, 'BEGIN:VEVENT') === 0) {
                $inEvent = true;
                $dtStart = null;
                $dtEnd = null;
                continue;
            }
            if (strcasecmp($line, 'END:VEVENT') === 0) {
                if ($inEvent && $dtStart) {
                    $start = self::parseDateValue($dtStart);
                    $end = $dtEnd ? self::parseDateValue($dtEnd) : $start?->copy()->addDay();
                    if ($start && $end) {
                        if ($end->lte($start)) {
                            $end = $start->copy()->addDay();
                        }
                        $cursor = $start->copy();
                        $guard = 0;
                        while ($cursor->lt($end) && $guard < 730) {
                            if ($cursor->gte($today)) {
                                $dates[$cursor->toDateString()] = true;
                            }
                            $cursor->addDay();
                            $guard++;
                        }
                    }
                }
                $inEvent = false;
                $dtStart = null;
                $dtEnd = null;
                continue;
            }
            if (! $inEvent || ! str_contains($line, ':')) {
                continue;
            }
            [$key, $value] = explode(':', $line, 2);
            $upperKey = strtoupper($key);
            if ($upperKey === 'DTSTART' || str_starts_with($upperKey, 'DTSTART;')) {
                $dtStart = trim($value);
            } elseif ($upperKey === 'DTEND' || str_starts_with($upperKey, 'DTEND;')) {
                $dtEnd = trim($value);
            }
        }

        $result = array_keys($dates);
        sort($result);

        return $result;
    }

    private static function parseDateValue(string $value): ?Carbon
    {
        if (preg_match('/^(\d{4})(\d{2})(\d{2})/', $value, $m)) {
            try {
                return Carbon::createFromDate((int) $m[1], (int) $m[2], (int) $m[3])->startOfDay();
            } catch (\Throwable) {
                return null;
            }
        }

        return null;
    }

    private static function escape(string $text): string
    {
        return str_replace(['\\', ';', ',', "\r", "\n"], ['\\\\', '\;', '\,', '', '\\n'], $text);
    }
}
