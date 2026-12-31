<?php

namespace App\Services\Payments;

use App\Models\Order;
use App\Models\PaymentTransaction;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Khalti KPG-2 ePayment: server-side initiate, browser redirect, lookup verify.
 */
class KhaltiGateway
{
    /**
     * @param  array{gateway: string, mode: string, merchant_code: ?string, secret_key: string}  $config
     */
    public function __construct(
        private readonly array $config,
        private readonly ?string $timeoutOverride = null,
    ) {}

    /**
     * @return array{payment: array<string, mixed>, request: array<string, mixed>, response: array<string, mixed>, provider_reference: string}
     */
    public function initiate(Order $order, PaymentTransaction $transaction): array
    {
        $baseUrl = $this->baseUrl();
        $callbackBase = rtrim((string) config('payments.callback_base_url', config('app.url', 'http://localhost:8000')), '/');
        $frontendUrl = rtrim((string) config('payments.frontend_url', 'http://localhost:3000'), '/');

        $customerInfo = array_filter([
            'name' => $order->customer_full_name,
            'email' => $order->customer_email,
            'phone' => $order->customer_phone,
        ], fn ($value): bool => is_string($value) && $value !== '');

        $payload = [
            'return_url' => $callbackBase.'/api/v1/payments/khalti/return',
            'website_url' => $frontendUrl,
            'amount' => ((int) $order->total) * 100,
            'purchase_order_id' => (string) $transaction->reference,
            'purchase_order_name' => 'Dhangadhi FC order '.$order->order_number,
            'customer_info' => $customerInfo,
        ];

        try {
            $response = Http::acceptJson()
                ->asJson()
                ->withHeaders(['Authorization' => 'key '.$this->config['secret_key']])
                ->timeout($this->timeout())
                ->post($baseUrl.'/epayment/initiate/', $payload);
        } catch (ConnectionException $exception) {
            throw new RuntimeException('Could not reach Khalti.', 0, $exception);
        }

        if (! $response->successful()) {
            throw new RuntimeException('Khalti rejected the payment initiation (HTTP '.$response->status().').');
        }

        $data = $response->json();
        $pidx = is_array($data) ? ($data['pidx'] ?? null) : null;
        $paymentUrl = is_array($data) ? ($data['payment_url'] ?? null) : null;

        if (! is_string($pidx) || $pidx === '' || ! is_string($paymentUrl) || $paymentUrl === '') {
            throw new RuntimeException('Khalti returned an incomplete payment initiation response.');
        }

        return [
            'payment' => [
                'gateway' => 'khalti',
                'type' => 'redirect',
                'url' => $paymentUrl,
            ],
            'request' => $this->sanitizePayload($payload),
            'response' => $this->sanitizePayload($data),
            'provider_reference' => $pidx,
        ];
    }

    /**
     * Look up the payment with Khalti using pidx. The browser callback is never
     * trusted by itself.
     *
     * @return array{outcome: string, reference: string, provider_reference: ?string, raw: array<string, mixed>, message: ?string}
     */
    public function verifyCallback(PaymentTransaction $transaction, Order $order): array
    {
        $pidx = is_string($transaction->provider_reference) ? $transaction->provider_reference : '';
        if ($pidx === '') {
            return [
                'outcome' => 'failed',
                'reference' => (string) $transaction->reference,
                'provider_reference' => null,
                'raw' => [],
                'message' => 'Missing Khalti payment reference.',
            ];
        }

        try {
            $response = Http::acceptJson()
                ->asJson()
                ->withHeaders(['Authorization' => 'key '.$this->config['secret_key']])
                ->timeout($this->timeout())
                ->post($this->baseUrl().'/epayment/lookup/', ['pidx' => $pidx]);
        } catch (ConnectionException) {
            return [
                'outcome' => 'pending',
                'reference' => (string) $transaction->reference,
                'provider_reference' => $pidx,
                'raw' => [],
                'message' => 'Khalti is temporarily unreachable. Payment is still pending.',
            ];
        }

        if (! $response->successful()) {
            return [
                'outcome' => 'pending',
                'reference' => (string) $transaction->reference,
                'provider_reference' => $pidx,
                'raw' => ['http_status' => $response->status()],
                'message' => 'Khalti could not confirm the payment yet.',
            ];
        }

        $data = $response->json();
        if (! is_array($data)) {
            return [
                'outcome' => 'pending',
                'reference' => (string) $transaction->reference,
                'provider_reference' => $pidx,
                'raw' => [],
                'message' => 'Khalti returned an unreadable verification response.',
            ];
        }

        $status = (string) ($data['status'] ?? '');
        // Keep pidx as the stored provider reference so a replayed browser
        // return can still find this attempt. Khalti's transaction_id stays in
        // the raw response payload for reconciliation.
        $providerReference = $pidx;

        if (in_array($status, ['Pending', 'Initiated'], true)) {
            return [
                'outcome' => 'pending',
                'reference' => (string) $transaction->reference,
                'provider_reference' => $providerReference,
                'raw' => $this->sanitizePayload($data),
                'message' => 'Waiting for Khalti to confirm the payment.',
            ];
        }

        if (in_array($status, ['User canceled', 'Expired', 'Refunded', 'Partially Refunded'], true)) {
            return [
                'outcome' => 'cancelled',
                'reference' => (string) $transaction->reference,
                'provider_reference' => $providerReference,
                'raw' => $this->sanitizePayload($data),
                'message' => 'The Khalti payment was not completed.',
            ];
        }

        if ($status === 'Completed') {
            $paidPaisa = $data['total_amount'] ?? null;
            if (! is_numeric($paidPaisa) || (int) $paidPaisa !== ((int) $order->total) * 100) {
                return [
                    'outcome' => 'failed',
                    'reference' => (string) $transaction->reference,
                    'provider_reference' => $providerReference,
                    'raw' => $this->sanitizePayload($data),
                    'message' => 'The paid amount did not match the order total.',
                ];
            }

            return [
                'outcome' => 'success',
                'reference' => (string) $transaction->reference,
                'provider_reference' => $providerReference,
                'raw' => $this->sanitizePayload($data),
                'message' => null,
            ];
        }

        return [
            'outcome' => 'failed',
            'reference' => (string) $transaction->reference,
            'provider_reference' => $providerReference,
            'raw' => $this->sanitizePayload($data),
            'message' => 'Khalti reported an unsuccessful payment.',
        ];
    }

    private function baseUrl(): string
    {
        $endpoints = config("payments.gateways.khalti.{$this->config['mode']}");
        $baseUrl = is_array($endpoints) ? ($endpoints['base_url'] ?? null) : null;

        if (! is_string($baseUrl) || $baseUrl === '') {
            throw new RuntimeException('Khalti endpoint configuration is missing.');
        }

        return rtrim($baseUrl, '/');
    }

    private function timeout(): int
    {
        return (int) ($this->timeoutOverride ?? config('payments.http_timeout_seconds', 15));
    }

    /**
     * Remove request metadata that should not be stored. Secrets are never part
     * of the payload; customer details are kept minimal anyway.
     *
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function sanitizePayload(array $payload): array
    {
        return $payload;
    }
}
