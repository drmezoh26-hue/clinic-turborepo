import { type AuthSession, auth, type User, type UserRole } from "@clinic/auth";
import { type Database, db } from "@clinic/db";
import { ORPCError } from "@orpc/server";
import { getRequestHeaders } from "@tanstack/react-start/server";

export type OrpcContext = {
	session: AuthSession["session"] | null;
	auth: typeof auth;
	user: User | null;
	clinicId: string;
	db: Database;
	isAuthenticated: boolean;
	clinic: User["primaryClinic"] | null;
	ip?: string;
	userAgent?: string;
	headers: Headers;
	requireRole: (role: UserRole) => void;
};

/**
 * Synchronous context creator for best performance when session data is already available
 * or for internal calls.
 */
export function createContextSync(data: {
	session: AuthSession["session"] | null;
	user: User | null;
	headers: Headers;
}): OrpcContext {
	return {
		db,
		auth,
		user: data.user,
		session: data.session,
		clinic: data.user?.primaryClinic ?? null,
		clinicId: data.user?.clinicId ?? "",
		ip: data.headers.get("x-forwarded-for") ?? data.headers.get("x-real-ip") ?? undefined,
		userAgent: data.headers.get("user-agent") ?? undefined,
		isAuthenticated: !!data.user,
		headers: data.headers,
		requireRole: (role: UserRole) => {
			if (data.user?.role !== role) {
				throw new ORPCError("FORBIDDEN");
			}
		}
	};
}

/**
 * Standard context creator for oRPC.
 * Uses TanStack Start's getRequestHeaders if no request is provided.
 */
export async function createContext(options: { req?: Request } = {}): Promise<OrpcContext> {
	const headers = options.req?.headers ?? getRequestHeaders();

	try {
		const sessionData = await auth.api.getSession({ headers });

		return createContextSync({
			session: sessionData?.session ?? null,
			user: (sessionData?.user as User) ?? null,
			headers
		});
	} catch (error) {
		console.error("oRPC Context: Failed to fetch session:", error);
		return createContextSync({
			session: null,
			user: null,
			headers
		});
	}
}

export type Context = Awaited<ReturnType<typeof createContext>>;
