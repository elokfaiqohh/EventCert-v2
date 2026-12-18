<?php

namespace Database\Factories\V2;

use App\Models\V2\PlatformSetting;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<PlatformSetting> */
class PlatformSettingFactory extends Factory
{
    protected $model = PlatformSetting::class;

    public function definition(): array
    {
        return ['setting_key' => 'demo.'.Str::lower(Str::random(10)), 'value' => ['enabled' => true]];
    }
}
