// 2026-12-24 (kullanıcı) — stage alt top hedefi (backend RollGeometry ile aynı kural):
//   alt = yan × sin θ − (alt Ø − yan Ø) / 2
// DB'de ve Admin ekranında alt ofset = yan × sin θ durur; çap farkı stage geçişinde eklenir.

type Ms = Record<string, unknown> | null | undefined

const round2 = (v: number) => Math.round(v * 100) / 100

export function lowerFromSide(sideMm: number, thetaDeg: number): number {
  return round2(sideMm * Math.sin(((thetaDeg > 0 ? thetaDeg : 63) * Math.PI) / 180))
}

/** Stage'de alt top hedefine eklenen mm (kapalı / çaplar eşit → 0) */
export function stageLowerBalanceMm(ms: Ms): number {
  if (!ms || ms.variableRollFormulaEnabled !== true || ms.gonyeBalanceFormulaEnabled === false || ms.gonyeBalanceAtStageEnabled === false) return 0
  const lower = Number(ms.lowerBallDiameterMm)
  const side = Number(ms.leftBallDiameterMm) > 0 ? Number(ms.leftBallDiameterMm) : Number(ms.rightBallDiameterMm)
  if (!(lower > 0) || !(side > 0) || lower === side) return 0
  return round2(-(lower - side) / 2)
}
