<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        RateLimiter::for('orders', function (Request $request): Limit {
            return Limit::perMinute((int) config('commerce.rate_limits.orders', 20))
                ->by((string) ($request->ip() ?? 'unknown'));
        });

        RateLimiter::for('order-tracking', function (Request $request): Limit {
            return Limit::perMinute((int) config('commerce.rate_limits.order_tracking', 30))
                ->by((string) ($request->ip() ?? 'unknown'));
        });

        RateLimiter::for('contact', function (Request $request): Limit {
            return Limit::perMinute((int) config('commerce.rate_limits.contact', 10))
                ->by((string) ($request->ip() ?? 'unknown'));
        });

        RateLimiter::for('analytics', function (Request $request): Limit {
            return Limit::perMinute((int) config('commerce.rate_limits.analytics', 120))
                ->by((string) ($request->ip() ?? 'unknown'));
        });

        RateLimiter::for('payment-callbacks', function (Request $request): Limit {
            return Limit::perMinute((int) config('payments.callback_rate_limit_per_minute', 120))
                ->by((string) ($request->ip() ?? 'unknown'));
        });
    }
}
