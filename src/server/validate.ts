import { Item, Location } from "../kitchen.js";
import type { Result } from "../result.js";

/**
 * A finite number (not a numeric string) greater than or equal to `min`.
 *
 * @param {unknown} value the value to check
 * @param {string} name the value's name, used only in the error message
 * @param {number} min the smallest allowed value
 * @param {number} max the largest allowed value
 * @returns {Result<number, string>} the value, or an error describing its invalid type or range
 */
export function numberAbove(value: unknown, name: string, min: number): Result<number, string> {
	if (typeof value !== "number" || !Number.isFinite(value)) {
		return { ok: false, error: name + " must be a number" };
	}
	if (value < min) {
		return { ok: false, error: name + " must be at least " + min };
	}
	return { ok: true, value: value };
}

/**
 * A whole number from `min` to `max` inclusive.
 *
 * @param {unknown} value the value to check
 * @param {string} name the value's name, used only in the error message
 * @param {number} min the smallest allowed value
 * @param {number} max the largest allowed value
 * @returns {Result<number, string>} the value, numberAbove's error, or "<name> must be a whole number"
 */
export function wholeNumberAbove(value: unknown, name: string, min: number): Result<number, string> {
	const checked = numberAbove(value, name, min);
	if (!checked.ok) {
		return checked;
	}
	if (!Number.isSafeInteger(checked.value)) {
		return { ok: false, error: name + " must be a whole number" };
	}
	return checked;
}

function stringField(value: unknown, name: string): Result<string, string> {
	if (typeof value !== "string") {
		return { ok: false, error: name + " must be a string" };
	}
	return { ok: true, value };
}

function dateField(value: unknown, name: string): Result<Date, string> {
	if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) {
		return { ok: false, error: name + " must be a valid date string" };
	}
	return { ok: true, value: new Date(value) };
}

/**
 * The fields of a JSON object, or undefined if `body` is null, an array, or not an object.
 * The copy can be read without knowing its shape.
 *
 * @param {unknown} body the value to read fields from
 * @returns {Record<string, unknown> | undefined} a shallow copy of body's fields, or undefined
 */
function fieldsOf(body: unknown): Record<string, unknown> | undefined {
	if (typeof body !== "object" || body === null || Array.isArray(body)) {
		return undefined;
	}
	return Object.fromEntries(Object.entries(body));
}

/**
 * Checks that an untrusted value is a well-formed item and rebuilds it through
 * the Item constructor.
 *
 * @param {unknown} body the value to check; nothing about its shape is assumed
 * @param {number} [id] an optional id assigned by the inventory for a new item
 * @returns {Result<Item, string>} the checked item or a description of the invalid field
 */
export function parseItem(body: unknown, id?: number): Result<Item, string> {
	const fields = fieldsOf(body);
	if (fields === undefined) {
		return { ok: false, error: "item must be a JSON object" };
	}
	const identity = parseItemIdentity(fields, id);
	if (!identity.ok) {
		return identity;
	}
	const values = parseItemValues(fields);
	if (!values.ok) {
		return values;
	}
	return {
		ok: true,
		value: new Item(
			identity.value.name,
			identity.value.id,
			identity.value.locationID,
			identity.value.category,
			values.value.quantity,
			values.value.price,
			values.value.units,
			values.value.interactions,
			values.value.lowQuantityThreshold,
			values.value.expirationDate,
			values.value.purchased,
		),
	};
}

function parseItemIdentity(
	fields: Record<string, unknown>,
	id?: number,
): Result<{ name: string; id: number; locationID: number; category: string }, string> {
	const name = stringField(fields.name, "name");
	if (!name.ok) {
		return name;
	}
	const itemID = id === undefined ? wholeNumberAbove(fields.id, "id", 1) : wholeNumberAbove(id, "id", 1);
	if (!itemID.ok) {
		return itemID;
	}
	const locationID = wholeNumberAbove(fields.locationID, "locationID", 1);
	if (!locationID.ok) {
		return locationID;
	}
	const category = stringField(fields.category, "category");
	if (!category.ok) {
		return category;
	}
	return {
		ok: true,
		value: { name: name.value, id: itemID.value, locationID: locationID.value, category: category.value },
	};
}

function parseItemValues(fields: Record<string, unknown>): Result<
	{
		quantity: number;
		price: number;
		units: string;
		interactions: number;
		lowQuantityThreshold: number;
		expirationDate: Date;
		purchased: boolean;
	},
	string
> {
	const quantity = wholeNumberAbove(fields.quantity, "quantity", 0);
	if (!quantity.ok) {
		return quantity;
	}
	const price = fields.price === undefined ? { ok: true as const, value: 0 } : numberAbove(fields.price, "price", 0);
	if (!price.ok) {
		return price;
	}
	const units = stringField(fields.units, "units");
	if (!units.ok) {
		return units;
	}
	const interactions = wholeNumberAbove(fields.interactions, "interactions", 0);
	if (!interactions.ok) {
		return interactions;
	}
	const lowQuantityThreshold = wholeNumberAbove(fields.lowQuantityThreshold, "lowQuantityThreshold", Number.MIN_VALUE);
	if (!lowQuantityThreshold.ok) {
		return lowQuantityThreshold;
	}
	const expirationDate = dateField(fields.expirationDate, "expirationDate");
	if (!expirationDate.ok) {
		return expirationDate;
	}
	const purchased = fields.purchased === undefined ? false : fields.purchased;
	if (typeof purchased !== "boolean") {
		return { ok: false, error: "purchased must be a boolean" };
	}
	return {
		ok: true,
		value: {
			quantity: quantity.value,
			price: price.value,
			units: units.value,
			interactions: interactions.value,
			lowQuantityThreshold: lowQuantityThreshold.value,
			expirationDate: expirationDate.value,
			purchased,
		},
	};
}

/**
 * Checks a persisted location and rebuilds it through the Location constructor.
 */
export function parseLocation(body: unknown, id?: number): Result<Location, string> {
	const fields = fieldsOf(body);
	if (fields === undefined) {
		return { ok: false, error: "location must be a JSON object" };
	}
	const locationName = stringField(fields.locationName, "locationName");
	if (!locationName.ok) {
		return locationName;
	}
	const locationID =
		id === undefined ? wholeNumberAbove(fields.locationID, "locationID", 1) : wholeNumberAbove(id, "locationID", 1);
	if (!locationID.ok) {
		return locationID;
	}
	const temperatureZone = fields.temperatureZone;
	if (temperatureZone !== "Cold" && temperatureZone !== "Frozen" && temperatureZone !== "Ambient") {
		return { ok: false, error: "temperatureZone must be Cold, Frozen, or Ambient" };
	}
	const interactions = wholeNumberAbove(fields.interactions, "interactions", 0);
	if (!interactions.ok) {
		return interactions;
	}
	return {
		ok: true,
		value: new Location(locationName.value, locationID.value, temperatureZone, interactions.value),
	};
}
