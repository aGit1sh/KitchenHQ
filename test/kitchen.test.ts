import { describe, expect, test } from "vitest";
import { Inventory, Item, Location } from "../src/kitchen.js";

describe("Tests for Item", () => {
	test("negative id", () => {
		expect(() => {
			new Item("Bread", -1, 1, "Bakery", 1, 3, "loaves", 0, 1, new Date(2026, 0, 0));
		}).toThrow("id must be positive");
	});

	test("0 id", () =>
		expect(() => {
			new Item("Bread", 0, 1, "Bakery", 1, 3, "loaves", 0, 1, new Date(2026, 0, 0));
		}).toThrow("id must be positive"));

	test("negative quantity", () =>
		expect(() => {
			new Item("Bread", 1, 1, "Bakery", -1, 3, "loaves", 0, 1, new Date(2026, 0, 0));
		}).toThrow("quantity must be nonnegative"));

	test("negative interactions", () =>
		expect(() => {
			new Item("Bread", 1, 1, "Bakery", 1, 3, "loaves", -1, 1, new Date(2026, 0, 0));
		}).toThrow("interactions must be nonnegative"));

	test("negative lowQuantityThreshold", () =>
		expect(() => {
			new Item("Bread", 1, 1, "Bakery", 1, 3, "loaves", 0, -1, new Date(2026, 0, 0));
		}).toThrow("lowQuantityThreshold must be positive"));

	test("0 lowQuantityThreshold", () =>
		expect(() => {
			new Item("Bread", 1, 1, "Bakery", 1, 3, "loaves", 0, 0, new Date(2026, 0, 0));
		}).toThrow("lowQuantityThreshold must be positive"));

	test("Negative price", () =>
		expect(() => {
			new Item("Bread", 1, 1, "Bakery", 1, -1, "loaves", 0, 1, new Date(2026, 0, 0));
		}).toThrow("price must be nonnegative"));

	test("rejects an invalid expiration date", () => {
		expect(() => new Item("Bread", 1, 1, "Bakery", 1, 3, "loaves", 0, 1, new Date(Number.NaN))).toThrow(
			"expirationDate",
		);
	});

	test("copies expiration dates so external mutation cannot break the item", () => {
		const date = new Date(2026, 0, 1);
		const item = new Item("Bread", 1, 1, "Bakery", 1, 3, "loaves", 0, 1, date);
		date.setTime(1);
		const returnedDate = item.getExpirationDate();
		returnedDate.setTime(321);

		expect(item.getExpirationDate().getTime()).to.equal(1767254400000);
	});

	test("requires purchased status to be boolean on construction and update", () => {
		expect(() => new Item("Bread", 1, 1, "Bakery", 1, 3, "loaves", 0, 1, new Date(2026, 0, 1), 1 as never)).toThrow(
			"purchased must be a boolean",
		);
		const item = new Item("Bread", 1, 1, "Bakery", 1, 3, "loaves", 0, 1, new Date(2026, 0, 1));
		expect(() => item.setPurchased(1 as never)).toThrow("purchased must be a boolean");
		expect(item.getPurchased()).to.equal(false);
	});

	test("Correct Item creation", () =>
		expect(new Item("Bread", 1, 1, "Bakery", 1, 3, "loaves", 0, 1, new Date(2026, 0, 0))).to.deep.equal({
			name: "Bread",
			id: 1,
			locationID: 1,
			category: "Bakery",
			quantity: 1,
			units: "loaves",
			interactions: 0,
			lowQuantityThreshold: 1,
			expirationDate: new Date(2026, 0, 0),
			price: 3,
			purchased: false,
		}));
});

describe("Tests for Location", () => {
	test("negative locationID", () =>
		expect(() => new Location("Warehouse", -1, "Cold", 0)).toThrow("locationID must be positive"));

	test("0 locationID", () =>
		expect(() => new Location("Warehouse", 0, "Ambient", 0)).toThrow("locationID must be positive"));

	test("negative interactions", () =>
		expect(() => new Location("Warehouse", 1, "Frozen", -1)).toThrow("interactions must be nonnegative"));

	test("Correct Location creation", () =>
		expect(new Location("Warehouse", 1, "Cold", 0)).to.deep.equal({
			locationName: "Warehouse",
			locationID: 1,
			temperatureZone: "Cold",
			interactions: 0,
		}));
});

