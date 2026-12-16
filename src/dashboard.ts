import { ApiClient, type Item, type Location } from "./client/api.js";
import { DashboardDeletions } from "./dashboardDeletions.js";
import { DashboardForms } from "./dashboardForms.js";
import { itemEditor, locationEditor } from "./view/editors.js";
import { pageShell } from "./view/layout.js";
import { PageNotice } from "./view/notice.js";
import { groceryPage, homePage, type ItemSort, inventoryPage } from "./view/pages.js";

type PageView = "home" | "inventory" | "grocery" | "location";

export class Dashboard {
	private items: Item[] = [];
	private locations: Location[] = [];
	private groceryItems: Item[] = [];
	private estimate: { totalCost: number; items: Item[] } | undefined;
	private currentView: PageView = "home";
	private activeLocationId: number | undefined;
	private searchResults: Item[] | undefined;
	private searchQuery = "";
	private sort: ItemSort = "popular";
	private groceryLoading = false;
	private loading = true;
	private readonly notice = new PageNotice();
	private readonly forms: DashboardForms;
	private readonly deletions: DashboardDeletions;

	public constructor(
		private readonly root: HTMLElement,
		private readonly api: ApiClient,
	) {
		this.forms = new DashboardForms(api, {
			locations: (): Location[] => this.locations,
			setError: (message: string): void => this.setNotice(message, "error"),
			setSearch: (query: string, results: Item[], error?: string): void => {
				this.searchQuery = query;
				this.searchResults = results;
				this.setNotice(
					error ?? `${results.length} ${results.length === 1 ? "match" : "matches"} found.`,
					error ? "error" : "success",
				);
				this.render();
			},
			saved: (message: string): Promise<void> => this.afterMutation(message),
			closeEditor: (): void => this.closeEditor(),
		});
		this.deletions = new DashboardDeletions(api, {
			items: (): Item[] => this.items,
			setError: (message: string): void => this.setNotice(message, "error"),
			closeEditor: (): void => this.closeEditor(),
			itemDeleted: (): Promise<void> => this.afterMutation("Item deleted."),
			locationDeleted: async (): Promise<void> => {
				this.currentView = "home";
				this.activeLocationId = undefined;
				await this.afterMutation("Location deleted.");
			},
		});
		this.root.addEventListener("click", (event) => this.onClick(event));
		this.root.addEventListener("change", (event) => this.onChange(event));
		this.root.addEventListener("submit", (event) => this.onSubmit(event));
	}

	public async start(): Promise<void> {
		this.render();
		await this.loadInventory();
		this.loading = false;
		this.render();
	}

	private async loadInventory(): Promise<boolean> {
		const [items, locations] = await Promise.all([this.api.listItems(), this.api.listLocations()]);
		if (!items.ok || !locations.ok) {
			this.setNotice(!items.ok ? items.error : !locations.ok ? locations.error : "Could not load inventory.", "error");
			return false;
		}
		this.items = items.value;
		this.locations = locations.value;
		return true;
	}

	private async loadGrocery(): Promise<boolean> {
		this.groceryLoading = true;
		const [items, estimate] = await Promise.all([this.api.getGroceryList(), this.api.getCostEstimate()]);
		if (!items.ok || !estimate.ok) {
			this.setNotice(
				!items.ok ? items.error : !estimate.ok ? estimate.error : "Could not load the grocery list.",
				"error",
			);
			this.groceryLoading = false;
			return false;
		} else {
			this.groceryItems = items.value;
			this.estimate = estimate.value;
		}
		this.groceryLoading = false;
		return true;
	}

	private render(): void {
		const content = this.loading ? `<div class="loading-state">Loading your kitchen…</div>` : this.renderPage();
		this.root.innerHTML = pageShell(content, this.notice.message, this.notice.kind, this.currentView);
	}

	private renderPage(): string {
		if (this.currentView === "home") {
			return homePage(this.locations, this.items);
		}
		if (this.currentView === "grocery") {
			return groceryPage(this.groceryItems, this.estimate, this.groceryLoading, (id) => this.locationName(id));
		}
		return inventoryPage(
			this.items,
			this.locations,
			this.currentView === "location" ? this.activeLocationId : undefined,
			this.searchResults,
			this.searchQuery,
			(id) => this.locationName(id),
			this.sort,
		);
	}

	private async onClick(event: Event): Promise<void> {
		const button = this.actionButton(event.target);
		if (button === null || button.disabled) {
			return;
		}
		await this.runAction(button);
	}

	private actionButton(target: EventTarget | null): HTMLButtonElement | null {
		return target instanceof Element ? target.closest<HTMLButtonElement>("button[data-action]") : null;
	}

	private async runAction(button: HTMLButtonElement): Promise<void> {
		const action = button.dataset.action;
		const id = Number(button.dataset.id);
		if (await this.navigate(action, button, id)) {
			return;
		}
		if (this.openEditor(action, id)) {
			return;
		}
		await this.handleUtilityAction(action, button, id);
	}

