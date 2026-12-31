<?php

namespace App\Services\Payments;

use App\Exceptions\ApiException;
use App\Models\Order;
use App\Models\PaymentTransaction;
use App\Services\OrderService;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Starts provider payments and applies verified results to orders.
 *
 * All state transitions are idempotent and guarded by row locks so duplicate
 * callbacks cannot confirm or restore stock twice.
 */
class PaymentService
{
    public function __construct(
        private readonly PaymentGatewayManager $gateways,
        private readonly OrderService $orders,
    ) {}

    /**
     * Create a payment attempt and return the browser redirect payload.
     *
     * @return array<string, mixed>
     */
    public function start(Order $order): array
    {
        $gatewayName = (string) $order->payment_method;
        $label = $this->gateways->label($gatewayName);

        $transaction = PaymentTransaction::query()->create([
            'order_id' => $order->id,
            'gateway' => $gatewayName,
            'reference' => $this->newReference($order),
            'amount' => (int) $order->total,
            'status' => PaymentTransaction::STATUS_PENDING,
        ]);

        try {
            $gateway = $this->gateways->gateway($gatewayName);
            $initiation = $gateway->initiate($order, $transaction);

            $transaction->update([
                'provider_reference' => $initiation['provider_reference'] ?? null,
                'request_payload' => $initiation['request'] ?? null,
                'response_payload' => $initiation['response'] ?? null,
            ]);

            return $initiation['payment'];
        } catch (Throwable $exception) {
            Log::error('Payment initiation failed.', [
                'order_id' => $order->id,
                'gateway' => $gatewayName,
                'payment_transaction_id' => $transaction->id,
                'exception' => $exception::class,
                'message' => $exception->getMessage(),
            ]);

            $transaction->update([
                'status' => PaymentTransaction::STATUS_FAILED,
                'verified_at' => CarbonImmutable::now('UTC'),
            ]);

            $this->orders->cancelPendingPayment(
                $order->id,
                'failed',
                "{$label} payment could not be started. Order cancelled and stock restored.",
            );

            throw new ApiException(
                502,
                'payment_initiation_failed',
                "Could not start {$label} payment. Please try again or choose Cash on Delivery.",
            );
        }
    }

    /**
     * @return array{status: string, gateway: string, order: ?Order, message: ?string}
     */
    public function handleEsewaSuccess(string $encodedData): array
    {
        $decoded = $this->decodeEsewaPayload($encodedData);
        if ($decoded === null) {
            return $this->result('failed', 'esewa', null, 'The eSewa callback payload was invalid.');
        }

        $reference = is_string($decoded['transaction_uuid'] ?? null) ? $decoded['transaction_uuid'] : '';
        $transaction = $reference === '' ? null : PaymentTransaction::query()
            ->where('gateway', 'esewa')
            ->where('reference', $reference)
            ->first();

        if (! $transaction instanceof PaymentTransaction) {
            return $this->result('failed', 'esewa', null, 'The eSewa payment attempt was not found.');
        }

        $order = Order::query()->with(['items', 'events'])->find($transaction->order_id);
        if (! $order instanceof Order) {
            return $this->result('failed', 'esewa', null, 'The order was not found.');
        }

        if ($this->isSuccessful($transaction)) {
            return $this->result('success', 'esewa', $order, null);
        }

        try {
            $gateway = $this->gateways->gateway('esewa');
        } catch (Throwable $exception) {
            Log::warning('eSewa gateway is not configured while verifying a callback.', [
                'payment_transaction_id' => $transaction->id,
                'exception' => $exception::class,
            ]);

            return $this->result('pending', 'esewa', $order, 'eSewa verification is temporarily unavailable.');
        }

        try {
            $verification = $gateway->verifySuccessCallback($encodedData, $transaction, $order);
        } catch (Throwable $exception) {
            Log::warning('eSewa callback verification failed.', [
                'order_id' => $order->id,
                'payment_transaction_id' => $transaction->id,
                'exception' => $exception::class,
                'message' => $exception->getMessage(),
            ]);

            return $this->result('failed', 'esewa', $order, 'The eSewa response could not be verified.');
        }

        return $this->applyVerification($transaction, $order, $verification, 'esewa');
    }

