"use client";

import { useRef, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Download, Loader2 } from "lucide-react";
import { toPng } from "html-to-image";
import jsPDF from "jspdf";
import { OfficialSeal } from "./official-seal";

interface CertificateProps {
    studentName: string;
    courseName: string;
    date: string;
    instructorName?: string;
    code: string;
}

export function CertificateView({
                                    studentName,
                                    courseName,
                                    date,
                                    instructorName = "SeaCode Academy Team",
                                    code,
                                }: CertificateProps) {
    const certRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [isDownloading, setIsDownloading] = useState(false);
    const [scale, setScale] = useState(1);

    // دالة ضبط الحجم للعرض على الشاشة فقط
    useEffect(() => {
        const handleResize = () => {
            if (containerRef.current) {
                const availableWidth = containerRef.current.offsetWidth - 32;
                const certOriginalWidth = 1123;
                const newScale = Math.min(availableWidth / certOriginalWidth, 1);
                setScale(newScale);
            }
        };
        handleResize();
        window.addEventListener("resize", handleResize);
        setTimeout(handleResize, 100);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    const handleDownload = async () => {
        if (!certRef.current) return;
        setIsDownloading(true);

        try {
            // 1. استنساخ العنصر
            const clone = certRef.current.cloneNode(true) as HTMLElement;

            // 2. إعداد النسخة للتصوير
            // ⚠️ التعديل الهام هنا: نضعها داخل الشاشة لكن في الخلفية
            clone.style.position = "fixed";
            clone.style.top = "0";      // داخل الشاشة
            clone.style.left = "0";     // داخل الشاشة
            clone.style.zIndex = "-9999"; // خلف كل العناصر (لن يراها المستخدم)
            clone.style.transform = "none"; // إلغاء التصغير
            clone.style.width = "1123px";   // عرض A4
            clone.style.height = "794px";   // ارتفاع A4
            clone.style.margin = "0";
            clone.style.padding = "40px";   // تأكيد الـ Padding

            // إضافة النسخة للصفحة
            document.body.appendChild(clone);

            // 3. ⏳ انتظار قصير جداً (Hack)
            // هذا يعطي المتصفح وقتاً لـ "رسم" العناصر داخل النسخة قبل تصويرها
            await new Promise((resolve) => setTimeout(resolve, 300));

            // 4. التقاط الصورة
            const dataUrl = await toPng(clone, {
                cacheBust: true,
                backgroundColor: "#ffffff", // إجبار الخلفية البيضاء
                pixelRatio: 2, // جودة الطباعة
                skipFonts: true,
                width: 1123,
                height: 794,
            });

            // 5. حذف النسخة فوراً
            document.body.removeChild(clone);

            // 6. إنشاء الـ PDF
            const pdf = new jsPDF("l", "mm", "a4");
            const pageWidth = 297;
            const pageHeight = 210;

            pdf.addImage(dataUrl, "PNG", 0, 0, pageWidth, pageHeight);
            pdf.save(`Certificate-${code}.pdf`);

        } catch (err) {
            console.error("Failed to download certificate", err);
            alert("Error generating certificate. Please try again.");
        } finally {
            setIsDownloading(false);
        }
    };

    return (
        <div className="flex flex-col items-center gap-4 w-full select-none">
            {/* الحاوية للعرض على الشاشة */}
            <div
                ref={containerRef}
                className="w-full relative flex justify-center items-start overflow-hidden py-4"
                style={{ height: `${794 * scale + 40}px` }}
            >
                {/* تصميم الشهادة:
                   نستخدم الأبعاد الأصلية (1123x794)
                   والـ scale هو المسؤول عن تصغيرها للموبايل واللابتوب
                */}
                <div
                    id="certificate-card"
                    ref={certRef}
                    style={{
                        transform: `scale(${scale})`,
                        transformOrigin: "top center",
                        position: "absolute",
                        top: "20px",
                        width: "1123px",
                        height: "794px",
                        backgroundColor: "#ffffff",
                        color: "#1f2937",
                        fontFamily: "'Times New Roman', serif",
                        border: "12px double #1a365d",
                        padding: "40px",
                        boxSizing: "border-box",
                        display: "flex",
                        flexDirection: "column",
                        boxShadow: "0 10px 30px rgba(0,0,0,0.1)"
                    }}
                >
                    {/* ... نفس محتوى الـ HTML والـ Styles السابق للشهادة بالظبط ... */}
                    {/* (انسخ الجزء الداخلي كما هو من الكود السابق) */}

                    <div style={{ position: "absolute", top: "12px", left: "12px", width: "90px", height: "90px", borderTop: "6px solid #eab308", borderLeft: "6px solid #eab308" }}></div>
                    <div style={{ position: "absolute", bottom: "12px", right: "12px", width: "90px", height: "90px", borderBottom: "6px solid #eab308", borderRight: "6px solid #eab308" }}></div>
                    <div style={{ position: "absolute", top: "12px", right: "12px", width: "90px", height: "90px", borderTop: "6px solid #eab308", borderRight: "6px solid #eab308" }}></div>
                    <div style={{ position: "absolute", bottom: "12px", left: "12px", width: "90px", height: "90px", borderBottom: "6px solid #eab308", borderLeft: "6px solid #eab308" }}></div>

                    <div style={{ flex: 1, border: "2px dashed #d1d5db", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: "20px 40px", position: "relative", backgroundColor: "#fff" }}>

                        <div style={{ textAlign: "center", marginTop: "10px" }}>
                            <h1 style={{ fontSize: "64px", fontWeight: "bold", textTransform: "uppercase", letterSpacing: "10px", color: "#1a365d", margin: 0, lineHeight: 1 }}>CERTIFICATE</h1>
                            <p style={{ fontSize: "28px", fontStyle: "italic", color: "#6b7280", marginTop: "5px" }}>of Completion</p>
                        </div>

                        <div style={{ textAlign: "center", width: "100%", flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
                            <p style={{ fontSize: "22px", color: "#4b5563", marginBottom: "5px" }}>This is to certify that</p>

                            <h2 style={{
                                fontSize: "56px",
                                fontWeight: "bold",
                                color: "#2c5282",
                                margin: "10px auto",
                                borderBottom: "4px solid #eab308",
                                paddingBottom: "10px",
                                display: "inline-block",
                                minWidth: "60%",
                            }}>
                                {studentName}
                            </h2>

                            <p style={{ fontSize: "22px", color: "#4b5563", marginTop: "25px" }}>Has successfully completed the course</p>
                            <h3 style={{ fontSize: "42px", fontWeight: "bold", color: "#1f2937", marginTop: "5px", maxWidth: "90%", marginInline: "auto" }}>{courseName}</h3>
                        </div>

                        <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: "20px", marginBottom: "35px", padding: "0 20px" }}>
                            <div style={{ textAlign: "center", width: "240px" }}>
                                <p style={{ borderTop: "2px solid #1f2937", paddingTop: "8px", fontWeight: "bold", color: "#1a365d", fontSize: "20px" }}>{new Date(date).toLocaleDateString()}</p>
                                <p style={{ fontSize: "14px", color: "#6b7280", textTransform: "uppercase", marginTop: "4px" }}>Date Issued</p>
                            </div>

                            <div style={{ marginBottom: "10px" }}>
                                <OfficialSeal />
                            </div>

                            <div style={{ textAlign: "center", width: "240px" }}>
                                <p style={{ borderTop: "2px solid #1f2937", paddingTop: "8px", fontWeight: "bold", color: "#1a365d", fontSize: "20px" }}>{instructorName}</p>
                                <p style={{ fontSize: "14px", color: "#6b7280", textTransform: "uppercase", marginTop: "4px" }}>Instructor</p>
                            </div>
                        </div>

                        <div style={{ position: "absolute", bottom: "5px", width: "100%", textAlign: "center" }}>
                            <p style={{ fontSize: "12px", color: "#9ca3af", margin: 0, fontFamily: "monospace" }}>
                                Verify: seacode.academy/verify
                            </p>
                            <p style={{ fontSize: "14px", fontWeight: "bold", color: "#374151", margin: "2px 0 0 0", letterSpacing: "1px" }}>
                                ID: {code}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex gap-4 mt-2">
                <Button
                    onClick={handleDownload}
                    disabled={isDownloading}
                    className="min-w-[200px] h-12 text-lg font-semibold bg-[#1a365d] text-white hover:bg-[#2c5282] shadow-lg transition-all"
                >
                    {isDownloading ? <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Preparing PDF...</> : <><Download className="mr-2 h-5 w-5" /> Download Certificate</>}
                </Button>
            </div>
        </div>
    );
}