import Link from "next/link";
import { CheckCircle2, Waves } from "lucide-react";

export default function VerifiedPage() {
    return (
        // الخلفية الغامقة بنفس درجة الموقع
        <div className="flex flex-col items-center justify-center min-h-screen bg-[#020817] px-4 relative overflow-hidden">

            {/* خلفية جمالية (توهج بنفسجي خفيف في الخلفية) */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-[120px] -z-10"></div>

            {/* اللوجو الرسمي للموقع */}
            <div className="flex items-center gap-3 mb-8">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-600">
                    <Waves className="h-6 w-6 text-white" />
                </div>
                <span className="text-xl font-bold text-white">Sea Code Academy</span>
            </div>

            {/* الكارد الشيك */}
            <div className="w-full max-w-md p-8 bg-slate-900/50 backdrop-blur-md border border-slate-800 shadow-2xl rounded-2xl text-center">

                {/* أيقونة النجاح */}
                <div className="flex justify-center mb-6">
                    <div className="rounded-full bg-green-500/10 p-4 ring-1 ring-green-500/20">
                        <CheckCircle2 className="h-12 w-12 text-green-500" />
                    </div>
                </div>

                {/* العنوان */}
                <h1 className="text-3xl font-bold text-white mb-3">
                    Email Verified! 🎉
                </h1>

                {/* الرسالة */}
                <p className="text-slate-400 mb-8 leading-relaxed">
                    Your account has been successfully activated.<br />
                    Welcome to the community!
                </p>

                {/* الزرار (بنفسجي زي صفحة اللوجين) */}
                <Link
                    href="/"
                    className="block w-full py-3 px-4 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-lg transition-all duration-200 shadow-lg shadow-purple-900/20 hover:shadow-purple-900/40"
                >
                    Go to Dashboard
                </Link>
            </div>
        </div>
    );
}