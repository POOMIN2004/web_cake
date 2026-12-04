"use client";
import React, { useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

interface TrackedOrder {
  id: string;
  customer_name: string;
  size_eu: string;
  total_amount: number;
  status: string;
  created_at: string;
}

const STATUS_MAP: Record<string, { label: string; color: string; desc: string }> = {
  pending: {
    label: "รอตรวจสอบ / รอชำระเงิน",
    color: "bg-amber-100 text-amber-800 border-amber-300",
    desc: "ร้านค้าได้รับคำสั่งซื้อแล้ว อยู่ระหว่างรอตรวจสอบยอดชำระเงิน",
  },
  paid: {
    label: "ชำระเงินแล้ว (กำลังเตรียมจัดส่ง)",
    color: "bg-blue-100 text-blue-800 border-blue-300",
    desc: "ยืนยันยอดชำระเรียบร้อย ร้านค้ากำลังแพ็กสินค้าเตรียมส่งให้ขนส่ง",
  },
  shipped: {
    label: "จัดส่งสินค้าเรียบร้อยแล้ว 🚚",
    color: "bg-emerald-100 text-emerald-800 border-emerald-300",
    desc: "พัสดุถูกส่งออกจากร้านค้าแล้ว กรุณารอรับโทรศัพท์จากพนักงานขนส่ง",
  },
  cancelled: {
    label: "ยกเลิกคำสั่งซื้อ",
    color: "bg-red-100 text-red-800 border-red-300",
    desc: "คำสั่งซื้อนี้ถูกยกเลิก หากมีข้อสงสัยกรุณาติดต่อร้านค้า",
  },
};

export default function TrackOrderPage() {
  const [phone, setPhone] = useState("");
  const [orders, setOrders] = useState<TrackedOrder[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) return;

    setLoading(true);
    setSearched(true);

    const { data, error } = await supabase
      .from("orders")
      .select("id, customer_name, size_eu, total_amount, status, created_at")
      .eq("customer_phone", phone.trim())
      .order("created_at", { ascending: false });

    if (!error && data) {
      setOrders(data);
    } else {
      setOrders([]);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans">
      <nav className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/" className="text-2xl font-black tracking-tighter">
            KICKSTEP.
          </Link>
          <Link href="/" className="text-sm font-medium text-neutral-600 hover:text-black">
            ← กลับไปหน้าร้าน
          </Link>
        </div>
      </nav>

      <main className="max-w-xl mx-auto px-4 py-12 space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-extrabold">ตรวจสอบสถานะคำสั่งซื้อ</h1>
          <p className="text-sm text-neutral-500">
            กรอกเบอร์โทรศัพท์ที่ใช้สั่งซื้อเพื่อดูสถานะพัสดุของคุณ
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="กรอกเบอร์โทรศัพท์ เช่น 0812345678"
            className="flex-1 bg-white border border-neutral-300 rounded-2xl px-4 py-3.5 text-sm focus:outline-none focus:border-black"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-black text-white px-6 py-3.5 rounded-2xl font-bold text-sm hover:bg-neutral-800 transition cursor-pointer disabled:bg-neutral-400"
          >
            {loading ? "กำลังค้นหา..." : "ค้นหา"}
          </button>
        </form>

        {searched && !loading && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="bg-white border rounded-2xl p-8 text-center text-neutral-500 text-sm">
                ไม่พบข้อมูลคำสั่งซื้อจากเบอร์โทรศัพท์ <strong>{phone}</strong>
              </div>
            ) : (
              orders.map((order) => {
                const statusInfo = STATUS_MAP[order.status] || STATUS_MAP.pending;
                return (
                  <div key={order.id} className="bg-white border rounded-2xl p-6 space-y-4 shadow-xs">
                    <div className="flex justify-between items-start border-b pb-3">
                      <div>
                        <p className="text-xs text-neutral-400">รหัสออเดอร์</p>
                        <p className="font-mono font-bold text-sm">
                          #{order.id.slice(0, 8).toUpperCase()}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full border ${statusInfo.color}`}
                      >
                        {statusInfo.label}
                      </span>
                    </div>

                    <div className="text-sm space-y-1">
                      <p>
                        <span className="text-neutral-500">ผู้รับ:</span>{" "}
                        <strong>{order.customer_name}</strong>
                      </p>
                      <p>
                        <span className="text-neutral-500">สินค้า:</span> AeroRun Pro 2026 (ไซส์{" "}
                        <strong>EU {order.size_eu}</strong>)
                      </p>
                      <p>
                        <span className="text-neutral-500">ยอดชำระ:</span>{" "}
                        <strong>฿{order.total_amount.toLocaleString()}</strong>
                      </p>
                    </div>

                    <p className="text-xs text-neutral-600 bg-neutral-100 p-3 rounded-xl">
                      {statusInfo.desc}
                    </p>
                  </div>
                );
              })
            )}
          </div>
        )}
      </main>
    </div>
  );
}
