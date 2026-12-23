import type { ServerEvents } from "./server";

export class Logger {
  history = "";

  constructor(private server: ServerEvents) {}

  write(message: string) {
    message = `[${new Date().toLocaleTimeString()}] ${message}\n`;
    this.history += message;
    // [ext] em dev, repete no terminal para dar para ler erros da tela sem abrir o app
    if (process.env.VITE_DEV_SERVER_URL) process.stdout.write(message);
    this.server.sendEventTo("broadcast", {
      name: "MAIN->CLIENT::log-entry",
      payload: { message },
    });
  }
}
