<?php

use App\Http\Controllers\CartController;
use App\Http\Controllers\ClubController;
use App\Http\Controllers\ContactController;
use App\Http\Controllers\MatchController;
use App\Http\Controllers\NewsController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\SquadController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API routes (prefixed with /api/v1)
|--------------------------------------------------------------------------
| Contract: frontend/API_CONTRACT.md
*/

Route::get('/club', [ClubController::class, 'show']);
Route::get('/squad', [SquadController::class, 'index']);
Route::get('/matches/results', [MatchController::class, 'results']);
Route::get('/matches/upcoming', [MatchController::class, 'upcoming']);
Route::get('/matches', [MatchController::class, 'index']);
Route::get('/news', [NewsController::class, 'index']);
Route::get('/news/{slug}', [NewsController::class, 'show']);
Route::get('/products', [ProductController::class, 'index']);
Route::get('/products/{slug}', [ProductController::class, 'show']);

Route::post('/cart/quote', [CartController::class, 'quote']);

Route::post('/orders/track', [OrderController::class, 'track'])->middleware('throttle:order-tracking');
Route::post('/orders', [OrderController::class, 'store'])->middleware('throttle:orders');

Route::post('/contact', [ContactController::class, 'store'])->middleware('throttle:contact');
