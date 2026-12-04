import { NextResponse } from "next/server";
import { supabase } from "../../../lib/supabase";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { user_id, product_name, customer_name, customer_phone, shipping_address, size_eu, total_amount } = body;

    if (!product_name || !customer_name || !customer_phone || !shipping_address || !size_eu) {
      return NextResponse.json({ error: "กรุณากรอกข้อมูลให้ครบถ้วน" }, { status: 400 });
    }

    const { data: sizeData, error: sizeError } = await supabase
      .from("shoe_sizes")
      .select("*")
      .eq("product_name", product_name)
      .eq("eu", size_eu)
      .single();

    if (sizeError || !sizeData || sizeData.stock <= 0) {
      return NextResponse.json({ error: "ขออภัย สินค้ารุ่นและไซส์นี้หมดชั่วคราว" }, { status: 400 });
    }

    const { data: orderData, error: orderError } = await supabase
      .from("orders")
      .insert([
        {
          user_id: user_id || null,
          product_name,
          customer_name,
          customer_phone,
          shipping_address,
          size_eu,
          total_amount,
          status: "pending",
        },
      ])
      .select()
      .single();

    if (orderError) {
      return NextResponse.json({ error: "บันทึกคำสั่งซื้อไม่สำเร็จ" }, { status: 500 });
    }

    await supabase
      .from("shoe_sizes")
      .update({ stock: sizeData.stock - 1 })
      .eq("id", sizeData.id);

    return NextResponse.json({ success: true, order: orderData });
  } catch {
    return NextResponse.json({ error: "เกิดข้อผิดพลาดในระบบ" }, { status: 500 });
  }
}
