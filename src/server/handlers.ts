import { fail, type HttpRequest, type HttpResponse, respond } from "./framework/router.js";
import { saveInventory, serializeItem, serializeLocation } from "./persistence.js";
import type { AppService } from "./service.js";
import { parseItem, parseLocation, wholeNumberAbove } from "./validate.js";

export function listItems(_request: HttpRequest, service: AppService): HttpResponse {
	const items = Array.from(service.inventory.getItems().values());
	items.sort((first, second) => second.getInteractions() - first.getInteractions() || first.getId() - second.getId());
	return respond(200, items.map(serializeItem));
}

export function getItemById(request: HttpRequest, service: AppService): HttpResponse {
	const id = parseId(request.params.id, "id");
	if (!id.ok) {
		return fail(400, id.error);
	}
	const item = service.inventory.itemById(id.value);
	if (item === undefined) {
		return fail(404, "No item with ID " + id.value);
	}
	return respond(200, serializeItem(item));
}

export function listLocations(_request: HttpRequest, service: AppService): HttpResponse {
	const locations = Array.from(service.inventory.getLocations().values());
	locations.sort((a, b) => a.getLocationID() - b.getLocationID());
	return respond(200, locations.map(serializeLocation));
}

export function getLocationById(request: HttpRequest, service: AppService): HttpResponse {
	const id = parseId(request.params.id, "locationID");
	if (!id.ok) {
		return fail(400, id.error);
	}
	const location = service.inventory.getLocations().get(id.value);
	if (location === undefined) {
		return fail(404, "No location with ID " + id.value);
	}
	return respond(200, serializeLocation(location));
}

export async function deleteItem(request: HttpRequest, service: AppService): Promise<HttpResponse> {
	const id = itemId(request.params.id);
	if (!id.ok) {
		return fail(400, id.error);
	}
	const item = service.inventory.removeItem(id.value);
	if (item === undefined) {
		return fail(404, "No item with ID " + id.value);
	}
	const saved = await saveInventory(service.filePath, service.inventory);
	if (!saved.ok) {
		return fail(500, saved.error);
	}
	return respond(200, serializeItem(item));
}

export async function deleteLocation(request: HttpRequest, service: AppService): Promise<HttpResponse> {
	const id = parseId(request.params.id, "locationID");
	if (!id.ok) {
		return fail(400, id.error);
	}
	const location = service.inventory.removeLocation(id.value);
	if (location === undefined) {
		return fail(404, "No location with ID " + id.value);
	}
	const saved = await saveInventory(service.filePath, service.inventory);
	if (!saved.ok) {
		return fail(500, saved.error);
	}
	return respond(200, serializeLocation(location));
}

export async function updateItem(request: HttpRequest, service: AppService): Promise<HttpResponse> {
	const id = itemId(request.params.id);
	if (!id.ok) {
		return fail(400, id.error);
	}
	const existing = service.inventory.itemById(id.value);
	if (existing === undefined) {
		return fail(404, "No item with ID " + id.value);
	}
	const body = request.body;
	if (typeof body !== "object" || body === null || Array.isArray(body)) {
		return fail(400, "body must be an item object");
	}
	const parsed = parseItem({ ...body, interactions: existing.getInteractions() }, id.value);
	if (!parsed.ok) {
		return fail(400, parsed.error);
	}
	const updated = service.inventory.updateItem(parsed.value);
	if (updated === undefined) {
		return fail(404, "No item with ID " + id.value);
	}
	const saved = await saveInventory(service.filePath, service.inventory);
	if (!saved.ok) {
		return fail(500, saved.error);
	}
	return respond(200, serializeItem(updated));
}

export async function updateLocation(request: HttpRequest, service: AppService): Promise<HttpResponse> {
	const id = parseId(request.params.id, "locationID");
	if (!id.ok) {
		return fail(400, id.error);
	}
	const existing = service.inventory.getLocations().get(id.value);
	if (existing === undefined) {
		return fail(404, "No location with ID " + id.value);
	}
	const body = request.body;
	if (typeof body !== "object" || body === null || Array.isArray(body)) {
		return fail(400, "body must be a location object");
	}
	const parsed = parseLocation({ ...body, interactions: existing.getInteractions() }, id.value);
	if (!parsed.ok) {
		return fail(400, parsed.error);
	}
	const updated = service.inventory.updateLocation(parsed.value);
	if (updated === undefined) {
		return fail(404, "No location with ID " + id.value);
	}
	const saved = await saveInventory(service.filePath, service.inventory);
	if (!saved.ok) {
		return fail(500, saved.error);
	}
	return respond(200, serializeLocation(updated));
}

