import fs from "node:fs";
import path from "node:path";

/**
 * O que vale trazer: configurações e dados do app, o login do trade (`Network`, com a chave dele em
 * `Local State`) e o estado das telas. O resto da pasta é cache do navegador, que se refaz.
 */
const KEEP = [
  "apt-data",
  "Local State",
  "Local Storage",
  "Network",
  "Preferences",
];
/** Travas de quem está com a pasta aberta. */
const LOCKS = /^(LOCK|lockfile)$/i;

/**
 * O app mudou de nome, e o Electron tira a pasta de dados do nome. Copia a antiga para a nova uma vez
 * só: se a nova já tem configuração, nada é tocado. A antiga fica onde está, como reserva.
 */
export function moveOldData(from: string, to: string): boolean {
  const config = path.join("apt-data", "config.json");
  if (fs.existsSync(path.join(to, "apt-data"))) return false;
  if (!fs.existsSync(path.join(from, config))) return false;
  // Numa pasta ao lado, e só no fim com o nome certo: uma cópia pela metade não vira a oficial.
  const staging = `${to}.importando`;
  try {
    fs.rmSync(staging, { recursive: true, force: true });
    for (const name of KEEP) {
      const source = path.join(from, name);
      if (!fs.existsSync(source)) continue;
      fs.cpSync(source, path.join(staging, name), {
        recursive: true,
        filter: (file) => !LOCKS.test(path.basename(file)),
      });
    }
    keepFilterName(staging);
    fs.mkdirSync(to, { recursive: true });
    for (const name of fs.readdirSync(staging)) {
      const target = path.join(to, name);
      if (!fs.existsSync(target))
        fs.renameSync(path.join(staging, name), target);
    }
    return true;
  } catch {
    // Sem a cópia o app abre como novo, e a pasta antiga continua inteira.
    return false;
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}

/**
 * O filtro de loot sem nome próprio usava o do app. Quem já tinha um está com ele escolhido no jogo:
 * continua no mesmo arquivo, em vez de o app passar a gravar em outro.
 */
function keepFilterName(folder: string): void {
  const file = path.join(
    folder,
    "apt-data",
    "tool-storage",
    "loot-filter.json",
  );
  if (!fs.existsSync(file)) return;
  try {
    const filter = JSON.parse(fs.readFileSync(file, "utf8")) as {
      name?: string;
    };
    if (filter.name) return;
    filter.name = "Exile Companion";
    fs.writeFileSync(file, JSON.stringify(filter));
  } catch {
    // Arquivo estragado: o app já sabe lidar.
  }
}
