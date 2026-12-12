import { SectionHeading } from "@/components/portfolio/section-heading";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { profile, site } from "@/content/portfolio";

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("");
}

export function ProfileSection() {
  return (
    <section id="profile" aria-labelledby="profile-heading" className="flex scroll-mt-20 flex-col gap-6">
      <SectionHeading id="profile-heading" title="Profile" />
      <Card className="border-border bg-card backdrop-blur-md">
        <CardContent className="flex flex-col gap-6 px-5 sm:px-6">
          <div className="flex items-center gap-4">
            <Avatar className="size-16 border border-primary/40 sm:size-20">
              <AvatarFallback className="bg-secondary font-heading text-lg">{initials(site.name)}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col gap-1">
              <h3 className="text-2xl font-medium">{site.name}</h3>
              <p className="text-sm text-muted-foreground">{profile.summary}</p>
            </div>
          </div>

          <p className="leading-relaxed text-muted-foreground">{profile.bio}</p>

          <div className="flex flex-col gap-3">
            <span className="text-xs font-medium text-muted-foreground">Core Stack</span>
            <ul className="flex flex-wrap gap-2">
              {profile.stack.map((item) => (
                <li key={item}>
                  <Badge variant="secondary" className="rounded-full border-border px-3 py-1.5 text-foreground">
                    {item}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
