import type { Item, Location } from "../client/api.js";

export function escapeHtml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");
}

export function formatMoney(value: number): string {
	return new Intl.NumberFormat(undefined, { style: "currency", currency: "CAD" }).format(value);
}

export function renderItemCard(item: Item, locationName: string, grocery = false): string {
	const name = escapeHtml(item.name);
	return `
		<article class="item-card">
			<div class="item-heading">
				<div><strong>${name}</strong> (${escapeHtml(item.category)})<br>
				${item.quantity} ${escapeHtml(item.units)} · ${escapeHtml(locationName)}</div>
				<button type="button" data-action="edit-item" data-id="${item.id}" aria-label="Edit ${name}">Edit</button>
			</div>
			<div class="item-controls">
				<button type="button" data-action="change-quantity" data-id="${item.id}" data-change="-1" aria-label="Decrease ${name}" ${item.quantity === 0 ? "disabled" : ""}>-</button>
				<button type="button" data-action="change-quantity" data-id="${item.id}" data-change="1" aria-label="Increase ${name}">+</button>
				<span>Cost: ${formatMoney(item.quantity * item.price)}</span>
			</div>
			${grocery ? `<label><input type="checkbox" data-action="purchase-item" data-id="${item.id}" ${item.purchased ? "checked" : ""}> Purchased</label>` : ""}
		</article>
	`;
}

export function renderLocationCard(location: Location, itemCount: number): string {
	const name = escapeHtml(location.locationName);
	return `
		<article class="location-card">
			<button type="button" data-action="open-location" data-id="${location.locationID}">
				${name} (${escapeHtml(location.temperatureZone)}, ${itemCount})
			</button>
			<button type="button" data-action="edit-location" data-id="${location.locationID}" aria-label="Edit ${name}">Edit</button>
		</article>
	`;
}
