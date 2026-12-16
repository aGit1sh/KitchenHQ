import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { Inventory, type Item, type Location } from "../kitchen.js";
import { err, ok, type Result } from "../result.js";
import { parseItem, parseLocation } from "./validate.js";

/**
 * Reads and parses a JSON file. A file that does not exist is ok with
 * `undefined`; a file that cannot be read or is not JSON is an error.
 * What the parsed value means is for the caller to check.
 *
 * @param {string} path the file to read
 * @returns {Promise<Result<unknown, string>>} ok with the parsed value, ok with
 *   `undefined` when there is no file at `path`, or an error naming the file
 *   and what went wrong
 */
export async function readJsonFile(path: string): Promise<Result<unknown, string>> {
	let text: string;
	try {
		text = await readFile(path, "utf8");
	} catch (error) {
		if (typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT") {
			return ok(undefined);
		}
		return err("could not read " + path + ": " + String(error));
	}
	try {
		return ok(JSON.parse(text));
	} catch {
		return err(path + " is not valid JSON");
	}
}

/**
 * Writes `value` to `path` as JSON, creating the directory if needed.
 *
 * @param {string} path the file to write
 * @param {unknown} value the value to save; it must survive `JSON.stringify`
 * @returns {Promise<Result<void, string>>} ok once the file is written, or an
 *   error naming the file and what went wrong
 */
export async function writeJsonFile(path: string, value: unknown): Promise<Result<void, string>> {
	try {
		await mkdir(dirname(path), { recursive: true });
		await writeFile(path, JSON.stringify(value, null, 2), "utf8");
		return ok(undefined);
	} catch (error) {
		return err("could not write " + path + ": " + String(error));
	}
}

/**
 * Saves the whole inventory as one JSON object. Uses a toJson helper as maps
 * are not serializable.
 *
 * @param {string} file the file to write
 * @param {Inventory} inventory the inventory to save
 * @returns {Promise<Result<void, string>>} ok once the file is written, or an
 *   error naming the file and what went wrong
 */
export async function saveInventory(file: string, inventory: Inventory): Promise<Result<void, string>> {
	return await writeJsonFile(file, inventoryToJson(inventory));
}

/**
 * Loads an inventory, using `initialInventory` only when the file is absent.
 * Missing fields use the model's empty defaults; malformed entries are skipped.
 */
export async function loadInventory(
	file: string,
	initialInventory = new Inventory(),
): Promise<Result<Inventory, string>> {
	const parsed = await readJsonFile(file);
	if (!parsed.ok) {
		if (parsed.error === file + " is not valid JSON") {
			return ok(new Inventory());
		}
		return parsed;
	}
	if (parsed.value === undefined) {
		return ok(initialInventory);
	}

	if (typeof parsed.value !== "object" || parsed.value === null || Array.isArray(parsed.value)) {
		return ok(new Inventory());
	}
	// Missing collection fields use the same defaults as a new inventory.
	const fields = parsed.value as Record<string, unknown>;
	const items = Array.isArray(fields.items) ? fields.items : [];
	const locations = Array.isArray(fields.locations) ? fields.locations : [];
	const nextItemID = isPositiveInteger(fields.nextItemID) ? fields.nextItemID : 1;
	const nextLocationID = isPositiveInteger(fields.nextLocationID) ? fields.nextLocationID : 1;

	const inventory = new Inventory(nextLocationID, nextItemID);
	for (const entry of items) {
		const item = parseItem(entry);
		if (!item.ok) {
			continue;
		}
		if (!inventory.addItem(item.value)) {
			continue;
		}
	}
	for (const entry of locations) {
		const location = parseLocation(entry);
		if (!location.ok) {
			continue;
		}
		if (!inventory.addLocation(location.value)) {
			continue;
		}
	}
	return ok(inventory);
}

function inventoryToJson(inventory: Inventory): unknown {
	return {
		items: Array.from(inventory.getItems().values(), serializeItem),
		locations: Array.from(inventory.getLocations().values(), serializeLocation),
		nextItemID: inventory.getNextItemID(),
		nextLocationID: inventory.getNextLocationID(),
	};
}

export function serializeItem(item: Item): unknown {
	return {
		name: item.getName(),
		id: item.getId(),
		locationID: item.getLocationID(),
		category: item.getCategory(),
		quantity: item.getQuantity(),
		price: item.getPrice(),
		units: item.getUnits(),
		interactions: item.getInteractions(),
		lowQuantityThreshold: item.getLowQuantityThreshold(),
		expirationDate: item.getExpirationDate().toISOString(),
		purchased: item.getPurchased(),
	};
}

export function serializeLocation(location: Location): unknown {
	return {
		locationName: location.getLocationName(),
		locationID: location.getLocationID(),
		temperatureZone: location.getTemperatureZone(),
		interactions: location.getInteractions(),
	};
}

function isPositiveInteger(value: unknown): value is number {
	return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}
