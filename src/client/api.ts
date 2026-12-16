import type { Result } from "../result.js";

export type TemperatureZone = "Cold" | "Frozen" | "Ambient";

export type Item = {
	name: string;
	id: number;
	locationID: number;
	category: string;
	quantity: number;
	price: number;
	units: string;
	interactions: number;
	lowQuantityThreshold: number;
	expirationDate: string;
	purchased: boolean;
};

export type Location = {
	locationName: string;
	locationID: number;
	temperatureZone: TemperatureZone;
	interactions: number;
};

export type ItemFields = Omit<Item, "id" | "interactions">;
export type NewItemFields = Omit<ItemFields, "price" | "purchased"> & { price?: number; purchased?: boolean };
export type LocationFields = Pick<Location, "locationName" | "temperatureZone">;
export type GroceryEstimate = { totalCost: number; items: Item[] };

type Fetcher = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
type Validator<T> = (value: unknown) => value is T;

export class ApiClient {
	public constructor(private readonly fetcher: Fetcher = globalThis.fetch.bind(globalThis)) {}

	public listItems(): Promise<Result<Item[], string>> {
		return this.get("/items", isItemArray);
	}

	public getItem(id: number): Promise<Result<Item, string>> {
		return this.get("/items/" + encodeURIComponent(String(id)), isItem);
	}

	public createItem(fields: NewItemFields): Promise<Result<Item, string>> {
		return this.send("POST", "/items", { ...fields, interactions: 0, purchased: fields.purchased ?? false }, isItem);
	}

	public updateItem(id: number, fields: ItemFields): Promise<Result<Item, string>> {
		return this.send("PUT", "/items/" + encodeURIComponent(String(id)), fields, isItem);
	}

	public deleteItem(id: number): Promise<Result<Item, string>> {
		return this.send("DELETE", "/items/" + encodeURIComponent(String(id)), undefined, isItem);
	}

	public searchItems(query: string): Promise<Result<Item[], string>> {
		return this.get("/items/search?q=" + encodeURIComponent(query), isItemArray);
	}

	public listLocations(): Promise<Result<Location[], string>> {
		return this.get("/locations", isLocationArray);
	}

	public getLocation(id: number): Promise<Result<Location, string>> {
		return this.get("/locations/" + encodeURIComponent(String(id)), isLocation);
	}

	public createLocation(fields: LocationFields): Promise<Result<Location, string>> {
		return this.send("POST", "/locations", { ...fields, interactions: 0 }, isLocation);
	}

	public updateLocation(id: number, fields: LocationFields): Promise<Result<Location, string>> {
		return this.send("PUT", "/locations/" + encodeURIComponent(String(id)), fields, isLocation);
	}

	public deleteLocation(id: number): Promise<Result<Location, string>> {
		return this.send("DELETE", "/locations/" + encodeURIComponent(String(id)), undefined, isLocation);
	}

	public getGroceryList(): Promise<Result<Item[], string>> {
		return this.get("/grocery-list", isItemArray);
	}

	public getCostEstimate(): Promise<Result<GroceryEstimate, string>> {
		return this.get("/grocery-list/cost-estimate", isGroceryEstimate);
	}

	public recordInteraction(id: number): Promise<Result<Item, string>> {
		return this.send("POST", "/items/" + encodeURIComponent(String(id)) + "/interactions", undefined, isItem);
	}

	public updateQuantity(id: number, quantity: number): Promise<Result<Item, string>> {
		return this.send("PUT", "/items/" + encodeURIComponent(String(id)) + "/quantity", { quantity }, isItem);
	}

	public setPurchased(id: number, purchased: boolean): Promise<Result<Item, string>> {
		return this.send("PUT", "/items/" + encodeURIComponent(String(id)) + "/purchased", { purchased }, isItem);
	}

	public health(): Promise<Result<{ ok: true; service: string }, string>> {
		return this.get("/health", isHealth);
	}

	private get<T>(path: string, validator: Validator<T>): Promise<Result<T, string>> {
		return this.send("GET", path, undefined, validator);
	}

	private async send<T>(
		method: string,
		path: string,
		body: unknown,
		validator: Validator<T>,
	): Promise<Result<T, string>> {
		try {
			const response = await this.fetcher(path, {
				method,
				headers: body === undefined ? undefined : { "Content-Type": "application/json" },
				body: body === undefined ? undefined : JSON.stringify(body),
			});
			let value: unknown;
			try {
				value = await response.json();
			} catch {
				value = undefined;
			}
			if (!response.ok) {
				return { ok: false, error: serverMessage(value) ?? `Request failed (${response.status}).` };
			}
			if (!validator(value)) {
				return { ok: false, error: "The server returned a response in an unexpected format." };
			}
			return { ok: true, value };
		} catch (error) {
			return { ok: false, error: "Could not reach the server: " + errorMessage(error) };
		}
	}
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSafeIntegerAtLeast(value: unknown, minimum: number): value is number {
	return typeof value === "number" && Number.isSafeInteger(value) && value >= minimum;
}

function isItem(value: unknown): value is Item {
	return (
		isRecord(value) &&
		typeof value.name === "string" &&
		isSafeIntegerAtLeast(value.id, 1) &&
		isSafeIntegerAtLeast(value.locationID, 1) &&
		typeof value.category === "string" &&
		isSafeIntegerAtLeast(value.quantity, 0) &&
		typeof value.price === "number" &&
		Number.isFinite(value.price) &&
		value.price >= 0 &&
		typeof value.units === "string" &&
		isSafeIntegerAtLeast(value.interactions, 0) &&
		isSafeIntegerAtLeast(value.lowQuantityThreshold, 1) &&
		typeof value.expirationDate === "string" &&
		Number.isFinite(Date.parse(value.expirationDate)) &&
		typeof value.purchased === "boolean"
	);
}

function isItemArray(value: unknown): value is Item[] {
	return Array.isArray(value) && value.every(isItem);
}

function isLocation(value: unknown): value is Location {
	return (
		isRecord(value) &&
		typeof value.locationName === "string" &&
		isSafeIntegerAtLeast(value.locationID, 1) &&
		(value.temperatureZone === "Cold" || value.temperatureZone === "Frozen" || value.temperatureZone === "Ambient") &&
		isSafeIntegerAtLeast(value.interactions, 0)
	);
}

function isLocationArray(value: unknown): value is Location[] {
	return Array.isArray(value) && value.every(isLocation);
}

function isGroceryEstimate(value: unknown): value is GroceryEstimate {
	return (
		isRecord(value) &&
		typeof value.totalCost === "number" &&
		Number.isFinite(value.totalCost) &&
		value.totalCost >= 0 &&
		isItemArray(value.items)
	);
}

function isHealth(value: unknown): value is { ok: true; service: string } {
	return isRecord(value) && value.ok === true && typeof value.service === "string";
}

function serverMessage(value: unknown): string | undefined {
	if (!isRecord(value) || typeof value.error !== "string" || value.error.trim() === "") {
		return undefined;
	}
	return value.error;
}

function errorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}
