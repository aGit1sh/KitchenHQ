import type { GroceryEstimate, Item, Location } from "../client/api.js";
import { escapeHtml, formatMoney, renderItemCard, renderLocationCard } from "./inventory.js";

type LocationName = (id: number) => string;
export type ItemSort = "popular" | "name" | "quantity" | "price";

export function homePage(locations: Location[], items: Item[]): string {
	const cards = locations
		.map((location) => {
			const count = items.filter((item) => item.locationID === location.locationID).length;
			return renderLocationCard(location, count);
		})
		.join("");
	return `
		<h1>Locations</h1>
		<button class="button" type="button" data-action="create-location">Add location</button>
		<div class="location-grid">${cards || "<p>No locations yet.</p>"}</div>
	`;
}

export function inventoryPage(
	items: Item[],
	locations: Location[],
	activeLocationId: number | undefined,
	searchResults: Item[] | undefined,
	searchQuery: string,
	locationName: LocationName,
	sort: ItemSort,
): string {
	const visible =
		searchResults ??
		(activeLocationId === undefined ? items : items.filter((item) => item.locationID === activeLocationId));
	const title =
		searchResults !== undefined
			? "Search results"
			: activeLocationId === undefined
				? "All items"
				: locationName(activeLocationId);
	const sorted = sortItems(visible, sort);
	return `
		${activeLocationId === undefined ? "" : '<button type="button" data-action="navigate" data-view="home">Back to locations</button>'}
		<h1>${escapeHtml(title)}</h1>
		<button class="button" type="button" data-action="create-item" ${locations.length === 0 ? "disabled" : ""}>Add item</button>
		<form class="search-bar" data-form="search">
			<label>Search name or category <input name="query" type="search" value="${escapeHtml(searchQuery)}"></label>
			<button class="button" type="submit">Search</button>
			${searchResults === undefined ? "" : '<button class="button" type="button" data-action="clear-search">Clear</button>'}
		</form>
		<label class="sort-control">Sort items
			<select data-action="sort-items">
				<option value="popular" ${sort === "popular" ? "selected" : ""}>Most used</option>
				<option value="name" ${sort === "name" ? "selected" : ""}>Name</option>
				<option value="quantity" ${sort === "quantity" ? "selected" : ""}>Quantity</option>
				<option value="price" ${sort === "price" ? "selected" : ""}>Price</option>
			</select>
		</label>
		<section class="item-grid">${sorted.map((item) => renderItemCard(item, locationName(item.locationID))).join("") || "<p>No items found.</p>"}</section>
	`;
}

export function groceryPage(
	items: Item[],
	estimate: GroceryEstimate | undefined,
	loading: boolean,
	locationName: LocationName,
): string {
	if (estimate === undefined) {
		return loading
			? "<p>Loading grocery list…</p>"
			: '<p>Could not load grocery list. <button data-action="reload-grocery">Try again</button></p>';
	}
	return `
		<h1>Grocery list</h1>
		<p>Estimated cost: <strong>${formatMoney(estimate.totalCost)}</strong></p>
		<section class="item-grid">${items.map((item) => renderItemCard(item, locationName(item.locationID), true)).join("") || "<p>No items to buy.</p>"}</section>
	`;
}

export function sortItems(items: Item[], sort: ItemSort): Item[] {
	return [...items].sort((a, b) => {
		if (sort === "name") return a.name.localeCompare(b.name) || a.id - b.id;
		if (sort === "quantity") return a.quantity - b.quantity || a.id - b.id;
		if (sort === "price") return b.price - a.price || a.id - b.id;
		return b.interactions - a.interactions || a.id - b.id;
	});
}
