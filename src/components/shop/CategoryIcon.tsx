const PATHS: Record<string, string[]> = {
  camisa: ["M8 3L3 6l2 4 3-1v11h8V9l3 1 2-4-5-3a4 4 0 0 1-8 0z"],
  oversize: ["M7 3L2 6l2 5 3-1v11h10V10l3 1 2-5-5-3a5 5 0 0 1-10 0z"],
  polo: ["M8 3L3 6l2 4 3-1v11h8V9l3 1 2-4-5-3", "M9 3l3 5 3-5", "M12 8v3"],
  camisola: ["M8 3L3 7l2 5 3-1v10h8V11l3 1 2-5-5-4c0 3-2 4-4 4S8 6 8 3z"],
  ziper: ["M8 3L3 7l2 5 3-1v10h8V11l3 1 2-5-5-4c0 3-2 4-4 4S8 6 8 3z", "M12 8v13"],
  calcao: ["M5 4h14l1 16h-6l-2-9-2 9H4z"],
  bone: ["M4 15a8 8 0 0 1 16 0z", "M2 18h20"],
  blusao: ["M8 3L3 6l1 12 4 2V8l4 3 4-3v12l4-2 1-12-5-3-4 4z"],
};

export type CategoryIconName = keyof typeof PATHS;

/** Icone minimalista de linha, usado dentro do circulo preto dos cards de categoria. */
export function CategoryIcon({ name }: { name: CategoryIconName }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
