import { Inventory } from "../kitchen.js";
import { createDefaultInventory } from "./defaultInventory.js";
import { loadInventory, saveInventory } from "./persistence.js";

export const DEFAULT_INVENTORY_FILE = "data/inventory.json";

/**
 * The state your handlers work on. Every handler receives this state.
 *
 * The JSON file path is part of the service so tests can use isolated files.
 */
export type AppService = {
	name: string;
	inventory: Inventory;
	filePath: string;
};

/**
 * Loads the saved collection once and writes the initialized collection to disk.
 *
 * @param filePath the JSON file used to persist this service's inventory
 * @returns the initialized service handlers will be given
 */
export async function startService(filePath = DEFAULT_INVENTORY_FILE): Promise<AppService> {
	const initialInventory = filePath === DEFAULT_INVENTORY_FILE ? createDefaultInventory() : new Inventory();
	const loaded = await loadInventory(filePath, initialInventory);
	if (!loaded.ok) {
		throw new Error(loaded.error);
	}
	const service: AppService = { name: "210-project", inventory: loaded.value, filePath };
	const saved = await saveInventory(service.filePath, service.inventory);
	if (!saved.ok) {
		throw new Error(saved.error);
	}
	return service;
}
