<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\BlockedDate;
use App\Models\SlotTemplate;
use App\Models\VenueSlot;
use App\Services\AvailabilityService;
use App\Support\Money;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CalendarSlotController extends Controller
{
    public function __construct(
        private readonly AvailabilityService $availabilityService
    ) {
    }

    public function index(Request $request): Response
    {
        $now = CarbonImmutable::now('Asia/Dhaka');
        $month = (string) $request->string('month', $now->format('Y-m'));

        if (! preg_match('/^\d{4}-\d{2}$/', $month)) {
            $month = $now->format('Y-m');
        }

        $monthStart = CarbonImmutable::createFromFormat('Y-m', $month, 'Asia/Dhaka')->startOfMonth();
        $monthEnd = $monthStart->endOfMonth();

        $dateFilter = trim((string) $request->string('date'));
        $slotTemplateId = $request->filled('slot_template_id') ? (int) $request->input('slot_template_id') : null;
        $statusFilter = trim((string) $request->string('status'));

        $fromDate = $dateFilter !== '' ? $dateFilter : $monthStart->toDateString();
        $toDate = $dateFilter !== '' ? $dateFilter : $monthEnd->toDateString();

        $slots = $this->availabilityService->getCalendarSlots(
            $fromDate,
            $toDate,
            $slotTemplateId,
            $statusFilter !== '' ? $statusFilter : null,
            false
        );

        $templates = SlotTemplate::query()
            ->orderBy('sort_order')
            ->orderBy('start_time')
            ->get()
            ->map(fn (SlotTemplate $t) => [
                'id' => $t->id,
                'name' => $t->name,
                'start_time' => substr((string) $t->start_time, 0, 5),
                'end_time' => substr((string) $t->end_time, 0, 5),
                'crosses_midnight' => $t->crosses_midnight,
                'base_fee_poisha' => $t->base_fee_poisha,
                'base_fee_bdt' => Money::poishaToBdtInput($t->base_fee_poisha),
                'base_fee_formatted' => Money::formatBdt($t->base_fee_poisha),
                'is_active' => $t->is_active,
                'sort_order' => $t->sort_order,
                'notes' => $t->notes,
            ]);

        $blockedDates = BlockedDate::query()
            ->whereBetween('block_date', [$monthStart->toDateString(), $monthEnd->toDateString()])
            ->orderBy('block_date')
            ->get()
            ->map(fn (BlockedDate $b) => [
                'id' => $b->id,
                'block_date' => $b->block_date->toDateString(),
                'reason' => $b->reason,
            ]);

        return Inertia::render('Admin/Slots/Index', [
            'filters' => [
                'month' => $month,
                'date' => $dateFilter,
                'slot_template_id' => $slotTemplateId ? (string) $slotTemplateId : '',
                'status' => $statusFilter,
            ],
            'slots' => $slots,
            'templates' => $templates,
            'blockedDates' => $blockedDates,
        ]);
    }

    public function storeTemplate(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i'],
            'base_fee_bdt' => ['required', 'numeric', 'min:0'],
            'is_active' => ['boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $crossesMidnight = $validated['end_time'] <= $validated['start_time'];

        SlotTemplate::create([
            'name' => $validated['name'],
            'start_time' => $validated['start_time'] . ':00',
            'end_time' => $validated['end_time'] . ':00',
            'crosses_midnight' => $crossesMidnight,
            'base_fee_poisha' => Money::bdtToPoisha($validated['base_fee_bdt']),
            'is_active' => (bool) ($validated['is_active'] ?? true),
            'sort_order' => (int) ($validated['sort_order'] ?? 0),
            'notes' => $validated['notes'] ?? null,
        ]);

        return back()->with('success', 'Slot template created.');
    }

    public function updateTemplate(Request $request, SlotTemplate $slotTemplate): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i'],
            'base_fee_bdt' => ['required', 'numeric', 'min:0'],
            'is_active' => ['boolean'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $slotTemplate->update([
            'name' => $validated['name'],
            'start_time' => $validated['start_time'] . ':00',
            'end_time' => $validated['end_time'] . ':00',
            'crosses_midnight' => $validated['end_time'] <= $validated['start_time'],
            'base_fee_poisha' => Money::bdtToPoisha($validated['base_fee_bdt']),
            'is_active' => (bool) ($validated['is_active'] ?? true),
            'sort_order' => (int) ($validated['sort_order'] ?? 0),
            'notes' => $validated['notes'] ?? null,
        ]);

        return back()->with('success', 'Slot template updated (existing dated slots keep their saved schedules).');
    }

    public function destroyTemplate(SlotTemplate $slotTemplate): RedirectResponse
    {
        if ($slotTemplate->venueSlots()->exists()) {
            return back()->with('error', 'Cannot delete a template that already has dated slots. Deactivate it instead.');
        }

        $slotTemplate->delete();

        return back()->with('success', 'Slot template deleted.');
    }

    public function previewBulkGenerate(Request $request): JsonResponse
    {
        $validated = $this->validateBulkGeneration($request);
        $template = SlotTemplate::findOrFail($validated['slot_template_id']);

        $preview = $this->availabilityService->previewTemplateGeneration(
            $template,
            $validated['mode'],
            $validated['single_date'] ?? null,
            $validated['start_date'] ?? null,
            $validated['end_date'] ?? null,
            $validated['weekdays'] ?? []
        );

        return response()->json([
            'template_name' => $template->name,
            'preview' => $preview,
            'create_count' => collect($preview)->where('action', 'create')->count(),
            'skip_count' => collect($preview)->where('action', '!=', 'create')->count(),
        ]);
    }

    public function applyBulkGenerate(Request $request): RedirectResponse
    {
        $validated = $this->validateBulkGeneration($request);
        $template = SlotTemplate::findOrFail($validated['slot_template_id']);

        $result = $this->availabilityService->applyTemplateGeneration(
            $template,
            $validated['mode'],
            $validated['single_date'] ?? null,
            $validated['start_date'] ?? null,
            $validated['end_date'] ?? null,
            $validated['weekdays'] ?? []
        );

        return back()->with(
            'success',
            "Generated {$result['created']} dated slot(s). Skipped {$result['skipped']} existing or overlapping date(s)."
        );
    }

    public function storeCustomSlot(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'slot_date' => ['required', 'date_format:Y-m-d'],
            'name' => ['required', 'string', 'max:120'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i'],
            'base_fee_bdt' => ['required', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $times = $this->availabilityService->computeDatetimes(
            $validated['slot_date'],
            $validated['start_time'],
            $validated['end_time']
        );

        if ($this->availabilityService->hasOverlappingSlot($times['start_at'], $times['end_at'])) {
            return back()->withErrors([
                'start_time' => 'This time window overlaps with an existing dated slot.',
            ]);
        }

        $isDateBlocked = BlockedDate::query()->whereDate('block_date', $validated['slot_date'])->exists();

        VenueSlot::create([
            'slot_template_id' => null,
            'slot_date' => $validated['slot_date'],
            'name' => $validated['name'],
            'start_at' => $times['start_at'],
            'end_at' => $times['end_at'],
            'base_fee_poisha' => Money::bdtToPoisha($validated['base_fee_bdt']),
            'status' => $isDateBlocked ? VenueSlot::STATUS_BLOCKED : VenueSlot::STATUS_AVAILABLE,
            'block_reason' => $isDateBlocked ? 'Date blocked' : null,
            'notes' => $validated['notes'] ?? null,
        ]);

        return back()->with('success', 'Custom dated slot created.');
    }

    public function updateSlot(Request $request, VenueSlot $venueSlot): RedirectResponse
    {
        $this->availabilityService->expireStaleHolds();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'start_time' => ['required', 'date_format:H:i'],
            'end_time' => ['required', 'date_format:H:i'],
            'base_fee_bdt' => ['required', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $times = $this->availabilityService->computeDatetimes(
            $venueSlot->slot_date->toDateString(),
            $validated['start_time'],
            $validated['end_time']
        );

        if ($this->availabilityService->slotHasProtectedBookings($venueSlot)) {
            $scheduleChanged = $times['start_at']->ne($venueSlot->start_at) || $times['end_at']->ne($venueSlot->end_at);
            if ($scheduleChanged) {
                return back()->with('error', 'Cannot change start or end times of a slot that has an active pending or confirmed booking.');
            }
        }

        if ($this->availabilityService->hasOverlappingSlot($times['start_at'], $times['end_at'], $venueSlot->id)) {
            return back()->with('error', 'Updated time window overlaps with another dated slot.');
        }

        $venueSlot->update([
            'name' => $validated['name'],
            'start_at' => $times['start_at'],
            'end_at' => $times['end_at'],
            'base_fee_poisha' => Money::bdtToPoisha($validated['base_fee_bdt']),
            'notes' => $validated['notes'] ?? null,
        ]);

        return back()->with('success', 'Dated slot updated.');
    }

    public function changeSlotStatus(Request $request, VenueSlot $venueSlot): RedirectResponse
    {
        $this->availabilityService->expireStaleHolds();

        $validated = $request->validate([
            'status' => ['required', Rule::in(array_keys(VenueSlot::STATUSES))],
            'block_reason' => ['nullable', 'string', 'max:255'],
        ]);

        if ($this->availabilityService->slotHasProtectedBookings($venueSlot)) {
            return back()->with('error', 'This slot has an active pending or confirmed booking. Decline or cancel the booking before changing slot status.');
        }

        if ($validated['status'] === VenueSlot::STATUS_AVAILABLE && $this->availabilityService->hasActiveBookingOverlap($venueSlot->start_at, $venueSlot->end_at)) {
            return back()->with('error', 'Cannot release slot while an overlapping booking is active.');
        }

        $venueSlot->update([
            'status' => $validated['status'],
            'block_reason' => $validated['status'] === VenueSlot::STATUS_BLOCKED
                ? ($validated['block_reason'] ?: 'Blocked by admin')
                : null,
        ]);

        return back()->with('success', 'Slot status updated to ' . VenueSlot::STATUSES[$validated['status']] . '.');
    }

    public function destroySlot(VenueSlot $venueSlot): RedirectResponse
    {
        $this->availabilityService->expireStaleHolds();

        if ($this->availabilityService->slotHasProtectedBookings($venueSlot) || $venueSlot->bookings()->exists()) {
            return back()->with('error', 'Cannot delete a slot that has booking records. Block or release it instead.');
        }

        $venueSlot->delete();

        return back()->with('success', 'Dated slot deleted.');
    }

    public function blockDate(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'block_date' => ['required', 'date_format:Y-m-d'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $this->availabilityService->expireStaleHolds();

        $dayStart = CarbonImmutable::parse($validated['block_date'] . ' 00:00:00', 'Asia/Dhaka');
        $dayEnd = $dayStart->endOfDay();

        if ($this->availabilityService->hasActiveBookingOverlap($dayStart, $dayEnd)) {
            return back()->with('error', 'Cannot block this entire date because an active pending or confirmed booking overlaps it.');
        }

        BlockedDate::updateOrCreate(
            ['block_date' => $validated['block_date']],
            [
                'reason' => $validated['reason'] ?: 'Blocked date',
                'created_by' => $request->user()?->id,
            ]
        );

        VenueSlot::query()
            ->whereDate('slot_date', $validated['block_date'])
            ->where('status', VenueSlot::STATUS_AVAILABLE)
            ->update([
                'status' => VenueSlot::STATUS_BLOCKED,
                'block_reason' => $validated['reason'] ?: 'Date blocked',
            ]);

        return back()->with('success', "Date {$validated['block_date']} blocked.");
    }

    public function unblockDate(BlockedDate $blockedDate): RedirectResponse
    {
        $date = $blockedDate->block_date->toDateString();
        $blockedDate->delete();

        VenueSlot::query()
            ->whereDate('slot_date', $date)
            ->where('status', VenueSlot::STATUS_BLOCKED)
            ->update([
                'status' => VenueSlot::STATUS_AVAILABLE,
                'block_reason' => null,
            ]);

        return back()->with('success', "Date {$date} unblocked.");
    }

    private function validateBulkGeneration(Request $request): array
    {
        return $request->validate([
            'slot_template_id' => ['required', 'integer', 'exists:slot_templates,id'],
            'mode' => ['required', Rule::in(['single', 'range', 'weekdays'])],
            'single_date' => ['required_if:mode,single', 'nullable', 'date_format:Y-m-d'],
            'start_date' => ['required_if:mode,range,weekdays', 'nullable', 'date_format:Y-m-d'],
            'end_date' => ['required_if:mode,range,weekdays', 'nullable', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            'weekdays' => ['required_if:mode,weekdays', 'array'],
            'weekdays.*' => ['integer', 'between:1,7'],
        ]);
    }
}
