import { Icons } from "@clinic/ui/components/icons";
import { cn } from "@clinic/ui/lib/utils";
import type { FC } from "react";

export type NotificationStatus = "unread" | "read" | "archived";
export type ActionType = "redirect" | "api_call" | "workflow" | "modal";
export type ActionStyle = "primary" | "danger" | "default";

export interface NotificationAction {
	executed?: boolean;
	id: string;
	label: string;
	style?: ActionStyle;
	type?: ActionType;
}

export interface NotificationCardProps {
	actions?: NotificationAction[];
	body: string;
	className?: string;
	createdAt?: string | Date;
	id: string;
	loadingActionId?: string;
	onAction?: (notificationId: string, actionId: string, actionType: ActionType) => void;
	onClick?: () => void;
	onMarkAsRead?: (id: string) => void;
	status?: NotificationStatus;
	title: string;
	type?: string;
}

const formatDate = (date: string | Date): string => {
	const d = new Date(date);
	const now = new Date();
	const diffMs = now.getTime() - d.getTime();
	const diffMins = Math.floor(diffMs / (1000 * 60));
	const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
	const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

	if (diffMins < 1) return "Just now";
	if (diffMins < 60) return `${diffMins}m ago`;
	if (diffHours < 24) return `${diffHours}h ago`;
	if (diffDays < 7) return `${diffDays}d ago`;

	return d.toLocaleDateString("en-US", {
		month: "short",
		day: "numeric"
	});
};

const getActionIcon = (actionType: ActionType) => {
	const iconProps = { size: 12, strokeWidth: 2.5 };
	switch (actionType) {
		case "redirect":
			return <Icons.externalLink {...iconProps} />;
		case "api_call":
			return <Icons.check {...iconProps} />;
		case "workflow":
			return <Icons.clock {...iconProps} />;
		case "modal":
			return <Icons.alertCircle {...iconProps} />;
		default:
			return null;
	}
};

export const NotificationCard: FC<NotificationCardProps> = ({
	id,
	title,
	body,
	type = "default",
	status = "unread",
	createdAt,
	actions = [],
	onMarkAsRead,
	onAction,
	loadingActionId,
	onClick,
	className
}) => {
	const isUnread = status === "unread";

	const TypeIcon = () => {
		const iconProps = { className: "h-4 w-4" };
		switch (type) {
			case "appointment_reminder":
			case "appointment_cancelled":
			case "appointment_completed":
				return <Icons.calendar {...iconProps} />;
			case "immunization_due":
			case "immunization_overdue":
				return <Icons.syringe {...iconProps} />;
			case "lab_result_ready":
				return <Icons.flask {...iconProps} />;
			default:
				return <Icons.notification {...iconProps} />;
		}
	};

	return (
		<div
			className={cn(
				"group relative w-full cursor-pointer rounded-2xl transition-all",
				isUnread ? "bg-muted" : "bg-muted/40",
				className
			)}
			onClick={onClick}
		>
			<div className='px-4 py-3.5'>
				<div className='flex items-start justify-between gap-3'>
					{/* Type Icon */}
					<div
						className={cn(
							"mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
							isUnread ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
						)}
					>
						<TypeIcon />
					</div>

					{/* Main content */}
					<div className='min-w-0 flex-1 space-y-1'>
						{/* Title with unread indicator */}
						<div className='flex items-center gap-2'>
							<h3
								className={cn(
									"font-semibold text-[15px] leading-tight",
									isUnread ? "text-foreground" : "text-muted-foreground"
								)}
							>
								{title}
							</h3>
							{isUnread && <div className='h-1.5 w-1.5 shrink-0 rounded-full bg-sky-500' />}
						</div>

						{/* Description */}
						<p
							className={cn(
								"mb-0 text-[13px]",
								isUnread ? "text-muted-foreground" : "text-muted-foreground/60"
							)}
						>
							{body}
						</p>
					</div>

					{/* Mark as read button */}
					{isUnread && onMarkAsRead && (
						<button
							aria-label='Mark as read'
							className={cn(
								"rounded-lg p-1.5 transition-colors",
								"text-muted-foreground hover:bg-accent hover:text-foreground"
							)}
							onClick={e => {
								e.stopPropagation();
								onMarkAsRead(id);
							}}
							type='button'
						>
							<Icons.check size={16} />
						</button>
					)}
				</div>

				<div className='mt-3 flex items-end justify-between'>
					{/* Actions */}
					{actions.length > 0 && (
						<div className={cn("flex flex-wrap items-center gap-2", !isUnread && "opacity-60")}>
							{actions.map(action => {
								const isLoading = loadingActionId === action.id;
								const isExecuted = action.executed;
								const actionType = action.type || "redirect";
								const showLoading = isLoading && actionType !== "modal";

								return (
									<button
										className={cn(
											"flex items-center gap-1.5 rounded-lg px-4 py-1.5 font-normal text-xs transition",
											action.style === "primary"
												? "bg-primary/10 text-primary hover:bg-primary/20"
												: action.style === "danger"
													? "bg-destructive/10 text-destructive hover:bg-destructive/20"
													: "bg-accent text-muted-foreground hover:bg-accent hover:text-foreground",
											showLoading && "opacity-50",
											isExecuted && "cursor-not-allowed opacity-60"
										)}
										disabled={isLoading || isExecuted}
										key={action.id}
										onClick={e => {
											e.stopPropagation();
											onAction?.(id, action.id, actionType);
										}}
										type='button'
									>
										{showLoading ? (
											<Icons.spinner
												className='animate-spin'
												size={12}
											/>
										) : (
											<>
												<span>{action.label}</span>
												{isExecuted ? (
													<Icons.check
														size={12}
														strokeWidth={2.5}
													/>
												) : (
													getActionIcon(actionType)
												)}
											</>
										)}
									</button>
								);
							})}
						</div>
					)}

					{/* Timestamp */}
					{createdAt && (
						<span className='inline-block text-[11px] text-muted-foreground/60'>
							{formatDate(createdAt)}
						</span>
					)}
				</div>
			</div>
		</div>
	);
};
