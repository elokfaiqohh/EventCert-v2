<?php

namespace App\Http\Requests\V1;

use Illuminate\Foundation\Http\FormRequest;

class UpdateEventRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'max:180'],
            'summary' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'description' => ['sometimes', 'nullable', 'string'],
            'status' => ['sometimes', 'required', 'string', 'in:draft,published,ongoing,completed,cancelled'],
            'category' => ['sometimes', 'nullable', 'string', 'max:80'],
            'location' => ['sometimes', 'nullable', 'string', 'max:180'],
            'organizer' => ['sometimes', 'nullable', 'string', 'max:160'],
            'timezone' => ['sometimes', 'nullable', 'string', 'max:64'],
            'startsAt' => ['sometimes', 'required', 'date'],
            'endsAt' => ['sometimes', 'required', 'date'],
            'registrationOpensAt' => ['sometimes', 'nullable', 'date'],
            'registrationClosesAt' => ['sometimes', 'nullable', 'date'],
            'capacity' => ['sometimes', 'required', 'integer', 'min:1', 'max:100000'],
        ];
    }
}
