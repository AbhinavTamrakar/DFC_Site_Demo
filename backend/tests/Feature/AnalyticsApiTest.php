<?php

namespace Tests\Feature;

class AnalyticsApiTest extends ApiTestCase
{
    /**
     * @return array<string, mixed>
     */
    private function validPayload(): array
    {
        return [
            'type' => 'page_view',
            'path' => '/shop/home-jersey',
            'visitorId' => 'visitor-12345678',
            'referrer' => 'https://example.com/',
        ];
    }

    public function test_page_view_is_recorded(): void
    {
        $response = $this->postJson('/api/v1/analytics/events', $this->validPayload());

        $response->assertCreated()->assertJsonPath('data.recorded', true);

        $this->assertDatabaseHas('analytics_events', [
            'event_type' => 'page_view',
            'visitor_id' => 'visitor-12345678',
            'path' => '/shop/home-jersey',
            'referrer' => 'https://example.com/',
        ]);
    }

    public function test_admin_paths_are_not_recorded(): void
    {
        foreach (['/admin', '/admin/orders'] as $path) {
            $payload = $this->validPayload();
            $payload['path'] = $path;

            $this->postJson('/api/v1/analytics/events', $payload)
                ->assertCreated()
                ->assertJsonPath('data.recorded', false);
        }

        $this->assertDatabaseCount('analytics_events', 0);
    }

    public function test_invalid_events_are_rejected(): void
    {
        $cases = [
            ['type' => 'click'],
            ['type' => ''],
            ['path' => 'shop'],
            ['path' => '/'.str_repeat('a', 255)],
            ['visitorId' => 'short'],
            ['visitorId' => 'has spaces'],
            ['referrer' => str_repeat('a', 501)],
        ];

        foreach ($cases as $override) {
            $response = $this->postJson('/api/v1/analytics/events', array_replace($this->validPayload(), $override));
            $this->assertErrorEnvelope($response, 422, 'validation_failed');
        }

        $this->assertDatabaseCount('analytics_events', 0);
    }

    public function test_tracking_is_rate_limited(): void
    {
        config(['commerce.rate_limits.analytics' => 2]);

        $this->postJson('/api/v1/analytics/events', $this->validPayload())->assertCreated();
        $this->postJson('/api/v1/analytics/events', $this->validPayload())->assertCreated();
        $limited = $this->postJson('/api/v1/analytics/events', $this->validPayload());

        $this->assertErrorEnvelope($limited, 429, 'rate_limited');
        $this->assertDatabaseCount('analytics_events', 2);
    }

    public function test_malformed_json_is_rejected(): void
    {
        $response = $this->call(
            'POST',
            '/api/v1/analytics/events',
            [],
            [],
            [],
            ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json'],
            '{"type":',
        );

        $this->assertErrorEnvelope($response, 400, 'bad_request');
        $this->assertDatabaseCount('analytics_events', 0);
    }
}
