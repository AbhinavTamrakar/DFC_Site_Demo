<?php

namespace App\Http\Controllers;

use App\Exceptions\ApiException;
use App\Models\ContactMessage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use RuntimeException;

class ContactController extends Controller
{
    private const TOPICS = ['general', 'partnership', 'store'];

    public function store(Request $request): JsonResponse
    {
        $input = $request->json()->all();

        $name = is_string($input['name'] ?? null) ? trim($input['name']) : '';
        if (mb_strlen($name) < 2 || mb_strlen($name) > 120) {
            throw new ApiException(422, 'invalid_name', 'Please enter your name.');
        }

        $email = is_string($input['email'] ?? null) ? trim($input['email']) : '';
        if (mb_strlen($email) > 254 || preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]+$/u', $email) !== 1) {
            throw new ApiException(422, 'invalid_email', 'Please enter a valid email address.');
        }

        $rawPhone = $input['phone'] ?? null;
        $phone = null;
        if ($rawPhone !== null) {
            if (! is_string($rawPhone)) {
                throw new ApiException(422, 'invalid_phone', 'Enter a valid phone number, or leave this field blank.');
            }

            $digits = (string) preg_replace('/\D+/', '', $rawPhone);
            if ($digits !== '') {
                if (strlen($digits) < 7 || strlen($digits) > 15) {
                    throw new ApiException(422, 'invalid_phone', 'Enter a valid phone number, or leave this field blank.');
                }

                $phone = $digits;
            }
        }

        $topic = $input['topic'] ?? null;
        if (! is_string($topic) || ! in_array($topic, self::TOPICS, true)) {
            throw new ApiException(422, 'invalid_topic', 'Choose a valid topic.');
        }

        $message = is_string($input['message'] ?? null) ? trim($input['message']) : '';
        if (mb_strlen($message) < 10) {
            throw new ApiException(422, 'invalid_message', 'Please write a message of at least 10 characters.');
        }
        if (mb_strlen($message) > 1500) {
            throw new ApiException(422, 'invalid_message', 'Please keep your message under 1500 characters.');
        }

        $reference = $this->generateReference();

        ContactMessage::query()->create([
            'reference' => $reference,
            'name' => $name,
            'email' => $email,
            'phone' => $phone,
            'topic' => $topic,
            'message' => $message,
        ]);

        // No email is sent in this demo. Never ask for or store PINs, OTPs or
        // payment credentials through the contact form.
        return response()->json([
            'data' => [
                'reference' => $reference,
                'message' => 'Your message has been received by the demo service. No real email was sent.',
            ],
        ], 201);
    }

    private function generateReference(): string
    {
        for ($attempt = 0; $attempt < 50; $attempt++) {
            $candidate = sprintf('DFC-MSG-%04d', random_int(1000, 9999));

            if (! ContactMessage::query()->where('reference', $candidate)->exists()) {
                return $candidate;
            }
        }

        throw new RuntimeException('Unable to allocate a unique contact reference.');
    }
}
