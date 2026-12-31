<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;

class SettingApiTest extends ApiTestCase
{
    private function actingAsAdmin(): void
    {
        Sanctum::actingAs(User::factory()->create(['is_admin' => true]));
    }

    public function test_public_settings_default_to_null_branding(): void
    {
        $this->getJson('/api/v1/settings')
            ->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'logoUrl',
                    'faviconUrl',
                    'updatedAt',
                    'socialLinks' => ['facebook', 'instagram', 'twitter', 'youtube', 'tiktok'],
                ],
            ])
            ->assertJsonPath('data.logoUrl', null)
            ->assertJsonPath('data.faviconUrl', null)
            ->assertJsonPath('data.socialLinks', [
                'facebook' => '',
                'instagram' => '',
                'twitter' => '',
                'youtube' => '',
                'tiktok' => '',
            ])
            ->assertJsonPath('data.updatedAt', null)
            ->assertJsonMissingPath('data.contact_email')
            ->assertJsonMissingPath('data.social_links');
    }

    public function test_admin_can_upload_and_clear_logo_and_favicon(): void
    {
        Storage::fake('public');
        $this->actingAsAdmin();

        $logo = $this->post('/api/v1/admin/settings/upload', [
            'file' => UploadedFile::fake()->image('logo.png'),
            'type' => 'logo',
        ]);

        $logo->assertOk()
            ->assertJsonPath('data.field', 'logo_url')
            ->assertJsonPath('data.settings.logo_url', $logo->json('data.url'));

        $logoUrl = (string) $logo->json('data.url');
        $this->assertStringContainsString('/storage/settings/', $logoUrl);

        $favicon = $this->post('/api/v1/admin/settings/upload', [
            'file' => UploadedFile::fake()->image('favicon.png'),
            'type' => 'favicon',
        ]);

        $favicon->assertOk()
            ->assertJsonPath('data.field', 'favicon_url')
            ->assertJsonPath('data.settings.favicon_url', $favicon->json('data.url'));

        $faviconUrl = (string) $favicon->json('data.url');
        $this->assertStringContainsString('/storage/settings/', $faviconUrl);
        $this->assertCount(2, Storage::disk('public')->allFiles('settings'));

        $public = $this->getJson('/api/v1/settings')
            ->assertOk()
            ->assertJsonPath('data.logoUrl', $logoUrl)
            ->assertJsonPath('data.faviconUrl', $faviconUrl);

        $this->assertIsString($public->json('data.updatedAt'));
        $this->assertNotSame('', (string) $public->json('data.updatedAt'));

        $this->putJson('/api/v1/admin/settings', [
            'logo_url' => null,
            'favicon_url' => null,
            'contact_email' => 'hello@dhangadhifc.com',
            'contact_phone' => '+977-9800000000',
            'contact_address' => 'Dhangadhi, Sudurpashchim Province, Nepal',
            'social_links' => [
                'facebook' => 'https://facebook.com/dhangadhifc',
                'instagram' => 'https://instagram.com/dhangadhifc',
                'twitter' => '',
                'youtube' => '',
                'tiktok' => '',
            ],
        ])->assertOk()
            ->assertJsonPath('data.logo_url', null)
            ->assertJsonPath('data.favicon_url', null)
            ->assertJsonPath('data.contact_email', 'hello@dhangadhifc.com')
            ->assertJsonPath('data.social_links.facebook', 'https://facebook.com/dhangadhifc');

        $this->getJson('/api/v1/settings')
            ->assertOk()
            ->assertJsonPath('data.logoUrl', null)
            ->assertJsonPath('data.faviconUrl', null)
            ->assertJsonPath('data.socialLinks.facebook', 'https://facebook.com/dhangadhifc')
            ->assertJsonPath('data.socialLinks.instagram', 'https://instagram.com/dhangadhifc')
            ->assertJsonPath('data.socialLinks.twitter', '')
            ->assertJsonPath('data.socialLinks.youtube', '')
            ->assertJsonPath('data.socialLinks.tiktok', '');

        $this->getJson('/api/v1/admin/settings')
            ->assertOk()
            ->assertJsonPath('data.contact_email', 'hello@dhangadhifc.com')
            ->assertJsonPath('data.logo_url', null)
            ->assertJsonPath('data.social_links.instagram', 'https://instagram.com/dhangadhifc');
    }

    public function test_settings_routes_require_an_admin_and_validate_uploads(): void
    {
        $this->assertErrorEnvelope($this->getJson('/api/v1/admin/settings'), 401, 'unauthenticated');

        $this->actingAsAdmin();

        $this->assertErrorEnvelope(
            $this->post('/api/v1/admin/settings/upload', [
                'file' => UploadedFile::fake()->create('settings.txt', 4, 'text/plain'),
                'type' => 'logo',
            ], ['Accept' => 'application/json']),
            422,
            'validation_failed',
        );

        $this->assertErrorEnvelope(
            $this->post('/api/v1/admin/settings/upload', [
                'file' => UploadedFile::fake()->image('logo.png'),
                'type' => 'banner',
            ], ['Accept' => 'application/json']),
            422,
            'validation_failed',
        );

        $this->assertErrorEnvelope(
            $this->putJson('/api/v1/admin/settings', [
                'social_links' => [
                    'facebook' => 'not-a-url',
                ],
            ]),
            422,
            'validation_failed',
        );
    }
}
