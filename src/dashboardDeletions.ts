import { ApiClient, type Item, type Location } from "./client/api.js";

type DeleteCallbacks = {
	items: () => Item[];
	setError: (message: string) => void;
	closeEditor: () => void;
	itemDeleted: () => Promise<void>;
	locationDeleted: () => Promise<void>;
};

export class DashboardDeletions {
	public constructor(
		private readonly api: ApiClient,
		private readonly callbacks: DeleteCallbacks,
	) {}

	public async deleteItem(id: number): Promise<void> {
		const result = await this.api.deleteItem(id);
		if (!result.ok) {
			this.callbacks.setError(result.error);
			return;
		}
		this.callbacks.closeEditor();
		await this.callbacks.itemDeleted();
	}

	public async deleteLocation(id: number): Promise<void> {
		if (this.callbacks.items().some((item) => item.locationID === id)) {
			this.callbacks.setError("Move or delete this location's items before deleting the location.");
			return;
		}
		const result = await this.api.deleteLocation(id);
		if (!result.ok) {
			this.callbacks.setError(result.error);
			return;
		}
		this.callbacks.closeEditor();
		await this.callbacks.locationDeleted();
	}
}
