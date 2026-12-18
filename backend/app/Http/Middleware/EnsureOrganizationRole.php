<?php

namespace App\Http\Middleware;

use App\Models\V2\Organization;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureOrganizationRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $organization = $request->route('organization');

        if (! $organization instanceof Organization) {
            abort(404);
        }

        $user = $request->user();

        if ($user === null) {
            abort(401);
        }

        if ($user->platform_role === 'super_admin') {
            return $next($request);
        }

        $membership = $request->attributes->get('organization_membership')
            ?? $user->memberships()
                ->where('organization_id', $organization->id)
                ->where('status', 'active')
                ->first();

        if ($membership === null) {
            abort(404);
        }

        if (! in_array($membership->role, $roles, true)) {
            abort(403, 'Anda tidak memiliki izin untuk tindakan ini.');
        }

        return $next($request);
    }
}
