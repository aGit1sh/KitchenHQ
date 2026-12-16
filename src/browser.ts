import { ApiClient } from "./client/api.js";
import { Dashboard } from "./dashboard.js";

const root = document.querySelector<HTMLElement>("#app");
if (root === null) {
	throw new Error("The page is missing its application root.");
}

void new Dashboard(root, new ApiClient()).start();
