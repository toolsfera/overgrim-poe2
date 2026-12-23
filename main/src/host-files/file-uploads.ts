import path from "path";
import crypto from "crypto";
import fs from "fs";
import { app } from "electron";
import type { IncomingMessage, Server, ServerResponse } from "http";

export function addFileUploadRoutes(
  server: Server,
  // [ext] recusa quem não é a página do app
  refuse: (req: IncomingMessage, res: ServerResponse) => boolean,
) {
  const uploadsPath = path.join(app.getPath("userData"), "apt-data", "files");

  server.addListener("request", (req, res) => {
    if (req.method !== "GET" || !req.url?.startsWith("/uploads/")) return;
    if (refuse(req, res)) return; // [ext]

    // [ext] só o nome do arquivo: com "../" daria para ler fora da pasta
    fs.createReadStream(path.join(uploadsPath, path.basename(req.url)))
      .on("error", () => {
        res.statusCode = 404;
        res.end();
      })
      .pipe(res);
  });

  server.addListener("request", (req, res) => {
    if (req.method !== "POST" || !req.url?.startsWith("/uploads/")) return;
    if (refuse(req, res)) return; // [ext]

    let contents = Buffer.alloc(0);
    req.on("data", (chunk) => {
      if (contents.length > 16_000_000) {
        return req.destroy();
      }
      contents = Buffer.concat([contents, chunk]);
    });
    req.once("end", () => {
      const hash = crypto.createHash("md5").update(contents).digest("hex");
      const filename = `${hash}${path.extname(req.url!)}`;

      fs.mkdirSync(uploadsPath, { recursive: true });
      fs.writeFileSync(path.join(uploadsPath, filename), contents);

      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ name: filename }));
    });
  });
}
