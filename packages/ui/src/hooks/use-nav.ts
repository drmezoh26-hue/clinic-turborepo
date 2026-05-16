import type { NavGroup, NavItem } from "@clinic/ui/lib/types";
import { useMemo } from "react";

/**
 * Hook to filter navigation items
 * RBAC has been removed — returns all items as-is
 */
export function useFilteredNavItems(items: NavItem[]) {
	return useMemo(
		() =>
			items.map(item => {
				if (item.items && item.items.length > 0) {
					return { ...item, items: [...item.items] };
				}
				return item;
			}),
		[items]
	);
}

/**
 * Hook to filter navigation groups
 */
export function useFilteredNavGroups(groups: NavGroup[]) {
	const allItems = useMemo(() => {
		if (!(groups && Array.isArray(groups))) return [];
		return groups.flatMap(g => g?.items || []);
	}, [groups]);
	const filteredItems = useFilteredNavItems(allItems);

	return useMemo(() => {
		if (!(groups && Array.isArray(groups))) return [];
		const filteredSet = new Set(filteredItems.map(item => item.title));
		return groups
			.map(group => ({
				...group,
				items: filteredItems.filter(item =>
					group.items?.some(gi => gi.title === item.title && filteredSet.has(gi.title))
				)
			}))
			.filter(group => group.items.length > 0);
	}, [groups, filteredItems]);
}