describe("Tests for Inventory", () => {
	test("Correct Inventory creation", () => {
		const inventory = new Inventory();
		expect(inventory.getLocations().size).to.equal(0);
		expect(inventory.getItems().size).to.equal(0);
		expect(inventory.getNextLocationID()).to.equal(1);
		expect(inventory.getNextItemID()).to.equal(1);
	});
});

describe("Tests for searchItem", () => {
	test("Search for existing item", () => {
		const inventory = new Inventory();
		const itemResult = new Item("Bread", 1, 1, "Bakery", 10, 3, "loaves", 0, 1, new Date(2026, 0, 0));
		inventory.addItem(itemResult);
		const searchResult = inventory.searchItem("Bread");
		expect(searchResult.length).to.equal(1);
		expect(searchResult[0].getName()).to.equal("Bread");
	});

	test("Search for non-existing item", () => {
		const inventory = new Inventory();
		expect(() => inventory.searchItem("Milk")).toThrow("No items found matching the input.");
	});

	test("Search with empty input", () => {
		const inventory = new Inventory();
		const itemResult = new Item("Bread", 1, 1, "Bakery", 10, 3, "loaves", 0, 1, new Date(2026, 0, 0));
		inventory.addItem(itemResult);
		expect(() => inventory.searchItem("")).toThrow("No items found matching the input.");
	});

	test("Search with category input", () => {
		const inventory = new Inventory();
		const itemResult = new Item("Bread", 1, 1, "Bakery", 10, 3, "loaves", 0, 1, new Date(2026, 0, 0));
		inventory.addItem(itemResult);
		const searchResult = inventory.searchItem("Bakery");
		expect(searchResult.length).to.equal(1);
	});
	test("Search with input that doesn't match", () => {
		const inventory = new Inventory();
		const itemResult = new Item("Bread", 1, 1, "Bakery", 10, 3, "loaves", 0, 1, new Date(2026, 0, 0));
		inventory.addItem(itemResult);
		expect(() => inventory.searchItem("Braed")).toThrow("No items found matching the input.");
	});
});

describe("Tests for lowStockItems", () => {
	test("No low stock items", () => {
		const inventory = new Inventory();
		const itemResult = new Item("Bread", 1, 1, "Bakery", 10, 3, "loaves", 0, 1, new Date(2026, 0, 0));
		inventory.addItem(itemResult);
		const lowStock = inventory.lowStockItems();
		expect(lowStock.length).to.equal(0);
	});

	test("Some low stock items", () => {
		const inventory = new Inventory();
		const itemResult = new Item("Bread", 1, 1, "Bakery", 1, 1, "loaves", 0, 1, new Date(2026, 0, 0));
		const itemResult2 = new Item("Milk", 2, 1, "Dairy", 0, 5, "jugs", 0, 1, new Date(2026, 0, 0));
		inventory.addItem(itemResult);
		inventory.addItem(itemResult2);
		const lowStock = inventory.lowStockItems();
		expect(inventory.getItems().size).to.equal(2);
		expect(lowStock.length).to.equal(2);
	});
});

describe("Tests for expiredItems", () => {
	test("No expired items", () => {
		const inventory = new Inventory();
		const itemResult = new Item("Bread", 1, 1, "Bakery", 10, 3, "loaves", 0, 1, new Date(2026, 12, 0));
		inventory.addItem(itemResult);
		const expired = inventory.expiredItems();
		expect(expired.length).to.equal(0);
	});

	test("Some expired items", () => {
		const inventory = new Inventory();
		const itemResult = new Item("Bread", 1, 1, "Bakery", 1, 1, "loaves", 0, 1, new Date(2026, 12, 0));
		const itemResult2 = new Item("Milk", 2, 1, "Dairy", 0, 5, "jugs", 0, 1, new Date(2026, 0, 0));
		inventory.addItem(itemResult);
		inventory.addItem(itemResult2);
		const expired = inventory.expiredItems();
		expect(inventory.getItems().size).to.equal(2);
		expect(expired.length).to.equal(1);
	});
});

