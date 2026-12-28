<?php

namespace App\Exceptions;

use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * A deliberate API failure rendered in the frontend's error envelope:
 * { "error": { "code": "...", "message": "...", "details": ... } }
 */
class ApiException extends Exception
{
    public function __construct(
        public readonly int $status,
        public readonly string $errorCode,
        string $message,
        public readonly mixed $details = null,
    ) {
        parent::__construct($message);
    }

    public static function badRequest(string $message = 'The request body must be a valid JSON object.'): self
    {
        return new self(400, 'bad_request', $message);
    }

    public static function notFound(string $message = 'We could not find what you were looking for.'): self
    {
        return new self(404, 'not_found', $message);
    }

    public function render(Request $request): JsonResponse
    {
        $error = [
            'code' => $this->errorCode,
            'message' => $this->getMessage(),
        ];

        if ($this->details !== null) {
            $error['details'] = $this->details;
        }

        return response()->json(['error' => $error], $this->status);
    }
}
