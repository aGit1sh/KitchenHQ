import { escapeHtml } from "./inventory.js";

type PageView = "home" | "inventory" | "grocery" | "location";

export function pageShell(
	content: string,
	notice: string,
	noticeKind: "success" | "error",
	currentView: PageView,
): string {
	return `
		<div class="app-shell">
			<header class="topbar">
				<a class="brand" href="/" aria-label="Kitchen home">K</a>
				<nav class="main-nav" aria-label="Main navigation">${navigation(currentView)}</nav>
			</header>
			<main>
				<div id="notice" class="notice${notice ? ` ${noticeKind}` : ""}" role="${noticeKind === "error" ? "alert" : "status"}" aria-live="polite">${escapeHtml(notice)}</div>
				${content}
			</main>
			<dialog id="editor-dialog" aria-labelledby="editor-title"></dialog>
		</div>
	`;
}

function navigation(currentView: PageView): string {
	return [
		navButton("home", "Locations", currentView),
		navButton("inventory", "All items", currentView),
		navButton("grocery", "Grocery list", currentView),
	].join("");
}

function navButton(view: PageView, label: string, currentView: PageView): string {
	const active = currentView === view;
	return `<button type="button" class="nav-link${active ? " active" : ""}" data-action="navigate" data-view="${view}" ${active ? 'aria-current="page"' : ""}>${label}</button>`;
}
