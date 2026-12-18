<?php

namespace App\Http\Middleware;

use App\Models\V2\Organization;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureOrganizationMember
{
    public function handle(Request $request, Closure $next): Response
    {
        $organization = $request->route('organization');

        if (! $organization instanceof Organization || $organization->status !== 'active') {
            abort(404);
        }

        $user = $request->user();

        if ($user === null) {
            abort(401);
        }

        $membership = $user->memberships()
            ->where('organization_id', $organization->id)
            ->where('status', 'active')
            ->first();

        if ($membership === null && $user->platform_role !== 'super_admin') {
            abort(404);
        }

        $request->attributes->set('organization', $organization);
        $request->attributes->set('organization_membership', $membership);

        return $next($request);
    }
}