    /**
     * @return array{status: string, gateway: string, order: ?Order, message: ?string}
     */
    public function handleEsewaFailure(?string $reference): array
    {
        $transaction = $reference
            ? PaymentTransaction::query()->where('gateway', 'esewa')->where('reference', $reference)->first()
            : null;

        if (! $transaction instanceof PaymentTransaction) {
            return $this->result('cancelled', 'esewa', null, 'eSewa payment was cancelled.');
        }

        $order = Order::query()->with(['items', 'events'])->find($transaction->order_id);
        if (! $order instanceof Order) {
            return $this->result('cancelled', 'esewa', null, 'The order was not found.');
        }

        if ($this->isSuccessful($transaction)) {
            return $this->result('success', 'esewa', $order, null);
        }

        return $this->failTransaction(
            $transaction,
            PaymentTransaction::STATUS_CANCELLED,
            'cancelled',
            null,
            ['callback' => 'failure'],
            'eSewa payment was cancelled. Order cancelled and stock restored.',
            'esewa',
        );
    }

    /**
     * @param  array<string, mixed>  $query
     * @return array{status: string, gateway: string, order: ?Order, message: ?string}
     */
    public function handleKhaltiReturn(array $query): array
    {
        $pidx = is_string($query['pidx'] ?? null) ? trim($query['pidx']) : '';
        $transaction = $pidx === '' ? null : PaymentTransaction::query()
            ->where('gateway', 'khalti')
            ->where('provider_reference', $pidx)
            ->first();

        if (! $transaction instanceof PaymentTransaction) {
            return $this->result('failed', 'khalti', null, 'The Khalti payment attempt was not found.');
        }

        $order = Order::query()->with(['items', 'events'])->find($transaction->order_id);
        if (! $order instanceof Order) {
            return $this->result('failed', 'khalti', null, 'The order was not found.');
        }

        if ($this->isSuccessful($transaction)) {
            return $this->result('success', 'khalti', $order, null);
        }

        try {
            $gateway = $this->gateways->gateway('khalti');
        } catch (Throwable $exception) {
            Log::warning('Khalti gateway is not configured while verifying a callback.', [
                'payment_transaction_id' => $transaction->id,
                'exception' => $exception::class,
            ]);

            return $this->result('pending', 'khalti', $order, 'Khalti verification is temporarily unavailable.');
        }

        if (! $gateway instanceof KhaltiGateway) {
            return $this->result('pending', 'khalti', $order, 'Khalti verification is unavailable.');
        }

        $verification = $gateway->verifyCallback($transaction, $order);

        return $this->applyVerification($transaction, $order, $verification, 'khalti');
    }

    public function expirePendingOrders(): int
    {
        $ttl = max(1, (int) config('payments.pending_ttl_minutes', 30));
        $cutoff = CarbonImmutable::now('UTC')->subMinutes($ttl);
        $expired = 0;

        $orders = Order::query()
            ->where('status', 'pending')
            ->where('payment_status', 'pending')
            ->whereIn('payment_method', ['esewa', 'khalti'])
            ->where('created_at', '<=', $cutoff)
            ->orderBy('id')
            ->get();

        foreach ($orders as $order) {
            $cancelled = DB::transaction(function () use ($order): bool {
                $lockedOrder = Order::query()->whereKey($order->id)->lockForUpdate()->first();
                if (! $lockedOrder instanceof Order
                    || $lockedOrder->status !== 'pending'
                    || $lockedOrder->payment_status !== 'pending') {
                    return false;
                }

                $now = CarbonImmutable::now('UTC');
                $transactions = PaymentTransaction::query()
                    ->where('order_id', $lockedOrder->id)
                    ->where('status', PaymentTransaction::STATUS_PENDING)
                    ->lockForUpdate()
                    ->get();

                foreach ($transactions as $transaction) {
                    $transaction->update([
                        'status' => PaymentTransaction::STATUS_EXPIRED,
                        'response_payload' => array_merge(
                            is_array($transaction->response_payload) ? $transaction->response_payload : [],
                            ['expired_at' => $now->toIso8601String()],
                        ),
                        'verified_at' => $now,
                    ]);
                }

                $label = $this->gateways->label((string) $lockedOrder->payment_method);
                $this->orders->cancelPendingOrderLocked(
                    $lockedOrder,
                    'expired',
                    "{$label} payment was not completed in time. Order cancelled and stock restored.",
                );

                return true;
            });

            if ($cancelled) {
                $expired++;
            }
        }

        return $expired;
    }

