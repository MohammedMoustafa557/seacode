"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface RegistrationFormProps {
  tournamentId: string;
  onRegistered?: () => void;
}

export function RegistrationForm({ tournamentId, onRegistered }: RegistrationFormProps) {
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("You must be logged in to register.");
        return;
      }

      const { error } = await supabase
        .from("tournament_participants")
        .insert({
          tournament_id: tournamentId,
          user_id: user.id,
          status: "registered",
          score: 0
        });

      if (error) throw error;

      toast.success("Successfully registered for the tournament!");
      if (onRegistered) onRegistered();
    } catch (error: any) {
      toast.error(error.message || "Failed to register");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button onClick={handleRegister} disabled={loading} className="w-full">
      {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
      Register for Tournament
    </Button>
  );
}
