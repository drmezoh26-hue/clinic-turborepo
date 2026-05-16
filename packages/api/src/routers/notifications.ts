import { db } from "@clinic/db";
import { notification } from "@clinic/db/schema";
import { and, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";

import { protectedProcedure } from "../index";

export const listNotifications = protectedProcedure
	.input(
		z.object({
			status: z.enum(["all", "read", "unread"]).default("all"),
			type: z.string().nullish(),
			search: z.string().default(""),
			limit: z.number().default(20),
			offset: z.number().default(0)
		})
	)
	.handler(async ({ input, context }) => {
		const { status, type, search, limit, offset } = input;
		const userId = context.user?.id ?? "";
		const clinicId = context.clinicId;

		// 1. Define RQB v2 Filter Object
		const rqbWhere = {
			userId,
			...(clinicId && { clinicId }),
			...(status === "unread" && { status: "unread" as const }),
			...(status === "read" && { status: "read" as const }),
			...(type && { type }),
			...(search && {
				OR: [{ body: { ilike: `%${search}%` } }, { title: { ilike: `%${search}%` } }]
			})
		};

		const [items, total, unreadCount] = await Promise.all([
			db.query.notification.findMany({
				where: rqbWhere,
				orderBy: { createdAt: "desc" },
				limit,
				offset
			}),
			db.$count(
				notification,
				and(
					eq(notification.userId, userId),
					clinicId ? eq(notification.clinicId, clinicId) : undefined,
					status === "unread" ? eq(notification.status, "unread") : undefined,
					status === "read" ? eq(notification.status, "read") : undefined,
					type ? eq(notification.type, type) : undefined,
					search
						? or(ilike(notification.body, `%${search}%`), ilike(notification.title, `%${search}%`))
						: undefined
				)
			),
			db.$count(
				notification,
				and(
					eq(notification.userId, userId),
					clinicId ? eq(notification.clinicId, clinicId) : undefined,
					eq(notification.status, "unread")
				)
			)
		]);

		return {
			notifications: items,
			total,
			unreadCount,
			hasMore: offset + limit < total
		};
	});

export const getUserNotifications = protectedProcedure.handler(async ({ context }) => {
	const userId = context.user?.id ?? "";
	const clinicId = context.clinicId;

	const notifications = await db.query.notification.findMany({
		where: {
			userId,
			...(clinicId && { clinicId })
		},
		orderBy: { createdAt: "desc" },
		limit: 5
	});

	return notifications;
});
export const createNotification = protectedProcedure
	.input(
		z.object({
			userId: z.string(),
			title: z.string(),
			clinicId: z.string().nullish(),
			type: z.string(),
			body: z.string(),
			priority: z.enum(["low", "medium", "high"]).default("medium"),
			metadata: z.record(z.string(), z.string()).nullish(),
			actions: z
				.array(
					z.object({
						id: z.string(),
						label: z.string(),
						type: z.enum(["redirect", "workflow", "none"]),
						payload: z.record(z.string(), z.any()).optional()
					})
				)
				.nullish()
		})
	)
	.handler(async ({ input }) => {
		const { userId, clinicId, type, body, actions, title, priority, metadata } = input;
		const newNotification = await db
			.insert(notification)
			.values({
				id: crypto.randomUUID(),
				userId,
				title,
				clinicId: clinicId ?? "",
				type,
				body,
				priority,
				metadata: metadata ?? {},
				actions: actions ?? [],
				status: "unread",
				createdAt: new Date()
			})
			.returning();

		return newNotification;
	});

export const markAsRead = protectedProcedure.input(z.object({ id: z.string() })).handler(async ({ input, context }) => {
	await db
		.update(notification)
		.set({ status: "read", updatedAt: new Date() })
		.where(and(eq(notification.id, input.id), eq(notification.userId, context.user?.id ?? "")));
	return { success: true };
});

export const markAllAsRead = protectedProcedure.handler(async ({ context }) => {
	const userId = context.user?.id ?? "";
	const clinicId = context.clinicId;

	await db
		.update(notification)
		.set({ status: "read", updatedAt: new Date() })
		.where(
			and(
				eq(notification.userId, userId),
				clinicId ? eq(notification.clinicId, clinicId) : undefined,
				eq(notification.status, "unread")
			)
		);
	return { success: true };
});

export const deleteNotification = protectedProcedure
	.input(z.object({ id: z.string() }))
	.handler(async ({ input, context }) => {
		await db
			.delete(notification)
			.where(and(eq(notification.id, input.id), eq(notification.userId, context.user?.id ?? "")));
		return { success: true };
	});

export const clearAll = protectedProcedure.handler(async ({ context }) => {
	const userId = context.user?.id ?? "";
	const clinicId = context.clinicId;

	await db
		.delete(notification)
		.where(and(eq(notification.userId, userId), clinicId ? eq(notification.clinicId, clinicId) : undefined));
	return { success: true };
});

export const notificationRouter = {
	list: listNotifications,
	markAsRead,
	markAllAsRead,
	delete: deleteNotification,
	clearAll
};
