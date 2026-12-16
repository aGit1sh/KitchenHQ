import type { ItemFields, Location, LocationFields } from "../client/api.js";
import type { Result } from "../result.js";

export function readItemForm(form: HTMLFormElement, locations: Location[]): Result<ItemFields, string> {
	const data = new FormData(form);
	const date = new Date(`${String(data.get("expirationDate") ?? "")}T00:00:00`);
	const quantity = Number(data.get("quantity"));
	const price = Number(data.get("price"));
	const lowQuantityThreshold = Number(data.get("lowQuantityThreshold"));
	const locationID = Number(data.get("locationID"));
	const name = String(data.get("name") ?? "").trim();
	const category = String(data.get("category") ?? "").trim();
	const units = String(data.get("units") ?? "").trim();
	if (!Number.isFinite(date.getTime())) {
		return { ok: false, error: "Enter a valid expiration date." };
	}
	if (name === "" || category === "" || units === "") {
		return { ok: false, error: "Item name, category, and units are required." };
	}
	if (!Number.isSafeInteger(quantity) || quantity < 0) {
		return { ok: false, error: "Quantity must be a whole number of zero or more." };
	}
	if (!Number.isFinite(price) || price < 0) {
		return { ok: false, error: "Price must be zero or more." };
	}
	if (!Number.isSafeInteger(lowQuantityThreshold) || lowQuantityThreshold < 1) {
		return { ok: false, error: "Low-stock alert must be a whole number greater than zero." };
	}
	if (!Number.isSafeInteger(locationID) || !locations.some((location) => location.locationID === locationID)) {
		return { ok: false, error: "Choose a valid storage location." };
	}
	return {
		ok: true,
		value: {
			name,
			locationID,
			category,
			quantity,
			price,
			units,
			lowQuantityThreshold,
			expirationDate: date.toISOString(),
			purchased: data.get("purchased") === "on",
		},
	};
}

export function readLocationForm(form: HTMLFormElement): Result<LocationFields, string> {
	const data = new FormData(form);
	const temperatureZone = data.get("temperatureZone");
	if (temperatureZone !== "Cold" && temperatureZone !== "Frozen" && temperatureZone !== "Ambient") {
		return { ok: false, error: "Choose a valid temperature zone." };
	}
	const locationName = String(data.get("locationName") ?? "").trim();
	if (locationName === "") {
		return { ok: false, error: "Enter a location name." };
	}
	return { ok: true, value: { locationName, temperatureZone } };
}
