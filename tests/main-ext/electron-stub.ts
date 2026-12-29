/** Área de transferência de mentira, com o atraso que a do Electron tem. */
export const board = {
  text: "",
  /** Conteúdo que não é texto, como uma imagem; copiar texto o substitui. */
  items: [] as unknown[],
  log: [] as string[],
  delay: 5,
};

const later = async (run: () => void) => {
  await new Promise<void>((resolve) => {
    setTimeout(() => {
      run();
      resolve();
    }, board.delay);
  });
};

export const clipboard = {
  read: async () => {
    await later(() => undefined);
    return board.items;
  },
  write: async (items: unknown[]) => {
    await later(() => {
      board.items = items;
    });
  },
  readText: async () => {
    await later(() => undefined);
    return board.text;
  },
  writeText: async (text: string) => {
    await later(() => {
      board.text = text;
      board.items = [];
      board.log.push(`escreveu:${text}`);
    });
  },
};
