import s from "./Logo.module.css";

/**
 * The real TGS lockup: the leaf "tgs" mark from thegreensolve.com plus the
 * wordmark in Space Grotesk.
 */
export function Logo({
  className,
  tone = "cream",
  word = "thegreensolve",
}: {
  className?: string;
  tone?: "cream" | "teal";
  word?: string;
}) {
  return (
    <span className={`${className ?? ""} ${s.lockup}`} data-tone={tone}>
      <img
        className={s.mark}
        src={tone === "teal" ? "/tgs-teal.png" : "/tgs-cream.png"}
        width={326}
        height={237}
        alt=""
        decoding="async"
      />
      <span className={s.word}>{word}</span>
    </span>
  );
}
