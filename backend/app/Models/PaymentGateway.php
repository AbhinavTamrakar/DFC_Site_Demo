<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PaymentGateway extends Model
{
    public const GATEWAYS = ['esewa', 'khalti'];

    protected $fillable = [
        'gateway',
        'enabled',
        'mode',
        'merchant_code',
        'secret_key',
    ];

    protected $hidden = [
        'secret_key',
    ];

    protected function casts(): array
    {
        return [
            'enabled' => 'boolean',
            'secret_key' => 'encrypted',
        ];
    }
}
