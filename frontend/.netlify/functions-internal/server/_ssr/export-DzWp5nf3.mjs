//#region node_modules/.nitro/vite/services/ssr/assets/export-DzWp5nf3.js
/** Download real rows already loaded from the API as a spreadsheet-friendly CSV. */
function downloadCsv(filename, columns, rows) {
	const quote = (value) => {
		return `"${(value instanceof Date ? value.toISOString() : String(value ?? "")).replaceAll("\"", "\"\"")}"`;
	};
	const body = [columns.map((column) => quote(column.label)).join(","), ...rows.map((row) => columns.map((column) => quote(row[column.key])).join(","))].join("\r\n");
	const url = URL.createObjectURL(new Blob([`\uFEFF${body}`], { type: "text/csv;charset=utf-8" }));
	const link = document.createElement("a");
	link.href = url;
	link.download = filename;
	link.click();
	window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
//#endregion
export { downloadCsv as t };
