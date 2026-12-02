import { ICONS, type IconDef, type IconName } from "@/lib/icons";

/**
 * Renders an icon from lib/icons. No hooks / client APIs, so it works in client
 * components, server components and Satori card templates alike.
 */
export function Icon({
  name,
  size = 24,
  color = "currentColor",
  strokeWidth = 2,
  className,
  style,
  title,
}: {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
  title?: string;
}) {
  const def: IconDef = ICONS[name];
  const paint = def.filled
    ? { fill: color, stroke: "none" }
    : { fill: "none", stroke: color, strokeWidth, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      style={style}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {def.shapes.map((s, i) =>
        "d" in s ? (
          <path key={i} d={s.d} {...paint} />
        ) : "circle" in s ? (
          <circle key={i} cx={s.circle[0]} cy={s.circle[1]} r={s.circle[2]} {...paint} />
        ) : (
          <rect key={i} x={s.rect[0]} y={s.rect[1]} width={s.rect[2]} height={s.rect[3]} rx={s.rect[4]} {...paint} />
        ),
      )}
    </svg>
  );
}
