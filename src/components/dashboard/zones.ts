export const ZONE_CODES = ["I", "II", "III", "IV", "V", "VI"] as const;

/** Maps a canonical region code (e.g. "IV") to its 1-based zone number. */
export function zoneNumberFromCode(code: string): number | null {
  const index = ZONE_CODES.indexOf(
    code.trim().toUpperCase() as (typeof ZONE_CODES)[number],
  );
  return index >= 0 ? index + 1 : null;
}

/** Maps a 1-based zone number back to its canonical region code. */
export function zoneCodeFromNumber(zone: number): string {
  return ZONE_CODES[zone - 1] ?? "";
}

/** Shared props for the zone cross-highlight interaction between cards. */
export type ZoneInteractions = {
  activeZone: number | null;
  onHoverZone: (zone: number | null) => void;
  onToggleZone: (zone: number) => void;
};
