"use client";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

export default function CustomerLoginPage() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    if (isRegister) {
      // สมัครสมาชิกใหม่
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
        return;
      }

      if (data.user) {
        await supabase.from("customer_profiles").upsert([
          {
            id: data.user.id,
            full_name: fullName.trim(),
            phone: phone.trim(),
            address: address.trim(),
          },
        ]);
      }

      alert("สมัครสมาชิกสำเร็จ! ยินดีต้อนรับสู่ KICKSTEP");
      router.push("/");
    } else {
      // เข้าสู่ระบบ
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg("อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง");
        setLoading(false);
        return;
      }

      router.push("/");
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans flex flex-col">
      <nav className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 h-16 flex justify-between items-center">
          <Link href="/" className="text-2xl font-black tracking-tighter">
            KICKSTEP<span className="text-red-600">.</span>
          </Link>
          <Link href="/" className="text-sm font-medium text-neutral-600 hover:text-black">
            ← กลับไปหน้าร้าน
          </Link>
        </div>
      </nav>

      <main className="flex-1 flex items-center justify-center p-4 py-12">
        <div className="bg-white border rounded-3xl max-w-md w-full p-8 shadow-sm space-y-6">
          <div className="text-center space-y-1">
            <h1 className="text-2xl font-black">
              {isRegister ? "สมัครสมาชิกใหม่" : "เข้าสู่ระบบสมาชิก"}
            </h1>
            <p className="text-xs text-neutral-500">
              {isRegister
                ? "บันทึกที่อยู่จัดส่งไว้สั่งซื้อรวดเร็วและติดตามประวัติออเดอร์ได้ทันที"
                : "เข้าสู่ระบบเพื่อดูประวัติการสั่งซื้อและที่อยู่จัดส่งของคุณ"}
            </p>
          </div>

          {/* ปุ่มสลับแท็บ เข้าสู่ระบบ / สมัครสมาชิก */}
          <div className="grid grid-cols-2 bg-neutral-100 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setIsRegister(false);
                setErrorMsg("");
              }}
              className={`py-2.5 rounded-lg transition cursor-pointer ${
                !isRegister ? "bg-white text-black shadow-xs" : "text-neutral-500"
              }`}
            >
              เข้าสู่ระบบ
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRegister(true);
                setErrorMsg("");
              }}
              className={`py-2.5 rounded-lg transition cursor-pointer ${
                isRegister ? "bg-white text-black shadow-xs" : "text-neutral-500"
              }`}
            >
              สมัครสมาชิก
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {isRegister && (
              <>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="ชื่อ-นามสกุล"
                  className="w-full border border-neutral-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-black"
                />
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="เบอร์โทรศัพท์"
                  className="w-full border border-neutral-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-black"
                />
              </>
            )}

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="อีเมล (เช่น customer@email.com)"
              className="w-full border border-neutral-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-black"
            />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)"
              className="w-full border border-neutral-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-black"
            />

            {isRegister && (
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="ที่อยู่จัดส่งประจำ (สามารถแก้ไขตอนสั่งซื้อได้)"
                className="w-full border border-neutral-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-black"
              />
            )}

            {errorMsg && <p className="text-xs text-red-600 font-medium">{errorMsg}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-black text-white font-bold text-sm hover:bg-neutral-800 transition cursor-pointer disabled:bg-neutral-400"
            >
              {loading
                ? "กำลังดำเนินการ..."
                : isRegister
                ? "ยืนยันการสมัครสมาชิก"
                : "เข้าสู่ระบบ"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
