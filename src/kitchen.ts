import { assertWholeNumberAtLeast, Item, Location } from "./kitchenEntities.js";

export type { TemperatureZone } from "./kitchenEntities.js";
export { Item, Location } from "./kitchenEntities.js";

/**
 * The representation of an inventory of food items and their locations.
 *
 * Contains a map of items and a map of locations, as well as the next unused item ID and location ID.
 *
 * INVARIANTS:
 * - nextLocationID is positive
 * - nextItemID is positive
 * - all items have unique IDs
 * - all locations have unique IDs
 */
export class Inventory {
	private locations: Map<number, Location>;
	private items: Map<number, Item>;
	private nextLocationID: number; //next unused loc id
	private nextItemID: number; //next unused item id

	public constructor(nextLocationID = 1, nextItemID = 1) {
		assertWholeNumberAtLeast(nextLocationID, "nextLocationID", 1);
		assertWholeNumberAtLeast(nextItemID, "nextItemID", 1);
		this.locations = new Map<number, Location>();
		this.items = new Map<number, Item>();
		this.nextLocationID = nextLocationID;
		this.nextItemID = nextItemID;
	}

	public getLocations(): ReadonlyMap<number, Location> {
		return new Map(this.locations);
	}
	public getItems(): ReadonlyMap<number, Item> {
		return new Map(this.items);
	}
	public getNextLocationID(): number {
		return this.nextLocationID;
	}
	public getNextItemID(): number {
		return this.nextItemID;
	}

	public addItem(item: Item): boolean {
		if (!(item instanceof Item) || this.items.has(item.getId())) {
			return false;
		}
		this.items.set(item.getId(), item);
		if (item.getId() >= this.nextItemID) {
			this.nextItemID = item.getId() + 1;
		}
		return true;
	}

	public addLocation(location: Location): boolean {
		if (!(location instanceof Location) || this.locations.has(location.getLocationID())) {
			return false;
		}
		this.locations.set(location.getLocationID(), location);
		if (location.getLocationID() >= this.nextLocationID) {
			this.nextLocationID = location.getLocationID() + 1;
		}
		return true;
	}

	public itemById(id: number): Item | undefined {
		return this.items.get(id);
	}

	public removeItem(id: number): Item | undefined {
		assertWholeNumberAtLeast(id, "id", 1);
		const item = this.items.get(id);
		if (item === undefined) {
			return undefined;
		}
		this.items.delete(id);
		return item;
	}

	public removeLocation(id: number): Location | undefined {
		assertWholeNumberAtLeast(id, "locationID", 1);
		const location = this.locations.get(id);
		if (location === undefined) {
			return undefined;
		}
		this.locations.delete(id);
		return location;
	}

	public updateItem(item: Item): Item | undefined {
		if (!(item instanceof Item)) {
			return undefined;
		}
		const existing = this.items.get(item.getId());
		if (existing === undefined) {
			return undefined;
		}
		const updated = new Item(
			item.getName(),
			item.getId(),
			item.getLocationID(),
			item.getCategory(),
			item.getQuantity(),
			item.getPrice(),
			item.getUnits(),
			existing.getInteractions() + 1,
			item.getLowQuantityThreshold(),
			item.getExpirationDate(),
			item.getPurchased(),
		);
		this.items.set(updated.getId(), updated);
		return updated;
	}

	public updateLocation(location: Location): Location | undefined {
		if (!(location instanceof Location)) {
			return undefined;
		}
		const existing = this.locations.get(location.getLocationID());
		if (existing === undefined) {
			return undefined;
		}
		const updated = new Location(
			location.getLocationName(),
			location.getLocationID(),
			location.getTemperatureZone(),
			existing.getInteractions(),
		);
		this.locations.set(updated.getLocationID(), updated);
		return updated;
	}

	public recordInteraction(id: number): Item | undefined {
		assertWholeNumberAtLeast(id, "id", 1);
		const item = this.items.get(id);
		if (item === undefined) {
			return undefined;
		}
		item.incrementInteractions();
		return item;
	}

	public updateItemQuantity(id: number, quantity: number): Item | undefined {
		assertWholeNumberAtLeast(id, "id", 1);
		assertWholeNumberAtLeast(quantity, "quantity", 0);
		const item = this.items.get(id);
		if (item === undefined) {
			return undefined;
		}
		item.incrementInteractions();
		item.setQuantity(quantity);
		item.setPurchased(false);
		return item;
	}

	public markItemPurchased(id: number, purchased: boolean): Item | undefined {
		assertWholeNumberAtLeast(id, "id", 1);
		if (typeof purchased !== "boolean") {
			throw new Error("purchased must be a boolean");
		}
		const item = this.items.get(id);
		if (item === undefined) {
			return undefined;
		}
		item.incrementInteractions();
		item.setPurchased(purchased);
		return item;
	}

	public groceryList(): Item[] {
		return Array.from(this.items.values()).filter(
			(item) =>
				!item.getPurchased() &&
				(item.getQuantity() <= item.getLowQuantityThreshold() || item.getExpirationDate() < new Date()),
		);
	}

	public groceryCostEstimate(): { items: Item[]; totalCost: number } {
		const items = Array.from(this.items.values()).filter(
			(item) => item.getQuantity() <= item.getLowQuantityThreshold() || item.getExpirationDate() < new Date(),
		);
		return {
			items,
			totalCost: items.reduce((total, item) => total + item.getQuantity() * item.getPrice(), 0),
		};
	}

	public searchItems(input: string): Item[] {
		const query = input.trim().toLowerCase();
		if (query.length === 0) {
			return [];
		}
		return Array.from(this.items.values()).filter(
			(item) => item.getName().toLowerCase().includes(query) || item.getCategory().toLowerCase().includes(query),
		);
	}

	public searchItem(input: string): Item[] {
		const filtered = this.searchItems(input);
		if (filtered.length === 0) {
			throw new Error("No items found matching the input.");
		}
		return filtered;
	}

	public lowStockItems(): Item[] {
		const lowStock: Item[] = [];
		for (const item of this.items.values()) {
			if (item.getQuantity() <= item.getLowQuantityThreshold()) {
				lowStock.push(item);
			}
		}
		return lowStock;
	}

	public expiredItems(): Item[] {
		const expired: Item[] = [];
		const currentDate = new Date();
		for (const item of this.items.values()) {
			if (item.getExpirationDate() < currentDate) {
				expired.push(item);
			}
		}
		return expired;
	}

	public setItem(
		id: number,
		name: string,
		locationID: number,
		category: string,
		quantity: number,
		price: number,
		units: string,
		lowQuantityThreshold: number,
		expirationDate: Date,
	): Item {
		assertWholeNumberAtLeast(id, "id", 1);
		let item = null;
		for (const it of this.items.values()) {
			if (it.getId() === id) {
				item = it;
			}
		}
		if (item === null) {
			throw new Error("No matching items in the inventory.");
		}
		item = new Item(
			name,
			id,
			locationID,
			category,
			quantity,
			price,
			units,
			item.getInteractions(),
			lowQuantityThreshold,
			expirationDate,
			item.getPurchased(),
		);
		this.items.set(id, item);
		return item;
	}
}
