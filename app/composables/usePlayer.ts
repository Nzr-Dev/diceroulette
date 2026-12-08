/** Nombre escrito por quien juega; se añade al historial. Texto libre, sin perfiles. */
export const usePlayer = () => useState<string>('player', () => '')
