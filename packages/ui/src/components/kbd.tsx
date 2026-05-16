import { cn } from "@clinic/ui/lib/utils";

function Kbd({ className, children, ...props }: React.ComponentProps<"kbd">) {
	return (
		<kbd
			className={cn(
				"pointer-events-none inline-flex h-5 w-fit min-w-5 select-none items-center justify-center gap-1 rounded-sm bg-muted in-data-[slot=tooltip-content]:bg-background/20 px-1 font-medium font-sans in-data-[slot=tooltip-content]:text-background text-muted-foreground text-xs dark:in-data-[slot=tooltip-content]:bg-background/10 [&_svg:not([class*='size-'])]:size-3",
				className
			)}
			data-slot='kbd'
			{...props}
		>
			{children}
		</kbd>
	);
}

function KbdGroup({ className, children, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			className={cn("inline-flex items-center gap-1", className)}
			data-slot='kbd-group'
			{...props}
		>
			{children}
		</div>
	);
}

// Predefined common keyboard shortcut components
function CmdKbd() {
	return <Kbd>⌘</Kbd>;
}

function CtrlKbd() {
	return <Kbd>⌃</Kbd>;
}

function AltKbd() {
	return <Kbd>⌥</Kbd>;
}

function ShiftKbd() {
	return <Kbd>⇧</Kbd>;
}

function Shortcut({ keys, className }: { keys: string[]; className?: string }) {
	return (
		<KbdGroup className={className}>
			{keys.map((key, index) => (
				<Kbd key={index}>{key}</Kbd>
			))}
		</KbdGroup>
	);
}

export { AltKbd, CmdKbd, CtrlKbd, Kbd, KbdGroup, ShiftKbd, Shortcut };