describe("Tests for setItem", () => {
	//since new Item works in the tests above, we do not need to test all possible invariant violations of this function
	//we will just test that seItem reports the same error as new Item when an invariant is violated
	const inventory = new Inventory();
	const itemResult = new Item("Bread", 1, 1, "Bakery", 1, 1, "loaves", 0, 1, new Date(2026, 12, 0));
	const itemResult2 = new Item("Milk", 2, 1, "Dairy", 0, 5, "jugs", 0, 1, new Date(2026, 0, 0));
	inventory.addItem(itemResult);
	inventory.addItem(itemResult2);
	test("Set with invalid item params", () => {
		expect(() => {
			inventory.setItem(2, "Bagel", 1, "Bakery", 1, 4, "units", 0, new Date(2026, 0, 0));
		}).toThrow("lowQuantityThreshold must be positive");
		expect(inventory.getItems().size).to.equal(2);
	});
	test("Set with not matching id", () => {
		expect(() => {
			inventory.setItem(4, "Bagel", 1, "Bakery", 1, 4, "units", 0, new Date(2026, 0, 0));
		}).to.throw("No matching items in the inventory.");
		expect(inventory.getItems().size).to.equal(2);
	});
	test("Valid set", () => {
		const setResult = inventory.setItem(2, "Bagel", 1, "Bakery", 1, 4, "units", 1, new Date(2026, 0, 0));
		expect(setResult).to.deep.equal({
			category: "Bakery",
			expirationDate: new Date(2026, 0, 0),
			id: 2,
			interactions: 0,
			locationID: 1,
			lowQuantityThreshold: 1,
			name: "Bagel",
			price: 4,
			quantity: 1,
			units: "units",
			purchased: false,
		});
		const newItem = inventory.getItems().get(2);
		if (newItem) {
			expect(newItem.getName()).to.equal("Bagel");
		}
	});
});

