### GET /items

Returns all items, ordered by interaction count (highest first) and then by ID.

* Parameters:
* Success: `200` with `[...item...]`, an array of items.
* Errors:

### GET /items/:id

Returns the item with the requested ID.

* Parameters: `id` (path), a positive whole-number item ID.
* Success: `200` with an item.
* Errors:
    * `400` `{ error: string }` when `id` is not a positive whole number.
    * `404` `{ error: string }` when no item has that ID.

### GET /items/search

Returns items whose name or category contains the search text consecutively.

* Parameters: `q` (query), the text to search for.
* Success: `200` with `[...item...]`, an array of matching items.
* Errors:
    * `400` `{ error: "q is required" }` when `q` is missing or blank.
    * `404` `{ error: "No items found matching the input." }` when there are no matches.

### GET /locations

Returns all locations, ordered by location ID.

* Parameters:
* Success: `200` with `[...location...]`, an array of locations.
* Errors:

### GET /locations/:id

Returns the location with the requested ID.

* Parameters: `id` (path), a positive whole-number location ID.
* Success: `200` with a location.
* Errors:
    * `400` `{ error: string }` when `id` is not a positive whole number.
    * `404` `{ error: string }` when no location has that ID.

### PUT /items/:id

Updates an item's editable details. Its ID is fixed by the path and its interaction count is maintained by the server.

* Parameters: `id` (path), a positive whole-number item ID; JSON body with `name`, `locationID`, `category`, `quantity`, `price`, `units`, `lowQuantityThreshold`, `expirationDate`, and `purchased`.
* Success: `200` with the updated item.
* Errors:
    * `400` `{ error: string }` when the ID or body is invalid.
    * `404` `{ error: string }` when no item has that ID.
    * `500` `{ error: string }` when saving the inventory fails.

### PUT /locations/:id

Updates a location's name and temperature zone. Its ID and interaction count are maintained by the server.

* Parameters: `id` (path), a positive whole-number location ID; JSON body with `locationName` (string) and `temperatureZone` (`"Cold"`, `"Frozen"`, or `"Ambient"`).
* Success: `200` with the updated location.
* Errors:
    * `400` `{ error: string }` when the ID or body is invalid.
    * `404` `{ error: string }` when no location has that ID.
    * `500` `{ error: string }` when saving the inventory fails.

### DELETE /items/:id

Deletes and returns the item with the requested ID.

* Parameters: `id` (path), a positive whole-number item ID.
* Success: `200` with the deleted item.
* Errors:
    * `400` `{ error: string }` when `id` is not a positive whole number.
    * `404` `{ error: string }` when no item has that ID.
    * `500` `{ error: string }` when saving the inventory fails.

### DELETE /locations/:id

Deletes and returns the location with the requested ID.

* Parameters: `id` (path), a positive whole-number location ID.
* Success: `200` with the deleted location.
* Errors:
    * `400` `{ error: string }` when `id` is not a positive whole number.
    * `404` `{ error: string }` when no location has that ID.
    * `500` `{ error: string }` when saving the inventory fails.

### GET /grocery-list

Returns unpurchased items that are low in stock or expired.

* Parameters:
* Success: `200` with `[...item...]`, an array of grocery-list items.
* Errors:

### GET /grocery-list/cost-estimate

Returns the total price of low-stock and expired items and those items.

* Parameters:
* Success: `200` with `{ totalCost: number, items: [...item...] }`. Each item's cost is its quantity multiplied by its price; an item with no price has price `0`.
* Errors:

### POST /items

Creates an item. The ID is assigned by the inventory, and `price` defaults to `0` when omitted.

* Parameters: JSON body with `name` (string), `locationID` (positive whole number), `category` (string), `quantity` (nonnegative whole number), `units` (string), `interactions` (nonnegative whole number), `lowQuantityThreshold` (positive whole number), and `expirationDate` (valid date string). `price` (nonnegative number) is optional. `purchased` (boolean) is optional and defaults to `false`.
* Success: `201` with the created item.
* Errors:
    * `400` `{ error: string }` when the body is invalid.
    * `409` `{ error: string }` when the inventory refuses the item.
    * `500` `{ error: string }` when saving the inventory fails.

### POST /locations

Creates a location. Its ID is assigned by the inventory unless a `locationID` is supplied.

* Parameters: JSON body with `locationName` (string), `temperatureZone` (`"Cold"`, `"Frozen"`, or `"Ambient"`), and `interactions` (nonnegative whole number). `locationID` (positive whole number) is optional.
* Success: `201` with the created location.
* Errors:
    * `400` `{ error: string }` when the body is invalid.
    * `409` `{ error: string }` when a location with that ID already exists.
    * `500` `{ error: string }` when saving the inventory fails.

### POST /items/:id/interactions

Records an interaction with an item, incrementing its interaction count.

* Parameters: `id` (path), a positive whole-number item ID.
* Success: `200` with the updated item.
* Errors:
    * `400` `{ error: string }` when `id` is not a positive whole number.
    * `404` `{ error: string }` when no item has that ID.
    * `500` `{ error: string }` when saving the inventory fails.

### PUT /items/:id/quantity

Updates an item's quantity and records an interaction. Updating quantity marks the item as not purchased.

* Parameters: `id` (path), a positive whole-number item ID; JSON body `{ quantity: number }`, where quantity must be a nonnegative whole number.
* Success: `200` with the updated item.
* Errors:
    * `400` `{ error: string }` when the ID or body is invalid.
    * `404` `{ error: string }` when no item has that ID.
    * `500` `{ error: string }` when saving the inventory fails.

### PUT /items/:id/purchased

Sets whether an item has been purchased and records an interaction.

* Parameters: `id` (path), a positive whole-number item ID; JSON body `{ purchased: boolean }`.
* Success: `200` with the updated item.
* Errors:
    * `400` `{ error: string }` when the ID or body is invalid.
    * `404` `{ error: string }` when no item has that ID.
    * `500` `{ error: string }` when saving the inventory fails.

### GET /health

Reports whether the service is responding.

* Parameters:
* Success: `200` with `{ ok: true, service: string }`.
* Errors:

Persistence is handled by the service at startup and by state-changing handlers. It does not have a separate API endpoint.

An item response has the fields `name`, `id`, `locationID`, `category`, `quantity`, `price`, `units`, `interactions`, `lowQuantityThreshold`, `expirationDate` (ISO date string), and `purchased`. A location response has the fields `locationName`, `locationID`, `temperatureZone`, and `interactions`. Because of this, the full body of an item or has been shortened to simply `item` or `location` in several instances
