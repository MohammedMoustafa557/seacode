"use client";

export function OfficialSeal() {
    return (
        <div style={{ width: "150px", height: "150px", position: "relative" }}>
            {/* نستخدم SVG لرسم النصوص المنحنية والدوائر بدقة عالية
         لاحظ استخدام ألوان HEX لتجنب مشاكل التحميل
      */}
            <svg viewBox="0 0 200 200" width="150" height="150">
                <defs>
                    {/* مسار دائري للنص العلوي */}
                    <path
                        id="textCircleTop"
                        d="M 20, 100 a 80,80 0 1,1 160,0"
                        fill="none"
                    />
                    {/* مسار دائري للنص السفلي (معكوس ليقرأ بشكل صحيح) */}
                    <path
                        id="textCircleBottom"
                        d="M 30, 100 a 70,70 0 0,0 140,0"
                        fill="none"
                    />
                </defs>

                {/* الدائرة الخارجية المزخرفة */}
                <circle cx="100" cy="100" r="95" fill="#fffbeb" stroke="#eab308" strokeWidth="3" />
                <circle cx="100" cy="100" r="90" fill="none" stroke="#1a365d" strokeWidth="1" />

                {/* الدائرة الداخلية المنقطة */}
                <circle cx="100" cy="100" r="70" fill="none" stroke="#eab308" strokeWidth="2" strokeDasharray="5,5" />

                {/* النص العلوي: اسم الأكاديمية */}
                <text fill="#1a365d" fontSize="19" fontWeight="bold" letterSpacing="2" style={{ fontFamily: "serif" }}>
                    <textPath href="#textCircleTop" startOffset="50%" textAnchor="middle">
                        SEACODE ACADEMY
                    </textPath>
                </text>

                {/* النص السفلي: شهادة رسمية */}
                <text fill="#eab308" fontSize="16" fontWeight="bold" letterSpacing="1" style={{ fontFamily: "serif" }}>
                    <textPath href="#textCircleBottom" startOffset="50%" textAnchor="middle">
                        OFFICIAL CERTIFICATION
                    </textPath>
                </text>

                {/* أيقونة القبعة في المنتصف */}
                <g transform="translate(65, 65) scale(3)">
                    <path
                        d="M22 10v6M2 10l10-5 10 5-10 5z"
                        fill="#1a365d"
                        stroke="#1a365d"
                        strokeWidth="1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                    <path
                        d="M6 12v5c3 3 9 3 12 0v-5"
                        fill="none"
                        stroke="#1a365d"
                        strokeWidth="1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </g>
            </svg>
        </div>
    );
}