"use client";
import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { ShoeSize, Product } from "../../types/database";

interface OrderRecord {
  id: string;
  product_name?: string;
  customer_name: string;
  customer_phone: string;
  shipping_address: string;
  size_eu: string;
  total_amount: number;
  status: string;
  created_at: string;
}

const ADMIN_PASS = process.env.NEXT_PUBLIC_ADMIN_PASSWORD || "admin2026";

export default function AdminDashboard() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sizes, setSizes] = useState<ShoeSize[]>([]);
  const [loading, setLoading] = useState(true);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newTagline, setNewTagline] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newOriginalPrice, setNewOriginalPrice] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [imageFiles, setImageFiles] = useState<FileList | null>(null);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [newIsFeatured, setNewIsFeatured] = useState(false);
  const [newInitialStock, setNewInitialStock] = useState("5");
  const [isSavingProduct, setIsSavingProduct] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      const savedAuth = sessionStorage.getItem("kickstep_admin_auth");
      if (savedAuth === "true") setIsAuthenticated(true);
      setCheckingAuth(false);
    });
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const [ordersRes, productsRes, sizesRes] = await Promise.all([
      supabase.from("orders").select("*").order("created_at", { ascending: false }),
      supabase.from("products").select("*").order("created_at", { ascending: false }),
      supabase.from("shoe_sizes").select("*").order("eu", { ascending: true }),
    ]);

    if (ordersRes.data) setOrders(ordersRes.data);
    if (productsRes.data) setProducts(productsRes.data);
    if (sizesRes.data) setSizes(sizesRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    let isMounted = true;
    async function init() {
      const [ordersRes, productsRes, sizesRes] = await Promise.all([
        supabase.from("orders").select("*").order("created_at", { ascending: false }),
        supabase.from("products").select("*").order("created_at", { ascending: false }),
        supabase.from("shoe_sizes").select("*").order("eu", { ascending: true }),
      ]);
      if (isMounted) {
        if (ordersRes.data) setOrders(ordersRes.data);
        if (productsRes.data) setProducts(productsRes.data);
        if (sizesRes.data) setSizes(sizesRes.data);
        setLoading(false);
      }
    }
    init();
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === ADMIN_PASS) {
      sessionStorage.setItem("kickstep_admin_auth", "true");
      setIsAuthenticated(true);
      setAuthError("");
    } else {
      setAuthError("รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง");
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("kickstep_admin_auth");
    setIsAuthenticated(false);
    setPasswordInput("");
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProduct(true);

    const uploadedUrls: string[] = [];

    // อัปโหลดไฟล์รูปภาพขึ้น Supabase Storage (ถ้ามีการเลือกไฟล์)
    if (imageFiles && imageFiles.length > 0) {
      for (let i = 0; i < imageFiles.length; i++) {
        const file = imageFiles[i];
        const fileExt = file.name.split(".").pop();
        const fileName = `${Date.now()}-${i}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from("product-images")
          .upload(fileName, file);

        if (uploadError) {
          alert("อัปโหลดรูปไม่สำเร็จ: " + uploadError.message);
          setIsSavingProduct(false);
          return;
        }

        const { data: publicUrlData } = supabase.storage
          .from("product-images")
          .getPublicUrl(fileName);

        uploadedUrls.push(publicUrlData.publicUrl);
      }
    }

    if (newImageUrl.trim()) {
      uploadedUrls.push(newImageUrl.trim());
    }

    if (uploadedUrls.length === 0) {
      alert("กรุณาเลือกไฟล์รูปภาพ หรือวางลิงก์รูปภาพอย่างน้อย 1 รูป");
      setIsSavingProduct(false);
      return;
    }

    const { error: prodError } = await supabase.from("products").insert([
      {
        name: newName.trim(),
        tagline: newTagline.trim(),
        price: Number(newPrice),
        original_price: Number(newOriginalPrice) || Number(newPrice),
        description: newDesc.trim(),
        images: uploadedUrls,
        is_featured: newIsFeatured,
      },
    ]);

    if (prodError) {
      alert("เพิ่มสินค้าไม่สำเร็จ: " + prodError.message);
      setIsSavingProduct(false);
      return;
    }

    const stockNum = Math.max(0, Number(newInitialStock) || 0);
    const defaultSizes = [
      { product_name: newName.trim(), eu: "39", cm: "24.5", stock: stockNum },
      { product_name: newName.trim(), eu: "40", cm: "25.0", stock: stockNum },
      { product_name: newName.trim(), eu: "41", cm: "26.0", stock: stockNum },
      { product_name: newName.trim(), eu: "42", cm: "26.5", stock: stockNum },
      { product_name: newName.trim(), eu: "43", cm: "27.5", stock: stockNum },
    ];

    await supabase.from("shoe_sizes").insert(defaultSizes);

    alert("เพิ่มสินค้าใหม่เรียบร้อยแล้ว!");
    setShowAddModal(false);
    setNewName("");
    setNewTagline("");
    setNewPrice("");
    setNewOriginalPrice("");
    setNewDesc("");
    setImageFiles(null);
    setNewImageUrl("");
    setNewIsFeatured(false);
    setIsSavingProduct(false);
    fetchData();
  };

  const handleDeleteProduct = async (productName: string) => {
    if (!confirm(`ยืนยันการลบสินค้า "${productName}" และสต็อกทั้งหมดของรุ่นนี้?`)) return;
    await supabase.from("shoe_sizes").delete().eq("product_name", productName);
    await supabase.from("products").delete().eq("name", productName);
    fetchData();
  };

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    const { error } = await supabase.from("orders").update({ status: newStatus }).eq("id", orderId);
    if (!error) fetchData();
    else alert("อัปเดตสถานะไม่สำเร็จ");
  };

  const handleStockChange = async (sizeId: string | undefined, currentStock: number, delta: number) => {
    if (!sizeId) return;
    const newStock = Math.max(0, currentStock + delta);
    const { error } = await supabase.from("shoe_sizes").update({ stock: newStock }).eq("id", sizeId);
    if (!error) fetchData();
    else alert("อัปเดตสต็อกไม่สำเร็จ");
  };

  if (checkingAuth) return null;

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center p-4 font-sans">
        <form onSubmit={handleLogin} className="bg-white rounded-3xl max-w-sm w-full p-8 space-y-5 shadow-2xl">
          <div className="text-center space-y-1">
            <span className="text-2xl font-black tracking-tighter">
              KICKSTEP<span className="text-red-600">.</span>
            </span>
            <h1 className="text-lg font-bold text-neutral-800 pt-2">เข้าสู่ระบบหลังบ้าน</h1>
            <p className="text-xs text-neutral-500">เฉพาะเจ้าของร้านค้าเท่านั้น</p>
          </div>

          <div className="space-y-2">
            <input
              type="password"
              required
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="กรอกรหัสผ่านแอดมิน"
              className="w-full border border-neutral-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-black"
            />
            {authError && <p className="text-xs text-red-600 font-medium">{authError}</p>}
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-black text-white font-bold text-sm hover:bg-neutral-800 transition cursor-pointer"
          >
            เข้าสู่ระบบ
          </button>

          <div className="text-center pt-1">
            <Link href="/" className="text-xs text-neutral-400 hover:text-black">
              ← กลับไปหน้าร้านค้า
            </Link>
          </div>
        </form>
      </div>
    );
  }

  const totalRevenue = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + o.total_amount, 0);

  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-900 font-sans pb-16">
      <nav className="bg-black text-white px-6 py-4 flex justify-between items-center sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <span className="text-xl font-black tracking-tighter">KICKSTEP.</span>
          <span className="text-xs bg-white/20 px-2.5 py-0.5 rounded-full">Admin Panel</span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-emerald-500 hover:bg-emerald-600 text-white px-3.5 py-1.5 rounded-lg font-bold text-xs cursor-pointer"
          >
            + เพิ่มสินค้าใหม่
          </button>
          <button onClick={fetchData} className="hover:underline cursor-pointer text-xs">
            🔄 รีเฟรช
          </button>
          <Link href="/" className="bg-white/15 hover:bg-white/25 text-white px-3 py-1.5 rounded-lg font-bold text-xs">
            ดูหน้าร้าน
          </Link>
          <button
            onClick={handleLogout}
            className="bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg font-bold text-xs cursor-pointer"
          >
            ออกจากระบบ
          </button>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 pt-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-6 rounded-2xl border shadow-xs">
            <p className="text-sm text-neutral-500">ยอดขายรวมทั้งหมด</p>
            <p className="text-3xl font-black text-emerald-600 mt-1">฿{totalRevenue.toLocaleString()}</p>
          </div>
          <div className="bg-white p-6 rounded-2xl border shadow-xs">
            <p className="text-sm text-neutral-500">จำนวนออเดอร์ทั้งหมด</p>
            <p className="text-3xl font-black mt-1">{orders.length} รายการ</p>
          </div>
          <div className="bg-white p-6 rounded-2xl border shadow-xs">
            <p className="text-sm text-neutral-500">สินค้าทั้งหมดในร้าน</p>
            <p className="text-3xl font-black mt-1">
              {products.length} รุ่น ({sizes.reduce((sum, s) => sum + s.stock, 0)} คู่)
            </p>
          </div>
        </div>

        <section className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold">จัดการสินค้าและสต็อกแยกตามรุ่น</h2>
            <button
              onClick={() => setShowAddModal(true)}
              className="bg-black text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-neutral-800 cursor-pointer"
            >
              + เพิ่มสินค้าใหม่
            </button>
          </div>

          <div className="space-y-4">
            {products.map((prod) => {
              const prodSizes = sizes.filter((s) => s.product_name === prod.name);
              return (
                <div key={prod.id} className="bg-white p-6 rounded-2xl border shadow-xs space-y-4">
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-extrabold text-base">{prod.name}</h3>
                        {prod.is_featured && (
                          <span className="text-[10px] bg-red-100 text-red-700 font-bold px-2 py-0.5 rounded-full">
                            สินค้าแนะนำ
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-neutral-500">
                        ราคาขาย ฿{prod.price.toLocaleString()} (จากปกติ ฿{prod.original_price.toLocaleString()})
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteProduct(prod.name)}
                      className="text-xs text-red-600 hover:underline font-medium cursor-pointer"
                    >
                      ลบสินค้ารุ่นนี้
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {prodSizes.map((item) => (
                      <div key={item.id || item.eu} className="border rounded-xl p-3 text-center space-y-1.5">
                        <p className="text-xs font-bold text-neutral-500">ไซส์ EU {item.eu}</p>
                        <p className={`text-xl font-black ${item.stock === 0 ? "text-red-500" : "text-black"}`}>
                          {item.stock} คู่
                        </p>
                        <div className="flex justify-center gap-2 pt-1">
                          <button
                            onClick={() => handleStockChange(item.id, item.stock, -1)}
                            className="w-7 h-7 rounded-lg bg-neutral-200 hover:bg-neutral-300 font-bold text-sm cursor-pointer"
                          >
                            -
                          </button>
                          <button
                            onClick={() => handleStockChange(item.id, item.stock, 1)}
                            className="w-7 h-7 rounded-lg bg-black text-white hover:bg-neutral-800 font-bold text-sm cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-white rounded-2xl border shadow-xs overflow-hidden">
          <div className="p-6 border-b">
            <h2 className="text-lg font-bold">รายการคำสั่งซื้อล่าสุด</h2>
          </div>
          {loading ? (
            <p className="p-6 text-sm text-neutral-500">กำลังโหลดข้อมูล...</p>
          ) : orders.length === 0 ? (
            <p className="p-6 text-sm text-neutral-500">ยังไม่มีคำสั่งซื้อเข้ามา</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-neutral-50 border-b text-neutral-600">
                  <tr>
                    <th className="py-3 px-4">รหัสออเดอร์</th>
                    <th className="py-3 px-4">ลูกค้า / เบอร์โทร</th>
                    <th className="py-3 px-4">สินค้า / ไซส์</th>
                    <th className="py-3 px-4">ที่อยู่จัดส่ง</th>
                    <th className="py-3 px-4">ยอดเงิน</th>
                    <th className="py-3 px-4">สถานะ</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-neutral-50">
                      <td className="py-3 px-4 font-mono font-bold text-xs">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-bold">{order.customer_name}</p>
                        <p className="text-xs text-neutral-500">{order.customer_phone}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-xs">{order.product_name || "AeroRun Pro 2026"}</p>
                        <p className="text-xs text-neutral-500">ไซส์ EU {order.size_eu}</p>
                      </td>
                      <td className="py-3 px-4 max-w-xs truncate" title={order.shipping_address}>
                        {order.shipping_address}
                      </td>
                      <td className="py-3 px-4 font-medium">฿{order.total_amount.toLocaleString()}</td>
                      <td className="py-3 px-4">
                        <select
                          value={order.status}
                          onChange={(e) => handleStatusChange(order.id, e.target.value)}
                          className={`border rounded-lg px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                            order.status === "shipped"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                              : order.status === "paid"
                              ? "bg-blue-50 text-blue-700 border-blue-300"
                              : order.status === "cancelled"
                              ? "bg-red-50 text-red-700 border-red-300"
                              : "bg-amber-50 text-amber-700 border-amber-300"
                          }`}
                        >
                          <option value="pending">รอชำระเงิน</option>
                          <option value="paid">ชำระเงินแล้ว</option>
                          <option value="shipped">จัดส่งแล้ว</option>
                          <option value="cancelled">ยกเลิก</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleAddProduct}
            className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-3.5 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <h3 className="text-xl font-bold">เพิ่มสินค้ารุ่นใหม่</h3>

            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="ชื่อรุ่นรองเท้า (เช่น SpeedMax 2026)"
              className="w-full border rounded-xl p-3 text-sm"
            />
            <input
              type="text"
              required
              value={newTagline}
              onChange={(e) => setNewTagline(e.target.value)}
              placeholder="คำโปรยสั้นๆ"
              className="w-full border rounded-xl p-3 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                required
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder="ราคาขายจริง (บาท)"
                className="w-full border rounded-xl p-3 text-sm"
              />
              <input
                type="number"
                value={newOriginalPrice}
                onChange={(e) => setNewOriginalPrice(e.target.value)}
                placeholder="ราคาเต็มก่อนลด (บาท)"
                className="w-full border rounded-xl p-3 text-sm"
              />
            </div>
            <textarea
              required
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="รายละเอียดสินค้า"
              className="w-full border rounded-xl p-3 text-sm"
            />

            {/* อัปโหลดรูปภาพจากเครื่อง */}
            <div className="border-2 border-dashed border-neutral-300 rounded-xl p-3.5 space-y-1.5 bg-neutral-50">
              <label className="text-xs font-bold text-neutral-700 block">
                📸 เลือกไฟล์รูปภาพจากเครื่อง (เลือกได้หลายรูปพร้อมกัน)
              </label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => setImageFiles(e.target.files)}
                className="w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-black file:text-white file:font-bold cursor-pointer"
              />
            </div>

            <input
              type="url"
              value={newImageUrl}
              onChange={(e) => setNewImageUrl(e.target.value)}
              placeholder="หรือวางลิงก์รูปภาพโดยตรง (https://...)"
              className="w-full border rounded-xl p-3 text-sm"
            />

            <div className="grid grid-cols-2 gap-3 items-center pt-1">
              <div>
                <label className="text-xs text-neutral-500 block mb-1">สต็อกเริ่มต้นต่อไซส์ (คู่)</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={newInitialStock}
                  onChange={(e) => setNewInitialStock(e.target.value)}
                  className="w-full border rounded-xl p-2.5 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-sm font-medium cursor-pointer pt-4">
                <input
                  type="checkbox"
                  checked={newIsFeatured}
                  onChange={(e) => setNewIsFeatured(e.target.checked)}
                  className="w-4 h-4 accent-black"
                />
                ตั้งเป็นสินค้าแนะนำ
              </label>
            </div>

            <div className="flex gap-3 pt-3">
              <button
                type="button"
                disabled={isSavingProduct}
                onClick={() => setShowAddModal(false)}
                className="flex-1 py-3 rounded-xl border font-medium text-sm cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={isSavingProduct}
                className="flex-1 py-3 rounded-xl bg-black text-white font-bold text-sm cursor-pointer"
              >
                {isSavingProduct ? "กำลังบันทึก..." : "บันทึกสินค้า"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
