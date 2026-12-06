// Start file for cPanel ("Setup Node.js App" → Application startup file: server.js).
// Run `npm run build` first; this serves the built app. Locally you can still use `npm run dev` / `npm start`.
const { createServer } = require("node:http");
const next = require("next");

const port = parseInt(process.env.PORT || "3000", 10);
const app = next({ dev: false, dir: __dirname });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => handle(req, res)).listen(port, () => {
    console.log(`> Amora running on port ${port}`);
  });
});
