<?php

$frontendOrigins = array_values(array_filter(array_map(
    'trim',
    explode(',', (string) env('FRONTEND_URLS', 'http://localhost:3000,http://127.0.0.1:3000')),
)));

return [

    /*
    |--------------------------------------------------------------------------
    | Browser URLs
    |--------------------------------------------------------------------------
    |
    | Payment providers redirect the customer's browser back to the API
    | callback routes, which then redirect to the storefront.
    |
    */

    'frontend_url' => rtrim((string) env('FRONTEND_URL', $frontendOrigins[0] ?? 'http://localhost:3000'), '/'),

    'callback_base_url' => rtrim((string) env('PAYMENT_CALLBACK_BASE_URL', env('APP_URL', 'http://localhost:8000')), '/'),

    /*
    |--------------------------------------------------------------------------
    | Pending payment lifetime
    |--------------------------------------------------------------------------
    |
    | Stock is reserved while an online payment is pending. Abandoned orders
    | are cancelled and their stock restored after this many minutes.
    |
    */

    'pending_ttl_minutes' => max(1, (int) env('PAYMENT_PENDING_TTL_MINUTES', 30)),

    'http_timeout_seconds' => max(1, (int) env('PAYMENT_HTTP_TIMEOUT_SECONDS', 15)),

    'callback_rate_limit_per_minute' => max(1, (int) env('PAYMENT_CALLBACK_RATE_LIMIT_PER_MINUTE', 120)),

    /*
    |--------------------------------------------------------------------------
    | Provider endpoints
    |--------------------------------------------------------------------------
    */

    'gateways' => [
        'esewa' => [
            'label' => 'eSewa',
            'sandbox' => [
                'form_url' => env('ESEWA_SANDBOX_FORM_URL', 'https://rc-epay.esewa.com.np/api/epay/main/v2/form'),
                'status_url' => env('ESEWA_SANDBOX_STATUS_URL', 'https://rc.esewa.com.np/api/epay/transaction/status/'),
            ],
            'live' => [
                'form_url' => env('ESEWA_LIVE_FORM_URL', 'https://epay.esewa.com.np/api/epay/main/v2/form'),
                'status_url' => env('ESEWA_LIVE_STATUS_URL', 'https://epay.esewa.com.np/api/epay/transaction/status/'),
            ],
        ],
        'khalti' => [
            'label' => 'Khalti',
            'sandbox' => [
                'base_url' => env('KHALTI_SANDBOX_BASE_URL', 'https://dev.khalti.com/api/v2'),
            ],
            'live' => [
                'base_url' => env('KHALTI_LIVE_BASE_URL', 'https://khalti.com/api/v2'),
            ],
        ],
    ],

];
