import { ApiClient, type Item, type Location } from "./client/api.js";
import { readItemForm, readLocationForm } from "./view/forms.js";

type FormCallbacks = {
	locations: () => Location[];
	setError: (message: string) => void;
	setSearch: (query: string, results: Item[], error?: string) => void;
	saved: (message: string) => Promise<void>;
	closeEditor: () => void;
};

export class DashboardForms {
	public constructor(
		private readonly api: ApiClient,
		private readonly callbacks: FormCallbacks,
	) {}

	public async submit(form: HTMLFormElement): Promise<void> {
		if (form.dataset.form === "search") {
			await this.search(form);
		} else if (form.dataset.form === "item") {
			await this.saveItem(form);
		} else if (form.dataset.form === "location") {
			await this.saveLocation(form);
		}
	}

	private async search(form: HTMLFormElement): Promise<void> {
		const query = String(new FormData(form).get("query") ?? "").trim();
		if (query === "") {
			this.callbacks.setError("Enter a name or category to search.");
			return;
		}
		const result = await this.api.searchItems(query);
		this.callbacks.setSearch(query, result.ok ? result.value : [], result.ok ? undefined : result.error);
	}

	private async saveItem(form: HTMLFormElement): Promise<void> {
		const fields = readItemForm(form, this.callbacks.locations());
		if (!fields.ok) {
			this.callbacks.setError(fields.error);
			return;
		}
		const id = form.dataset.id === undefined ? undefined : Number(form.dataset.id);
		const result =
			id === undefined ? await this.api.createItem(fields.value) : await this.api.updateItem(id, fields.value);
		if (!result.ok) {
			this.callbacks.setError(result.error);
			return;
		}
		this.callbacks.closeEditor();
		await this.callbacks.saved(id === undefined ? "Item added to your inventory." : "Item details updated.");
	}

	private async saveLocation(form: HTMLFormElement): Promise<void> {
		const fields = readLocationForm(form);
		if (!fields.ok) {
			this.callbacks.setError(fields.error);
			return;
		}
		const id = form.dataset.id === undefined ? undefined : Number(form.dataset.id);
		const result =
			id === undefined ? await this.api.createLocation(fields.value) : await this.api.updateLocation(id, fields.value);
		if (!result.ok) {
			this.callbacks.setError(result.error);
			return;
		}
		this.callbacks.closeEditor();
		await this.callbacks.saved(id === undefined ? "Location added." : "Location updated.");
	}
}
