import { strict as assert } from "node:assert";

export type TemperatureZone = "Cold" | "Frozen" | "Ambient";

export class Item {
	private name: string;
	private id: number;
	private locationID: number;
	private category: string;
	private quantity: number;
	private units: string;
	private price: number;
	private interactions: number;
	private lowQuantityThreshold: number;
	private expirationDate: Date;
	private purchased: boolean;

	public constructor(
		name: string,
		id: number,
		locationID: number,
		category: string,
		quantity: number,
		price: number,
		units: string,
		interactions: number,
		lowQuantityThreshold: number,
		expirationDate: Date,
		purchased = false,
	) {
		assertWholeNumberAtLeast(id, "id", 1);
		assertWholeNumberAtLeast(locationID, "locationID", 1);
		assertWholeNumberAtLeast(quantity, "quantity", 0);
		assertWholeNumberAtLeast(interactions, "interactions", 0);
		assertWholeNumberAtLeast(lowQuantityThreshold, "lowQuantityThreshold", 1);
		assert(Number.isFinite(price) && price >= 0, "price must be nonnegative");
		assert(typeof name === "string", "name must be a string");
		assert(typeof category === "string", "category must be a string");
		assert(typeof units === "string", "units must be a string");
		assert(
			expirationDate instanceof Date && Number.isFinite(expirationDate.getTime()),
			"expirationDate must be a valid date",
		);
		assert(typeof purchased === "boolean", "purchased must be a boolean");

		this.name = name;
		this.id = id;
		this.locationID = locationID;
		this.category = category;
		this.quantity = quantity;
		this.price = price;
		this.units = units;
		this.interactions = interactions;
		this.lowQuantityThreshold = lowQuantityThreshold;
		this.expirationDate = new Date(expirationDate.getTime());
		this.purchased = purchased;
	}

	public getName(): string {
		return this.name;
	}
	public getId(): number {
		return this.id;
	}
	public getLocationID(): number {
		return this.locationID;
	}
	public getCategory(): string {
		return this.category;
	}
	public getQuantity(): number {
		return this.quantity;
	}
	public getPrice(): number {
		return this.price;
	}
	public getUnits(): string {
		return this.units;
	}
	public getInteractions(): number {
		return this.interactions;
	}
	public getLowQuantityThreshold(): number {
		return this.lowQuantityThreshold;
	}
	public getExpirationDate(): Date {
		return new Date(this.expirationDate.getTime());
	}
	public getPurchased(): boolean {
		return this.purchased;
	}
	public setQuantity(quantity: number): void {
		assertWholeNumberAtLeast(quantity, "quantity", 0);
		this.quantity = quantity;
	}
	public setPurchased(purchased: boolean): void {
		assert(typeof purchased === "boolean", "purchased must be a boolean");
		this.purchased = purchased;
	}
	public incrementInteractions(): void {
		assert(this.interactions < Number.MAX_SAFE_INTEGER, "interactions cannot exceed the maximum safe integer");
		this.interactions += 1;
	}
}

export class Location {
	private locationName: string;
	private locationID: number;
	private temperatureZone: TemperatureZone;
	private interactions: number;

	public constructor(locationName: string, locationID: number, temperatureZone: TemperatureZone, interactions: number) {
		assertWholeNumberAtLeast(locationID, "locationID", 1);
		assertWholeNumberAtLeast(interactions, "interactions", 0);
		assert(typeof locationName === "string", "locationName must be a string");
		assert(isTemperatureZone(temperatureZone), "temperatureZone must be Cold, Frozen, or Ambient");

		this.locationName = locationName;
		this.locationID = locationID;
		this.temperatureZone = temperatureZone;
		this.interactions = interactions;
	}

	public getLocationName(): string {
		return this.locationName;
	}

	public getLocationID(): number {
		return this.locationID;
	}

	public getTemperatureZone(): TemperatureZone {
		return this.temperatureZone;
	}

	public getInteractions(): number {
		return this.interactions;
	}
}

export function assertWholeNumberAtLeast(value: number, name: string, minimum: number): void {
	assert(Number.isSafeInteger(value), name + " must be a whole number");
	assert(value >= minimum, minimum > 0 ? name + " must be positive" : name + " must be nonnegative");
}

function isTemperatureZone(value: unknown): value is TemperatureZone {
	return value === "Cold" || value === "Frozen" || value === "Ambient";
}
