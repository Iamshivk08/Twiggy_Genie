import api from "./api";

// Create an order from the customer's cart
export const placeOrder = async () => {
  const response = await api.post("/api/orders/place");
  return response.data;
};

// Create a Razorpay payment order
export const createPayment = async (orderId) => {
  const response = await api.post(`/api/payments/create/${orderId}`);

  // Normalize the key name so the checkout works with either API response shape.
  return {
    ...response.data,
    key_id: response.data.key_id || response.data.razorpay_key_id,
  };
};

// Verify the payment on the backend
export const verifyPayment = async (paymentResponse) => {
  const response = await api.post("/api/payments/verify", {
    razorpay_order_id: paymentResponse.razorpay_order_id,
    razorpay_payment_id: paymentResponse.razorpay_payment_id,
    razorpay_signature: paymentResponse.razorpay_signature,
  });

  return response.data;
};
