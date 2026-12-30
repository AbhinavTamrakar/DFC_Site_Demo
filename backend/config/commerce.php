<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Store currency
    |--------------------------------------------------------------------------
    |
    | All prices are whole rupees. The backend is the source of truth for
    | product prices, delivery fees and order totals.
    |
    */

    'currency' => 'NPR',

    /*
    |--------------------------------------------------------------------------
    | Cart limits
    |--------------------------------------------------------------------------
    |
    | These mirror the limits enforced by the storefront UI. Direct API callers
    | are held to the same limits.
    |
    */

    'max_order_lines' => 30,
    'max_line_quantity' => 10,

    /*
    |--------------------------------------------------------------------------
    | Demo delivery fees
    |--------------------------------------------------------------------------
    */

    'delivery_zones' => [
        'inside_valley' => [
            'fee' => 0,
            'note' => 'Free delivery inside Kathmandu Valley.',
        ],
        'outside_valley' => [
            'fee' => 200,
            'note' => 'Delivery outside Kathmandu Valley: Rs 200.',
        ],
    ],

    'delivery_note_unknown_zone' => 'Free inside Kathmandu Valley; Rs 200 for the rest of Nepal. Confirmed at checkout.',

    /*
    |--------------------------------------------------------------------------
    | Guest order tracking
    |--------------------------------------------------------------------------
    |
    | The plain tracking token is shown once when an order is placed. Only its
    | SHA-256 hash is stored. A customer can still track with order number and
    | phone after the token expires.
    |
    */

    'tracking_token_ttl_days' => (int) env('ORDER_TRACKING_TOKEN_TTL_DAYS', 30),

    /*
    |--------------------------------------------------------------------------
    | Write endpoint rate limits (requests per minute per IP)
    |--------------------------------------------------------------------------
    */

    'rate_limits' => [
        'orders' => max(1, (int) env('RATE_LIMIT_ORDERS_PER_MINUTE', 20)),
        'order_tracking' => max(1, (int) env('RATE_LIMIT_TRACKING_PER_MINUTE', 30)),
        'contact' => max(1, (int) env('RATE_LIMIT_CONTACT_PER_MINUTE', 10)),
        'analytics' => max(1, (int) env('RATE_LIMIT_ANALYTICS_PER_MINUTE', 120)),
    ],

    /*
    |--------------------------------------------------------------------------
    | Display timezone
    |--------------------------------------------------------------------------
    |
    | timestamps are stored in UTC. Match kickoff times are serialised in Nepal
    | time with an explicit +05:45 offset for the matchday popup.
    |
    */

    'timezone' => 'Asia/Kathmandu',

];
