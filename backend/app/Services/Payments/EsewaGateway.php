<?php

namespace App\Services\Payments;

use App\Models\Order;
use App\Models\PaymentTransaction;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * eSewa ePay v2: signed form POST + signed callback data + status check API.
 */
class EsewaGateway
{
    /**
     * @param  array{gateway: string, mode: string, merchant_code: ?string, secret_key: string}  $config
     */
    public function __construct(
        private readonly array $config,
        private readonly ?string $timeoutOverride = null,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function initiate(Order $order, PaymentTransaction $transaction): array
    {
        $endpoints = $this->endpointConfig();
        $amount = (string) ((int) $order->total);
        $productCode = (string) $this->config['merchant_code'];
        $reference = (string) $transaction->reference;
        $signedFields = 'total_amount,transaction_uuid,product_code';
        $message = "total_amount={$amount},transaction_uuid={$reference},product_code={$productCode}";
        $signature = base64_encode(hash_hmac('sha256', $message, $this->config['secret_key'], true));
        $base = rtrim((string) config('payments.callback_base_url', config('app.url')), '/');

        $fields = [
            'amount' => $amount,
            'tax_amount' => '0',
            'total_amount' => $amount,
            'transaction_uuid' => $reference,
            'product_code' => $productCode,
            'product_service_charge' => '0',
            'product_delivery_charge' => '0',
            'success_url' => $base.'/api/v1/payments/esewa/success',
            'failure_url' => $base.'/api/v1/payments/esewa/failure?reference='.rawurlencode($reference),
            'signed_field_names' => $signedFields,
            'signature' => $signature,
        ];

        return [
            'payment' => [
                'gateway' => 'esewa',
                'type' => 'form_post',
                'url' => (string) $endpoints['form_url'],
                'fields' => $fields,
            ],
            'request' => [
                'url' => (string) $endpoints['form_url'],
                'fields' => array_merge($fields, ['signature' => '[redacted]']),
            ],
            'response' => [],
            'provider_reference' => null,
        ];
    }

    /**
     * Verify the browser success callback. Returns:
     * outcome = success|pending|failed|cancelled, reference, provider_reference, raw, message.
     *
     * @return array{outcome: string, reference: string, provider_reference: ?string, raw: array<string, mixed>, message: ?string}
     */
    public function verifySuccessCallback(string $encodedData, PaymentTransaction $transaction, Order $order): array
    {
        $decoded = $this->decodeCallbackData($encodedData);
        $reference = is_string($decoded['transaction_uuid'] ?? null) ? $decoded['transaction_uuid'] : '';

        if ($reference === '' || ! hash_equals((string) $transaction->reference, $reference)) {
            return [
                'outcome' => 'rejected',
                'reference' => (string) $transaction->reference,
                'provider_reference' => $this->providerReference($decoded),
                'raw' => $decoded,
                'message' => 'The payment reference did not match this order.',
            ];
        }

        if (! $this->hasValidSignature($decoded)) {
            return [
                'outcome' => 'rejected',
                'reference' => $reference,
                'provider_reference' => $this->providerReference($decoded),
                'raw' => $decoded,
                'message' => 'The payment signature could not be verified.',
            ];
        }

        if (($decoded['product_code'] ?? null) !== $this->config['merchant_code']) {
            return [
                'outcome' => 'rejected',
                'reference' => $reference,
                'provider_reference' => $this->providerReference($decoded),
                'raw' => $decoded,
                'message' => 'The payment product code did not match.',
            ];
        }

        if (! $this->amountMatches($decoded['total_amount'] ?? null, (int) $order->total)) {
            return [
                'outcome' => 'rejected',
                'reference' => $reference,
                'provider_reference' => $this->providerReference($decoded),
                'raw' => $decoded,
                'message' => 'The paid amount did not match the order total.',
            ];
        }

        $status = strtoupper((string) ($decoded['status'] ?? ''));
        // A refunded or cancelled callback is never treated as paid.
        if (in_array($status, ['FULL_REFUND', 'PARTIAL_REFUND', 'CANCELED', 'CANCELLED', 'NOT_FOUND'], true)) {
            return [
                'outcome' => 'cancelled',
                'reference' => $reference,
                'provider_reference' => $this->providerReference($decoded),
                'raw' => $decoded,
                'message' => 'The eSewa payment was not completed.',
            ];
        }

        if ($status !== 'COMPLETE') {
            return [
                'outcome' => 'pending',
                'reference' => $reference,
                'provider_reference' => $this->providerReference($decoded),
                'raw' => $decoded,
                'message' => 'Waiting for eSewa to confirm the payment.',
            ];
        }

        // Confirm with eSewa's status API when it is reachable. A valid signed
        // COMPLETE callback remains authoritative if the status API is down.
        $statusResult = $this->checkTransactionStatus($reference, (int) $order->total);
        if ($statusResult !== null) {
            $providerStatus = strtoupper((string) ($statusResult['status'] ?? ''));
            if ($providerStatus === 'COMPLETE') {
                if (isset($statusResult['total_amount']) && ! $this->amountMatches($statusResult['total_amount'], (int) $order->total)) {
                    return [
                        'outcome' => 'failed',
                        'reference' => $reference,
                        'provider_reference' => $this->providerReference($decoded),
                        'raw' => ['callback' => $decoded, 'status' => $statusResult],
                        'message' => 'The paid amount did not match the order total.',
                    ];
                }

                if (is_string($statusResult['transaction_uuid'] ?? null)
                    && ! hash_equals($reference, $statusResult['transaction_uuid'])) {
                    return [
                        'outcome' => 'failed',
                        'reference' => $reference,
                        'provider_reference' => $this->providerReference($decoded),
                        'raw' => ['callback' => $decoded, 'status' => $statusResult],
                        'message' => 'The payment reference did not match this order.',
                    ];
                }

                if (is_string($statusResult['product_code'] ?? null)
                    && $statusResult['product_code'] !== $this->config['merchant_code']) {
                    return [
                        'outcome' => 'failed',
                        'reference' => $reference,
                        'provider_reference' => $this->providerReference($decoded),
                        'raw' => ['callback' => $decoded, 'status' => $statusResult],
                        'message' => 'The payment product code did not match.',
                    ];
                }

                $providerRef = $this->firstString($statusResult, ['ref_id', 'transaction_code'])
                    ?? $this->providerReference($decoded);

                return [
                    'outcome' => 'success',
                    'reference' => $reference,
                    'provider_reference' => $providerRef,
                    'raw' => ['callback' => $decoded, 'status' => $statusResult],
                    'message' => null,
                ];
            }

            if (in_array($providerStatus, ['PENDING', 'AMBIGUOUS'], true)) {
                return [
                    'outcome' => 'pending',
                    'reference' => $reference,
                    'provider_reference' => $this->providerReference($decoded),
                    'raw' => ['callback' => $decoded, 'status' => $statusResult],
                    'message' => 'Waiting for eSewa to confirm the payment.',
                ];
            }

            if (in_array($providerStatus, ['CANCELED', 'CANCELLED', 'NOT_FOUND', 'FULL_REFUND', 'PARTIAL_REFUND'], true)) {
                return [
                    'outcome' => 'cancelled',
                    'reference' => $reference,
                    'provider_reference' => $this->providerReference($decoded),
                    'raw' => ['callback' => $decoded, 'status' => $statusResult],
                    'message' => 'The eSewa payment was not completed.',
                ];
            }
        }

        return [
            'outcome' => 'success',
            'reference' => $reference,
            'provider_reference' => $this->providerReference($decoded),
            'raw' => ['callback' => $decoded, 'status' => $statusResult],
            'message' => null,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function decodeCallbackData(string $encodedData): array
    {
        $decoded = base64_decode($encodedData, true);
        if ($decoded === false) {
            throw new RuntimeException('Invalid eSewa callback payload.');
        }

        $data = json_decode($decoded, true);
        if (! is_array($data)) {
            throw new RuntimeException('Invalid eSewa callback payload.');
        }

        return $data;
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function hasValidSignature(array $data): bool
    {
        $signedFieldNames = is_string($data['signed_field_names'] ?? null)
            ? $data['signed_field_names']
            : '';
        $signature = is_string($data['signature'] ?? null) ? $data['signature'] : '';

        if ($signedFieldNames === '' || $signature === '') {
            return false;
        }

        $fields = array_values(array_filter(array_map('trim', explode(',', $signedFieldNames)), fn (string $field): bool => $field !== ''));
        $parts = [];
        foreach ($fields as $field) {
            $value = $data[$field] ?? null;
            if (! is_scalar($value) && $value !== null) {
                return false;
            }
            $parts[] = $field.'='.(string) $value;
        }

        $expected = base64_encode(hash_hmac('sha256', implode(',', $parts), $this->config['secret_key'], true));

        return hash_equals($expected, $signature);
    }

    private function amountMatches(mixed $provided, int $expected): bool
    {
        if (! is_numeric($provided)) {
            return false;
        }

        return (int) round((float) $provided) === $expected;
    }

    /**
     * @return array<string, mixed>|null
     */
    private function checkTransactionStatus(string $reference, int $amount): ?array
    {
        $endpoints = $this->endpointConfig();

        try {
            $response = Http::acceptJson()
                ->timeout((int) ($this->timeoutOverride ?? config('payments.http_timeout_seconds', 15)))
                ->get((string) $endpoints['status_url'], [
                    'product_code' => $this->config['merchant_code'],
                    'total_amount' => (string) $amount,
                    'transaction_uuid' => $reference,
                ]);
        } catch (ConnectionException) {
            return null;
        } catch (RuntimeException) {
            return null;
        }

        if (! $response->successful()) {
            return null;
        }

        $data = $response->json();
        if (! is_array($data) || ! isset($data['status'])) {
            return null;
        }

        return $data;
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function providerReference(array $data): ?string
    {
        return $this->firstString($data, ['transaction_code', 'ref_id']);
    }

    /**
     * @param  array<string, mixed>  $data
     * @param  array<int, string>  $keys
     */
    private function firstString(array $data, array $keys): ?string
    {
        foreach ($keys as $key) {
            if (is_string($data[$key] ?? null) && $data[$key] !== '') {
                return $data[$key];
            }
        }

        return null;
    }

    /**
     * @return array<string, mixed>
     */
    private function endpointConfig(): array
    {
        $endpoints = config("payments.gateways.esewa.{$this->config['mode']}");
        if (! is_array($endpoints) || ! isset($endpoints['form_url'], $endpoints['status_url'])) {
            throw new RuntimeException('eSewa endpoint configuration is missing.');
        }

        return $endpoints;
    }
}
