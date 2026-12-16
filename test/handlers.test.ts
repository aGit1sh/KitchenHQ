import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { Item } from "../src/kitchenEntities.js";
import { dispatch } from "../src/server/framework/router.js";
import { routes } from "../src/server/routes.js";
import { type AppService, startService } from "../src/server/service.js";

describe("REST routes for grocery stories", () => {
	let directory: string;
	let service: AppService;

	beforeEach(async () => {
		directory = await mkdtemp(join(tmpdir(), "kitchen-routes-"));
		service = await startService(join(directory, "inventory.json"));
	});

	afterEach(async () => {
		await rm(directory, { recursive: true, force: true });
	});

	async function createItem(
		name: string,
		quantity: number,
		price?: number,
		expirationDate = "2099-01-01T00:00:00.000Z",
		category = "Pantry",
	): Promise<void> {
		const body: Record<string, unknown> = {
			name,
			locationID: 1,
			category,
			quantity,
			units: "each",
			interactions: 0,
			lowQuantityThreshold: 2,
			expirationDate,
		};
		if (price !== undefined) {
			body.price = price;
		}
		const response = await dispatch(routes, service, "POST", "/items", body);
		expect(response.status).to.equal(201);
	}

	function expectError(response: { status: number; body: unknown }): void {
		expect(response.status).to.be.at.least(400);
		expect(response.status).to.be.below(500);
		expect(response.body).to.have.property("error").that.is.a("string");
	}

	function responseItems(body: unknown): Record<string, unknown>[] {
		if (!Array.isArray(body)) {
			throw new Error("expected a response array");
		}
		const records = body.filter(
			(entry): entry is Record<string, unknown> => typeof entry === "object" && entry !== null && !Array.isArray(entry),
		);
		if (records.length !== body.length) {
			throw new Error("expected response array entries to be objects");
		}
		return records;
	}

	function responseObject(body: unknown): Record<string, unknown> {
		if (typeof body !== "object" || body === null || Array.isArray(body)) {
			throw new Error("expected a response object");
		}
		return Object.fromEntries(Object.entries(body));
	}

	describe("Story 1: grocery cost estimate", () => {
		test("returns the total cost of low-stock and expired items", async () => {
			await createItem("Low stock", 2, 3.5);
			await createItem("Expired", 4, 2, "2000-01-01T00:00:00.000Z");
			await createItem("In stock", 10, 8);
			await createItem("Unpriced", 1);

			const response = await dispatch(routes, service, "GET", "/grocery-list/cost-estimate", undefined);

			expect(response.status).to.equal(200);
			const estimate = responseObject(response.body);
			expect(estimate.totalCost).to.equal(15);
			expect(responseItems(estimate.items).map((item) => item.name)).to.deep.equal([
				"Low stock",
				"Expired",
				"Unpriced",
			]);
		});

		test("returns a 4xx error for a negative item price", async () => {
			const response = await dispatch(routes, service, "POST", "/items", {
				name: "Invalid",
				locationID: 1,
				category: "Pantry",
				quantity: 1,
				price: -1,
				units: "each",
				interactions: 0,
				lowQuantityThreshold: 1,
				expirationDate: "2099-01-01T00:00:00.000Z",
			});

			expectError(response);
		});
	});

	describe("Story 2: search by item name or category", () => {
		test("returns all items with a consecutive name or category match", async () => {
			await createItem("Bread", 4, 3);
			await createItem("Bread crumbs", 1, 2);
			await createItem("Milk", 5, 4, "2099-01-01T00:00:00.000Z", "Bread and spreads");

			const response = await dispatch(routes, service, "GET", "/items/search?q=bread", undefined);

			expect(response.status).to.equal(200);
			expect(responseItems(response.body).map((item) => item.name)).to.deep.equal(["Bread", "Bread crumbs", "Milk"]);
		});

		test("returns a 4xx error when there are no matches", async () => {
			await createItem("Bread", 4, 3);

			const response = await dispatch(routes, service, "GET", "/items/search?q=not-found", undefined);

			expectError(response);
		});
	});

	describe("Story 3: interaction frequency", () => {
		test("increments interactions and orders most-interacted items first", async () => {
			await createItem("Bread", 4, 3);
			await createItem("Milk", 5, 4);

			const changed = await dispatch(routes, service, "POST", "/items/2/interactions", undefined);
			const listed = await dispatch(routes, service, "GET", "/items", undefined);

			expect(changed.status).to.equal(200);
			expect(changed.body).to.have.property("interactions", 1);
			const items = responseItems(listed.body);
			expect(items[0].name).to.equal("Milk");
			expect(items[1].name).to.equal("Bread");

			const restartedService = await startService(service.filePath);
			const restored = await dispatch(routes, restartedService, "GET", "/items", undefined);
			expect(responseItems(restored.body)[0].interactions).to.equal(1);
		});

		test("returns a 4xx error when the item does not exist", async () => {
			const response = await dispatch(routes, service, "POST", "/items/99/interactions", undefined);

			expectError(response);
		});
	});

	describe("Story 4: grocery list quantity and purchase updates", () => {
		test("updates quantity and removes an item from low-stock alerts when above threshold", async () => {
			await createItem("Bread", 1, 3);

			const updated = await dispatch(routes, service, "PUT", "/items/1/quantity", { quantity: 5 });
			const list = await dispatch(routes, service, "GET", "/grocery-list", undefined);

			expect(updated.status).to.equal(200);
			expect(updated.body).to.have.property("quantity", 5);
			expect(updated.body).to.have.property("interactions", 1);
			expect(list.status).to.equal(200);
			expect(list.body).to.deep.equal([]);

			const restartedService = await startService(service.filePath);
			const restored = await dispatch(routes, restartedService, "GET", "/items", undefined);
			expect(responseItems(restored.body)[0].quantity).to.equal(5);
		});

		test("returns a 4xx error for a negative quantity and preserves the old value", async () => {
			await createItem("Bread", 1, 3);

			const response = await dispatch(routes, service, "PUT", "/items/1/quantity", { quantity: -1 });
			const item = await dispatch(routes, service, "GET", "/items", undefined);

			expectError(response);
			expect(responseItems(item.body)[0].quantity).to.equal(1);
		});

		test("rejects fractional quantities without changing the item", async () => {
			await createItem("Bread", 1, 3);

			const response = await dispatch(routes, service, "PUT", "/items/1/quantity", { quantity: 1.5 });
			const item = await dispatch(routes, service, "GET", "/items", undefined);

			expectError(response);
			expect(responseItems(item.body)[0].quantity).to.equal(1);
		});

		test("marks a grocery-list item as purchased", async () => {
			await createItem("Bread", 1, 3);

			const updated = await dispatch(routes, service, "PUT", "/items/1/purchased", { purchased: true });
			const list = await dispatch(routes, service, "GET", "/grocery-list", undefined);

			expect(updated.status).to.equal(200);
			expect(updated.body).to.have.property("purchased", true);
			expect(list.body).to.deep.equal([]);

			const restartedService = await startService(service.filePath);
			const restored = await dispatch(routes, restartedService, "GET", "/items", undefined);
			expect(responseItems(restored.body)[0].purchased).to.equal(true);
		});
	});

	describe("item and location endpoints", () => {
		test("gets an item by ID and returns 404 for an unknown item", async () => {
			await createItem("Bread", 3, 2.5);

			const found = await dispatch(routes, service, "GET", "/items/1", undefined);
			const missing = await dispatch(routes, service, "GET", "/items/99", undefined);

			expect(found.status).to.equal(200);
			expect(found.body).to.have.property("name", "Bread");
			expect(found.body).to.have.property("id", 1);
			expectError(missing);
			expect(missing.status).to.equal(404);
		});

		test("rejects an invalid item ID", async () => {
			const response = await dispatch(routes, service, "GET", "/items/1.5", undefined);

			expectError(response);
			expect(response.status).to.equal(400);
		});

		test("creates, lists, and gets locations by ID", async () => {
			const created = await dispatch(routes, service, "POST", "/locations", {
				locationName: "Pantry",
				locationID: 1,
				temperatureZone: "Ambient",
				interactions: 0,
			});
			await dispatch(routes, service, "POST", "/locations", {
				locationName: "Counter",
				locationID: 2,
				temperatureZone: "Ambient",
				interactions: 0,
			});
			const listed = await dispatch(routes, service, "GET", "/locations", undefined);
			const found = await dispatch(routes, service, "GET", "/locations/1", undefined);

			expect(created.status).to.equal(201);
			expect(created.body).to.deep.equal({
				locationName: "Pantry",
				locationID: 1,
				temperatureZone: "Ambient",
				interactions: 0,
			});
			expect(listed.status).to.equal(200);
			expect(found.status).to.equal(200);
			expect(found.body).to.deep.equal(created.body);

			const restartedService = await startService(service.filePath);
			const restored = await dispatch(routes, restartedService, "GET", "/locations/1", undefined);
			expect(restored.body).to.deep.equal(created.body);
		});

		test("returns errors for invalid, duplicate, and unknown locations", async () => {
			const invalid = await dispatch(routes, service, "POST", "/locations", {
				locationName: "Freezer",
				locationID: 1,
				temperatureZone: "Warm",
				interactions: 0,
			});
			expectError(invalid);
			expect(invalid.status).to.equal(400);

			const location = {
				locationName: "Pantry",
				locationID: 1,
				temperatureZone: "Ambient",
				interactions: 0,
			};
			expect((await dispatch(routes, service, "POST", "/locations", location)).status).to.equal(201);
			const duplicate = await dispatch(routes, service, "POST", "/locations", location);
			const missing = await dispatch(routes, service, "GET", "/locations/99", undefined);
			const invalidId = await dispatch(routes, service, "GET", "/locations/nope", undefined);

			expectError(duplicate);
			expect(duplicate.status).to.equal(409);
			expectError(missing);
			expect(missing.status).to.equal(404);
			expectError(invalidId);
			expect(invalidId.status).to.equal(400);
		});
	});

	describe("DELETE item and location endpoints", () => {
		test("deletes an item by ID and persists the deletion", async () => {
			await createItem("Bread", 3, 2.5);

			const deleted = await dispatch(routes, service, "DELETE", "/items/1", undefined);
			const missing = await dispatch(routes, service, "GET", "/items/1", undefined);
			const restartedService = await startService(service.filePath);
			const restored = await dispatch(routes, restartedService, "GET", "/items", undefined);

			expect(deleted.status).to.equal(200);
			expect(deleted.body).to.have.property("id", 1);
			expect(missing.status).to.equal(404);
			expect(restored.body).to.deep.equal([]);
		});

		test("returns errors for invalid or unknown item IDs", async () => {
			const invalid = await dispatch(routes, service, "DELETE", "/items/1.5", undefined);
			const missing = await dispatch(routes, service, "DELETE", "/items/99", undefined);

			expectError(invalid);
			expect(invalid.status).to.equal(400);
			expectError(missing);
			expect(missing.status).to.equal(404);
		});

		test("deletes a location by ID and persists the deletion", async () => {
			const created = await dispatch(routes, service, "POST", "/locations", {
				locationName: "Pantry",
				locationID: 1,
				temperatureZone: "Ambient",
				interactions: 0,
			});
			expect(created.status).to.equal(201);

			const deleted = await dispatch(routes, service, "DELETE", "/locations/1", undefined);
			const missing = await dispatch(routes, service, "GET", "/locations/1", undefined);
			const restartedService = await startService(service.filePath);
			const restored = await dispatch(routes, restartedService, "GET", "/locations", undefined);

			expect(deleted.status).to.equal(200);
			expect(deleted.body).to.have.property("locationID", 1);
			expect(missing.status).to.equal(404);
			expect(restored.body).to.deep.equal([]);
		});

		test("returns errors for invalid or unknown location IDs", async () => {
			const invalid = await dispatch(routes, service, "DELETE", "/locations/1.5", undefined);
			const missing = await dispatch(routes, service, "DELETE", "/locations/99", undefined);

			expectError(invalid);
			expect(invalid.status).to.equal(400);
			expectError(missing);
			expect(missing.status).to.equal(404);
		});
	});

	describe("item and location editing endpoints", () => {
		test("updates item details, increments interactions, and persists the edit", async () => {
			await createItem("Bread", 1, 2.5);
			const location = await dispatch(routes, service, "POST", "/locations", {
				locationName: "Fridge",
				temperatureZone: "Cold",
				interactions: 0,
			});
			expect(location.status).to.equal(201);

			const updated = await dispatch(routes, service, "PUT", "/items/1", {
				name: "Sourdough",
				locationID: 1,
				category: "Bakery",
				quantity: 4,
				price: 4.25,
				units: "loaves",
				lowQuantityThreshold: 2,
				expirationDate: "2099-01-01T00:00:00.000Z",
				purchased: true,
			});
			const restartedService = await startService(service.filePath);
			const restored = await dispatch(routes, restartedService, "GET", "/items/1", undefined);

			expect(updated.status).to.equal(200);
			expect(updated.body).to.have.property("name", "Sourdough");
			expect(updated.body).to.have.property("interactions", 1);
			expect(updated.body).to.have.property("purchased", true);
			expect(restored.body).to.deep.equal(updated.body);
		});

		test("rejects invalid item edits and unknown IDs without changing the item", async () => {
			await createItem("Bread", 1, 2.5);

			const invalid = await dispatch(routes, service, "PUT", "/items/1", {
				name: "Bread",
				locationID: 1,
				category: "Bakery",
				quantity: 1.5,
				price: 2.5,
				units: "loaves",
				lowQuantityThreshold: 2,
				expirationDate: "2099-01-01T00:00:00.000Z",
				purchased: false,
			});
			const missing = await dispatch(routes, service, "PUT", "/items/99", {});
			const unchanged = await dispatch(routes, service, "GET", "/items/1", undefined);

			expectError(invalid);
			expect(invalid.status).to.equal(400);
			expectError(missing);
			expect(missing.status).to.equal(404);
			expect(unchanged.body).to.have.property("name", "Bread");
			expect(unchanged.body).to.have.property("interactions", 0);
		});

		test("creates locations with assigned IDs and edits their details", async () => {
			const created = await dispatch(routes, service, "POST", "/locations", {
				locationName: "Pantry",
				temperatureZone: "Ambient",
				interactions: 0,
			});
			const updated = await dispatch(routes, service, "PUT", "/locations/1", {
				locationName: "Kitchen pantry",
				temperatureZone: "Cold",
			});
			const restartedService = await startService(service.filePath);
			const restored = await dispatch(routes, restartedService, "GET", "/locations/1", undefined);

			expect(created.status).to.equal(201);
			expect(created.body).to.have.property("locationID", 1);
			expect(updated.status).to.equal(200);
			expect(updated.body).to.have.property("locationName", "Kitchen pantry");
			expect(updated.body).to.have.property("temperatureZone", "Cold");
			expect(restored.body).to.deep.equal(updated.body);
		});

		test("rejects invalid location edits and unknown IDs", async () => {
			await dispatch(routes, service, "POST", "/locations", {
				locationName: "Pantry",
				temperatureZone: "Ambient",
				interactions: 0,
			});

			const invalid = await dispatch(routes, service, "PUT", "/locations/1", {
				locationName: "Pantry",
				temperatureZone: "Warm",
			});
			const missing = await dispatch(routes, service, "PUT", "/locations/99", {});

			expectError(invalid);
			expect(invalid.status).to.equal(400);
			expectError(missing);
			expect(missing.status).to.equal(404);
		});
	});

	test("rejects fractional IDs, location IDs, interactions, and thresholds at the HTTP boundary", async () => {
		const validItem = {
			name: "Invalid variant",
			locationID: 1,
			category: "Pantry",
			quantity: 1,
			price: 1,
			units: "each",
			interactions: 0,
			lowQuantityThreshold: 1,
			expirationDate: "2099-01-01T00:00:00.000Z",
		};
		const responses = await Promise.all(
			(
				[
					["locationID", 1.5],
					["quantity", 1.5],
					["interactions", 0.5],
					["lowQuantityThreshold", 1.5],
				] as const
			).map(([field, value]) => dispatch(routes, service, "POST", "/items", { ...validItem, [field]: value })),
		);
		for (const response of responses) {
			expectError(response);
		}
		const fractionalID = await dispatch(routes, service, "POST", "/items/1.5/interactions", undefined);
		expectError(fractionalID);
		expect(service.inventory.getItems().size).to.equal(0);
	});
});
