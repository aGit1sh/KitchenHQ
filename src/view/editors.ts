import type { Item, Location } from "../client/api.js";
import { escapeHtml } from "./inventory.js";

export function itemEditor(locations: Location[], item?: Item): string {
	const locationOptions = locations
		.map((location) => {
			const selected = item?.locationID === location.locationID ? "selected" : "";
			return `<option value="${location.locationID}" ${selected}>${escapeHtml(location.locationName)}</option>`;
		})
		.join("");
	return `
		<form class="editor-form" data-form="item" ${item ? `data-id="${item.id}"` : ""}>
			<div class="dialog-heading"><div><p class="eyebrow">${item ? `ITEM #${item.id}` : "ADD TO YOUR KITCHEN"}</p><h2 id="editor-title">${item ? "Edit item" : "Add an item"}</h2></div><button class="icon-button" type="button" data-action="close-editor" aria-label="Close">×</button></div>
			<div class="form-grid">
				<label class="form-field full">Item name<input name="name" required maxlength="100" placeholder="e.g. Rolled oats" value="${item ? escapeHtml(item.name) : ""}"></label>
				<label class="form-field">Storage location<select name="locationID" required>${locationOptions}</select></label>
				<label class="form-field">Category<input name="category" required maxlength="80" placeholder="e.g. Breakfast" value="${item ? escapeHtml(item.category) : ""}"></label>
				<label class="form-field">Quantity<input name="quantity" type="number" min="0" step="1" required value="${item ? item.quantity : 1}"></label>
				<label class="form-field">Units<input name="units" required maxlength="30" placeholder="e.g. bags" value="${item ? escapeHtml(item.units) : "each"}"></label>
				<label class="form-field">Price per unit ($)<input name="price" type="number" min="0" step="0.01" required value="${item ? item.price : 0}"></label>
				<label class="form-field">Alert me when quantity is at<input name="lowQuantityThreshold" type="number" min="1" step="1" required value="${item ? item.lowQuantityThreshold : 2}"></label>
				<label class="form-field">Expiration date<input name="expirationDate" type="date" required value="${item ? escapeHtml(item.expirationDate.slice(0, 10)) : ""}"></label>
				<label class="check-field full"><input name="purchased" type="checkbox" ${item?.purchased ? "checked" : ""}> Already purchased</label>
			</div>
			<div class="dialog-actions">
				${item ? `<button class="button button-danger-quiet" type="button" data-action="delete-item" data-id="${item.id}">Delete item</button>` : ""}
				<span></span><button class="button button-quiet" type="button" data-action="close-editor">Cancel</button><button class="button button-primary" type="submit">${item ? "Save changes" : "Add item"}</button>
			</div>
		</form>
	`;
}

export function locationEditor(location?: Location, itemCount = 0): string {
	return `
		<form class="editor-form" data-form="location" ${location ? `data-id="${location.locationID}"` : ""}>
			<div class="dialog-heading"><div><p class="eyebrow">${location ? `LOCATION #${location.locationID}` : "ORGANIZE YOUR HOME"}</p><h2 id="editor-title">${location ? "Edit location" : "Add a location"}</h2></div><button class="icon-button" type="button" data-action="close-editor" aria-label="Close">×</button></div>
			<div class="form-grid">
				<label class="form-field full">Location name<input name="locationName" required maxlength="80" placeholder="e.g. Pantry" value="${location ? escapeHtml(location.locationName) : ""}"></label>
				<label class="form-field full">Temperature zone<select name="temperatureZone" required><option value="Ambient" ${location?.temperatureZone === "Ambient" || !location ? "selected" : ""}>Room temperature</option><option value="Cold" ${location?.temperatureZone === "Cold" ? "selected" : ""}>Refrigerated</option><option value="Frozen" ${location?.temperatureZone === "Frozen" ? "selected" : ""}>Frozen</option></select></label>
			</div>
			<p class="form-help">Choose the storage conditions that best describe this place.</p>
			<div class="dialog-actions">
				${location ? `<button class="button button-danger-quiet" type="button" data-action="delete-location" data-id="${location.locationID}" ${itemCount > 0 ? 'disabled title="Move or delete its items first"' : ""}>Delete location</button>` : ""}
				<span></span><button class="button button-quiet" type="button" data-action="close-editor">Cancel</button><button class="button button-primary" type="submit">${location ? "Save changes" : "Add location"}</button>
			</div>
			${location && itemCount > 0 ? `<p class="form-help">This location contains ${itemCount} ${itemCount === 1 ? "item" : "items"}; move or delete them before deleting the location.</p>` : ""}
		</form>
	`;
}
