"use client";
import { useState } from "react";
import { useCart } from "./CartProvider";
import { useRouter } from "next/navigation";

export function AddToCartButton(props: { variantId: string; title: string; price: number; image?: string }) {
  const { add } = useCart();
  const router = useRouter();
  const [added, setAdded] = useState(false);
  return (
    <div className="flex gap-3">
      <button
        className="btn-primary"
        onClick={() => {
          add({ variantId: props.variantId, title: props.title, price: props.price, quantity: 1, image: props.image });
          setAdded(true);
          setTimeout(() => setAdded(false), 1500);
        }}
      >
        {added ? "Added ✓" : "Add to cart"}
      </button>
      <button
        className="btn-ghost"
        onClick={() => {
          add({ variantId: props.variantId, title: props.title, price: props.price, quantity: 1, image: props.image });
          router.push("/cart");
        }}
      >
        Buy now
      </button>
    </div>
  );
}
