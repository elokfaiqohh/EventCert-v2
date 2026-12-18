<?php

namespace App\Http\Requests\V1;

use Illuminate\Foundation\Http\FormRequest;

class StoreEventRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:180'],
            'summary' => ['nullable', 'string', 'max:2000'],
            'description' => ['nullable', 'string'],
            'status' => ['required', 'string', 'in:draft,published,ongoing,completed,cancelled'],
            'category' => ['nullable', 'string', 'max:80'],
            'location' => ['nullable', 'string', 'max:180'],
            'organizer' => ['nullable', 'string', 'max:160'],
            'timezone' => ['nullable', 'string', 'max:64'],
            'startsAt' => ['required', 'date'],
            'endsAt' => ['required', 'date', 'after:startsAt'],
            'registrationOpensAt' => ['nullable', 'date'],
            'registrationClosesAt' => ['nullable', 'date'],
            'capacity' => ['required', 'integer', 'min:1', 'max:100000'],
        ];
    }
}
