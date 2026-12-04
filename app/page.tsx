/* eslint-disable @next/next/no-img-element */
"use client";
import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import { ShoeSize } from "../types/database";
import SizeGuideModal from "../components/SizeGuideModal";

interface Product {
  id: string;
  name: string;
  tagline: string;
  price: number;
  original_price: number;
  description: string;
  images: string[];
  is_featured: boolean;
}

const FEATURES = [
  {
    icon: "⚡",
    title: "AeroCloud™ Cushioning",
    desc: "พื้นโฟมสูตรพิเศษคืนแรงส่งได้มากถึง 82% ลดแรงกระแทกที่หัวเข่าและส้นเท้าแม้ใส่วิ่งต่อเนื่อง",
  },
  {
    icon: "🌬️",
    title: "360° Breathable Knit",
    desc: "หน้าผ้าถักระบายความร้อนและความชื้นได้รวดเร็ว ไม่อับชื้นแม้ใส่เดินหรือวิ่งในอากาศร้อน",
  },
  {
    icon: "🪶",
    title: "Ultra-Light Design",
    desc: "โครงสร้างน้ำหนักเบาพิเศษ ช่วยให้ก้าวเท้าได้คล่องตัว ลดอาการล้าของกล้ามเนื้อน่อง",
  },
];

const REVIEWS = [
  {
    name: "คุณธนากร ว.",
    model: "AeroRun Pro 2026",
    size: "EU 42",
    rating: 5,
    comment: "นุ่มมากครับ ใส่วิ่ง 10 กิโลไม่ปวดส้นเท้าเลย น้ำหนักเบากว่าคู่เก่าชัดเจน",
  },
  {
    name: "คุณแพรวา ส.",
    model: "CloudWalk Pure White",
    size: "EU 39",
    rating: 5,
    comment: "ทรงสวยมาก ใส่เดินเที่ยวทั้งวันไม่กัดเท้า ส่งไวมากสั่งเมื่อวานวันนี้ได้ของแล้ว",
  },
  {
    name: "คุณณัฐพล ค.",
    model: "VoltSprint Racer",
    size: "EU 43",
    rating: 5,
    comment: "หน้าเท้ากว้างใส่สบายครับ แนะนำบวก 1 ไซส์ตามตารางเทียบไซส์ของร้าน พอดีเป๊ะ",
  },
];

const FAQS = [
  {
    q: "หากสั่งไปแล้วใส่ไม่พอดี สามารถเปลี่ยนไซส์ได้ไหม?",
    a: "เปลี่ยนไซส์ได้ฟรี 1 ครั้งภายใน 7 วันหลังได้รับสินค้า โดยสินค้าต้องอยู่ในสภาพสมบูรณ์และยังไม่ผ่านการใช้งานกลางแจ้ง",
  },
  {
    q: "จัดส่งสินค้ากี่วันถึง?",
    a: "จัดส่งด่วนฟรีทั่วประเทศ กรุงเทพฯ และปริมณฑล 1-2 วันทำการ ต่างจังหวัด 2-3 วันทำการ สามารถนำเบอร์โทรเช็กสถานะได้ที่เมนู 'เช็กสถานะออเดอร์'",
  },
  {
    q: "คนหน้าเท้ากว้างควรเลือกไซส์อย่างไร?",
    a: "แนะนำให้วัดความยาวเท้าเป็นเซนติเมตรแล้วบวกเพิ่ม 0.5 ซม. (ประมาณ 1 ไซส์) สามารถกดดูรายละเอียดได้ที่ปุ่ม 'ตารางเทียบไซส์'",
  },
];

