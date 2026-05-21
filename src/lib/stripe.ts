/// <reference types="vite/client" />
import { loadStripe } from '@stripe/stripe-js';

let stripePromise: any;

export const getStripe = () => {
  if (!stripePromise) {
    const key = import.meta.env.VITE_STRIPE_PUBLIC_KEY;
    if (!key) {
      console.error("VITE_STRIPE_PUBLIC_KEY is not defined in environment variables");
      return null;
    }
    stripePromise = loadStripe(key);
  }
  return stripePromise;
};

export const handleCheckout = async (items: any[]) => {
  if (items.length === 0) {
    console.warn("Attempted to checkout with empty cart.");
    return;
  }

  try {
    const response = await fetch('/api/create-checkout-session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ items }),
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }

    const session = await response.json();
    
    if (session.error) {
      throw new Error(session.error);
    }

    const stripe = await getStripe();
    if (!stripe) {
        throw new Error("Stripe logic could not be initialized. Check your Public Key configuration.");
    }

    const { error } = await stripe.redirectToCheckout({
      sessionId: session.id,
    });

    if (error) {
      console.error("Stripe Redirect Error:", error.message);
      throw new Error(error.message);
    }
  } catch (err: any) {
    console.error("Critical Checkout Failure:", err);
    alert(`Protocol Failure: ${err.message || 'Unknown network error. Check Stripe keys in settings.'}`);
  }
};
