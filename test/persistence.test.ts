import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { createDefaultInventory } from "../src/server/defaultInventory.js";
import { dispatch } from "../src/server/framework/router.js";
import { loadInventory, writeJsonFile } from "../src/server/persistence.js";
import { routes } from "../src/server/routes.js";
import { startService } from "../src/server/service.js";

/*** Utility function to extract item records from a response body */
function itemRecords(body: unknown): Record<string, unknown>[] {
	if (!Array.isArray(body)) {
		throw new Error("expected an array response");
	}
	const records = body.filter((entry) => entry !== null && typeof entry === "object" && !Array.isArray(entry));
	if (records.length !== body.length) {
		throw new Error("expected response entries to be objects");
	}
	return records;
}

describe("inventory persistence", () => {
	let directory: string;
	let filePath: string;

	beforeEach(async () => {
		directory = await mkdtemp(join(tmpdir(), "kitchen-inventory-"));
		filePath = join(directory, "inventory.json");
	});

	afterEach(async () => {
		await rm(directory, { recursive: true, force: true });
	});

	test("creates and saves an empty inventory when the save file is missing", async () => {
		const service = await startService(filePath);

		expect(service.inventory.getItems().size).to.equal(0);
		expect(service.inventory.getLocations().size).to.equal(0);
		const saved = JSON.parse(await readFile(filePath, "utf8")) as { items: unknown[]; locations: unknown[] };
		expect(saved.items).to.deep.equal([]);
		expect(saved.locations).to.deep.equal([]);
	});

	test("builds a populated default collection for a first run", () => {
		const inventory = createDefaultInventory();
		const locations = inventory.getLocations();
		const items = inventory.getItems();

		expect(locations.size).to.equal(5);
		expect(items.size).to.be.at.least(15);
		expect(Array.from(items.values()).every((item) => locations.has(item.getLocationID()))).to.equal(true);
	});

	test("uses the supplied initial collection only when the file is missing", async () => {
		const initialInventory = createDefaultInventory();
		const missing = await loadInventory(filePath, initialInventory);
		expect(missing.ok).to.equal(true);
		if (!missing.ok) {
			return;
		}
		expect(missing.value.getItems().size).to.equal(initialInventory.getItems().size);

		await writeJsonFile(filePath, { items: [], locations: [] });
		const existing = await loadInventory(filePath, initialInventory);
		expect(existing.ok).to.equal(true);
		if (!existing.ok) {
			return;
		}
		expect(existing.value.getItems().size).to.equal(0);
		expect(existing.value.getLocations().size).to.equal(0);
	});

	test("recovers from invalid JSON by saving a fresh inventory", async () => {
		await writeFile(filePath, "{ invalid", "utf8");

		const service = await startService(filePath);
		const saved = JSON.parse(await readFile(filePath, "utf8")) as { items: unknown[] };

		expect(service.inventory.getItems().size).to.equal(0);
		expect(saved.items).to.deep.equal([]);
	});

	test("persists an item created through dispatch and reloads it in a fresh service", async () => {
		const service = await startService(filePath);
		const created = await dispatch(routes, service, "POST", "/items", {
			name: "Bread",
			locationID: 1,
			category: "Bakery",
			quantity: 10,
			price: 3,
			units: "loaves",
			interactions: 0,
			lowQuantityThreshold: 1,
			expirationDate: "2030-01-01T00:00:00.000Z",
			purchased: false,
		});
		expect(created.status).to.equal(201);
		expect(await readFile(filePath, "utf8")).to.contain('"Bread"');

		const restartedService = await startService(filePath);
		const listed = await dispatch(routes, restartedService, "GET", "/items", undefined);
		expect(listed.status).to.equal(200);
		expect(listed.body).to.deep.equal([
			{
				name: "Bread",
				id: 1,
				locationID: 1,
				category: "Bakery",
				quantity: 10,
				price: 3,
				units: "loaves",
				interactions: 0,
				lowQuantityThreshold: 1,
				expirationDate: "2030-01-01T00:00:00.000Z",
				purchased: false,
			},
		]);
		const secondCreated = await dispatch(routes, restartedService, "POST", "/items", {
			name: "Milk",
			locationID: 1,
			category: "Dairy",
			quantity: 2,
			price: 5,
			units: "jugs",
			interactions: 0,
			lowQuantityThreshold: 1,
			expirationDate: "2030-01-01T00:00:00.000Z",
		});
		expect(secondCreated.status).to.equal(201);
		expect(secondCreated.body).to.have.property("id", 2);
	});

	describe("Story 5: saving state changes", () => {
		test("saves a successful item creation before responding", async () => {
			const service = await startService(filePath);
			const response = await dispatch(routes, service, "POST", "/items", {
				name: "Saved item",
				locationID: 1,
				category: "Pantry",
				quantity: 2,
				units: "each",
				interactions: 0,
				lowQuantityThreshold: 1,
				expirationDate: "2030-01-01T00:00:00.000Z",
			});
			const saved = JSON.parse(await readFile(filePath, "utf8")) as { items: { name: string }[] };

			expect(response.status).to.equal(201);
			expect(saved.items[0].name).to.equal("Saved item");
		});

		test("does not save an item rejected by validation", async () => {
			const service = await startService(filePath);
			const response = await dispatch(routes, service, "POST", "/items", {
				name: "Invalid item",
				locationID: 1,
				category: "Pantry",
				quantity: 2,
				price: -1,
				units: "each",
				interactions: 0,
				lowQuantityThreshold: 1,
				expirationDate: "2030-01-01T00:00:00.000Z",
			});
			const saved = JSON.parse(await readFile(filePath, "utf8")) as { items: unknown[] };

			expect(response.status).to.equal(400);
			expect(response.body).to.have.property("error").that.is.a("string");
			expect(saved.items).to.deep.equal([]);
		});
	});

	describe("Story 6: loading persisted state", () => {
		test("restores persisted items for a request after restart", async () => {
			const service = await startService(filePath);
			await dispatch(routes, service, "POST", "/items", {
				name: "Restored item",
				locationID: 1,
				category: "Pantry",
				quantity: 2,
				units: "each",
				interactions: 0,
				lowQuantityThreshold: 1,
				expirationDate: "2030-01-01T00:00:00.000Z",
			});

			const restarted = await startService(filePath);
			const response = await dispatch(routes, restarted, "GET", "/items", undefined);

			expect(response.status).to.equal(200);
			expect(itemRecords(response.body)).to.have.length(1);
			expect(itemRecords(response.body)[0].name).to.equal("Restored item");
		});

		test("loads valid items and discards malformed saved entries", async () => {
			await writeJsonFile(filePath, {
				items: [
					{
						name: "Kept item",
						id: 1,
						locationID: 1,
						category: "Pantry",
						quantity: 2,
						price: 1,
						units: "each",
						interactions: 0,
						lowQuantityThreshold: 1,
						expirationDate: "2030-01-01T00:00:00.000Z",
					},
					{ name: "Broken", id: 0 },
				],
			});

			const restarted = await startService(filePath);
			const response = await dispatch(routes, restarted, "GET", "/items", undefined);

			expect(response.status).to.equal(200);
			expect(itemRecords(response.body)).to.have.length(1);
			expect(itemRecords(response.body)[0].name).to.equal("Kept item");
			const saved = JSON.parse(await readFile(filePath, "utf8")) as { items: unknown[] };
			expect(saved.items).to.have.length(1);
		});
	});

	test("uses defaults for missing inventory fields", async () => {
		const written = await writeJsonFile(filePath, {});
		expect(written.ok).to.equal(true);

		const loaded = await loadInventory(filePath);
		expect(loaded.ok).to.equal(true);
		if (!loaded.ok) {
			return;
		}
		expect(loaded.value.getItems().size).to.equal(0);
		expect(loaded.value.getLocations().size).to.equal(0);
		expect(loaded.value.getNextItemID()).to.equal(1);
		expect(loaded.value.getNextLocationID()).to.equal(1);
	});

	test("rebuilds locations through the location parser", async () => {
		const written = await writeJsonFile(filePath, {
			locations: [
				{
					locationName: "Pantry",
					locationID: 2,
					temperatureZone: "Ambient",
					interactions: 3,
				},
			],
		});
		expect(written.ok).to.equal(true);

		const loaded = await loadInventory(filePath);
		expect(loaded.ok).to.equal(true);
		if (!loaded.ok) {
			return;
		}
		const location = loaded.value.getLocations().get(2);
		expect(location?.getLocationName()).to.equal("Pantry");
		expect(location?.getTemperatureZone()).to.equal("Ambient");
		expect(loaded.value.getNextLocationID()).to.equal(3);
	});

	test("skips locations with invalid zones or non-whole invariants", async () => {
		const written = await writeJsonFile(filePath, {
			locations: [
				{
					locationName: "Valid pantry",
					locationID: 1,
					temperatureZone: "Ambient",
					interactions: 0,
				},
				{
					locationName: "Invalid zone",
					locationID: 2,
					temperatureZone: "Warm",
					interactions: 0,
				},
				{
					locationName: "Fractional interactions",
					locationID: 3,
					temperatureZone: "Cold",
					interactions: 0.5,
				},
			],
		});
		expect(written.ok).to.equal(true);

		const loaded = await loadInventory(filePath);
		expect(loaded.ok).to.equal(true);
		if (loaded.ok) {
			expect(loaded.value.getLocations().size).to.equal(1);
			expect(loaded.value.getLocations().get(1)?.getTemperatureZone()).to.equal("Ambient");
		}
	});

	test("skips invalid persisted items while retaining valid items", async () => {
		const written = await writeJsonFile(filePath, {
			items: [
				{
					name: "Valid bread",
					id: 1,
					locationID: 1,
					category: "Bakery",
					quantity: 10,
					price: 3,
					units: "loaves",
					interactions: 0,
					lowQuantityThreshold: 1,
					expirationDate: "2030-01-01T00:00:00.000Z",
				},
				{
					name: "Bread",
					id: 0,
					locationID: 1,
					category: "Bakery",
					quantity: 10,
					price: 3,
					units: "loaves",
					interactions: 0,
					lowQuantityThreshold: 1,
					expirationDate: "2030-01-01T00:00:00.000Z",
				},
			],
		});
		expect(written.ok).to.equal(true);

		const loaded = await loadInventory(filePath);
		expect(loaded.ok).to.equal(true);
		if (loaded.ok) {
			expect(loaded.value.getItems().size).to.equal(1);
			expect(loaded.value.getItems().get(1)?.getName()).to.equal("Valid bread");
		}

		const service = await startService(filePath);
		const saved = JSON.parse(await readFile(filePath, "utf8")) as { items: unknown[] };
		expect(service.inventory.getItems().size).to.equal(1);
		expect(saved.items).to.have.length(1);
	});

	test("returns a server error when saving a created item fails", async () => {
		const service = await startService(filePath);
		service.filePath = directory;
		const response = await dispatch(routes, service, "POST", "/items", {
			name: "Bread",
			locationID: 1,
			category: "Bakery",
			quantity: 10,
			price: 3,
			units: "loaves",
			interactions: 0,
			lowQuantityThreshold: 1,
			expirationDate: "2030-01-01T00:00:00.000Z",
		});
		expect(response.status).to.equal(500);
	});
});
