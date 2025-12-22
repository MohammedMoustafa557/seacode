"use client";

import { useState } from "react";
import { VideoPlayer } from "./video-player";

export function CoursePlayer({ lessons }) {
    const [index, setIndex] = useState(0);

    return (
        <VideoPlayer
            key={lessons[index].id}
            url={lessons[index].videoUrl}
            title={lessons[index].title}
            lessonId={lessons[index].id}
            onVideoEnd={() => setIndex((i) => i + 1)}
        />
    );
}
