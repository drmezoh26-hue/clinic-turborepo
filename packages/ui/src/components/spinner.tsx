import { Icons } from "@clinic/ui/components/icons";
import { cn } from "@clinic/ui/lib/utils";

function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
	return (
		<Icons.spinner
			aria-label='Loading'
			className={cn("size-4 animate-spin", className)}
			role='status'
			{...props}
		/>
	);
}

export { Spinner };
