import { type HttpRequest, type HttpResponse, type Route, respond } from "./framework/router.js";
import {
	createItem,
	createLocation,
	deleteItem,
	deleteLocation,
	getItemById,
	getLocationById,
	groceryCostEstimate,
	groceryList,
	listItems,
	listLocations,
	markItemPurchased,
	recordInteraction,
	searchItems,
	updateItem,
	updateItemQuantity,
	updateLocation,
} from "./handlers.js";
import type { AppService } from "./service.js";

/**
 * The route table mapping routes to handlers. Routes are tried in order
 * and the first match is used. Add a row for each of your endpoints.
 */
export const routes: Route<AppService>[] = [
	{ method: "GET", pattern: "/items", handler: listItems },
	{ method: "GET", pattern: "/items/search", handler: searchItems },
	{ method: "GET", pattern: "/items/:id", handler: getItemById },
	{ method: "GET", pattern: "/locations", handler: listLocations },
	{ method: "GET", pattern: "/locations/:id", handler: getLocationById },
	{ method: "GET", pattern: "/grocery-list", handler: groceryList },
	{ method: "GET", pattern: "/grocery-list/cost-estimate", handler: groceryCostEstimate },
	{ method: "POST", pattern: "/items", handler: createItem },
	{ method: "POST", pattern: "/locations", handler: createLocation },
	{ method: "DELETE", pattern: "/items/:id", handler: deleteItem },
	{ method: "DELETE", pattern: "/locations/:id", handler: deleteLocation },
	{ method: "PUT", pattern: "/items/:id", handler: updateItem },
	{ method: "PUT", pattern: "/locations/:id", handler: updateLocation },
	{ method: "POST", pattern: "/items/:id/interactions", handler: recordInteraction },
	{ method: "PUT", pattern: "/items/:id/quantity", handler: updateItemQuantity },
	{ method: "PUT", pattern: "/items/:id/purchased", handler: markItemPurchased },
	{ method: "GET", pattern: "/health", handler: getHealth },
];

/**
 * An example handler: GET /health reports the service name. Replace it with
 * your own handlers. A handler checks the request, calls the model in
 * `service`, and returns a response.
 */
export function getHealth(_request: HttpRequest, service: AppService): HttpResponse {
	return respond(200, { ok: true, service: service.name });
}
