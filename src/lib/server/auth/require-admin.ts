import { NextResponse } from "next/server";
import { getCurrentAdmin } from "./cookies";
import type { SessionAdmin } from "./session";

// --- CSRF posture -----------------------------------------------------
// We rely on the session cookie's `sameSite: "lax"` attribute as the CSRF
// defense, rather than a separate CSRF token system. This is deliberate,
// not an oversight: `lax` cookies are withheld by the browser on
// cross-site POST/PUT/DELETE/PATCH requests (exactly our state-changing
// admin traffic), which is the standard modern mitigation recommended for
// this threat model. A dedicated CSRF token scheme adds real complexity
// (token generation, embedding, validation on every form) that isn't
// proportionate for a small internal admin tool with 2-3 trusted users.
// If this app ever needs to embed admin actions in third-party contexts
// or drops SameSite enforcement for some reason, revisit this.
// ------------------------------------------------------------------------

/**
 * Wraps an admin-only route handler, returning 401 if no valid session
 * exists. Use for any route under /api/admin/*.
 *
 * Usage:
 *   export const POST = requireAdmin(async (req, admin) => { ... });
 */
export function requireAdmin<T extends unknown[]>(
  handler: (admin: SessionAdmin, ...args: T) => Promise<NextResponse>
) {
  return async (...args: T): Promise<NextResponse> => {
    const admin = await getCurrentAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    return handler(admin, ...args);
  };
}
