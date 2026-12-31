<?php

namespace App\Console\Commands;

use App\Services\Payments\PaymentService;
use Illuminate\Console\Command;

class ExpirePendingPayments extends Command
{
    protected $signature = 'payments:expire';

    protected $description = 'Cancel unpaid online orders past the payment window and restore their stock';

    public function handle(PaymentService $payments): int
    {
        $expired = $payments->expirePendingOrders();
        $this->info("Expired {$expired} pending payment order(s).");

        return self::SUCCESS;
    }
}
