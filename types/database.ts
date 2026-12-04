export interface ShoeSize {
  id?: string;
  product_name: string;
  eu: string;
  cm: string;
  stock: number;
}

export interface Product {
  id: string;
  name: string;
  tagline: string;
  price: number;
  original_price: number;
  description: string;
  images: string[];
  is_featured: boolean;
}
