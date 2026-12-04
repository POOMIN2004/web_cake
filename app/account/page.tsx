"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

interface UserOrder {
  id: string;
  product_name: string;
  size_eu: string;
  total_amount: number;
  status: string;
  created_at: string;
}

const STATUS_LABEL: Record<string, { text: string; badge: string }> = {
  pending: { text: "รอชำระเงิน", badge: "bg-amber-100 text-amber-800" },
  paid: { text: "ชำระเงินแล้ว", badge: "bg-blue-100 text-blue-800" },
  shipped: { text: "จัดส่งแล้ว 🚚", badge: "bg-emerald-100 text-emerald-800" },
  cancelled: { text: "ยกเลิก", badge: "bg-red-100 text-red-800" },
};

export default function CustomerAccountPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [orders, setOrders] = useState<UserOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function loadAccount() {
      const { data: authData } = await supabase.auth.getUser();
      if (!authData.user) {
        router.push("/login");
        return;
      }

      const uid = authData.user.id;
      if (isMounted) {
        setUserId(uid);
        setEmail(authData.user.email || "");
      }

      const [profileRes, ordersRes] = await Promise.all([
        supabase.from("customer_profiles").select("*").eq("id", uid).single(),
        supabase.from("orders").select("*").eq("user_id", uid).order("created_at", { ascending: false }),
      ]);

      if (isMounted) {
        if (profileRes.data) {
          setFullName(profileRes.data.full_name || "");
          setPhone(profileRes.data.phone || "");
          setAddress(profileRes.data.address || "");
        }
        if (ordersRes.data) {
          setOrders(ordersRes.data);
        }
        setLoading(false);
      }
    }
    loadAccount();
    return () => {
      isMounted = false;
    };
  }, [router]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setSaving(true);

    const { error } = await supabase.from("customer_profiles").upsert([
      {
        id: userId,
        full_name: fullName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        updated_at: new Date().toISOString(),
      },
    ]);

    setSaving(false);
    if (!error) alert("บันทึกข้อมูลส่วนตัวเรียบร้อยแล้ว!");
    else alert("บันทึกไม่สำเร็จ: " + error.message);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/");
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-neutral-500">กำลังโหลดข้อมูลบัญชี...</div>;
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans pb-16">
      <nav className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 h-16 flex justify-between items-center">
          <Link href="/" className="text-2xl font-black tracking-tighter">
            KICKSTEP<span className="text-red-600">.</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/" className="text-xs font-bold px-3.5 py-2 rounded-full border hover:border-black">
              ← กลับหน้าร้าน
            </Link>
            <button
              onClick={handleLogout}
              className="text-xs font-bold px-3.5 py-2 rounded-full bg-red-600 text-white hover:bg-red-700 cursor-pointer"
            >
              ออกจากระบบ
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 pt-8 grid md:grid-cols-5 gap-8">
        {/* ฟอร์มข้อมูลส่วนตัวและที่อยู่ */}
        <form onSubmit={handleSaveProfile} className="md:col-span-2 bg-white border rounded-3xl p-6 space-y-4 h-fit">
          <div>
            <h2 className="text-lg font-black">ข้อมูลส่วนตัว & ที่อยู่</h2>
            <p className="text-xs text-neutral-500">{email}</p>
          </div>

          <div className="space-y-3">
            <div>
              <label className="text-xs font-bold text-neutral-600">ชื่อ-นามสกุล</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full border rounded-xl p-2.5 text-sm mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-neutral-600">เบอร์โทรศัพท์</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full border rounded-xl p-2.5 text-sm mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-neutral-600">ที่อยู่จัดส่งประจำ</label>
              <textarea
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full border rounded-xl p-2.5 text-sm mt-1"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-black text-white font-bold text-xs hover:bg-neutral-800 cursor-pointer"
          >
            {saving ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
          </button>
        </form>

        {/* ประวัติคำสั่งซื้อของฉัน */}
        <div className="md:col-span-3 space-y-4">
          <h2 className="text-lg font-black">ประวัติการสั่งซื้อของฉัน ({orders.length})</h2>
          {orders.length === 0 ? (
            <div className="bg-white border rounded-3xl p-8 text-center text-sm text-neutral-500">
              คุณยังไม่มีรายการสั่งซื้อ{" "}
              <Link href="/" className="underline font-bold text-black">
                ไปเลือกซื้อรองเท้าเลย
              </Link>
            </div>
          ) : (
            orders.map((order) => {
              const st = STATUS_LABEL[order.status] || STATUS_LABEL.pending;
              return (
                <div key={order.id} className="bg-white border rounded-2xl p-5 flex justify-between items-center">
                  <div className="space-y-1">
                    <p className="text-xs font-mono text-neutral-400">#{order.id.slice(0, 8).toUpperCase()}</p>
                    <p className="font-bold text-sm">{order.product_name || "AeroRun Pro 2026"}</p>
                    <p className="text-xs text-neutral-500">
                      ไซส์ EU {order.size_eu} • ฿{order.total_amount.toLocaleString()}
                    </p>
                  </div>
                  <span className={`text-xs font-bold px-3 py-1.5 rounded-full ${st.badge}`}>
                    {st.text}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
}
