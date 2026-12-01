const API = "http://localhost:4000/api/v1";
const RECORD = process.argv[2] ?? "cmx4bsoll001queccumk1ckmn";

const login = await fetch(`${API}/auth/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email: "owner@horizontravel.in", password: "Traveldesk@123" }),
});
const cookies = login.headers.getSetCookie?.() ?? [];
const cookie = cookies.map((c) => c.split(";")[0]).join("; ");
console.log("login", login.status, "cookies", cookies.length);

const linkRes = await fetch(`${API}/vouchers/${RECORD}/verify-link`, { headers: { cookie } });
const linkJson = await linkRes.json();
console.log("verify-link", linkRes.status, JSON.stringify(linkJson));
// APP_URL in this checkout is the machine's LAN address, which the local
// firewall blocks; the path is what matters, so rewrite the origin.
const url = linkJson?.data?.url?.replace(/^https?:\/\/[^/]+/, "http://localhost:4000");
if (!url) process.exit(1);

const pub = await fetch(url);
console.log("public ok", pub.status, JSON.stringify(await pub.json()));

const tampered = await fetch(`${url}x`);
console.log("tampered", tampered.status, JSON.stringify(await tampered.json()));

const swapped = await fetch(`${url.slice(0, url.lastIndexOf("/") + 1)}totally-made-up-token`);
console.log("bogus token", swapped.status, JSON.stringify(await swapped.json()));

const oldShape = await fetch(`${API}/vouchers/${RECORD}/verify`);
console.log("old id-only path", oldShape.status, JSON.stringify(await oldShape.json()).slice(0, 160));

const staffNoAuth = await fetch(`${API}/vouchers/${RECORD}/verify-link`);
console.log("verify-link without session", staffNoAuth.status);
