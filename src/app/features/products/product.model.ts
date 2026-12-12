export interface ProductVariantImage {
  id: number;
  product_id: number;
  color_key: string;
  view_key: string;
  storage_path: string;
  image_url: string;
}

export interface ProductReview {
  id: number;
  product_id: number;
  author_name: string;
  rating: number;
  comment: string;
  demo_key: string | null;
  created_at: string;
}

export interface Product {
  id: number;
  title: string;
  description: string;
  price: number;
  category: string;
  image_url: string | null;
  featured: boolean;
  rating?: number | null;
  review_count?: number;
  specifications?: Record<string, string>;
  created_at: string;
}