describe("Whole-number and remaining model invariants", () => {
	test.each([
		["fractional id", 1.5, 1, 1, 3, 0, 1, new Date(2026, 0, 1), "id"],
		["unsafe id", Number.MAX_SAFE_INTEGER + 1, 1, 1, 3, 0, 1, new Date(2026, 0, 1), "id"],
		["fractional locationID", 1, 1.5, 1, 3, 0, 1, new Date(2026, 0, 1), "locationID"],
		["fractional quantity", 1, 1, 1.5, 3, 0, 1, new Date(2026, 0, 1), "quantity"],
		["fractional interactions", 1, 1, 1, 3, 0.5, 1, new Date(2026, 0, 1), "interactions"],
		["fractional threshold", 1, 1, 1, 3, 0, 1.5, new Date(2026, 0, 1), "lowQuantityThreshold"],
	] as const)("rejects %s", (_case, id, locationID, quantity, price, interactions, threshold, date, message) => {
		expect(
			() => new Item("Bread", id, locationID, "Bakery", quantity, price, "loaves", interactions, threshold, date),
		).toThrow(message);
	});

	test("rejects invalid price %s", () => {
		expect(() => new Item("Bread", 1, 1, "Bakery", 1, -0.01, "loaves", 0, 1, new Date(2026, 0, 1))).toThrow("price");
	});

	test.each([-0.01, 1.25])("rejects invalid quantity %s in updates", (quantity) => {
		const item = new Item("Bread", 1, 1, "Bakery", 1, 3, "loaves", 0, 1, new Date(2026, 0, 1));
		const inventory = new Inventory();
		inventory.addItem(item);

		expect(() => item.setQuantity(quantity)).toThrow("quantity");
		expect(() => inventory.updateItemQuantity(1, quantity)).toThrow("quantity");
		expect(item.getQuantity()).to.equal(1);
	});

	test.each(["Hot", "", "cold"] as const)("rejects an invalid temperature zone %s", (zone) => {
		expect(() => new Location("Storage", 1, zone as never, 0)).toThrow("temperatureZone");
	});

	test.each([
		["fractional location id", 1.5, 0],
		["negative interactions", 1, -1],
		["fractional interactions", 1, 1.5],
	] as const)("rejects location invariant violation: %s", (_case, id, interactions) => {
		expect(() => new Location("Storage", id, "Ambient", interactions)).toThrow();
	});

	test("rejects invalid inventory counters and prevents duplicate identities", () => {
		expect(() => new Inventory(0, 1)).toThrow("nextLocationID");
		expect(() => new Inventory(1.5, 1)).toThrow("nextLocationID");
		expect(() => new Inventory(1, -1)).toThrow("nextItemID");

		const inventory = new Inventory();
		const item = new Item("Bread", 1, 1, "Bakery", 1, 3, "loaves", 0, 1, new Date(2026, 0, 1));
		const location = new Location("Storage", 1, "Ambient", 0);
		expect(inventory.addItem(item)).to.equal(true);
		expect(inventory.addItem(item)).to.equal(false);
		expect(inventory.addLocation(location)).to.equal(true);
		expect(inventory.addLocation(location)).to.equal(false);
		expect(inventory.getNextItemID()).to.equal(2);
		expect(inventory.getNextLocationID()).to.equal(2);
	});

	test("does not allow callers to bypass item and location validation through map getters", () => {
		const inventory = new Inventory();
		const item = new Item("Bread", 1, 1, "Bakery", 1, 3, "loaves", 0, 1, new Date(2026, 0, 1));
		const location = new Location("Storage", 1, "Ambient", 0);
		(inventory.getItems() as Map<number, Item>).set(1, item);
		(inventory.getLocations() as Map<number, Location>).set(1, location);
		expect(inventory.getItems().size).to.equal(0);
		expect(inventory.getLocations().size).to.equal(0);
	});

	test("failed item replacement preserves the previous valid item", () => {
		const inventory = new Inventory();
		const original = new Item("Bread", 1, 1, "Bakery", 2, 3, "loaves", 0, 1, new Date(2026, 0, 1));
		inventory.addItem(original);

		expect(() =>
			inventory.setItem(1, "Invalid bread", 1.5, "Bakery", 4, -1, "loaves", 1, new Date(2026, 0, 1)),
		).toThrow();
		expect(inventory.itemById(1)).toBe(original);
	});

	test("rejects interaction counter overflow without changing its value", () => {
		const inventory = new Inventory();
		const item = new Item("Bread", 1, 1, "Bakery", 1, 3, "loaves", Number.MAX_SAFE_INTEGER, 1, new Date(2026, 0, 1));
		inventory.addItem(item);

		expect(() => inventory.recordInteraction(1)).toThrow("maximum safe integer");
		expect(item.getInteractions()).to.equal(Number.MAX_SAFE_INTEGER);
	});

	test("failed quantity update at interaction limit leaves item unchanged", () => {
		const inventory = new Inventory();
		const item = new Item("Bread", 1, 1, "Bakery", 1, 3, "loaves", Number.MAX_SAFE_INTEGER, 1, new Date(2026, 0, 1));
		inventory.addItem(item);

		expect(() => inventory.updateItemQuantity(1, 5)).toThrow("maximum safe integer");
		expect(item.getQuantity()).to.equal(1);
		expect(item.getInteractions()).to.equal(Number.MAX_SAFE_INTEGER);
	});

	test("all price changes through setItem preserve the nonnegative invariant", () => {
		const inventory = new Inventory();
		const item = new Item("Bread", 1, 1, "Bakery", 1, 3, "loaves", 0, 1, new Date(2026, 0, 1));
		inventory.addItem(item);

		expect(() => inventory.setItem(1, "Bread", 1, "Bakery", 1, -0.01, "loaves", 1, new Date(2026, 0, 1))).toThrow(
			"price",
		);
		expect(inventory.itemById(1)?.getPrice()).to.equal(3);
	});
});
