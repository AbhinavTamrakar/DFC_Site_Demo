<?php

namespace Tests\Feature;

class CorsApiTest extends ApiTestCase
{
    public function test_preflight_request_from_allowed_origin_is_answered_with_cors_headers(): void
    {
        $response = $this->call('OPTIONS', '/api/v1/orders', [], [], [], [
            'HTTP_ORIGIN' => 'http://localhost:3000',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
            'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'content-type, accept',
        ]);

        $this->assertContains($response->getStatusCode(), [200, 204]);
        $response->assertHeader('Access-Control-Allow-Origin', 'http://localhost:3000');
        $response->assertHeaderMissing('Access-Control-Allow-Credentials');

        $methods = (string) $response->headers->get('Access-Control-Allow-Methods');
        $this->assertStringContainsString('POST', $methods);
        $this->assertStringContainsString('GET', $methods);
        $this->assertStringContainsString('OPTIONS', $methods);

        $headers = strtolower((string) $response->headers->get('Access-Control-Allow-Headers'));
        $this->assertStringContainsString('content-type', $headers);
        $this->assertStringContainsString('accept', $headers);
    }

    public function test_actual_request_from_allowed_origin_gets_allow_origin_header(): void
    {
        $response = $this->withHeader('Origin', 'http://localhost:3000')
            ->getJson('/api/v1/club')
            ->assertOk();

        $response->assertHeader('Access-Control-Allow-Origin', 'http://localhost:3000');
        $response->assertHeaderMissing('Access-Control-Allow-Credentials');
    }

    public function test_disallowed_origin_is_not_granted_cors_access(): void
    {
        $actual = $this->withHeader('Origin', 'https://evil.example')
            ->getJson('/api/v1/club')
            ->assertOk();
        $actual->assertHeaderMissing('Access-Control-Allow-Origin');

        $preflight = $this->call('OPTIONS', '/api/v1/orders', [], [], [], [
            'HTTP_ORIGIN' => 'https://evil.example',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST',
            'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'content-type',
        ]);
        $preflight->assertHeaderMissing('Access-Control-Allow-Origin');
    }
}
