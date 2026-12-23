/** Área de transferência de mentira, com o atraso que a do Electron tem. */
export const board = { text: "", log: [] as string[], delay: 5 };

const later = async (run: () => void) => {
  await new Promise<void>((resolve) => {
    setTimeout(() => {
      run();
      resolve();
    }, board.delay);
  });
};

export const clipboard = {
  readText: async () => {
    await later(() => undefined);
    return board.text;
  },
  writeText: async (text: string) => {
    await later(() => {
      board.text = text;
      board.log.push(`escreveu:${text}`);
    });
  },
};