export default function ShoeStorePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [selectedImage, setSelectedImage] = useState<string>("");
  const [allSizes, setAllSizes] = useState<ShoeSize[]>([]);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);

  // สถานะผู้ใช้ที่ล็อกอิน
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [userDisplayName, setUserDisplayName] = useState<string>("");

  const [showOrderModal, setShowOrderModal] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const refreshData = useCallback(async () => {
    const [prodRes, sizeRes] = await Promise.all([
      supabase.from("products").select("*").order("is_featured", { ascending: false }),
      supabase.from("shoe_sizes").select("*").order("eu", { ascending: true }),
    ]);

    if (prodRes.data && prodRes.data.length > 0) {
      setProducts(prodRes.data);
      setActiveProduct((prev) => {
        const found = prodRes.data.find((p) => p.id === prev?.id);
        const target = found || prodRes.data[0];
        setSelectedImage((img) => (target.images.includes(img) ? img : target.images[0]));
        return target;
      });
    }
    if (sizeRes.data) {
      setAllSizes(sizeRes.data);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    async function init() {
      const [prodRes, sizeRes, authRes] = await Promise.all([
        supabase.from("products").select("*").order("is_featured", { ascending: false }),
        supabase.from("shoe_sizes").select("*").order("eu", { ascending: true }),
        supabase.auth.getUser(),
      ]);

      if (isMounted) {
        if (prodRes.data && prodRes.data.length > 0) {
          setProducts(prodRes.data);
          setActiveProduct(prodRes.data[0]);
          setSelectedImage(prodRes.data[0].images[0]);
        }
        if (sizeRes.data) {
          setAllSizes(sizeRes.data);
        }
        if (authRes.data.user) {
          const uid = authRes.data.user.id;
          setCurrentUserId(uid);
          const { data: profile } = await supabase
            .from("customer_profiles")
            .select("*")
            .eq("id", uid)
            .single();

          if (profile && isMounted) {
            setUserDisplayName(profile.full_name || authRes.data.user.email || "บัญชีของฉัน");
            setCustomerName(profile.full_name || "");
            setCustomerPhone(profile.phone || "");
            setShippingAddress(profile.address || "");
          } else if (isMounted) {
            setUserDisplayName(authRes.data.user.email || "บัญชีของฉัน");
          }
        }
      }
    }
    init();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSelectProduct = (product: Product) => {
    setActiveProduct(product);
    setSelectedImage(product.images[0]);
    setSelectedSize(null);
    document.getElementById("product")?.scrollIntoView({ behavior: "smooth" });
  };

  const currentProductSizes = activeProduct
    ? allSizes.filter((s) => s.product_name === activeProduct.name)
    : [];

  const currentSizeObj = currentProductSizes.find((s) => s.eu === selectedSize);

  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSize || !activeProduct) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: currentUserId,
          product_name: activeProduct.name,
          customer_name: customerName,
          customer_phone: customerPhone,
          shipping_address: shippingAddress,
          size_eu: selectedSize,
          total_amount: activeProduct.price,
        }),
      });

      const result = await res.json();

      if (!res.ok) {
        alert(result.error || "เกิดข้อผิดพลาดในการสั่งซื้อ");
      } else {
        alert(`สั่งซื้อสำเร็จ! เลขออเดอร์ของคุณคือ ${result.order.id.slice(0, 8).toUpperCase()}`);
        setShowOrderModal(false);
        if (!currentUserId) {
          setCustomerName("");
          setCustomerPhone("");
          setShippingAddress("");
        }
        setSelectedSize(null);
        await refreshData();
      }
    } catch {
      alert("ไม่สามารถเชื่อมต่อระบบได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-neutral-900 font-sans scroll-smooth">
      <div className="bg-black text-white text-xs py-2 px-4 text-center font-medium tracking-wide">
        🚚 ส่งด่วนฟรีทั่วประเทศทุกออเดอร์ • 🔄 เปลี่ยนไซส์ฟรีภายใน 7 วัน
      </div>

      {/* Navbar */}
      <nav className="bg-white/90 backdrop-blur-md border-b sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 h-16 flex justify-between items-center">
          <Link href="/" className="text-2xl font-black tracking-tighter flex items-center gap-1">
            KICKSTEP<span className="text-red-600">.</span>
          </Link>

          <div className="hidden md:flex items-center gap-7 text-sm font-semibold text-neutral-600">
            <a href="#product" className="hover:text-black transition">
              สินค้าแนะนำ
            </a>
            <a href="#catalog" className="hover:text-black transition">
              สินค้าทั้งหมด ({products.length})
            </a>
            <a href="#features" className="hover:text-black transition">
              เทคโนโลยี
            </a>
            <a href="#reviews" className="hover:text-black transition">
              รีวิวลูกค้า
            </a>
            <a href="#faq" className="hover:text-black transition">
              คำถามที่พบบ่อย
            </a>
          </div>

          <div className="hidden md:flex items-center gap-2.5">
            <Link
              href="/track"
              className="text-xs font-bold px-3.5 py-2 rounded-full border border-neutral-300 hover:border-black transition"
            >
              📦 เช็กสถานะ
            </Link>
            {currentUserId ? (
              <Link
                href="/account"
                className="text-xs font-bold px-4 py-2 rounded-full bg-black text-white hover:bg-neutral-800 transition"
              >
                👤 {userDisplayName}
              </Link>
            ) : (
              <Link
                href="/login"
                className="text-xs font-bold px-4 py-2 rounded-full bg-black text-white hover:bg-neutral-800 transition"
              >
                เข้าสู่ระบบ
              </Link>
            )}
          </div>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-neutral-700 font-bold text-xl"
            aria-label="เปิดเมนู"
          >
            {mobileMenuOpen ? "✕" : "☰"}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b px-4 py-4 space-y-3 text-sm font-semibold">
            <a href="#product" onClick={() => setMobileMenuOpen(false)} className="block py-1">
              สินค้าแนะนำ
            </a>
            <a href="#catalog" onClick={() => setMobileMenuOpen(false)} className="block py-1">
              สินค้าทั้งหมด ({products.length})
            </a>
            <a href="#features" onClick={() => setMobileMenuOpen(false)} className="block py-1">
              เทคโนโลยี
            </a>
            <a href="#reviews" onClick={() => setMobileMenuOpen(false)} className="block py-1">
              รีวิวลูกค้า
            </a>
            <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="block py-1">
              คำถามที่พบบ่อย
            </a>
            <div className="pt-2 border-t flex gap-2">
              <Link
                href="/track"
                className="flex-1 text-center py-2.5 rounded-xl border border-neutral-300 font-bold text-xs"
              >
                📦 เช็กสถานะ
              </Link>
              {currentUserId ? (
                <Link
                  href="/account"
                  className="flex-1 text-center py-2.5 rounded-xl bg-black text-white font-bold text-xs"
                >
                  👤 บัญชีของฉัน
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="flex-1 text-center py-2.5 rounded-xl bg-black text-white font-bold text-xs"
                >
                  เข้าสู่ระบบ
                </Link>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* ส่วนที่ 1: สินค้าแนะนำ / รุ่นที่กำลังเลือกดู */}
      <section id="product" className="max-w-6xl mx-auto px-4 py-10 md:py-14">
        {!activeProduct ? (
          <div className="text-center py-20 text-neutral-400">กำลังโหลดรายการสินค้า...</div>
        ) : (
          <div className="grid md:grid-cols-2 gap-12">
            <div className="space-y-4">
              <div className="aspect-square bg-neutral-100 rounded-3xl overflow-hidden border">
                <img
                  src={selectedImage || activeProduct.images[0]}
                  alt={activeProduct.name}
                  className="w-full h-full object-cover hover:scale-105 transition duration-500"
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                {activeProduct.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImage(img)}
                    className={`aspect-square rounded-2xl overflow-hidden border-2 transition cursor-pointer ${
                      selectedImage === img
                        ? "border-black shadow-sm"
                        : "border-transparent opacity-65 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt="มุมมองรองเท้า" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col justify-center space-y-6">
              <div>
                <div className="flex items-center gap-2">
                  {activeProduct.is_featured ? (
                    <span className="text-xs font-bold uppercase tracking-wider bg-red-600 text-white px-3 py-1 rounded-full">
                      🔥 สินค้าแนะนำ
                    </span>
                  ) : (
                    <span className="text-xs font-bold uppercase tracking-wider bg-black text-white px-3 py-1 rounded-full">
                      KICKSTEP Collection
                    </span>
                  )}
                  <a
                    href="#reviews"
                    className="text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full hover:bg-amber-100 transition"
                  >
                    ★ 4.9 (รีวิวจากผู้ซื้อจริง)
                  </a>
                </div>
                <h1 className="text-4xl md:text-5xl font-black tracking-tight mt-3">
                  {activeProduct.name}
                </h1>
                <p className="text-neutral-500 font-medium mt-1">{activeProduct.tagline}</p>
              </div>

              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-black text-red-600">
                  ฿{activeProduct.price.toLocaleString()}
                </span>
                <span className="text-lg text-neutral-400 line-through">
                  ฿{activeProduct.original_price.toLocaleString()}
                </span>
                <span className="text-xs font-bold bg-red-100 text-red-700 px-2 py-0.5 rounded-md">
                  ประหยัด ฿{(activeProduct.original_price - activeProduct.price).toLocaleString()}
                </span>
              </div>

              <p className="text-neutral-600 leading-relaxed text-sm md:text-base">
                {activeProduct.description}
              </p>

              <div className="space-y-3 pt-2 border-t">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-sm">เลือกไซส์ (EU)</span>
                    <button
                      type="button"
                      onClick={() => setShowSizeGuide(true)}
                      className="text-xs underline text-neutral-600 hover:text-black font-semibold cursor-pointer"
                    >
                      📏 ตารางเทียบไซส์
                    </button>
                  </div>
                  {currentSizeObj && (
                    <span className="text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full font-bold">
                      ความยาวเท้า {currentSizeObj.cm} ซม. • เหลือ {currentSizeObj.stock} คู่
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-5 gap-3">
                  {currentProductSizes.map((item) => {
                    const isOutOfStock = item.stock === 0;
                    const isSelected = selectedSize === item.eu;
                    return (
                      <button
                        key={item.eu}
                        disabled={isOutOfStock}
                        onClick={() => setSelectedSize(item.eu)}
                        className={`py-3.5 rounded-xl font-bold border text-sm transition ${
                          isOutOfStock
                            ? "bg-neutral-100 text-neutral-300 border-neutral-200 cursor-not-allowed line-through"
                            : isSelected
                            ? "bg-black text-white border-black shadow-md scale-[1.02]"
                            : "bg-white text-neutral-800 border-neutral-300 hover:border-black cursor-pointer"
                        }`}
                      >
                        {item.eu}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                disabled={!selectedSize}
                onClick={() => setShowOrderModal(true)}
                className={`w-full py-4 rounded-2xl font-bold text-lg transition ${
                  selectedSize
                    ? "bg-black text-white hover:bg-neutral-800 shadow-lg cursor-pointer"
                    : "bg-neutral-200 text-neutral-400 cursor-not-allowed"
                }`}
              >
                {selectedSize
                  ? `สั่งซื้อ ${activeProduct.name} ไซส์ ${selectedSize} — ฿${activeProduct.price.toLocaleString()}`
                  : "กรุณาเลือกไซส์รองเท้า"}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* ส่วนที่ 2: สินค้าทั้งหมด */}
      <section id="catalog" className="bg-neutral-50 border-y py-16">
        <div className="max-w-6xl mx-auto px-4 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                All Models
              </span>
              <h2 className="text-3xl font-black mt-1">สินค้าทั้งหมดในร้าน</h2>
            </div>
            <p className="text-sm text-neutral-500">คลิกเลือกรุ่นที่สนใจเพื่อดูรายละเอียดและสั่งซื้อ</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((item) => {
              const isCurrent = activeProduct?.id === item.id;
              const totalStock = allSizes
                .filter((s) => s.product_name === item.name)
                .reduce((sum, s) => sum + s.stock, 0);

              return (
                <div
                  key={item.id}
                  onClick={() => handleSelectProduct(item)}
                  className={`group bg-white rounded-3xl overflow-hidden border-2 transition cursor-pointer flex flex-col justify-between ${
                    isCurrent ? "border-black shadow-md" : "border-neutral-200 hover:border-neutral-400"
                  }`}
                >
                  <div>
                    <div className="aspect-square bg-neutral-100 relative overflow-hidden">
                      <img
                        src={item.images[0]}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                      {item.is_featured && (
                        <span className="absolute top-3 left-3 bg-red-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-full">
                          แนะนำ
                        </span>
                      )}
                      {totalStock === 0 && (
                        <span className="absolute top-3 right-3 bg-black/80 text-white text-[10px] font-bold px-2.5 py-1 rounded-full">
                          สินค้าหมด
                        </span>
                      )}
                    </div>

                    <div className="p-5 space-y-1.5">
                      <h3 className="font-extrabold text-lg group-hover:text-red-600 transition">
                        {item.name}
                      </h3>
                      <p className="text-xs text-neutral-500 line-clamp-2">{item.tagline}</p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-2 flex items-center justify-between border-t border-neutral-100">
                    <div>
                      <span className="font-black text-lg text-red-600">
                        ฿{item.price.toLocaleString()}
                      </span>
                      <span className="text-xs text-neutral-400 line-through ml-1.5">
                        ฿{item.original_price.toLocaleString()}
                      </span>
                    </div>
                    <span className="text-xs font-bold bg-neutral-100 group-hover:bg-black group-hover:text-white px-3 py-1.5 rounded-full transition">
                      {isCurrent ? "กำลังดูอยู่" : "เลือกดู"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ส่วนที่ 3: เทคโนโลยีสินค้า */}
      <section id="features" className="max-w-6xl mx-auto px-4 py-16 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-red-600">
            Engineered for Comfort
          </span>
          <h2 className="text-3xl font-black">เทคโนโลยีที่ออกแบบเพื่อทุกก้าวของคุณ</h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {FEATURES.map((feat, idx) => (
            <div key={idx} className="bg-neutral-50 p-7 rounded-3xl border space-y-3">
              <div className="text-3xl bg-white w-14 h-14 rounded-2xl flex items-center justify-center border">
                {feat.icon}
              </div>
              <h3 className="text-lg font-extrabold">{feat.title}</h3>
              <p className="text-sm text-neutral-600 leading-relaxed">{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ส่วนที่ 4: รีวิวจากผู้สวมใส่จริง */}
      <section id="reviews" className="bg-neutral-50 border-t py-16">
        <div className="max-w-6xl mx-auto px-4 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                Verified Buyers
              </span>
              <h2 className="text-3xl font-black mt-1">เสียงตอบรับจากผู้สวมใส่จริง</h2>
            </div>
            <div className="text-sm font-bold bg-white border px-4 py-2 rounded-full self-start">
              คะแนนเฉลี่ย 4.9 / 5.0 ⭐⭐⭐⭐⭐
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {REVIEWS.map((rev, idx) => (
              <div key={idx} className="border rounded-3xl p-6 space-y-3 bg-white shadow-xs">
                <div className="flex justify-between items-center">
                  <span className="text-amber-500 text-sm">{"★".repeat(rev.rating)}</span>
                  <span className="text-xs bg-neutral-100 px-2.5 py-0.5 rounded-full font-medium text-neutral-600">
                    {rev.model} • {rev.size}
                  </span>
                </div>
                <p className="text-sm text-neutral-700 leading-relaxed">&ldquo;{rev.comment}&rdquo;</p>
                <p className="text-xs font-bold text-neutral-900 pt-1">— {rev.name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ส่วนที่ 5: คำถามที่พบบ่อย */}
      <section id="faq" className="bg-white border-t py-16">
        <div className="max-w-3xl mx-auto px-4 space-y-8">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-black">คำถามที่พบบ่อย</h2>
            <p className="text-sm text-neutral-500">ข้อมูลการเลือกไซส์ การจัดส่ง และการรับประกันสินค้า</p>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={idx} className="bg-neutral-50 border rounded-2xl overflow-hidden">
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full px-6 py-4 text-left font-bold text-sm flex justify-between items-center cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <span className="text-lg text-neutral-400">{isOpen ? "−" : "+"}</span>
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-4 text-sm text-neutral-600 border-t pt-3 leading-relaxed bg-white">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-neutral-950 text-neutral-400 py-12">
        <div className="max-w-6xl mx-auto px-4 grid md:grid-cols-3 gap-8 text-sm">
          <div className="space-y-3">
            <span className="text-2xl font-black tracking-tighter text-white">
              KICKSTEP<span className="text-red-600">.</span>
            </span>
            <p className="text-xs leading-relaxed">
              แบรนด์รองเท้าวิ่งและไลฟ์สไตล์ที่มุ่งเน้นความสบายสูงสุดในทุกย่างก้าว ออกแบบเพื่อสรีระเท้าคนเอเชียโดยเฉพาะ
            </p>
          </div>
          <div className="space-y-2">
            <p className="text-white font-bold">เมนูลัด</p>
            <ul className="space-y-1.5 text-xs">
              <li><a href="#product" className="hover:text-white">สินค้าแนะนำ</a></li>
              <li><a href="#catalog" className="hover:text-white">สินค้าทั้งหมด</a></li>
              <li><Link href="/track" className="hover:text-white">ตรวจสอบสถานะคำสั่งซื้อ</Link></li>
              <li><Link href="/login" className="hover:text-white">เข้าสู่ระบบ / สมัครสมาชิก</Link></li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="text-white font-bold">ติดต่อสอบถาม</p>
            <p className="text-xs">Line Official: @kickstep.th</p>
            <p className="text-xs">โทร: 02-123-4567 (จันทร์ - อาทิตย์ 09:00 - 20:00 น.)</p>
          </div>
        </div>
      </footer>

      <SizeGuideModal isOpen={showSizeGuide} onClose={() => setShowSizeGuide(false)} />

      {/* Modal สั่งซื้อ */}
      {showOrderModal && activeProduct && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleOrderSubmit}
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold">ยืนยันคำสั่งซื้อ</h3>
              {!currentUserId && (
                <Link href="/login" className="text-xs underline font-semibold text-neutral-600 hover:text-black">
                  เข้าสู่ระบบเพื่อใช้ที่อยู่เดิม
                </Link>
              )}
            </div>
            <p className="text-sm text-neutral-600 bg-neutral-100 p-3 rounded-xl">
              รุ่น: <strong>{activeProduct.name}</strong> | ไซส์: <strong>EU {selectedSize}</strong>
              <br />
              ยอดชำระสุทธิ: <strong className="text-red-600">฿{activeProduct.price.toLocaleString()}</strong> (ส่งฟรี)
            </p>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="ชื่อ-นามสกุล ผู้รับ"
              className="w-full border rounded-xl p-3 text-sm focus:outline-none focus:border-black"
            />
            <input
              type="tel"
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="เบอร์โทรศัพท์ (ใช้สำหรับเช็กสถานะออเดอร์)"
              className="w-full border rounded-xl p-3 text-sm focus:outline-none focus:border-black"
            />
            <textarea
              required
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="ที่อยู่จัดส่งครบถ้วน"
              rows={3}
              className="w-full border rounded-xl p-3 text-sm focus:outline-none focus:border-black"
            />
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setShowOrderModal(false)}
                className="flex-1 py-3 rounded-xl border font-medium text-sm cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 py-3 rounded-xl bg-black text-white font-bold text-sm disabled:bg-neutral-400 cursor-pointer"
              >
                {isSubmitting ? "กำลังบันทึก..." : "ยืนยันสั่งซื้อ"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
