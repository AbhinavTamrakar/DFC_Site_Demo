<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Services\Payments\PaymentGatewayManager;
use App\Services\Payments\PaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    public function __construct(
        private readonly PaymentGatewayManager $gateways,
        private readonly PaymentService $payments,
    ) {}

    public function methods(): JsonResponse
    {
        return response()->json([
            'data' => $this->gateways->publicMethods(),
        ]);
    }

    public function esewaSuccess(Request $request): JsonResponse|RedirectResponse
    {
        $data = $request->query('data');
        $result = is_string($data) && $data !== ''
            ? $this->payments->handleEsewaSuccess($data)
            : [
                'status' => 'failed',
                'gateway' => 'esewa',
                'order' => null,
                'message' => 'The eSewa callback data is missing.',
            ];

        return $this->respond($request, $result);
    }

    public function esewaFailure(Request $request): JsonResponse|RedirectResponse
    {
        $reference = $request->query('reference');
        $result = $this->payments->handleEsewaFailure(is_string($reference) ? $reference : null);

        return $this->respond($request, $result);
    }

    public function khaltiReturn(Request $request): JsonResponse|RedirectResponse
    {
        $result = $this->payments->handleKhaltiReturn($request->query());

        return $this->respond($request, $result);
    }

    /**
     * @param  array{status: string, gateway: string, order: ?Order, message: ?string}  $result
     */
    private function respond(Request $request, array $result): JsonResponse|RedirectResponse
    {
        $order = $result['order'];

        if ($request->expectsJson()) {
            return response()->json([
                'data' => [
                    'status' => $result['status'],
                    'gateway' => $result['gateway'],
                    'orderNumber' => $order?->order_number,
                    'paymentStatus' => $order?->payment_status,
                    'orderStatus' => $order?->status,
                    'message' => $result['message'],
                ],
            ]);
        }

        $params = [
            'payment' => $result['status'],
            'gateway' => $result['gateway'],
        ];

        if ($order instanceof Order) {
            $params['order'] = $order->order_number;
        }

        return redirect()->away(
            $this->gateways->frontendUrl().'/shop?'.http_build_query($params),
        );
    }
}
