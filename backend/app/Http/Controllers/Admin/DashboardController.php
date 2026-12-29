<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ContactMessage;
use App\Models\FootballMatch;
use App\Models\NewsArticle;
use App\Models\Order;
use App\Models\Player;
use App\Models\Product;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'data' => [
                'counts' => [
                    'orders' => Order::count(),
                    'pending_orders' => Order::whereIn('status', ['pending', 'processing'])->count(),
                    'products' => Product::count(),
                    'low_stock_products' => Product::where('stock', '<=', 5)->count(),
                    'news' => NewsArticle::count(),
                    'players' => Player::count(),
                    'matches' => FootballMatch::count(),
                    'messages' => ContactMessage::count(),
                ],
                'recent_orders' => Order::orderByDesc('created_at')
                    ->limit(5)
                    ->get(['id', 'order_number', 'customer_name', 'customer_email', 'total_npr', 'status', 'created_at']),
            ],
        ]);
    }
}
