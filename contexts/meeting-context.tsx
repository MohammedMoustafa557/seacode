"use client";

import { createContext, useContext, useState, ReactNode } from "react";

export interface ActiveMeeting {
    id: string;
    token: string;
    session: any;
    isInstructor: boolean;
}

interface MeetingContextType {
    activeMeeting: ActiveMeeting | null;
    joinMeeting: (meeting: ActiveMeeting) => void;
    leaveMeeting: () => void;
}

const MeetingContext = createContext<MeetingContextType | null>(null);

export function MeetingProvider({ children }: { children: ReactNode }) {
    const [activeMeeting, setActiveMeeting] = useState<ActiveMeeting | null>(null);

    const joinMeeting = (meeting: ActiveMeeting) => setActiveMeeting(meeting);

    const leaveMeeting = () => setActiveMeeting(null);

    return (
        <MeetingContext.Provider value={{ activeMeeting, joinMeeting, leaveMeeting }}>
            {children}
        </MeetingContext.Provider>
    );
}

export const useMeetingContext = () => {
    const context = useContext(MeetingContext);
    if (!context) {
        throw new Error("useMeetingContext must be used within a MeetingProvider");
    }
    return context;
};