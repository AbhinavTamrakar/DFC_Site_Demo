<?php

namespace App\Services;

use App\Exceptions\ApiException;
use App\Models\Product;
use Illuminate\Support\Collection;

/**
 * Prices a bag from database products only. The request never supplies prices,
 * totals or delivery fees. Shared by POST /cart/quote and POST /orders.
 */
class CartQuoteService
{
    /**
     * @return array<string, mixed>
     */
    public function quote(mixed $items, mixed $deliveryZone = null, bool $lockProducts = false): array
    {
        $zone = $this->normalizeDeliveryZone($deliveryZone, required: false);
        $rawItems = $this->normalizeItems($items);
        $maxLines = (int) config('commerce.max_order_lines', 30);
        $maxQuantity = (int) config('commerce.max_line_quantity', 10);

        if (count($rawItems) > $maxLines) {
            throw new ApiException(
                422,
                'too_many_items',
                "Your bag can contain at most {$maxLines} items.",
            );
        }

        /** @var Collection<string, Product> $products */
        $products = $lockProducts
            ? Product::query()->orderBy('id')->lockForUpdate()->get()->keyBy('id')
            : Product::query()->get()->keyBy('id');

        $lines = [];
        $issues = [];
        $demand = [];

        foreach ($rawItems as $rawItem) {
            $item = is_array($rawItem) ? $rawItem : [];
            $productId = is_string($item['productId'] ?? null) ? $item['productId'] : '';
            $size = is_string($item['size'] ?? null) ? $item['size'] : '';
            $quantityInput = $item['quantity'] ?? null;
            $safeQuantity = $this->safeQuantity($quantityInput);
            $quantityValid = $this->isValidQuantity($quantityInput, $maxQuantity);
            $product = $products->get($productId);

            if (! $product instanceof Product) {
                $issues[] = [
                    'productId' => $productId,
                    'code' => 'unavailable',
                    'message' => 'One item in your bag is no longer available and was removed from the total.',
                ];

                $lines[] = [
                    'productId' => $productId,
                    'slug' => '',
                    'name' => 'Unavailable item',
                    'imageUrl' => '',
                    'size' => $size,
                    'quantity' => $safeQuantity,
                    'unitPrice' => 0,
                    'lineTotal' => 0,
                    'availableStock' => 0,
                    'inStock' => false,
                ];

                continue;
            }

            $issue = null;

            if (! $quantityValid) {
                $amount = $this->integerAmount($quantityInput);
                $message = $amount !== null && $amount > $maxQuantity
                    ? "You can order up to {$maxQuantity} units of {$product->name} per line."
                    : "Choose a quantity of at least 1 for {$product->name}.";

                $issue = ['productId' => $product->id, 'code' => 'invalid_quantity', 'message' => $message];
            } elseif (! in_array($size, $product->sizes ?? [], true)) {
                $issue = [
                    'productId' => $product->id,
                    'code' => 'unavailable',
                    'message' => "The selected size for {$product->name} is not available.",
                ];
            } elseif ($product->stock <= 0) {
                $issue = [
                    'productId' => $product->id,
                    'code' => 'out_of_stock',
                    'message' => "{$product->name} is out of stock.",
                ];
            } else {
                $demand[$product->id] = ($demand[$product->id] ?? 0) + $safeQuantity;
            }

            if ($issue !== null) {
                $issues[] = $issue;
            }

            $lines[] = [
                'productId' => $product->id,
                'slug' => $product->slug,
                'name' => $product->name,
                'imageUrl' => $product->image_url,
                'size' => $size,
                'quantity' => $safeQuantity,
                'unitPrice' => (int) $product->price,
                'lineTotal' => (int) $product->price * $safeQuantity,
                'availableStock' => (int) $product->stock,
                'inStock' => $issue === null,
                // Internal marker used below; removed before the response is returned.
                '_product_id' => $product->id,
            ];
        }

        // Duplicate lines for the same product share the same stock. Check the
        // combined demand so two lines cannot together exceed what is available.
        $shortagesReported = [];

        foreach ($lines as $index => $line) {
            $productId = $line['_product_id'] ?? null;

            if ($line['inStock'] && $productId !== null) {
                $product = $products->get($productId);
                $totalDemand = $demand[$productId] ?? 0;

                if ($product instanceof Product && $totalDemand > $product->stock) {
                    $lines[$index]['inStock'] = false;

                    if (! isset($shortagesReported[$productId])) {
                        $shortagesReported[$productId] = true;
                        $issues[] = [
                            'productId' => $product->id,
                            'code' => 'insufficient_stock',
                            'message' => "Only {$product->stock} of {$product->name} left in stock.",
                        ];
                    }
                }
            }

            unset($lines[$index]['_product_id']);
        }

        $itemCount = array_sum(array_column($lines, 'quantity'));
        $subtotal = array_sum(array_column($lines, 'lineTotal'));

        $deliveryFee = null;
        $total = null;
        $deliveryNote = (string) config('commerce.delivery_note_unknown_zone');

        if ($zone !== null) {
            $zoneConfig = config("commerce.delivery_zones.{$zone}");
            $deliveryFee = (int) $zoneConfig['fee'];
            $total = $subtotal + $deliveryFee;
            $deliveryNote = (string) $zoneConfig['note'];
        }

        return [
            'currency' => (string) config('commerce.currency', 'NPR'),
            'lines' => array_values($lines),
            'itemCount' => (int) $itemCount,
            'subtotal' => (int) $subtotal,
            'deliveryZone' => $zone,
            'deliveryFee' => $deliveryFee,
            'total' => $total,
            'issues' => array_values($issues),
            'deliveryNote' => $deliveryNote,
        ];
    }

    /**
     * @return array<int, mixed>
     */
    private function normalizeItems(mixed $items): array
    {
        if ($items === null) {
            return [];
        }

        if (is_array($items) && array_is_list($items)) {
            return $items;
        }

        throw new ApiException(422, 'invalid_items', 'Send the bag items as a list.');
    }

    public function normalizeDeliveryZone(mixed $zone, bool $required): ?string
    {
        if ($zone === null || $zone === '') {
            if ($required) {
                throw new ApiException(422, 'invalid_delivery_zone', 'Choose a valid delivery zone.');
            }

            return null;
        }

        if (! is_string($zone) || ! array_key_exists($zone, (array) config('commerce.delivery_zones', []))) {
            throw new ApiException(422, 'invalid_delivery_zone', 'Choose a valid delivery zone.');
        }

        return $zone;
    }

    private function isValidQuantity(mixed $value, int $max): bool
    {
        $amount = $this->integerAmount($value);

        return $amount !== null && $amount >= 1 && $amount <= $max;
    }

    private function integerAmount(mixed $value): ?int
    {
        if (is_int($value)) {
            return $value;
        }

        if (is_float($value) && is_finite($value) && floor($value) === $value) {
            return (int) $value;
        }

        if (is_string($value) && preg_match('/^\d+$/', trim($value)) === 1) {
            return (int) trim($value);
        }

        return null;
    }

    /**
     * Mirrors the storefront's safe quantity display for invalid quantities.
     */
    private function safeQuantity(mixed $value): int
    {
        $amount = $this->integerAmount($value);

        if ($amount === null) {
            $numeric = is_numeric($value) ? (float) $value : null;

            if ($numeric === null || ! is_finite($numeric)) {
                return 0;
            }

            $amount = (int) floor($numeric);
        }

        return max($amount, 0);
    }
}
