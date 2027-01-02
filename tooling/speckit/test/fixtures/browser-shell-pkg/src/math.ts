export function add(a: number, b: number): number {
  return a + b;
}

// Not implemented yet: the red tests of the fixture expect clamp to keep x within [lo, hi].
export function clamp(x: number, lo: number, hi: number): number {
  void lo;
  void hi;
  return x;
}
