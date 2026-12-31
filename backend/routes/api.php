<?php

use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\ClubAdminController;
use App\Http\Controllers\Admin\ContactAdminController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\MatchAdminController;
use App\Http\Controllers\Admin\NewsAdminController;
use App\Http\Controllers\Admin\OrderAdminController;
use App\Http\Controllers\Admin\PaymentGatewayController;
use App\Http\Controllers\Admin\ProductAdminController;
use App\Http\Controllers\Admin\SettingAdminController;
use App\Http\Controllers\Admin\SquadAdminController;
use App\Http\Controllers\Admin\UploadAdminController;
use App\Http\Controllers\AnalyticsController;
use App\Http\Controllers\CartController;
use App\Http\Controllers\ClubController;
use App\Http\Controllers\ContactController;
use App\Http\Controllers\MatchController;
use App\Http\Controllers\NewsController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\SettingController;
use App\Http\Controllers\SquadController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API routes (prefixed with /api/v1)
|--------------------------------------------------------------------------
| Contract: frontend/API_CONTRACT.md
*/

Route::get('/club', [ClubController::class, 'show']);
Route::get('/settings', [SettingController::class, 'show']);
Route::get('/squad', [SquadController::class, 'index']);
Route::get('/matches/results', [MatchController::class, 'results']);
Route::get('/matches/upcoming', [MatchController::class, 'upcoming']);
Route::get('/matches', [MatchController::class, 'index']);
Route::get('/news', [NewsController::class, 'index']);
Route::get('/news/{slug}', [NewsController::class, 'show']);
Route::get('/products', [ProductController::class, 'index']);
Route::get('/products/{slug}', [ProductController::class, 'show']);

Route::post('/cart/quote', [CartController::class, 'quote']);

Route::get('/payments/methods', [PaymentController::class, 'methods']);
Route::get('/payments/esewa/success', [PaymentController::class, 'esewaSuccess'])->middleware('throttle:payment-callbacks');
Route::get('/payments/esewa/failure', [PaymentController::class, 'esewaFailure'])->middleware('throttle:payment-callbacks');
Route::get('/payments/khalti/return', [PaymentController::class, 'khaltiReturn'])->middleware('throttle:payment-callbacks');

Route::post('/orders/track', [OrderController::class, 'track'])->middleware('throttle:order-tracking');
Route::post('/orders', [OrderController::class, 'store'])->middleware('throttle:orders');

Route::post('/contact', [ContactController::class, 'store'])->middleware('throttle:contact');

Route::post('/analytics/events', [AnalyticsController::class, 'store'])->middleware('throttle:analytics');

/*
|--------------------------------------------------------------------------
| Admin authentication & management routes (/api/v1/admin/...)
|--------------------------------------------------------------------------
*/
Route::prefix('admin')->group(function () {
    Route::post('/auth/login', [AuthController::class, 'login']);

    Route::middleware(['auth:sanctum', 'admin'])->group(function () {
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/auth/me', [AuthController::class, 'me']);

        Route::get('/dashboard', [DashboardController::class, 'index']);

        // Club profile & sub-entities
        Route::get('/club', [ClubAdminController::class, 'show']);
        Route::put('/club', [ClubAdminController::class, 'updateProfile']);
        Route::post('/club/honours', [ClubAdminController::class, 'storeHonour']);
        Route::put('/club/honours/{honour}', [ClubAdminController::class, 'updateHonour']);
        Route::delete('/club/honours/{honour}', [ClubAdminController::class, 'destroyHonour']);
        Route::post('/club/milestones', [ClubAdminController::class, 'storeMilestone']);
        Route::put('/club/milestones/{milestone}', [ClubAdminController::class, 'updateMilestone']);
        Route::delete('/club/milestones/{milestone}', [ClubAdminController::class, 'destroyMilestone']);
        Route::post('/club/backers', [ClubAdminController::class, 'storeBacker']);
        Route::put('/club/backers/{backer}', [ClubAdminController::class, 'updateBacker']);
        Route::delete('/club/backers/{backer}', [ClubAdminController::class, 'destroyBacker']);
        Route::post('/club/sponsors', [ClubAdminController::class, 'storeSponsor']);
        Route::put('/club/sponsors/{sponsor}', [ClubAdminController::class, 'updateSponsor']);
        Route::delete('/club/sponsors/{sponsor}', [ClubAdminController::class, 'destroySponsor']);

        // Squad
        Route::get('/players', [SquadAdminController::class, 'index']);
        Route::post('/players', [SquadAdminController::class, 'store']);
        Route::put('/players/{player}', [SquadAdminController::class, 'update']);
        Route::delete('/players/{player}', [SquadAdminController::class, 'destroy']);

        // Matches, Upcoming Schedules, League Results
        Route::get('/matches', [MatchAdminController::class, 'index']);
        Route::post('/matches', [MatchAdminController::class, 'store']);
        Route::put('/matches/{footballMatch}', [MatchAdminController::class, 'update']);
        Route::delete('/matches/{footballMatch}', [MatchAdminController::class, 'destroy']);

        Route::get('/upcoming-schedules', [MatchAdminController::class, 'indexSchedules']);
        Route::post('/upcoming-schedules', [MatchAdminController::class, 'storeSchedule']);
        Route::put('/upcoming-schedules/{upcomingSchedule}', [MatchAdminController::class, 'updateSchedule']);
        Route::delete('/upcoming-schedules/{upcomingSchedule}', [MatchAdminController::class, 'destroySchedule']);

        Route::get('/league-results', [MatchAdminController::class, 'indexResults']);
        Route::post('/league-results', [MatchAdminController::class, 'storeResult']);
        Route::put('/league-results/{leagueResult}', [MatchAdminController::class, 'updateResult']);
        Route::delete('/league-results/{leagueResult}', [MatchAdminController::class, 'destroyResult']);

        // News
        Route::get('/news', [NewsAdminController::class, 'index']);
        Route::post('/news', [NewsAdminController::class, 'store']);
        Route::put('/news/{newsArticle}', [NewsAdminController::class, 'update']);
        Route::delete('/news/{newsArticle}', [NewsAdminController::class, 'destroy']);

        // Products
        Route::get('/products', [ProductAdminController::class, 'index']);
        Route::post('/products', [ProductAdminController::class, 'store']);
        Route::post('/products/import', [ProductAdminController::class, 'import']);
        Route::put('/products/reorder', [ProductAdminController::class, 'reorder']);
        Route::put('/products/{product}', [ProductAdminController::class, 'update']);
        Route::delete('/products/{product}', [ProductAdminController::class, 'destroy']);

        // Orders
        Route::get('/orders', [OrderAdminController::class, 'index']);
        Route::get('/orders/{order}', [OrderAdminController::class, 'show']);
        Route::patch('/orders/{order}/status', [OrderAdminController::class, 'updateStatus']);

        // Contact Messages
        Route::get('/contact-messages', [ContactAdminController::class, 'index']);
        Route::delete('/contact-messages/{contactMessage}', [ContactAdminController::class, 'destroy']);

        // Site Settings
        Route::get('/settings', [SettingAdminController::class, 'show']);
        Route::put('/settings', [SettingAdminController::class, 'update']);
        Route::post('/settings/upload', [SettingAdminController::class, 'upload']);

        // Payment gateways (eSewa / Khalti)
        Route::get('/payment-gateways', [PaymentGatewayController::class, 'index']);
        Route::put('/payment-gateways/{gateway}', [PaymentGatewayController::class, 'update']);

        // Shared Image Upload
        Route::post('/upload', [UploadAdminController::class, 'store']);
    });
});
