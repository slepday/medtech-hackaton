const fs = require("fs");
const shell = `<style id="mydoc-web-shell">
  /* В браузере показываем приложение в ширине телефона */
  body { background: #f2f2f3; }
  #root > div { max-width: 480px; margin: 0 auto; background: #ffffff; box-shadow: 0 0 0 1px #e8e8e8; }
</style>
`;
for (const p of ["server/web/index.html", "mobile/dist/index.html"]) {
  let t = fs.readFileSync(p, "utf8");
  if (t.includes("mydoc-web-shell")) continue;
  t = t.replace("</head>", shell + "</head>");
  fs.writeFileSync(p, t);
}
console.log("patched");
