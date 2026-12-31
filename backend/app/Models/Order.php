<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    protected $fillable = [
        'order_number',
        'status',
        'payment_method',
        'payment_status',
        'payment_is_demo',
        'subtotal',
        'delivery_fee',
        'total',
        'currency',
        'customer_full_name',
        'customer_phone',
        'customer_email',
        'province',
        'district',
        'city',
        'area',
        'landmark',
        'delivery_zone',
        'tracking_token_hash',
        'tracking_token_expires_at',
    ];

    protected $hidden = [
        'tracking_token_hash',
        'tracking_token_expires_at',
    ];

    protected function casts(): array
    {
        return [
            'payment_is_demo' => 'boolean',
            'subtotal' => 'integer',
            'delivery_fee' => 'integer',
            'total' => 'integer',
            'tracking_token_expires_at' => 'datetime',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class)->orderBy('id');
    }

    public function events(): HasMany
    {
        return $this->hasMany(OrderEvent::class)->orderBy('occurred_at')->orderBy('id');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(PaymentTransaction::class)->orderBy('id');
    }
}
