<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Resources\V2\OrganizationResource;
use App\Models\V2\Organization;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WorkspaceController
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $organizations = $user->platform_role === 'super_admin'
            ? Organization::query()->where('status', 'active')->orderBy('name')->get()
            : $user->organizations()
                ->where('organizations.status', 'active')
                ->wherePivot('status', 'active')
                ->orderBy('organizations.name')
                ->get();

        return response()->json([
            'data' => $organizations
                ->map(fn (Organization $organization) => (new OrganizationResource($organization))->resolve())
                ->values()
                ->all(),
        ]);
    }
}
