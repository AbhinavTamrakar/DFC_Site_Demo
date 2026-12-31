<?php

namespace App\Http\Controllers\Admin;

use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Models\PaymentGateway;
use App\Services\Payments\PaymentGatewayManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentGatewayController extends Controller
{
    public function __construct(private readonly PaymentGatewayManager $gateways) {}

    public function index(): JsonResponse
    {
        $records = PaymentGateway::query()
            ->whereIn('gateway', PaymentGateway::GATEWAYS)
            ->get()
            ->keyBy('gateway');

        $gateways = [];
        foreach (PaymentGateway::GATEWAYS as $gateway) {
            $record = $records->get($gateway);
            $gateways[$gateway] = $this->metadata(
                $gateway,
                $record instanceof PaymentGateway ? $record : null,
            );
        }

        return response()->json(['data' => ['gateways' => $gateways]]);
    }

    public function update(Request $request, string $gateway): JsonResponse
    {
        if (! in_array($gateway, PaymentGateway::GATEWAYS, true)) {
            throw ApiException::notFound();
        }

        $validated = $request->validate([
            'enabled' => ['sometimes', 'boolean'],
            'mode' => ['sometimes', 'string', 'in:sandbox,live'],
            'merchant_code' => ['nullable', 'string', 'max:128'],
            'secret_key' => ['nullable', 'string', 'max:2000'],
            'clear_secret' => ['sometimes', 'boolean'],
        ]);

        $record = PaymentGateway::query()->firstOrNew(['gateway' => $gateway]);
        $enabled = array_key_exists('enabled', $validated)
            ? (bool) $validated['enabled']
            : (bool) ($record->enabled ?? false);

        $mode = array_key_exists('mode', $validated)
            ? (string) $validated['mode']
            : (string) ($record->mode ?? 'sandbox');

        $merchantCode = null;
        if ($gateway === 'esewa') {
            $rawMerchantCode = array_key_exists('merchant_code', $validated)
                ? $validated['merchant_code']
                : $record->merchant_code;
            $merchantCode = is_string($rawMerchantCode) ? trim($rawMerchantCode) : null;
            $merchantCode = $merchantCode === '' ? null : $merchantCode;
        }

        $clearSecret = (bool) ($validated['clear_secret'] ?? false);
        $newSecret = array_key_exists('secret_key', $validated) && is_string($validated['secret_key'])
            ? trim($validated['secret_key'])
            : '';

        $existingSecret = $record->exists && is_string($record->secret_key)
            ? trim($record->secret_key)
            : '';

        if ($clearSecret) {
            $newSecret = '';
        } elseif ($newSecret === '') {
            $newSecret = $existingSecret;
        }

        if ($enabled && $newSecret === '') {
            throw new ApiException(422, 'validation_failed', 'A secret key is required when this payment method is enabled.');
        }

        if ($gateway === 'esewa' && $enabled && $merchantCode === null) {
            throw new ApiException(422, 'validation_failed', 'An eSewa product code is required when eSewa is enabled.');
        }

        $record->fill([
            'gateway' => $gateway,
            'enabled' => $enabled,
            'mode' => $mode,
            'merchant_code' => $merchantCode,
        ]);

        if ($newSecret === '') {
            $record->secret_key = null;
        } elseif ($newSecret !== $existingSecret || ! $record->exists) {
            $record->secret_key = $newSecret;
        }

        $record->save();

        return response()->json([
            'data' => [
                'gateway' => $this->metadata($gateway, $record->fresh()),
            ],
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function metadata(string $gateway, ?PaymentGateway $record): array
    {
        $secret = $record instanceof PaymentGateway && is_string($record->secret_key)
            ? trim($record->secret_key)
            : '';

        return [
            'gateway' => $gateway,
            'label' => $this->gateways->label($gateway),
            'enabled' => (bool) ($record?->enabled ?? false),
            'mode' => $record?->mode ?? 'sandbox',
            'merchant_code' => $gateway === 'esewa' ? $record?->merchant_code : null,
            'secret_key_configured' => $secret !== '',
            'updated_at' => $record?->updated_at?->toIso8601String(),
            'callback_url' => $this->gateways->callbackBaseUrl()
                .'/api/v1/payments/'.$gateway.'/'.($gateway === 'esewa' ? 'success' : 'return'),
        ];
    }
}
