import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { z as meta } from "./kit-DUwfeiWe.mjs";
import { _ as lazyRouteComponent, v as createFileRoute } from "../_libs/@tanstack/react-router+[...].mjs";
require_jsx_runtime();
var $$splitComponentImporter = () => import("./leads._id-DRLExyZa.mjs");
var Route$1 = createFileRoute("/leads/$id")({
	head: () => meta("Lead Details", "Lead 360° — trip details, activity feed, call logs and follow-ups."),
	component: lazyRouteComponent($$splitComponentImporter, "component")
});
//#endregion
export { Route$1 as t };
