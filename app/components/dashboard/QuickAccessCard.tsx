import { Card, CardContent } from '~/components/ui/card';
import { ArrowRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface QuickAccessCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  href: string;
  iconColor: string;
}

export function QuickAccessCard({
  icon: Icon,
  title,
  description,
  href,
  iconColor
}: QuickAccessCardProps) {
  return (
    <a href={href}>
      <Card className="bg-card/50 border-border/50 hover:bg-card/70 hover:border-border/70 transition-all cursor-pointer h-full">
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3 flex-1">
              <div className={`w-10 h-10 rounded-lg ${iconColor} flex items-center justify-center flex-shrink-0 mt-0.5`}>
                <Icon className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">{title}</p>
                <p className="text-xs text-muted-foreground mt-1">{description}</p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors mt-0.5 flex-shrink-0" />
          </div>
        </CardContent>
      </Card>
    </a>
  );
}
