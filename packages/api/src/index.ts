import { ORPCError, os } from "@orpc/server";
import z from "zod";

import type { Context } from "./context";

export const o = os.$context<Context>().errors({
	UNAUTHORIZED: {
		message: "Unauthorized access",
		statusCode: 401
	},
	FORBIDDEN: {
		message: "Forbidden access",
		statusCode: 403
	},
	RATE_LIMITED: {
		data: z.object({ retryAfter: z.number() }),
		message: "You are being rate limited",
		statusCode: 429
	}
});

export const publicProcedure = o;

export const authMiddleware = o.middleware(({ next, context }) => {
	if (!(context.user && context.session)) {
		throw new ORPCError("UNAUTHORIZED");
	}

	return next({
		context: {
			// We know for sure they are authenticated now
			isAuthenticated: true
		}
	});
});
export function requireRoleMiddleware(role: Parameters<Context["requireRole"]>[0]) {
	return o.middleware(({ context, next }) => {
		// This will throw FORBIDDEN if the role doesn't match
		context.requireRole(role);

		return next({});
	});
}
const requireAuth = o.middleware(({ context, next }) => {
	if (!(context.session && context.user)) {
		throw new ORPCError("UNAUTHORIZED");
	}
	return next({
		context: {
			session: context.session,
			user: context.user
		}
	});
});

export const protectedProcedure = publicProcedure.use(requireAuth);
// Procedures

export const adminProcedure = protectedProcedure.use(requireRoleMiddleware("admin"));

export const doctorProcedure = protectedProcedure.use(requireRoleMiddleware("doctor"));
export const adminMiddleware = requireRoleMiddleware("admin");
