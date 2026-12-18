export const fmt = (n: number, dp = 1) =>
  Number.isFinite(n)
    ? n.toLocaleString("en-GB", {
        minimumFractionDigits: dp,
        maximumFractionDigits: dp,
      })
    : "—";

export const fmt0 = (n: number) => fmt(n, 0);
