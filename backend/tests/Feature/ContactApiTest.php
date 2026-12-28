<?php

namespace Tests\Feature;

use App\Models\ContactMessage;
use Illuminate\Support\Facades\Mail;

class ContactApiTest extends ApiTestCase
{
    /**
     * @return array<string, mixed>
     */
    private function validPayload(): array
    {
        return [
            'name' => 'Aayush Sharma',
            'email' => 'aayush@example.com',
            'phone' => '981-234-5678',
            'topic' => 'partnership',
            'message' => 'Our brand would like to discuss back-of-shirt partnership options for NFL 2027.',
        ];
    }

    public function test_contact_submission_is_stored_and_returns_reference_without_sending_email(): void
    {
        Mail::fake();

        $response = $this->postJson('/api/v1/contact', $this->validPayload());

        $response->assertCreated()
            ->assertJsonPath('data.message', 'Your message has been received by the demo service. No real email was sent.');
        $this->assertMatchesRegularExpression('/^DFC-MSG-\d{4}$/', $response->json('data.reference'));

        $this->assertDatabaseHas('contact_messages', [
            'reference' => $response->json('data.reference'),
            'name' => 'Aayush Sharma',
            'email' => 'aayush@example.com',
            'phone' => '9812345678',
            'topic' => 'partnership',
            'message' => 'Our brand would like to discuss back-of-shirt partnership options for NFL 2027.',
        ]);
        Mail::assertNothingSent();
    }

    public function test_contact_phone_is_optional(): void
    {
        $payload = $this->validPayload();
        unset($payload['phone']);

        $response = $this->postJson('/api/v1/contact', $payload)->assertCreated();

        $stored = ContactMessage::query()->where('reference', $response->json('data.reference'))->firstOrFail();
        $this->assertNull($stored->phone);
        $this->assertSame('partnership', $stored->topic);
    }

    public function test_contact_validation_errors_use_contract_codes_and_store_nothing(): void
    {
        $cases = [
            ['name' => 'A'],
            ['name' => ''],
            ['email' => 'not-an-email'],
            ['email' => ''],
            ['message' => 'Too short'],
            ['message' => str_repeat('a', 1501)],
            ['topic' => 'spam'],
            ['phone' => '12345'],
        ];

        foreach ($cases as $override) {
            $payload = array_merge($this->validPayload(), $override);
            $code = match (true) {
                array_key_exists('name', $override) => 'invalid_name',
                array_key_exists('email', $override) => 'invalid_email',
                array_key_exists('message', $override) => 'invalid_message',
                array_key_exists('topic', $override) => 'invalid_topic',
                default => 'invalid_phone',
            };

            $this->assertErrorEnvelope(
                $this->postJson('/api/v1/contact', $payload),
                422,
                $code,
            );
        }

        $this->assertDatabaseCount('contact_messages', 0);
    }

    public function test_contact_rejects_malformed_json_with_400_envelope(): void
    {
        $this->assertErrorEnvelope(
            $this->call(
                'POST',
                '/api/v1/contact',
                [],
                [],
                [],
                ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json'],
                '{"name": "Aayush", ',
            ),
            400,
            'bad_request',
        );
        $this->assertDatabaseCount('contact_messages', 0);
    }

    public function test_contact_endpoint_is_rate_limited_with_contract_envelope(): void
    {
        config(['commerce.rate_limits.contact' => 2]);

        $this->postJson('/api/v1/contact', $this->validPayload())->assertCreated();
        $this->postJson('/api/v1/contact', $this->validPayload())->assertCreated();

        $limited = $this->postJson('/api/v1/contact', $this->validPayload());
        $this->assertErrorEnvelope($limited, 429, 'rate_limited');
        $limited->assertHeader('Retry-After');
        $limited->assertHeader('X-RateLimit-Limit', '2');

        $this->assertDatabaseCount('contact_messages', 2);
    }
}
