<?php

namespace App\Exceptions\V2;

use RuntimeException;

class ApiException extends RuntimeException
{
    public function __construct(
        string $message,
        public readonly int $status = 409,
        public readonly ?string $errorCode = null,
        public readonly array $errors = [],
        public readonly array $extra = [],
    ) {
        parent::__construct($message);
    }

    public function toArray(): array
    {
        $payload = ['message' => $this->getMessage()];

        if ($this->errorCode !== null) {
            $payload['code'] = $this->errorCode;
        }

        if ($this->errors !== []) {
            $payload['errors'] = $this->errors;
        }

        return $payload + $this->extra;
    }
}