export async function createItem(request: HttpRequest, service: AppService): Promise<HttpResponse> {
	const parsed = parseItem(request.body, service.inventory.getNextItemID());
	if (!parsed.ok) {
		return fail(400, parsed.error);
	}
	if (!service.inventory.addItem(parsed.value)) {
		return fail(409, "An item with that ID already exists.");
	}
	const saved = await saveInventory(service.filePath, service.inventory);
	if (!saved.ok) {
		return fail(500, saved.error);
	}
	return respond(201, serializeItem(parsed.value));
}

export async function createLocation(request: HttpRequest, service: AppService): Promise<HttpResponse> {
	const body = request.body;
	const hasLocationID = typeof body === "object" && body !== null && !Array.isArray(body) && "locationID" in body;
	const parsed = hasLocationID ? parseLocation(body) : parseLocation(body, service.inventory.getNextLocationID());
	if (!parsed.ok) {
		return fail(400, parsed.error);
	}
	if (!service.inventory.addLocation(parsed.value)) {
		return fail(409, "A location with that ID already exists.");
	}
	const saved = await saveInventory(service.filePath, service.inventory);
	if (!saved.ok) {
		return fail(500, saved.error);
	}
	return respond(201, serializeLocation(parsed.value));
}

export function searchItems(request: HttpRequest, service: AppService): HttpResponse {
	const query = request.query.q;
	if (query === undefined || query.trim() === "") {
		return fail(400, "q is required");
	}
	const matches = service.inventory.searchItems(query);
	if (matches.length === 0) {
		return fail(404, "No items found matching the input.");
	}
	return respond(200, matches.map(serializeItem));
}

export function groceryCostEstimate(_request: HttpRequest, service: AppService): HttpResponse {
	const estimate = service.inventory.groceryCostEstimate();
	return respond(200, {
		totalCost: estimate.totalCost,
		items: estimate.items.map(serializeItem),
	});
}

export function groceryList(_request: HttpRequest, service: AppService): HttpResponse {
	return respond(200, service.inventory.groceryList().map(serializeItem));
}

export async function recordInteraction(request: HttpRequest, service: AppService): Promise<HttpResponse> {
	const id = itemId(request.params.id);
	if (!id.ok) {
		return fail(400, id.error);
	}
	const item = service.inventory.recordInteraction(id.value);
	if (item === undefined) {
		return fail(404, "No item with ID " + id.value);
	}
	const saved = await saveInventory(service.filePath, service.inventory);
	if (!saved.ok) {
		return fail(500, saved.error);
	}
	return respond(200, serializeItem(item));
}

export async function updateItemQuantity(request: HttpRequest, service: AppService): Promise<HttpResponse> {
	const id = itemId(request.params.id);
	if (!id.ok) {
		return fail(400, id.error);
	}
	const body = request.body;
	if (typeof body !== "object" || body === null || Array.isArray(body) || !("quantity" in body)) {
		return fail(400, "body must be { quantity: number }");
	}
	const quantity = wholeNumberAbove(body.quantity, "quantity", 0);
	if (!quantity.ok) {
		return fail(400, quantity.error);
	}
	const item = service.inventory.updateItemQuantity(id.value, quantity.value);
	if (item === undefined) {
		return fail(404, "No item with ID " + id.value);
	}
	const saved = await saveInventory(service.filePath, service.inventory);
	if (!saved.ok) {
		return fail(500, saved.error);
	}
	return respond(200, serializeItem(item));
}

export async function markItemPurchased(request: HttpRequest, service: AppService): Promise<HttpResponse> {
	const id = itemId(request.params.id);
	if (!id.ok) {
		return fail(400, id.error);
	}
	const body = request.body;
	if (typeof body !== "object" || body === null || Array.isArray(body) || !("purchased" in body)) {
		return fail(400, "body must be { purchased: boolean }");
	}
	if (typeof body.purchased !== "boolean") {
		return fail(400, "purchased must be a boolean");
	}

	const item = service.inventory.markItemPurchased(id.value, body.purchased);
	if (item === undefined) {
		return fail(404, "No item with ID " + id.value);
	}
	const saved = await saveInventory(service.filePath, service.inventory);
	if (!saved.ok) {
		return fail(500, saved.error);
	}
	return respond(200, serializeItem(item));
}

function itemId(value: string): { ok: true; value: number } | { ok: false; error: string } {
	return parseId(value, "id");
}

function parseId(value: string | undefined, name: string): { ok: true; value: number } | { ok: false; error: string } {
	const parsed = wholeNumberAbove(Number(value), name, 1);
	if (!parsed.ok) {
		return { ok: false, error: name + " must be a positive whole number" };
	}
	return parsed;
}