	private async navigate(action: string | undefined, button: HTMLButtonElement, id: number): Promise<boolean> {
		if (action === "navigate") {
			this.currentView = button.dataset.view as PageView;
			this.activeLocationId = undefined;
			this.searchResults = undefined;
			this.searchQuery = "";
			this.estimate = undefined;
			this.render();
			if (this.currentView === "grocery") {
				await this.loadGrocery();
				this.render();
			}
			return true;
		}
		if (action === "open-location") {
			this.currentView = "location";
			this.activeLocationId = id;
			this.searchResults = undefined;
			this.searchQuery = "";
			this.render();
			return true;
		}
		return false;
	}

	private openEditor(action: string | undefined, id: number): boolean {
		if (action === "create-item" || action === "edit-item") {
			const item = action === "edit-item" ? this.items.find((entry) => entry.id === id) : undefined;
			if (action === "edit-item" && item === undefined) {
				this.setNotice("That item is no longer available. Refresh the page and try again.", "error");
				return true;
			}
			if (this.locations.length === 0) {
				this.setNotice("Add a storage location before creating an item.", "error");
				return true;
			}
			this.showEditor(itemEditor(this.locations, item));
			return true;
		}
		if (action === "create-location" || action === "edit-location") {
			const location = action === "edit-location" ? this.locations.find((entry) => entry.locationID === id) : undefined;
			if (action === "edit-location" && location === undefined) {
				this.setNotice("That location is no longer available. Refresh the page and try again.", "error");
				return true;
			}
			const count = location ? this.items.filter((item) => item.locationID === location.locationID).length : 0;
			this.showEditor(locationEditor(location, count));
			return true;
		}
		return false;
	}

	private async handleUtilityAction(action: string | undefined, button: HTMLButtonElement, id: number): Promise<void> {
		if (action === "change-quantity") {
			await this.changeQuantity(id, Number(button.dataset.change));
		} else if (action === "clear-search") {
			this.searchResults = undefined;
			this.searchQuery = "";
			this.setNotice("");
			this.render();
		} else if (action === "reload-grocery") {
			this.estimate = undefined;
			this.render();
			await this.loadGrocery();
			this.render();
		} else if (action === "close-editor") {
			this.closeEditor();
		} else if (action === "delete-item") {
			await this.confirmDeleteItem(id);
		} else if (action === "delete-location") {
			await this.confirmDeleteLocation(id);
		}
	}

	private async confirmDeleteItem(id: number): Promise<void> {
		if (globalThis.confirm("Delete this item? This cannot be undone.")) {
			await this.deletions.deleteItem(id);
		}
	}

	private async confirmDeleteLocation(id: number): Promise<void> {
		if (globalThis.confirm("Delete this location? This cannot be undone.")) {
			await this.deletions.deleteLocation(id);
		}
	}

	private async onChange(event: Event): Promise<void> {
		const target = event.target;
		if (target instanceof HTMLSelectElement && target.dataset.action === "sort-items") {
			if (
				target.value === "popular" ||
				target.value === "name" ||
				target.value === "quantity" ||
				target.value === "price"
			) {
				this.sort = target.value;
				this.render();
			}
			return;
		}
		if (!(target instanceof HTMLInputElement) || target.dataset.action !== "purchase-item") {
			return;
		}
		const result = await this.api.setPurchased(Number(target.dataset.id), target.checked);
		if (!result.ok) {
			this.setNotice(result.error, "error");
			target.checked = !target.checked;
		} else {
			await this.afterMutation(target.checked ? "Marked as purchased." : "Added back to your grocery list.");
		}
	}

	private async onSubmit(event: Event): Promise<void> {
		const form = event.target;
		if (!(form instanceof HTMLFormElement)) {
			return;
		}
		event.preventDefault();
		if (!form.reportValidity()) {
			this.setNotice("Check the highlighted fields and enter valid values.", "error");
			return;
		}
		await this.forms.submit(form);
	}

	private async changeQuantity(id: number, change: number): Promise<void> {
		const item = this.items.find((entry) => entry.id === id);
		if (item === undefined) {
			this.setNotice("Could not find item with ID " + id, "error");
			return;
		}
		const quantity = item.quantity + change;
		if (!Number.isSafeInteger(quantity) || quantity < 0) {
			this.setNotice("Quantity cannot go below zero.", "error");
			return;
		}
		const result = await this.api.updateQuantity(id, quantity);
		if (!result.ok) {
			this.setNotice(result.error, "error");
		} else {
			await this.afterMutation("Quantity updated.");
		}
	}

	private async afterMutation(message: string): Promise<void> {
		const loaded = await this.loadInventory();
		if (!loaded) {
			this.render();
			return;
		}
		if (this.currentView === "grocery" && !(await this.loadGrocery())) {
			this.render();
			return;
		}
		this.setNotice(message);
		this.render();
	}

	private showEditor(content: string): void {
		const dialog = this.root.querySelector<HTMLDialogElement>("#editor-dialog");
		if (dialog === null) {
			return;
		}
		dialog.innerHTML = content;
		dialog.showModal();
	}

	private closeEditor(): void {
		this.root.querySelector<HTMLDialogElement>("#editor-dialog")?.close();
	}

	private locationName(id: number): string {
		return this.locations.find((location) => location.locationID === id)?.locationName ?? `Location ${id}`;
	}

	private setNotice(message: string, kind: "success" | "error" = "success"): void {
		this.notice.show(this.root, message, kind);
	}
}
