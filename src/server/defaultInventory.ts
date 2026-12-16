import { Inventory, Item, Location, type TemperatureZone } from "../kitchen.js";

type SeedLocation = { name: string; zone: TemperatureZone };
type SeedItem = {
	name: string;
	locationID: number;
	category: string;
	quantity: number;
	price: number;
	units: string;
	interactions: number;
	threshold: number;
	expirationDate: string;
};

const LOCATIONS: SeedLocation[] = [
	{ name: "Pantry", zone: "Ambient" },
	{ name: "Fridge", zone: "Cold" },
	{ name: "Freezer", zone: "Frozen" },
	{ name: "Baking cupboard", zone: "Ambient" },
	{ name: "Counter", zone: "Ambient" },
];

const ITEMS: SeedItem[] = [
	{
		name: "Rolled oats",
		locationID: 1,
		category: "Breakfast",
		quantity: 1,
		price: 4.5,
		units: "bags",
		interactions: 8,
		threshold: 2,
		expirationDate: "2030-04-15T00:00:00.000Z",
	},
	{
		name: "Black beans",
		locationID: 1,
		category: "Canned goods",
		quantity: 5,
		price: 1.69,
		units: "cans",
		interactions: 3,
		threshold: 2,
		expirationDate: "2030-06-01T00:00:00.000Z",
	},
	{
		name: "Penne pasta",
		locationID: 1,
		category: "Pasta",
		quantity: 3,
		price: 2.25,
		units: "boxes",
		interactions: 6,
		threshold: 2,
		expirationDate: "2030-09-10T00:00:00.000Z",
	},
	{
		name: "Olive oil",
		locationID: 1,
		category: "Cooking",
		quantity: 1,
		price: 8.99,
		units: "bottles",
		interactions: 4,
		threshold: 1,
		expirationDate: "2030-08-20T00:00:00.000Z",
	},
	{
		name: "Milk",
		locationID: 2,
		category: "Dairy",
		quantity: 1,
		price: 5.49,
		units: "cartons",
		interactions: 12,
		threshold: 1,
		expirationDate: "2030-01-12T00:00:00.000Z",
	},
	{
		name: "Eggs",
		locationID: 2,
		category: "Dairy",
		quantity: 4,
		price: 0.5,
		units: "eggs",
		interactions: 10,
		threshold: 2,
		expirationDate: "2030-01-20T00:00:00.000Z",
	},
	{
		name: "Cheddar cheese",
		locationID: 2,
		category: "Dairy",
		quantity: 1,
		price: 5.99,
		units: "blocks",
		interactions: 5,
		threshold: 1,
		expirationDate: "2030-02-05T00:00:00.000Z",
	},
	{
		name: "Baby spinach",
		locationID: 2,
		category: "Produce",
		quantity: 0,
		price: 3.99,
		units: "bags",
		interactions: 2,
		threshold: 1,
		expirationDate: "2026-11-18T00:00:00.000Z",
	},
	{
		name: "Frozen peas",
		locationID: 3,
		category: "Vegetables",
		quantity: 2,
		price: 3.49,
		units: "bags",
		interactions: 3,
		threshold: 2,
		expirationDate: "2030-05-01T00:00:00.000Z",
	},
	{
		name: "Chicken breast",
		locationID: 3,
		category: "Meat",
		quantity: 4,
		price: 11.99,
		units: "portions",
		interactions: 7,
		threshold: 2,
		expirationDate: "2030-03-15T00:00:00.000Z",
	},
	{
		name: "Frozen berries",
		locationID: 3,
		category: "Fruit",
		quantity: 1,
		price: 6.99,
		units: "bags",
		interactions: 5,
		threshold: 1,
		expirationDate: "2030-07-01T00:00:00.000Z",
	},
	{
		name: "Vegetable dumplings",
		locationID: 3,
		category: "Ready meals",
		quantity: 3,
		price: 7.99,
		units: "boxes",
		interactions: 1,
		threshold: 2,
		expirationDate: "2030-10-10T00:00:00.000Z",
	},
	{
		name: "All-purpose flour",
		locationID: 4,
		category: "Baking",
		quantity: 1,
		price: 5.29,
		units: "bags",
		interactions: 6,
		threshold: 2,
		expirationDate: "2030-02-14T00:00:00.000Z",
	},
	{
		name: "Brown sugar",
		locationID: 4,
		category: "Baking",
		quantity: 3,
		price: 2.99,
		units: "bags",
		interactions: 2,
		threshold: 2,
		expirationDate: "2030-06-20T00:00:00.000Z",
	},
	{
		name: "Baking powder",
		locationID: 4,
		category: "Baking",
		quantity: 1,
		price: 3.49,
		units: "tins",
		interactions: 1,
		threshold: 1,
		expirationDate: "2030-01-01T00:00:00.000Z",
	},
	{
		name: "Bananas",
		locationID: 5,
		category: "Produce",
		quantity: 2,
		price: 0.39,
		units: "bananas",
		interactions: 11,
		threshold: 2,
		expirationDate: "2026-11-18T00:00:00.000Z",
	},
	{
		name: "Ground coffee",
		locationID: 5,
		category: "Drinks",
		quantity: 1,
		price: 12.99,
		units: "bags",
		interactions: 9,
		threshold: 1,
		expirationDate: "2030-09-01T00:00:00.000Z",
	},
	{
		name: "Honey",
		locationID: 5,
		category: "Condiments",
		quantity: 1,
		price: 7.49,
		units: "jars",
		interactions: 3,
		threshold: 1,
		expirationDate: "2030-12-01T00:00:00.000Z",
	},
];

export function createDefaultInventory(): Inventory {
	const inventory = new Inventory();
	LOCATIONS.forEach((location, index) => {
		if (!inventory.addLocation(new Location(location.name, index + 1, location.zone, 0))) {
			throw new Error("Could not initialize default location " + location.name);
		}
	});
	ITEMS.forEach((item, index) => {
		const created = new Item(
			item.name,
			index + 1,
			item.locationID,
			item.category,
			item.quantity,
			item.price,
			item.units,
			item.interactions,
			item.threshold,
			new Date(item.expirationDate),
		);
		if (!inventory.addItem(created)) {
			throw new Error("Could not initialize default item " + item.name);
		}
	});
	return inventory;
}
