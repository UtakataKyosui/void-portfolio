import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  id: string;
  title: string;
  description?: string;
  className?: string;
};

export function SectionHeading({ id, title, description, className }: SectionHeadingProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <h2 id={id} className="text-3xl font-semibold tracking-tight text-foreground">
        {title}
      </h2>
      {description ? <p className="text-muted-foreground">{description}</p> : null}
    </div>
  );
}
