import type { Achievement } from "@/lib/notion";

export function ProfileAchievements({
  achievements,
}: {
  achievements: ReadonlyArray<Achievement>;
}) {
  if (!achievements.length) {
    return null;
  }
  return (
    <section
      aria-labelledby="profile-achievements-heading"
      className="grid gap-4 rounded-2xl border border-border bg-card p-6 sm:p-8"
    >
      <div className="flex flex-col gap-3">
        <h2 id="profile-achievements-heading" className="text-2xl font-semibold">
          実績 / Observation Log
        </h2>
        <ul className="flex flex-col divide-y divide-border">
          {achievements.map((item) => (
            <li key={item.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                {item.date ? (
                  <time dateTime={item.date} className="text-xs text-muted-foreground">
                    {item.date.replaceAll("-", ".")}
                  </time>
                ) : null}
                <p className="font-medium text-foreground">
                  {item.href ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline-offset-4 hover:underline"
                    >
                      {item.title}
                      <span className="sr-only">（新しいタブで開く）</span>
                    </a>
                  ) : (
                    item.title
                  )}
                </p>
              </div>
              {item.summary ? (
                <p className="text-sm text-muted-foreground">{item.summary}</p>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
