<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PricingRule;
use App\Models\SlotTemplate;
use App\Services\PricingService;
use App\Support\Money;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PricingRuleController extends Controller
{
    public function __construct(
        private readonly PricingService $pricingService
    ) {
    }

    public function index(Request $request): Response
    {
        $scopeType = trim((string) $request->string('scope_type'));
        $slotTemplateId = $request->filled('slot_template_id') ? (string) $request->input('slot_template_id') : '';
        $search = trim((string) $request->string('search'));

        $rules = PricingRule::query()
            ->with('slotTemplate:id,name')
            ->when($search !== '', fn ($q) => $q->where('name', 'like', "%{$search}%"))
            ->when($scopeType !== '' && array_key_exists($scopeType, PricingRule::SCOPES), fn ($q) => $q->where('scope_type', $scopeType))
            ->when($slotTemplateId === 'all', fn ($q) => $q->whereNull('slot_template_id'))
            ->when($slotTemplateId !== '' && $slotTemplateId !== 'all', fn ($q) => $q->where('slot_template_id', (int) $slotTemplateId))
            ->orderByRaw("FIELD(scope_type, 'exact_date', 'date_range', 'month')")
            ->orderByDesc('id')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (PricingRule $rule) => [
                'id' => $rule->id,
                'name' => $rule->name,
                'scope_type' => $rule->scope_type,
                'scope_label' => PricingRule::SCOPES[$rule->scope_type] ?? $rule->scope_type,
                'slot_template_id' => $rule->slot_template_id,
                'slot_template_name' => $rule->slotTemplate?->name ?? 'All Slot Templates',
                'exact_date' => $rule->exact_date?->toDateString(),
                'start_date' => $rule->start_date?->toDateString(),
                'end_date' => $rule->end_date?->toDateString(),
                'year' => $rule->year,
                'month' => $rule->month,
                'price_poisha' => $rule->price_poisha,
                'price_bdt' => Money::poishaToBdtInput($rule->price_poisha),
                'price_formatted' => Money::formatBdt($rule->price_poisha),
                'is_active' => $rule->is_active,
                'notes' => $rule->notes,
            ]);

        $templates = SlotTemplate::query()
            ->orderBy('sort_order')
            ->get(['id', 'name']);

        return Inertia::render('Admin/Pricing/Index', [
            'rules' => $rules,
            'templates' => $templates,
            'scopes' => PricingRule::SCOPES,
            'filters' => [
                'search' => $search,
                'scope_type' => $scopeType,
                'slot_template_id' => $slotTemplateId,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateRule($request);
        $payload = $this->buildPayload($validated);

        if ($conflict = $this->pricingService->findConflictingRule($payload)) {
            return back()->withErrors([
                'scope_type' => "Overlaps with active equally-specific rule \"{$conflict->name}\". Deactivate or adjust the existing rule so pricing stays unambiguous.",
            ]);
        }

        PricingRule::create($payload);

        return back()->with('success', 'Pricing override rule created.');
    }

    public function update(Request $request, PricingRule $pricingRule): RedirectResponse
    {
        $validated = $this->validateRule($request);
        $payload = $this->buildPayload($validated);

        if ($conflict = $this->pricingService->findConflictingRule($payload, $pricingRule->id)) {
            return back()->withErrors([
                'scope_type' => "Overlaps with active equally-specific rule \"{$conflict->name}\". Deactivate or adjust the existing rule so pricing stays unambiguous.",
            ]);
        }

        $pricingRule->update($payload);

        return back()->with('success', 'Pricing override rule updated.');
    }

    public function destroy(PricingRule $pricingRule): RedirectResponse
    {
        $pricingRule->delete();

        return back()->with('success', 'Pricing override rule deleted.');
    }

    private function validateRule(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'scope_type' => ['required', Rule::in(array_keys(PricingRule::SCOPES))],
            'slot_template_id' => ['nullable', 'integer', 'exists:slot_templates,id'],
            'exact_date' => ['required_if:scope_type,exact_date', 'nullable', 'date_format:Y-m-d'],
            'start_date' => ['required_if:scope_type,date_range', 'nullable', 'date_format:Y-m-d'],
            'end_date' => ['required_if:scope_type,date_range', 'nullable', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            'year' => ['required_if:scope_type,month', 'nullable', 'integer', 'between:2024,2100'],
            'month' => ['required_if:scope_type,month', 'nullable', 'integer', 'between:1,12'],
            'price_bdt' => ['required', 'numeric', 'min:0'],
            'is_active' => ['boolean'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);
    }

    private function buildPayload(array $validated): array
    {
        $scope = $validated['scope_type'];

        return [
            'name' => $validated['name'],
            'scope_type' => $scope,
            'slot_template_id' => ! empty($validated['slot_template_id']) ? (int) $validated['slot_template_id'] : null,
            'exact_date' => $scope === PricingRule::SCOPE_EXACT_DATE ? $validated['exact_date'] : null,
            'start_date' => $scope === PricingRule::SCOPE_DATE_RANGE ? $validated['start_date'] : null,
            'end_date' => $scope === PricingRule::SCOPE_DATE_RANGE ? $validated['end_date'] : null,
            'year' => $scope === PricingRule::SCOPE_MONTH ? (int) $validated['year'] : null,
            'month' => $scope === PricingRule::SCOPE_MONTH ? (int) $validated['month'] : null,
            'price_poisha' => Money::bdtToPoisha($validated['price_bdt']),
            'is_active' => (bool) ($validated['is_active'] ?? true),
            'notes' => $validated['notes'] ?? null,
        ];
    }
}
