"use client";
import React from "react";

interface SizeGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SIZE_CHART = [
  { eu: "38", us: "6", uk: "5", cm: "24.0" },
  { eu: "39", us: "6.5", uk: "5.5", cm: "24.5" },
  { eu: "40", us: "7", uk: "6", cm: "25.0" },
  { eu: "41", us: "8", uk: "7", cm: "26.0" },
  { eu: "42", us: "8.5", uk: "7.5", cm: "26.5" },
  { eu: "43", us: "9.5", uk: "8.5", cm: "27.5" },
  { eu: "44", us: "10", uk: "9", cm: "28.0" },
];

export default function SizeGuideModal({ isOpen, onClose }: SizeGuideModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
        <div className="flex justify-between items-center border-b pb-3">
          <h3 className="text-xl font-bold">ตารางเทียบไซส์รองเท้า (Size Guide)</h3>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-black font-bold text-lg px-2"
          >
            ✕
          </button>
        </div>

        <p className="text-xs text-neutral-600 bg-neutral-100 p-3 rounded-xl">
          <strong>คำแนะนำ:</strong> วัดความยาวเท้าจากส้นเท้าถึงปลายนิ้วที่ยาวที่สุด (ซม.) หากหน้าเท้ากว้างแนะนำให้บวกเพิ่ม 0.5 ซม. (1 ไซส์)
        </p>

        <div className="overflow-hidden border rounded-2xl">
          <table className="w-full text-sm text-center">
            <thead className="bg-neutral-900 text-white font-semibold">
              <tr>
                <th className="py-3">EU</th>
                <th className="py-3">US</th>
                <th className="py-3">UK</th>
                <th className="py-3">ความยาวเท้า (ซม.)</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {SIZE_CHART.map((row) => (
                <tr key={row.eu} className="hover:bg-neutral-50">
                  <td className="py-2.5 font-bold">{row.eu}</td>
                  <td className="py-2.5 text-neutral-600">{row.us}</td>
                  <td className="py-2.5 text-neutral-600">{row.uk}</td>
                  <td className="py-2.5 font-medium text-emerald-700">{row.cm} ซม.</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button
          onClick={onClose}
          className="w-full py-3 rounded-xl bg-black text-white font-bold text-sm hover:bg-neutral-800 transition"
        >
          เข้าใจแล้ว ปิดหน้าต่าง
        </button>
      </div>
    </div>
  );
}
