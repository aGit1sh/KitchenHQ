export class PageNotice {
	public message = "";
	public kind: "success" | "error" = "success";
	private timeout: ReturnType<typeof setTimeout> | undefined;

	public show(root: HTMLElement, message: string, kind: "success" | "error" = "success"): void {
		this.message = message;
		this.kind = kind;
		if (this.timeout !== undefined) {
			clearTimeout(this.timeout);
			this.timeout = undefined;
		}
		const notice = root.querySelector<HTMLElement>("#notice");
		if (notice === null) {
			return;
		}
		notice.textContent = message;
		notice.className = `notice${message ? ` ${kind}` : ""}`;
		notice.setAttribute("role", kind === "error" ? "alert" : "status");
		if (message !== "") {
			this.timeout = setTimeout(() => {
				this.message = "";
				this.timeout = undefined;
				const currentNotice = root.querySelector<HTMLElement>("#notice");
				if (currentNotice !== null) {
					currentNotice.textContent = "";
					currentNotice.className = "notice";
				}
			}, 3000);
		}
	}
}
