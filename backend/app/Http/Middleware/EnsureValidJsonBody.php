<?php

namespace App\Http\Middleware;

use App\Exceptions\ApiException;
use Closure;
use Illuminate\Http\Request;
use JsonException;
use Symfony\Component\HttpFoundation\Response;

/**
 * Rejects malformed JSON (or non-object JSON) on write requests with the
 * contract's 400 bad_request envelope before a controller tries to read it.
 */
class EnsureValidJsonBody
{
    public function handle(Request $request, Closure $next): Response
    {
        if (in_array($request->method(), ['POST', 'PUT', 'PATCH'], true)) {
            $content = trim($request->getContent());

            if ($content !== '') {
                try {
                    $decoded = json_decode($content, false, 512, JSON_THROW_ON_ERROR);
                } catch (JsonException) {
                    throw ApiException::badRequest('The request body must be valid JSON.');
                }

                if (! is_object($decoded)) {
                    throw ApiException::badRequest('The request body must be a JSON object.');
                }
            }
        }

        return $next($request);
    }
}