    /**
     * @param  array{outcome: string, reference: string, provider_reference: ?string, raw: array<string, mixed>, message: ?string}  $verification
     * @return array{status: string, gateway: string, order: ?Order, message: ?string}
     */
    private function applyVerification(
        PaymentTransaction $transaction,
        Order $order,
        array $verification,
        string $gatewayName,
    ): array {
        $label = $this->gateways->label($gatewayName);
        $message = $verification['message'] ?? null;

        return match ($verification['outcome']) {
            'success' => $this->completeTransaction(
                $transaction,
                $verification['provider_reference'] ?? null,
                $verification['raw'] ?? [],
                $label,
                $gatewayName,
            ),
            'pending' => $this->markPending($transaction, $verification, $order, $gatewayName, $message),
            'cancelled' => $this->failTransaction(
                $transaction,
                PaymentTransaction::STATUS_CANCELLED,
                'cancelled',
                $verification['provider_reference'] ?? null,
                $verification['raw'] ?? [],
                $message ? "{$label} payment was cancelled. Order cancelled and stock restored." : "{$label} payment was cancelled.",
                $gatewayName,
            ),
            'failed' => $this->failTransaction(
                $transaction,
                PaymentTransaction::STATUS_FAILED,
                'failed',
                $verification['provider_reference'] ?? null,
                $verification['raw'] ?? [],
                $message ?? "{$label} payment failed. Order cancelled and stock restored.",
                $gatewayName,
            ),
            default => $this->result('failed', $gatewayName, $order, $message),
        };
    }

    /**
     * @param  array<string, mixed>  $raw
     * @return array{status: string, gateway: string, order: ?Order, message: ?string}
     */
    private function markPending(
        PaymentTransaction $transaction,
        array $verification,
        Order $order,
        string $gatewayName,
        ?string $message,
    ): array {
        $transaction->update([
            'provider_reference' => $verification['provider_reference'] ?? $transaction->provider_reference,
            'response_payload' => $verification['raw'] ?? $transaction->response_payload,
        ]);

        return $this->result('pending', $gatewayName, $order->load(['items', 'events']), $message);
    }

    /**
     * @param  array<string, mixed>  $raw
     * @return array{status: string, gateway: string, order: ?Order, message: ?string}
     */
    private function completeTransaction(
        PaymentTransaction $transaction,
        ?string $providerReference,
        array $raw,
        string $label,
        string $gatewayName,
    ): array {
        $order = DB::transaction(function () use ($transaction, $providerReference, $raw, $label): Order {
            $lockedTransaction = PaymentTransaction::query()->whereKey($transaction->id)->lockForUpdate()->firstOrFail();
            $lockedOrder = Order::query()->whereKey($lockedTransaction->order_id)->lockForUpdate()->firstOrFail();
            $now = CarbonImmutable::now('UTC');

            if ($lockedTransaction->status === PaymentTransaction::STATUS_SUCCESS) {
                return $lockedOrder->load(['items', 'events']);
            }

            $lockedTransaction->update([
                'status' => PaymentTransaction::STATUS_SUCCESS,
                'provider_reference' => $providerReference ?: $lockedTransaction->provider_reference,
                'response_payload' => $raw,
                'verified_at' => $now,
            ]);

            if ($lockedOrder->status === 'cancelled') {
                // The customer was charged after the order was already cancelled
                // (for example after the pending-payment timeout). Keep the
                // payment visible for a manual refund instead of silently losing it.
                $lockedOrder->update(['payment_status' => 'paid']);
                $lockedOrder->events()->create([
                    'status' => 'cancelled',
                    'message' => "{$label} payment was received after the order was cancelled. Please contact the customer about a refund.",
                    'occurred_at' => $now,
                ]);

                return $lockedOrder->load(['items', 'events']);
            }

            if ($lockedOrder->payment_status === 'paid' && $lockedOrder->status !== 'cancelled') {
                return $lockedOrder->load(['items', 'events']);
            }

            $lockedOrder->update([
                'status' => 'confirmed',
                'payment_status' => 'paid',
            ]);
            $lockedOrder->events()->create([
                'status' => 'confirmed',
                'message' => "{$label} payment confirmed. Order confirmed.",
                'occurred_at' => $now,
            ]);

            return $lockedOrder->load(['items', 'events']);
        });

        return $this->result('success', $gatewayName, $order, null);
    }

