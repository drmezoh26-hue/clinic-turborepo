import { createServerFn, createServerOnlyFn } from "@tanstack/react-start";
import { getRequest, setResponseHeader } from "@tanstack/react-start/server";

import { auth } from ".";

export const $getUser = createServerFn({ method: "GET" }).handler(async () => {
	const user = await _getUser();
	return user;
});

type GetUserServerQuery = {
	disableCookieCache?: boolean | undefined;
	disableRefresh?: boolean | undefined;
};

export const _getUser = createServerOnlyFn(async (query?: GetUserServerQuery) => {
	const session = await auth.api.getSession({
		headers: getRequest().headers,
		query,
		returnHeaders: true
	});

	// Forward any Set-Cookie headers to the client, e.g. for session/cache refresh
	const cookies = session.headers?.getSetCookie();
	if (cookies?.length) {
		setResponseHeader("Set-Cookie", cookies);
	}

	return session.response?.user || null;
});
/**
 * Shared logic for session retrieval.
 * Kept as a standard function to avoid TanStack Start compiler collisions.
 * This should only be called within a server context (e.g., createServerFn).
 */
async function fetchSessionInternal(query?: GetUserServerQuery) {
	const request = getRequest();

	const session = await auth.api.getSession({
		headers: request.headers,
		query,
		returnHeaders: true
	});

	const cookies = session.headers?.getSetCookie();
	if (cookies?.length) {
		setResponseHeader("Set-Cookie", cookies);
	}

	return session;
}

/** Publicly exported server function to be called from the client */
export const getSession = createServerFn({ method: "GET" }).handler(async ({ data }: { data?: GetUserServerQuery }) => {
	const session = await fetchSessionInternal(data);
	// We only return the response part because Headers objects are not serializable
	// and cause TanStack Start compiler/type errors.
	return session.response;
});
