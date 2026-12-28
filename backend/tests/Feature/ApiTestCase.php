<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

abstract class ApiTestCase extends TestCase
{
    use RefreshDatabase;

    protected $seed = true;

    protected function assertErrorEnvelope(TestResponse $response, int $status, string $code): void
    {
        $response->assertStatus($status);
        $this->assertStringStartsWith(
            'application/json',
            (string) $response->headers->get('Content-Type'),
        );
        $response->assertJsonPath('error.code', $code);
        $this->assertIsString($response->json('error.message'));
        $this->assertNotSame('', trim((string) $response->json('error.message')));
        $response->assertJsonMissingPath('data');
    }
}
