<?php

namespace App\Services\Payments;

use App\Models\PaymentGateway;
use RuntimeException;

/**
 * Reads admin-managed provider settings and builds the matching gateway client.
 * Secrets never leave the server.
 */
class PaymentGatewayManager
{
    public const ESEWA = 'esewa';

    public const KHALTI = 'khalti';

    public const COD = 'cod';

    public function isAvailable(string $gateway): bool
    {
        return $this->configuration($gateway) !== null;
    }

    /**
     * @return array{esewa: array{enabled: bool, mode: ?string}, khalti: array{enabled: bool, mode: ?string}, cod: array{enabled: bool, mode: null}}
     */
    public function publicMethods(): array
    {
        $methods = [
            self::COD => ['enabled' => true, 'mode' => null],
        ];

        foreach ([self::ESEWA, self::KHALTI] as $gateway) {
            $config = $this->configuration($gateway);
            $methods[$gateway] = [
                'enabled' => $config !== null,
                'mode' => $config['mode'] ?? null,
            ];
        }

        // Keep a stable key order in the API payload.
        return [
            self::ESEWA => $methods[self::ESEWA],
            self::KHALTI => $methods[self::KHALTI],
            self::COD => $methods[self::COD],
        ];
    }

    public function gateway(string $name): EsewaGateway|KhaltiGateway
    {
        $config = $this->configuration($name);
        if ($config === null) {
            throw new RuntimeException("Payment gateway [{$name}] is not configured.");
        }

        return match ($name) {
            self::ESEWA => new EsewaGateway($config),
            self::KHALTI => new KhaltiGateway($config),
        };
    }

    /**
     * @return array{gateway: string, mode: string, merchant_code: ?string, secret_key: string}|null
     */
    public function configuration(string $gateway): ?array
    {
        if (! in_array($gateway, PaymentGateway::GATEWAYS, true)) {
            return null;
        }

        $record = PaymentGateway::query()->where('gateway', $gateway)->first();
        if (! $record instanceof PaymentGateway || ! $record->enabled) {
            return null;
        }

        $secret = is_string($record->secret_key) ? trim($record->secret_key) : '';
        $merchantCode = is_string($record->merchant_code) ? trim($record->merchant_code) : '';
        $mode = in_array($record->mode, ['sandbox', 'live'], true) ? $record->mode : 'sandbox';

        if ($secret === '' || ($gateway === self::ESEWA && $merchantCode === '')) {
            return null;
        }

        return [
            'gateway' => $gateway,
            'mode' => $mode,
            'merchant_code' => $merchantCode === '' ? null : $merchantCode,
            'secret_key' => $secret,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function providerConfig(string $gateway, string $mode): array
    {
        $config = config("payments.gateways.{$gateway}.{$mode}");
        if (! is_array($config)) {
            throw new RuntimeException("Payment endpoint configuration missing for [{$gateway}/{$mode}].");
        }

        return $config;
    }

    public function frontendUrl(): string
    {
        return rtrim((string) config('payments.frontend_url', 'http://localhost:3000'), '/');
    }

    public function callbackBaseUrl(): string
    {
        return rtrim((string) config('payments.callback_base_url', config('app.url', 'http://localhost:8000')), '/');
    }

    public function timeout(): int
    {
        return (int) config('payments.http_timeout_seconds', 15);
    }

    public function label(string $gateway): string
    {
        return match ($gateway) {
            self::ESEWA => 'eSewa',
            self::KHALTI => 'Khalti',
            default => 'Cash on Delivery',
        };
    }
}