    /**
     * @param  array<string, mixed>  $raw
     * @return array{status: string, gateway: string, order: ?Order, message: ?string}
     */
    private function failTransaction(
        PaymentTransaction $transaction,
        string $transactionStatus,
        string $resultStatus,
        ?string $providerReference,
        array $raw,
        string $message,
        string $gatewayName,
    ): array {
        $outcome = DB::transaction(function () use (
            $transaction,
            $transactionStatus,
            $resultStatus,
            $providerReference,
            $raw,
            $message,
        ): array {
            $lockedTransaction = PaymentTransaction::query()->whereKey($transaction->id)->lockForUpdate()->firstOrFail();
            $lockedOrder = Order::query()->whereKey($lockedTransaction->order_id)->lockForUpdate()->firstOrFail();
            $now = CarbonImmutable::now('UTC');

            if ($lockedTransaction->status === PaymentTransaction::STATUS_SUCCESS) {
                return [
                    'status' => 'success',
                    'order' => $lockedOrder->load(['items', 'events']),
                    'message' => null,
                ];
            }

            if (in_array($lockedTransaction->status, [
                PaymentTransaction::STATUS_FAILED,
                PaymentTransaction::STATUS_CANCELLED,
                PaymentTransaction::STATUS_EXPIRED,
            ], true)) {
                return [
                    'status' => $lockedTransaction->status === PaymentTransaction::STATUS_CANCELLED ? 'cancelled' : 'failed',
                    'order' => $lockedOrder->load(['items', 'events']),
                    'message' => $message,
                ];
            }

            $lockedTransaction->update([
                'status' => $transactionStatus,
                'provider_reference' => $providerReference ?: $lockedTransaction->provider_reference,
                'response_payload' => $raw,
                'verified_at' => $now,
            ]);

            $order = $this->orders->cancelPendingOrderLocked(
                $lockedOrder,
                $transactionStatus === PaymentTransaction::STATUS_CANCELLED ? 'cancelled' : 'failed',
                $message,
            );

            return ['status' => $resultStatus, 'order' => $order, 'message' => $message];
        });

        return $this->result($outcome['status'], $gatewayName, $outcome['order'], $outcome['message']);
    }

    private function newReference(Order $order): string
    {
        return $order->order_number.'-'.bin2hex(random_bytes(4));
    }

    private function isSuccessful(PaymentTransaction $transaction): bool
    {
        return $transaction->status === PaymentTransaction::STATUS_SUCCESS;
    }

    /**
     * @return array<string, mixed>|null
     */
    private function decodeEsewaPayload(string $encodedData): ?array
    {
        $decoded = base64_decode($encodedData, true);
        if ($decoded === false) {
            return null;
        }

        $data = json_decode($decoded, true);

        return is_array($data) ? $data : null;
    }

    /**
     * @return array{status: string, gateway: string, order: ?Order, message: ?string}
     */
    private function result(string $status, string $gatewayName, ?Order $order, ?string $message): array
    {
        return [
            'status' => $status,
            'gateway' => $gatewayName,
            'order' => $order,
            'message' => $message,
        ];
    }
}
