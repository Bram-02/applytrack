import clsx from "clsx";

const SIZES = {
  sm: "h-6 min-w-[1.05rem] px-[2px] text-base",
  md: "h-9 min-w-[1.5rem] px-[3px] text-2xl",
  lg: "h-14 min-w-[2.3rem] px-1 text-4xl",
} as const;

type Props = {
  text: string;
  size?: keyof typeof SIZES;
  className?: string;
};

/** Text rendered as split-flap tiles. Screen readers get the plain text. */
export function FlapText({ text, size = "md", className }: Props) {
  return (
    <span className={clsx("inline-flex gap-[3px] whitespace-nowrap", className)}>
      <span className="sr-only">{text}</span>
      {[...text].map((char, index) => (
        <span key={index} aria-hidden="true" className={clsx("flap", SIZES[size])}>
          {char === " " ? " " : char}
        </span>
      ))}
    </span>
  );
}
