import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export interface KnowledgeHubItem {
    id: string;
    external_id: string;
    platform: string;
    title_en: string;
    content_en: string;
    title_ar?: string;
    summary_ar?: string;
    tags: string[];
    source_url: string;
    image_url?: string;
    author_name?: string;
    published_at?: string;
}

export function FeedCard({ item }: { item: KnowledgeHubItem }) {
    const isStackOverflow = item.platform === 'stackoverflow';
    const platformName = isStackOverflow ? 'Stack Overflow' : 'Dev.to';

    // Mock Icons for badges
    const PlatformIcon = isStackOverflow ? 'S' : 'D';

    return (
        <Card className="hover:bg-muted/50 transition-colors">
            <CardHeader className="flex flex-row items-start gap-4 space-y-0">
                <Avatar className="h-10 w-10 border">
                    <AvatarImage src={item.image_url} alt={item.author_name} />
                    <AvatarFallback>{item.author_name?.charAt(0) || 'U'}</AvatarFallback>
                </Avatar>
                <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                        <Link href={`/arena/community/${item.id}`} className="font-semibold text-lg hover:underline">
                            {item.title_ar || item.title_en}
                        </Link>
                        <Badge variant="secondary" className="flex items-center gap-1">
                            <span>{PlatformIcon}</span>
                            {platformName}
                        </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground">
                        {item.author_name && <span>By {item.author_name} • </span>}
                        {item.title_en !== item.title_ar && <span className="italic">{item.title_en}</span>}
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-2">
                    {item.summary_ar || 'No summary available.'}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                    {item.tags?.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs">
                            {tag}
                        </Badge>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}
