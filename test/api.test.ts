import { describe, expect, test } from "vitest";
import { ApiClient, type Item } from "../src/client/api.js";

const item: Item = {
	name: "Rolled oats",
	id: 1,
	locationID: 2,
	category: "Breakfast",
	quantity: 3,
	price: 4.5,
	units: "bags",
	interactions: 1,
	lowQuantityThreshold: 2,
	expirationDate: "2099-01-01T00:00:00.000Z",
	purchased: false,
};

describe("API client response boundary", () => {
	test("builds a relative endpoint URL and validates a successful response", async () => {
		let requestedUrl = "";
		let requestedMethod = "";
		const api = new ApiClient((input, init) => {
			requestedUrl = String(input);
			requestedMethod = init?.method ?? "";
			return Promise.resolve(new Response(JSON.stringify([item]), { status: 200 }));
		});

		const result = await api.listItems();

		expect(requestedUrl).to.equal("/items");
		expect(requestedMethod).to.equal("GET");
		expect(result).to.deep.equal({ ok: true, value: [item] });
	});

	test("returns the server's error message for a failed response", async () => {
		const api = new ApiClient(async () => new Response(JSON.stringify({ error: "No items found." }), { status: 404 }));

		const result = await api.searchItems("not-here");

		expect(result).to.deep.equal({ ok: false, error: "No items found." });
	});

	test("rejects a successful response with an invalid body shape", async () => {
		const api = new ApiClient(async () => new Response(JSON.stringify([{ ...item, quantity: 1.5 }]), { status: 200 }));

		const result = await api.listItems();

		expect(result).to.deep.equal({
			ok: false,
			error: "The server returned a response in an unexpected format.",
		});
	});
});
