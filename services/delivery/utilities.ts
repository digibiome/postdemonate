export function equalNumbers(left: number[], right: number[]) {
  return (
    JSON.stringify([...left].sort((a, b) => a - b)) ===
    JSON.stringify([...right].sort((a, b) => a - b))
  );
}

export function equalStrings(left: string[], right: string[]) {
  return JSON.stringify([...left].sort()) === JSON.stringify([...right].sort());
}
