import fs from "node:fs";
import path from "node:path";
import { isKeyLine, tail } from "../../../../ipc/ext/feedback";

const NAME = /^\d{4}-\d{2}-\d{2}\.log$/;
const KEEP_DAYS = 3;
const MAX_BYTES = 2 * 1024 * 1024;

/**
 * O log em arquivo, um por dia: o da memória some ao fechar, justo depois de um travamento. Grava na
 * hora, porque a última linha antes de cair é a que importa. Falha de disco não atrapalha o app.
 */
export class LogFiles {
  private size = -1;
  private name = "";

  constructor(
    private readonly dir: string,
    private readonly now: () => Date = () => new Date(),
    private readonly maxBytes = MAX_BYTES,
  ) {}

  append(message: string): void {
    if (isKeyLine(message)) {
      return;
    }

    try {
      const file = this.open();

      if (this.size > this.maxBytes) {
        const kept = tail(fs.readFileSync(file, "utf8"), this.maxBytes / 2);
        fs.writeFileSync(file, kept);
        this.size = Buffer.byteLength(kept);
      }

      fs.appendFileSync(file, message);
      this.size += Buffer.byteLength(message);
    } catch {
      // Sem disco ou sem permissão: o log da memória continua.
    }
  }

  today(): string {
    try {
      return fs.readFileSync(path.join(this.dir, this.fileName()), "utf8");
    } catch {
      return "";
    }
  }

  private open(): string {
    const name = this.fileName();
    const file = path.join(this.dir, name);

    if (name !== this.name) {
      fs.mkdirSync(this.dir, { recursive: true });
      this.name = name;
      this.size = fs.existsSync(file) ? fs.statSync(file).size : 0;
      this.dropOld();
    }

    return file;
  }

  private dropOld(): void {
    const old = fs
      .readdirSync(this.dir)
      .filter((name) => NAME.test(name) && name !== this.name)
      .sort()
      .slice(0, -(KEEP_DAYS - 1));

    for (const name of old) {
      fs.rmSync(path.join(this.dir, name), { force: true });
    }
  }

  /** O dia é o do relógio da pessoa. */
  private fileName(): string {
    const date = this.now();
    const two = (value: number) => String(value).padStart(2, "0");
    return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}.log`;
  }
}
