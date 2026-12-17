/** One thing that can be open on screen and closed again. */
export interface Closable {
  readonly isOpen: boolean;
  close(): void;
}

/**
 * Closes the topmost open one of `layers` (listed from the top down). True when one was closed,
 * false when nothing was open: the Android back button then leaves the game, as it does everywhere else.
 */
export function closeTop(layers: ReadonlyArray<Closable>): boolean {
  const top = layers.find((layer) => layer.isOpen);
  top?.close();
  return top !== undefined;
}
