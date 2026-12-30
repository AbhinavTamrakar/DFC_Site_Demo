<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AnalyticsEvent;
use App\Models\ContactMessage;
use App\Models\FootballMatch;
use App\Models\NewsArticle;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Player;
use App\Models\Product;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    private const PAGE_VIEW = 'page_view';

    private const TRAFFIC_DAYS = 14;

    private const LOW_STOCK_THRESHOLD = 5;

    public function index(): JsonResponse
    {
        return response()->json([
            'data' => [
                'counts' => [
                    'orders' => Order::count(),
                    'pending_orders' => Order::whereIn('status', ['pending', 'processing'])->count(),
                    'products' => Product::count(),
                    'low_stock_products' => Product::where('stock', '<=', self::LOW_STOCK_THRESHOLD)->count(),
                    'news' => NewsArticle::count(),
                    'players' => Player::count(),
                    'matches' => FootballMatch::count(),
                    'messages' => ContactMessage::count(),
                ],
                'analytics' => [
                    'total_views' => 0,
                    'unique_visitors' => 0,
                    'today_views' => 0,
                    'shop_views' => 0,
                ],
                'recent_orders' => Order::orderByDesc('created_at')
                    ->limit(5)
                    ->get(['id', 'order_number', 'customer_full_name as customer_name', 'customer_email', 'total as total_npr', 'status', 'created_at']),
                'analytics' => $this->analytics(),
                'shop' => $this->shop(),
            ],
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function analytics(): array
    {
        $timezone = (string) config('commerce.timezone', 'Asia/Kathmandu');
        $now = CarbonImmutable::now($timezone);
        $todayStart = $now->startOfDay()->utc();
        $trafficStart = $now->subDays(self::TRAFFIC_DAYS - 1)->startOfDay()->utc();

        $dates = [];
        for ($i = self::TRAFFIC_DAYS - 1; $i >= 0; $i--) {
            $date = $now->subDays($i)->toDateString();
            $dates[$date] = ['date' => $date, 'views' => 0];
        }

        $dailyVisitors = [];
        $events = AnalyticsEvent::query()
            ->where('event_type', self::PAGE_VIEW)
            ->where('created_at', '>=', $trafficStart)
            ->get(['visitor_id', 'path', 'created_at']);

        foreach ($events as $event) {
            $date = $event->created_at->copy()->timezone($timezone)->toDateString();

            if (! isset($dates[$date])) {
                continue;
            }

            $dates[$date]['views']++;
            $dailyVisitors[$date][$event->visitor_id] = true;
        }

        $daily = [];
        foreach ($dates as $date => $row) {
            $daily[] = [
                'date' => $date,
                'views' => $row['views'],
                'visitors' => count($dailyVisitors[$date] ?? []),
            ];
        }

        $pageViews = AnalyticsEvent::query()->where('event_type', self::PAGE_VIEW);

        return [
            'total_views' => (clone $pageViews)->count(),
            'unique_visitors' => (clone $pageViews)->distinct()->count('visitor_id'),
            'today_views' => (clone $pageViews)->where('created_at', '>=', $todayStart)->count(),
            'shop_views' => (clone $pageViews)->where('path', 'like', '/shop%')->count(),
            'daily' => $daily,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function shop(): array
    {
        $timezone = (string) config('commerce.timezone', 'Asia/Kathmandu');
        $now = CarbonImmutable::now($timezone);
        $todayStart = $now->startOfDay()->utc();
        $weekStart = $now->subDays(6)->startOfDay()->utc();

        $activeOrderIds = static fn () => Order::query()
            ->where('status', '!=', 'cancelled')
            ->select('id');

        $revenue = (int) Order::query()->where('status', '!=', 'cancelled')->sum('total');
        $itemsBought = (int) OrderItem::query()
            ->whereIn('order_id', $activeOrderIds())
            ->sum('quantity');

        $unitsByProduct = OrderItem::query()
            ->whereIn('order_id', $activeOrderIds())
            ->selectRaw('product_id, SUM(quantity) as units_bought')
            ->groupBy('product_id')
            ->pluck('units_bought', 'product_id');

        $products = Product::query()
            ->orderBy('stock')
            ->orderBy('name')
            ->get();

        $lowStockProducts = 0;
        $outOfStockProducts = 0;

        $items = $products->map(function (Product $product) use ($unitsByProduct, &$lowStockProducts, &$outOfStockProducts): array {
            $stock = (int) $product->stock;

            if ($stock <= 0) {
                $status = 'out_of_stock';
                $outOfStockProducts++;
            } elseif ($stock <= self::LOW_STOCK_THRESHOLD) {
                $status = 'low_stock';
                $lowStockProducts++;
            } else {
                $status = 'in_stock';
            }

            return [
                'id' => $product->id,
                'name' => $product->name,
                'slug' => $product->slug,
                'category' => $product->category,
                'price' => (int) $product->price,
                'currency' => $product->currency,
                'stock' => $stock,
                'units_bought' => (int) ($unitsByProduct[$product->id] ?? 0),
                'status' => $status,
            ];
        })->values()->all();

        return [
            'total_orders' => Order::query()->count(),
            'orders_today' => Order::query()->where('created_at', '>=', $todayStart)->count(),
            'orders_last_7_days' => Order::query()->where('created_at', '>=', $weekStart)->count(),
            'pending_orders' => Order::query()->whereIn('status', ['pending', 'processing'])->count(),
            'cancelled_orders' => Order::query()->where('status', 'cancelled')->count(),
            'items_bought' => $itemsBought,
            'revenue' => $revenue,
            'total_products' => $products->count(),
            'total_stock_units' => (int) $products->sum('stock'),
            'low_stock_products' => $lowStockProducts,
            'out_of_stock_products' => $outOfStockProducts,
            'items' => $items,
        ];
    }
}
