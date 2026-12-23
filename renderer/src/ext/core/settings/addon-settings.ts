/**
 * As configurações gerais são lidas também pelo processo main, então o código mora
 * em ipc/ext/ (pasta compartilhada pelos dois lados). Este módulo só reexporta.
 */
export * from "@ipc/ext/addon-settings";
