import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  id: string;
  title: string;
  eyebrow?: string;
  description?: string;
  className?: string;
  transitionName?: string;
};

export function SectionHeading({
  id,
  title,
  eyebrow,
  description,
  className,
  transitionName,
}: SectionHeadingProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {eyebrow ? (
        <p
          aria-hidden="true"
          className="flex items-center gap-2 text-xs font-medium tracking-wide text-primary"
        >
          <span className="observatory-porthole" />
          {eyebrow}
        </p>
      ) : null}
      <h2
        id={id}
        className="text-[clamp(1.75rem,3.5vw,2.5rem)] leading-tight font-semibold text-balance text-foreground"
        style={{ viewTransitionName: transitionName }}
      >
        {title}
      </h2>
      {description ? <p className="portfolio-copy text-muted-foreground">{description}</p> : null}
    </div>
  );
}
