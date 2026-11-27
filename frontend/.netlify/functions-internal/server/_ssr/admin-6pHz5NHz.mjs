import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { x as Navigate } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/admin-6pHz5NHz.js
var import_jsx_runtime = require_jsx_runtime();
function AdminRedirect() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
		to: "/superadmin",
		replace: true
	});
}
//#endregion
export { AdminRedirect as component };
