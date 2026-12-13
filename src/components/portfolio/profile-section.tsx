import { SectionHeading } from "@/components/portfolio/section-heading";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { profile, site } from "@/content/portfolio";

export function ProfileSection() {
  return (
    <section
      id="profile"
      aria-labelledby="profile-heading"
      className="flex scroll-mt-20 flex-col gap-6"
    >
      <SectionHeading id="profile-heading" eyebrow="02 / ABOUT ME" title="私について" />
      <Card className="border-border bg-card backdrop-blur-md">
        <CardContent className="grid grid-cols-1 gap-6 px-5 sm:px-6 md:grid-cols-12 md:items-start md:gap-8 md:px-8">
          <div className="flex flex-col gap-2 md:col-span-4">
            <h3 className="font-name text-2xl font-medium">{site.name}</h3>
            <p className="text-sm text-muted-foreground">{site.role}</p>
          </div>

          <div className="flex flex-col gap-6 md:col-span-8">
            <p className="portfolio-copy text-muted-foreground">{profile.bio}</p>

            <div className="flex flex-col gap-3">
              <h3 className="font-sans text-sm font-medium text-muted-foreground">得意領域</h3>
              <ul className="flex flex-wrap gap-2">
                {profile.stack.map((item) => (
                  <li key={item}>
                    <Badge
                      variant="secondary"
                      className="rounded-full border-border px-3 py-1.5 text-foreground"
                    >
                      {item}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
