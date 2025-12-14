"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trophy, Star } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface LeaderboardUser {
  id: string;
  full_name: string;
  avatar_url: string;
  xp: number;
}

export function Leaderboard() {
  const [users, setUsers] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url, xp")
        .order("xp", { ascending: false })
        .limit(5);
      if (error) console.error("Error fetching leaderboard:", error);
      else setUsers(data as LeaderboardUser[]);
      setLoading(false);
    };
    fetchLeaderboard();
  }, []);

  const getMedalColor = (rank: number) => {
    if (rank === 0) return "text-yellow-400";
    if (rank === 1) return "text-gray-400";
    if (rank === 2) return "text-orange-400";
    return "text-muted-foreground";
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-primary" />
          Leaderboard
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading && <p>Loading leaderboard...</p>}
        {!loading && (
          <div className="space-y-4">
            {users.map((user, index) => (
              <div key={user.id} className="flex items-center gap-4">
                <span
                  className={`w-6 font-bold text-lg ${getMedalColor(index)}`}
                >
                  {index + 1}
                </span>
                <Avatar className="h-9 w-9">
                  <AvatarImage src={user.avatar_url} alt={user.full_name} />
                  <AvatarFallback>
                    {user.full_name?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <p className="font-medium flex-1 truncate">{user.full_name}</p>
                <div className="flex items-center gap-1 text-sm font-semibold">
                  <Star className="h-4 w-4 text-yellow-400" />
                  {user.xp}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
