import React, { useState, useEffect } from "react";
import "./App.css";

const API_URL = "https://smartdine-qr-restaurant-system.onrender.com";
const CATEGORIES = [
  "Starters",
  "Main Course",
  "Desserts",
  "Drinks"
];

const FOOD_IMAGES = [
  {
    keywords: ["paneer", "butter masala", "shahi paneer"],
    image: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=700"
  },
  {
    keywords: ["biryani", "pulao"],
    image: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=700"
  },
  {
    keywords: ["dosa", "masala dosa", "uttapam"],
    image: "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=700"
  },
  {
    keywords: ["pizza"],
    image: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=700"
  },
  {
    keywords: ["burger"],
    image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=700"
  }
];

const getFoodImage = (food) => {
  if (food.image && food.image.trim() !== "") {
    return food.image;
  }

  const name = (food.name || "").toLowerCase();

  const matched = FOOD_IMAGES.find(item =>
    item.keywords.some(keyword => name.includes(keyword))
  );

  return matched
    ? matched.image
    : "https://images.unsplash.com/photo-1547592180-85f173990554?w=700";
};

const normalizeCategory = (category) => {
  const value = String(category || "").toLowerCase().trim();

  if (["starter", "starters", "appetizer", "appetizers"].includes(value)) {
    return "Starters";
  }

  if (["main course", "maincourse", "main"].includes(value)) {
    return "Main Course";
  }

  if (["dessert", "desserts", "sweet", "sweets"].includes(value)) {
    return "Desserts";
  }

  if (["drink", "drinks", "beverage", "beverages"].includes(value)) {
    return "Drinks";
  }

  return "Other";
};

function App() {
  const requestedTableNumber = new URLSearchParams(
    window.location.search
  ).get("table");

  // Only QR codes for Table 1 through Table 10 are valid.
  const tableNumber = /^(?:[1-9]|10)$/.test(requestedTableNumber || "")
    ? requestedTableNumber
    : null;

  const [orderHistory, setOrderHistory] = useState([]);
  const [foods, setFoods] = useState([]);
  const [cart, setCart] = useState([]);

  const [showCart, setShowCart] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [customerName, setCustomerName] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("UPI_DEMO");
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [lastPlacedOrder, setLastPlacedOrder] = useState(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);

  const [showWelcomePopup, setShowWelcomePopup] = useState(false);

  // MENU BOOK STATE
  const [activeCategory, setActiveCategory] = useState("Starters");
  const [currentPage, setCurrentPage] = useState(0);
  const [pageTurning, setPageTurning] = useState(false);

  const ITEMS_PER_PAGE = 4;

  // ORDER TRACKING
  // Completed orders move to a separate pending-feedback/payment session.
  // This hides old tracking and WaitingZone but preserves the secure token
  // until feedback is submitted or dismissed.
  const [trackedOrder, setTrackedOrder] = useState(() => {
    const savedOrder = localStorage.getItem("smartdineTrackedOrder");
    const savedTable = localStorage.getItem("smartdineTrackedTable");
    const pendingOrder = localStorage.getItem("smartdinePendingFeedbackOrder");
    const pendingTable = localStorage.getItem("smartdinePendingFeedbackTable");

    if (!tableNumber) {
      [
        "smartdineTrackedOrder",
        "smartdineTrackedTable",
        "smartdineTrackingToken",
        "smartdinePendingFeedbackOrder",
        "smartdinePendingFeedbackTable"
      ].forEach(key => localStorage.removeItem(key));

      return null;
    }

    if (savedOrder && savedTable === tableNumber) {
      localStorage.removeItem("smartdinePendingFeedbackOrder");
      localStorage.removeItem("smartdinePendingFeedbackTable");
      return savedOrder;
    }

    if (pendingOrder && pendingTable === tableNumber) {
      localStorage.removeItem("smartdineTrackedOrder");
      localStorage.removeItem("smartdineTrackedTable");
      return pendingOrder;
    }

    // No order belongs to this QR table: remove any leftover session data.
    [
      "smartdineTrackedOrder",
      "smartdineTrackedTable",
      "smartdineTrackingToken",
      "smartdinePendingFeedbackOrder",
      "smartdinePendingFeedbackTable"
    ].forEach(key => localStorage.removeItem(key));

    return null;
  });

  const [trackedOrderDetails, setTrackedOrderDetails] = useState(null);
  const [trackingError, setTrackingError] = useState("");

  // FETCH FOODS
  useEffect(() => {
    const fetchFoods = async () => {
      try {
        const response = await fetch(`${API_URL}/api/foods`);

        if (!response.ok) {
          throw new Error("Failed to fetch food items");
        }

        const data = await response.json();

        const foodList = Array.isArray(data)
          ? data
          : data.foods || [];

        setFoods(foodList);
        setError("");
      } catch (err) {
        setError(
          "Unable to load menu. Please check your backend server."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchFoods();
  }, []);

  // FETCH ORDER HISTORY
  useEffect(() => {
    const fetchOrderHistory = async () => {
      if (!tableNumber) {
        setOrderHistory([]);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/api/orders`);

        if (!response.ok) {
          throw new Error("Unable to fetch order history");
        }

        const data = await response.json();

        const tableOrders = Array.isArray(data)
          ? data.filter(
              order =>
                Number(order.tableNumber) === Number(tableNumber)
            )
          : [];

        setOrderHistory(tableOrders);

        localStorage.setItem(
          "smartdineOrderHistory",
          JSON.stringify(tableOrders)
        );
      } catch (err) {
        console.error("Order History Error:", err);
      }
    };

    fetchOrderHistory();
  }, [tableNumber]);

  // LIVE ORDER TRACKING + COMPLETED-ORDER CLEANUP
  useEffect(() => {
    // Do not clear completed order details here: they are needed by feedback.
    if (!trackedOrder || !tableNumber) return;

    let isActive = true;

    const fetchTrackedOrder = async () => {
      try {
        const trackingToken = localStorage.getItem("smartdineTrackingToken");

        if (!trackingToken) {
          setTrackingError(
            "Tracking authorization missing. Please place your order again."
          );
          return;
        }

        const response = await fetch(
          `${API_URL}/api/orders/${trackedOrder}`,
          {
            headers: {
              "x-order-tracking-token": trackingToken
            }
          }
        );

        if (!response.ok) {
          throw new Error("Unable to fetch order status");
        }

        const data = await response.json();
        const order = data.order || data;

        if (!isActive) return;

        if (Number(order.tableNumber) !== Number(tableNumber)) {
          [
            "smartdineTrackedOrder",
            "smartdineTrackedTable",
            "smartdineTrackingToken",
            "smartdinePendingFeedbackOrder",
            "smartdinePendingFeedbackTable"
          ].forEach(key => localStorage.removeItem(key));

          setTrackedOrder(null);
          setTrackedOrderDetails(null);
          setShowFeedbackModal(false);
          setTrackingError("");
          return;
        }

        setTrackedOrderDetails(order);
        setTrackingError("");

        // Completed orders are removed from active tracking and from the
        // WaitingZone. A private pending record remains until payment is
        // confirmed so Pay-at-Table/Counter customers can still give feedback.
        if (order.status === "Completed") {
          localStorage.setItem("smartdinePendingFeedbackOrder", order._id);
          localStorage.setItem("smartdinePendingFeedbackTable", String(tableNumber));

          localStorage.removeItem("smartdineTrackedOrder");
          localStorage.removeItem("smartdineTrackedTable");

          if (order.paymentStatus === "Paid") {
            const submitted =
              localStorage.getItem(`smartdineFeedbackSubmitted_${order._id}`) === "true";

            const dismissed =
              localStorage.getItem(`smartdineFeedbackDismissed_${order._id}`) === "true";

            if (submitted || dismissed) {
              localStorage.removeItem("smartdinePendingFeedbackOrder");
              localStorage.removeItem("smartdinePendingFeedbackTable");
              localStorage.removeItem("smartdineTrackingToken");
            }

            // Keep order details in state for the feedback modal.
            setTrackedOrder(null);
          }
        }
      } catch (err) {
        if (isActive) {
          setTrackingError(
            "Order status could not be refreshed. Retrying..."
          );
        }
      }
    };

    fetchTrackedOrder();

    const intervalId = setInterval(fetchTrackedOrder, 5000);

    return () => {
      isActive = false;
      clearInterval(intervalId);
    };
  }, [trackedOrder, tableNumber]);

  // Show feedback only when this tracked order is both completed and paid.
  useEffect(() => {
    const orderId = trackedOrderDetails?._id;

    if (!orderId) return;

    const submittedKey = `smartdineFeedbackSubmitted_${orderId}`;
    const dismissedKey = `smartdineFeedbackDismissed_${orderId}`;

    const alreadySubmitted =
      localStorage.getItem(submittedKey) === "true";

    const isEligible =
      trackedOrderDetails.status === "Completed" &&
      trackedOrderDetails.paymentStatus === "Paid";

    const alreadyDismissed =
      localStorage.getItem(dismissedKey) === "true";

    setFeedbackSubmitted(alreadySubmitted);
    setFeedbackError("");

    setShowFeedbackModal(
      isEligible &&
      !alreadySubmitted &&
      !alreadyDismissed
    );

    if (isEligible && (alreadySubmitted || alreadyDismissed)) {
      localStorage.removeItem("smartdinePendingFeedbackOrder");
      localStorage.removeItem("smartdinePendingFeedbackTable");
      localStorage.removeItem("smartdineTrackingToken");
    }
  }, [
    trackedOrderDetails?._id,
    trackedOrderDetails?.status,
    trackedOrderDetails?.paymentStatus
  ]);

  // A restored completed order can be checked privately for payment/feedback,
  // but it must never show the old tracking panel or WaitingZone.
  const isPendingFeedbackSession =
    Boolean(trackedOrder) &&
    localStorage.getItem("smartdinePendingFeedbackOrder") === trackedOrder &&
    localStorage.getItem("smartdinePendingFeedbackTable") === String(tableNumber);

  const isActiveTrackedOrder =
    Boolean(trackedOrder) &&
    !isPendingFeedbackSession &&
    trackedOrderDetails?.status !== "Completed";

  // CATEGORY FOOD FILTER
  const categoryFoods = foods.filter(food => {
    return normalizeCategory(food.category) === activeCategory;
  });

  const totalPages = Math.max(
    1,
    Math.ceil(categoryFoods.length / ITEMS_PER_PAGE)
  );

  const visibleFoods = categoryFoods.slice(
    currentPage * ITEMS_PER_PAGE,
    (currentPage + 1) * ITEMS_PER_PAGE
  );

  // CHANGE CATEGORY
  const changeCategory = (category) => {
    if (category === activeCategory) return;

    setPageTurning(true);

    setTimeout(() => {
      setActiveCategory(category);
      setCurrentPage(0);
      setPageTurning(false);
    }, 250);
  };

  // CHANGE PAGE
  const changePage = (direction) => {
    const nextPage = currentPage + direction;

    if (nextPage < 0 || nextPage >= totalPages) return;

    setPageTurning(true);

    setTimeout(() => {
      setCurrentPage(nextPage);
      setPageTurning(false);
    }, 250);
  };

  // ADD TO CART
  const addToCart = (food) => {
    if (food.available === false) {
      alert("Sorry! This food is currently unavailable.");
      return;
    }

    const foodId = food._id || food.id;

    setCart(prevCart => {
      const existing = prevCart.find(
        item => (item._id || item.id) === foodId
      );

      if (existing) {
        return prevCart.map(item =>
          (item._id || item.id) === foodId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...prevCart, { ...food, quantity: 1 }];
    });
  };

  // INCREASE QUANTITY
  const increaseQuantity = (foodId) => {
    setCart(prevCart =>
      prevCart.map(item =>
        (item._id || item.id) === foodId
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    );
  };

  // DECREASE QUANTITY
  const decreaseQuantity = (foodId) => {
    setCart(prevCart =>
      prevCart
        .map(item =>
          (item._id || item.id) === foodId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter(item => item.quantity > 0)
    );
  };

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (total, item) =>
      total + Number(item.price || 0) * item.quantity,
    0
  );

  // MOVE FROM CART REVIEW TO CHECKOUT DETAILS
  const goToCheckoutDetails = () => {
    if (cart.length === 0) {
      alert("Your cart is empty!");
      return;
    }

    if (
      !tableNumber ||
      !Number.isInteger(Number(tableNumber)) ||
      Number(tableNumber) < 1 ||
      Number(tableNumber) > 10
    ) {
      alert("Please scan a valid table QR code (Table 1–10) first!");
      return;
    }

    setCheckoutStep(2);
  };

  // CHECKOUT
  const handleCheckout = async () => {
    if (cart.length === 0) {
      alert("Your cart is empty!");
      return;
    }

    if (!tableNumber || Number(tableNumber) < 1) {
      alert("Please scan your table QR code first!");
      return;
    }

    if (customerName.trim().length < 2) {
      alert("Please enter your name.");
      return;
    }

    const cleanNumber = whatsappNumber.trim();

    if (!/^\+?[1-9]\d{9,14}$/.test(cleanNumber)) {
      alert("Please enter a valid WhatsApp number.");
      return;
    }

    setIsSubmittingOrder(true);

    try {
      // CHECK LATEST FOOD AVAILABILITY
      const latestResponse = await fetch(`${API_URL}/api/foods`);

      if (!latestResponse.ok) {
        throw new Error("Unable to verify food availability.");
      }

      const latestData = await latestResponse.json();

      const latestFoods = Array.isArray(latestData)
        ? latestData
        : latestData.foods || [];

      setFoods(latestFoods);

      const unavailableItems = cart.filter(item => {
        const foodId = String(item._id || item.id);

        const currentFood = latestFoods.find(
          food => String(food._id || food.id) === foodId
        );

        return !currentFood || currentFood.available === false;
      });

      if (unavailableItems.length > 0) {
        const foodNames = unavailableItems
          .map(item => item.name)
          .join(", ");

        alert(
          `Sorry! These items are currently unavailable: ${foodNames}.\nPlease remove them from your cart before checkout.`
        );

        return;
      }
// CUSTOMER GPS LOCATION
const customerLocation = await new Promise((resolve, reject) => {
  if (!navigator.geolocation) {
    reject(new Error("GPS is not supported by this device."));
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      resolve({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        timestamp: position.timestamp
      });
    },
    (error) => {
      reject(
        new Error(
          "Please enable GPS and allow location permission to place your order."
        )
      );
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0
    }
  );
});
      const orderData = {
        tableNumber: Number(tableNumber),
        customerName: customerName.trim(),
        whatsappNumber: cleanNumber,
        customerLocation,
        paymentMethod,

        // Demo simulation only; this does not process a real payment.
        demoPaymentSuccess: ["UPI_DEMO", "CARD_DEMO"].includes(paymentMethod),

        items: cart.map(item => ({
          foodId: item._id || item.id,
          name: item.name,
          price: Number(item.price),
          quantity: item.quantity
        })),

        totalAmount: cartTotal
      };

      const response = await fetch(
        `${API_URL}/api/orders/place`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(orderData)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || data.message || "Order failed"
        );
      }

      if (data.order && data.order._id && data.trackingToken) {
        setLastPlacedOrder(data.order);

        // A newly placed order starts a fresh table session.
        localStorage.removeItem("smartdinePendingFeedbackOrder");
        localStorage.removeItem("smartdinePendingFeedbackTable");

        localStorage.setItem(
          "smartdineTrackingToken",
          data.trackingToken
        );

        localStorage.setItem(
          "smartdineTrackedOrder",
          data.order._id
        );

        localStorage.setItem(
          "smartdineTrackedTable",
          String(tableNumber)
        );

        setTrackedOrderDetails(null);
        setTrackedOrder(data.order._id);

        const updatedHistory = [
          data.order,
          ...orderHistory.filter(
            order => order._id !== data.order._id
          )
        ];

        setOrderHistory(updatedHistory);

        localStorage.setItem(
          "smartdineOrderHistory",
          JSON.stringify(updatedHistory)
        );

        setTrackingError("");
      }

      setCart([]);
      setShowCart(false);
      setCheckoutStep(1);
      setFeedbackRating(5);
      setFeedbackText("");
      setFeedbackSubmitted(false);
      setFeedbackError("");
      setShowReceiptModal(true);
    } catch (error) {
      alert("Order failed: " + error.message);
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  // CREATE WHATSAPP-STYLE RECEIPT MESSAGE
  const buildReceiptMessage = (order) => {
    if (!order) return "";

    const itemLines = (order.items || []).map(item =>
      `• ${item.name} x ${item.quantity} = ₹${Number(item.price || 0) * Number(item.quantity || 0)}`
    );

    return [
      "*SMARTDINE - ORDER RECEIPT*",
      "------------------------------",
      `Order ID: ${order._id || "Demo"}`,
      `Customer: ${order.customerName || customerName}`,
      `Table: ${order.tableNumber || tableNumber}`,
      "",
      ...itemLines,
      "",
      `Total: ₹${order.totalAmount || 0}`,
      `Payment: ${order.paymentMethod || paymentMethod}`,
      `Payment Status: ${order.paymentStatus || "Unpaid"}`,
      `Date: ${new Date(order.createdAt || Date.now()).toLocaleString("en-IN")}`,
      "------------------------------",
      "Thank you for choosing SmartDine!"
    ].join("\n");
  };

  const shareReceiptOnWhatsApp = () => {
    if (!lastPlacedOrder) return;

    const message = buildReceiptMessage(lastPlacedOrder);
    const phone = String(
      lastPlacedOrder.whatsappNumber || whatsappNumber
    ).replace(/\D/g, "");

    const url = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;

    window.open(url, "_blank", "noopener,noreferrer");
  };

  // SUBMIT CUSTOMER FEEDBACK
  const submitCustomerFeedback = async () => {
    const feedbackOrderId =
      trackedOrderDetails?._id ||
      trackedOrder ||
      lastPlacedOrder?._id;

    if (!feedbackOrderId) {
      setFeedbackError(
        "Order details are missing. Please place your order again."
      );
      return;
    }

    if (
      trackedOrderDetails?.status !== "Completed" ||
      trackedOrderDetails?.paymentStatus !== "Paid"
    ) {
      setFeedbackError(
        "Feedback is available after your order is completed and payment is confirmed."
      );
      return;
    }

    const trackingToken = localStorage.getItem(
      "smartdineTrackingToken"
    );

    if (!trackingToken) {
      setFeedbackError(
        "Order authorization is missing. Please reopen your order tracking and try again."
      );
      return;
    }

    setFeedbackSubmitting(true);
    setFeedbackError("");

    try {
      const response = await fetch(`${API_URL}/api/feedback`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-order-tracking-token": trackingToken
        },
        body: JSON.stringify({
          orderId: feedbackOrderId,
          rating: feedbackRating,
          comment: feedbackText.trim()
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to submit feedback."
        );
      }

      localStorage.setItem(
        `smartdineFeedbackSubmitted_${feedbackOrderId}`,
        "true"
      );

      localStorage.removeItem("smartdinePendingFeedbackOrder");
      localStorage.removeItem("smartdinePendingFeedbackTable");
      localStorage.removeItem("smartdineTrackingToken");

      setFeedbackSubmitted(true);
      setShowFeedbackModal(false);
      setTrackedOrder(null);

    } catch (error) {
      setFeedbackError(
        error.message || "Feedback could not be submitted. Please try again."
      );
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  return (
    <div className="smartdine">

      {/* DIGITAL RECEIPT */}
      {showReceiptModal && lastPlacedOrder && (
        <div className="cart-overlay" role="dialog" aria-modal="true">
          <div className="cart-modal" style={{ maxWidth: "560px" }}>

            <div className="cart-header">
              <h2>🧾 SmartDine Digital Receipt</h2>

              <button
                className="close-btn"
                onClick={() => {
                  setShowReceiptModal(false);
                  setShowWelcomePopup(true);
                }}
                aria-label="Close receipt"
              >
                ×
              </button>
            </div>

            <div
              style={{
                background: "#fffaf3",
                border: "1px dashed #c79b54",
                borderRadius: "12px",
                padding: "18px",
                lineHeight: 1.7
              }}
            >
              <h3 style={{ textAlign: "center", color: "#d9480f" }}>
                🍽️ SMARTDINE
              </h3>

              <p
                style={{
                  textAlign: "center",
                  fontSize: "12px",
                  color: "#756b63"
                }}
              >
                ORDER RECEIPT · DEMO
              </p>

              <hr
                style={{
                  margin: "12px 0",
                  border: 0,
                  borderTop: "1px dashed #c79b54"
                }}
              />

              <p>
                <strong>Order ID:</strong> {lastPlacedOrder._id}
              </p>

              <p>
                <strong>Customer:</strong>{" "}
                {lastPlacedOrder.customerName || customerName}
              </p>

              <p>
                <strong>Table:</strong>{" "}
                {lastPlacedOrder.tableNumber || tableNumber}
              </p>

              {(lastPlacedOrder.items || []).map((item, index) => (
                <div
                  key={item._id || index}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "12px",
                    fontSize: "14px"
                  }}
                >
                  <span>
                    {item.name} × {item.quantity}
                  </span>

                  <strong>
                    ₹{Number(item.price || 0) * Number(item.quantity || 0)}
                  </strong>
                </div>
              ))}

              <hr
                style={{
                  margin: "12px 0",
                  border: 0,
                  borderTop: "1px dashed #c79b54"
                }}
              />

              <p>
                <strong>Total:</strong> ₹{lastPlacedOrder.totalAmount}
              </p>

              <p>
                <strong>Payment Method:</strong>{" "}
                {lastPlacedOrder.paymentMethod || paymentMethod}
              </p>

              <p>
                <strong>Payment Status:</strong>{" "}
                {lastPlacedOrder.paymentStatus || "Unpaid"}
              </p>

              <p style={{ fontSize: "12px", color: "#756b63" }}>
                {new Date(
                  lastPlacedOrder.createdAt || Date.now()
                ).toLocaleString("en-IN")}
              </p>
            </div>

            <button
              type="button"
              className="checkout-btn"
              style={{ marginTop: "14px", background: "#25D366" }}
              onClick={shareReceiptOnWhatsApp}
            >
              Share Receipt on WhatsApp
            </button>

            <p
              style={{
                fontSize: "12px",
                color: "#756b63",
                margin: "8px 0 18px",
                textAlign: "center"
              }}
            >
              WhatsApp will open with a pre-filled receipt. Customer must press Send; no message is sent automatically.
            </p>

            <p
              style={{
                marginTop: "16px",
                paddingTop: "14px",
                borderTop: "1px solid #eadfd4",
                color: "#756b63",
                fontSize: "13px",
                lineHeight: 1.5
              }}
            >
              ⭐ Feedback will become available after your order is completed and payment is confirmed.
            </p>

            <button
              type="button"
              onClick={() => {
                setShowReceiptModal(false);
                setShowWelcomePopup(true);
              }}
              style={{
                width: "100%",
                marginTop: "14px",
                padding: "12px",
                border: "1px solid #eadfd4",
                borderRadius: "8px",
                background: "white",
                color: "#2b1d14",
                fontWeight: 700
              }}
            >
              Continue to SmartDine
            </button>

          </div>
        </div>
      )}

      {/* CUSTOMER FEEDBACK - ONLY AFTER ORDER COMPLETION AND PAYMENT */}
      {showFeedbackModal &&
        trackedOrderDetails?.status === "Completed" &&
        trackedOrderDetails?.paymentStatus === "Paid" && (

          <div className="cart-overlay" role="dialog" aria-modal="true">
            <div className="cart-modal" style={{ maxWidth: "500px" }}>

              <div className="cart-header">
                <h2>⭐ Share Your Feedback</h2>

                <button
                  type="button"
                  className="close-btn"
                  aria-label="Close feedback"
                  onClick={() => {
                    localStorage.setItem(
                      `smartdineFeedbackDismissed_${trackedOrderDetails._id}`,
                      "true"
                    );

                    localStorage.removeItem("smartdinePendingFeedbackOrder");
                    localStorage.removeItem("smartdinePendingFeedbackTable");
                    localStorage.removeItem("smartdineTrackingToken");

                    setShowFeedbackModal(false);
                    setTrackedOrder(null);
                  }}
                >
                  ×
                </button>
              </div>

              <p style={{ margin: "8px 0 14px" }}>
                Your order has been completed and payment is confirmed. How was your SmartDine experience?
              </p>

              {feedbackSubmitted ? (
                <p style={{ color: "#2f9e44", fontWeight: 700 }}>
                  Thank you! Your feedback has been saved successfully. ❤️
                </p>
              ) : (
                <>
                  <div
                    style={{
                      display: "flex",
                      gap: "8px",
                      marginBottom: "12px"
                    }}
                  >
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        key={star}
                        type="button"
                        
                        onClick={() => setFeedbackRating(star)}
                        aria-label={`${star} star rating`}
                        style={{
                          border: "none",
                          background: "transparent",
                          fontSize: "30px",
                          color: star <= feedbackRating ? "#e0a526" : "#cfcfcf",
                          padding: 0,
                          cursor: "pointer"
                        }}
                      >
                        ★
                      </button>
                    ))}
                  </div>

                  <textarea
                    value={feedbackText}
                    onChange={event => setFeedbackText(event.target.value)}
                    placeholder="Tell us about food quality, service or your experience (optional)"
                    rows={4}
                    maxLength={500}
                    style={{
                      width: "100%",
                      padding: "12px",
                      border: "1px solid #eadfd4",
                      borderRadius: "8px",
                      resize: "vertical",
                      font: "inherit"
                    }}
                  />

                  {feedbackError && (
                    <p
                      role="alert"
                      style={{
                        color: "#c62828",
                        marginTop: "10px",
                        fontSize: "13px"
                      }}
                    >
                      {feedbackError}
                    </p>
                  )}

                  <button
                    type="button"
                    className="checkout-btn"
                    style={{ marginTop: "12px" }}
                    onClick={submitCustomerFeedback}
                    disabled={feedbackSubmitting}
                  >
                    {feedbackSubmitting ? "Submitting..." : "Submit Feedback"}
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  localStorage.setItem(
                    `smartdineFeedbackDismissed_${trackedOrderDetails._id}`,
                    "true"
                  );

                  localStorage.removeItem("smartdinePendingFeedbackOrder");
                  localStorage.removeItem("smartdinePendingFeedbackTable");
                  localStorage.removeItem("smartdineTrackingToken");

                  setShowFeedbackModal(false);
                  setTrackedOrder(null);
                }}
                style={{
                  width: "100%",
                  marginTop: "10px",
                  padding: "11px",
                  border: "1px solid #eadfd4",
                  borderRadius: "8px",
                  background: "white",
                  color: "#2b1d14",
                  fontWeight: 700
                }}
              >
                Maybe Later
              </button>

            </div>
          </div>
        )}

      {/* ORDER CONFIRMATION POPUP */}
      {showWelcomePopup && (
        <div
          className="smartdine-welcome-overlay"
          role="dialog"
          aria-modal="true"
        >
          <div className="smartdine-welcome-popup">
            <div className="smartdine-welcome-icon">🍽️</div>

            <h2>
              {lastPlacedOrder?.paymentStatus === "Paid"
                ? "Demo Payment Successful!"
                : "Order Confirmed!"}
            </h2>

            {lastPlacedOrder && (
              <p>
                Order ID: <strong>{lastPlacedOrder._id}</strong>
                <br />
                Payment: <strong>{lastPlacedOrder.paymentStatus || "Unpaid"}</strong>
              </p>
            )}

            <p>
              ✨ Aapka favourite khana prepare kiya ja raha hai!
            </p>

            <p>
              Tab tak intezaar ke in palon ko thoda entertaining banaiye.
            </p>

            <strong>Welcome to SmartDine Games! ❤️</strong>

            <button
              type="button"
              onClick={() => {
                setShowWelcomePopup(false);
                window.location.href = `/games?table=${encodeURIComponent(tableNumber)}`;
              }}
            >
              Okay, Let's Play 🎮
            </button>
          </div>
        </div>
      )}

      {/* NAVBAR */}
      <nav className="navbar">
        <a href="#home" className="logo">
          🍽️ SmartDine
        </a>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#menu">Menu</a>

          <button
            className="cart-nav-btn"
            onClick={() => {
              setCheckoutStep(1);
              setShowCart(true);
            }}
          >
            🛒 Cart ({cartCount})
          </button>
        </div>
      </nav>

      {/* TABLE NOTICE */}
      {tableNumber && (
        <div className="table-notice">
          Welcome! You are ordering from Table {tableNumber}.
        </div>
      )}

      {/* ORDER TRACKING */}
      {isActiveTrackedOrder && (
        <section className="order-tracking-section">

          <h2>📦 Track Your Order</h2>

          {trackedOrderDetails ? (
            <>
              <p>
                Order ID: <strong>{trackedOrderDetails._id}</strong>
              </p>

              <p>
                Table: <strong>{trackedOrderDetails.tableNumber}</strong>
              </p>

              <h3>
                Status: {trackedOrderDetails.status || "Pending"}
              </h3>

              <p>
                Payment: <strong>{trackedOrderDetails.paymentMethod || "Not available"}</strong>
                {" — "}
                <strong>{trackedOrderDetails.paymentStatus || "Unpaid"}</strong>
              </p>

              <div className="tracking-steps">
                {["Pending", "Preparing", "Ready", "Completed"].map(
                  (status, index) => {
                    const statuses = [
                      "Pending",
                      "Preparing",
                      "Ready",
                      "Completed"
                    ];

                    const currentIndex = statuses.indexOf(
                      trackedOrderDetails.status
                    );

                    return (
                      <span
                        key={status}
                        className={
                          index <= currentIndex
                            ? "tracking-step active"
                            : "tracking-step"
                        }
                      >
                        {status}
                      </span>
                    );
                  }
                )}
              </div>

              <p className="tracking-note">
                Order status refreshes automatically every 5 seconds.
              </p>
            </>
          ) : (
            <p>Loading your order status...</p>
          )}

          {trackingError && (
            <p className="tracking-error">{trackingError}</p>
          )}

          <button
            className="hide-tracking-btn"
            onClick={() => {
              setTrackedOrder(null);
              setTrackedOrderDetails(null);
              setTrackingError("");

              localStorage.removeItem("smartdineTrackedOrder");
              localStorage.removeItem("smartdineTrackedTable");
              localStorage.removeItem("smartdineTrackingToken");
              localStorage.removeItem("smartdinePendingFeedbackOrder");
              localStorage.removeItem("smartdinePendingFeedbackTable");
            }}
          >
            Hide Tracking
          </button>

        </section>
      )}

      {/* ORDER HISTORY */}
      <section className="order-history-section">
        <h2>📜 Your Order History</h2>

        {orderHistory.length === 0 ? (
          <p>No previous orders found.</p>
        ) : (
          <div className="order-history-list">
            {orderHistory.map((order, index) => (
              <div className="history-card" key={order._id || index}>

                <h3>Order #{index + 1}</h3>

                <p>
                  <strong>Order ID:</strong> {order._id}
                </p>

                <p>
                  <strong>Order Date & Time:</strong>{" "}
                  {order.createdAt
                    ? new Date(order.createdAt).toLocaleString(
                        "en-IN",
                        {
                          dateStyle: "medium",
                          timeStyle: "short"
                        }
                      )
                    : "Not available"}
                </p>

                <p>
                  <strong>Table:</strong> {order.tableNumber}
                </p>

                <p>
                  <strong>Total Amount:</strong> ₹{order.totalAmount}
                </p>

                <p>
                  <strong>Status:</strong> {order.status || "Pending"}
                </p>

                <p>
                  <strong>Payment Method:</strong>{" "}
                  {order.paymentMethod || "Legacy order"}
                </p>

                <p>
                  <strong>Payment Status:</strong>{" "}
                  {order.paymentStatus || "Not recorded"}
                </p>

                <details>
                  <summary>View Details</summary>

                  <div className="history-items">
                    {order.items?.map((item, itemIndex) => (
                      <p key={item._id || itemIndex}>
                        {item.name} × {item.quantity} — ₹
                        {Number(item.price) * Number(item.quantity)}
                      </p>
                    ))}
                  </div>
                </details>

              </div>
            ))}
          </div>
        )}
      </section>

      {/* HERO */}
      <section className="hero" id="home">
        <div className="hero-content">
          <p className="hero-tag">WELCOME TO SMARTDINE</p>

          <h1>
            Delicious Food,
            <span> Smart Experience!</span>
          </h1>

          <p>
            Scan, Order, Enjoy. Experience the future
            of restaurant dining with SmartDine.
          </p>

          <a href="#menu" className="order-btn">
            Explore Menu →
          </a>
        </div>
      </section>

      {/* 3D MENU BOOK */}
      <section className="menu-section" id="menu">

        <div className="menu-heading">
          <p className="section-tag">OUR SPECIALITIES</p>
          <h2>Explore Our Menu</h2>
          <p className="menu-subtitle">
            Turn the pages and discover your favourite food.
          </p>
        </div>

        {/* CATEGORY TABS */}
        <div className="category-tabs">
          {CATEGORIES.map(category => (
            <button
              key={category}
              type="button"
              className={
                activeCategory === category
                  ? "category-tab active"
                  : "category-tab"
              }
              onClick={() => changeCategory(category)}
            >
              {category === "Starters" && "🥗"}
              {category === "Main Course" && "🍛"}
              {category === "Desserts" && "🍰"}
              {category === "Drinks" && "🥤"}
              {" "}{category}
            </button>
          ))}
        </div>

        {loading && (
          <p className="status-message">
            Loading delicious food...
          </p>
        )}

        {error && (
          <p className="error-message">{error}</p>
        )}

        {!loading && !error && (
          <div className="book-area">

            <div className="book-shadow"></div>

            <div
              className={
                pageTurning
                  ? "menu-book turning"
                  : "menu-book"
              }
            >

              {/* LEFT PAGE */}
              <div className="book-page book-left">
                <div className="page-decoration"></div>

                <div className="page-brand">
                  <span>SMARTDINE</span>
                  <small>THE ART OF GOOD FOOD</small>
                </div>

                <div className="left-page-content">
                  <p className="page-eyebrow">A TASTE OF HAPPINESS</p>

                  <h2>
                    Made with
                    <br />
                    <span>Love & Passion</span>
                  </h2>

                  <div className="page-divider">
                    ✦ ───────── ✦
                  </div>

                  <p>
                    Fresh ingredients, beautiful flavours
                    and memorable dining experiences.
                  </p>

                  <div className="left-page-illustration">
                    🍽️
                  </div>

                  <h3>Discover. Choose. Enjoy.</h3>
                </div>

                <div className="page-footer">
                  <span>SMARTDINE MENU</span>
                  <span>01</span>
                </div>

              </div>

              {/* RIGHT PAGE */}
              <div className="book-page book-right">

                <div className="page-topline">
                  <span>SMARTDINE / MENU</span>
                  <span>{activeCategory.toUpperCase()}</span>
                </div>

                <div className="book-category-heading">
                  <p>OUR COLLECTION</p>
                  <h2>{activeCategory}</h2>
                  <span>Freshly prepared for you</span>
                </div>

                {loading ? (
                  <p className="status-message">
                    Loading menu...
                  </p>
                ) : error ? (
                  <p className="error-message">{error}</p>
                ) : visibleFoods.length === 0 ? (
                  <div className="empty-category">
                    <span>🍽️</span>
                    <h3>No items available</h3>
                    <p>
                      Food items in this category will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="book-food-grid">
                    {visibleFoods.map(food => {
                      const foodId = food._id || food.id;

                      const cartItem = cart.find(
                        item =>
                          (item._id || item.id) === foodId
                      );

                      const quantity = cartItem
                        ? cartItem.quantity
                        : 0;

                      const foodType = String(
                        food.foodType || "Veg"
                      ).toLowerCase();

                      const isVeg = foodType === "veg";

                      return (
                        <article
                          className="book-food-card"
                          key={foodId}
                        >

                          <div className="book-food-image">
                            <img
                              src={getFoodImage(food)}
                              alt={food.name}
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src =
                                  "https://images.unsplash.com/photo-1547592180-85f173990554?w=700";
                              }}
                            />

                            {food.chefSpecial && (
                              <span className="chef-badge">
                                ⭐ Chef's Special
                              </span>
                            )}
                          </div>

                          <div className="book-food-details">

                            <div className="food-badges">
                              <span
                                className={
                                  isVeg
                                    ? "food-type-badge veg"
                                    : "food-type-badge nonveg"
                                }
                              >
                                <span className="food-type-dot"></span>
                                {isVeg ? "VEG" : "NON-VEG"}
                              </span>

                              <span className="book-food-category">
                                {food.category || activeCategory}
                              </span>
                            </div>

                            <h3>{food.name}</h3>

                            <p className="book-food-description">
                              {food.description ||
                                "Delicious food made fresh for you."}
                            </p>

                            <div className="book-food-bottom">
                              <strong>₹{food.price}</strong>

                              {food.available === false ? (
                                <button
                                  className="book-add-btn unavailable"
                                  disabled
                                >
                                  Unavailable
                                </button>
                              ) : quantity === 0 ? (
                                <button
                                  className="book-add-btn"
                                  onClick={() => addToCart(food)}
                                >
                                  + Add
                                </button>
                              ) : (
                                <div className="food-quantity">
                                  <button
                                    onClick={() =>
                                      decreaseQuantity(foodId)
                                    }
                                  >
                                    −
                                  </button>

                                  <span>{quantity}</span>

                                  <button
                                    onClick={() =>
                                      increaseQuantity(foodId)
                                    }
                                  >
                                    +
                                  </button>
                                </div>
                              )}
                            </div>

                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}

                <div className="page-footer right-footer">
                  <span>MADE FOR FOOD LOVERS</span>
                  <span>{currentPage + 1} / {totalPages}</span>
                </div>

              </div>
            </div>

            {/* BOOK CONTROLS */}
            <div className="book-controls">

              <button
                type="button"
                className="book-nav-btn"
                onClick={() => changePage(-1)}
                disabled={currentPage === 0 || pageTurning}
              >
                ← Previous
              </button>

              <div className="book-page-indicator">
                <span>PAGE</span>
                <strong>{currentPage + 1}</strong>
                <span>OF {totalPages}</span>
              </div>

              <button
                type="button"
                className="book-nav-btn next"
                onClick={() => changePage(1)}
                disabled={
                  currentPage >= totalPages - 1 || pageTurning
                }
              >
                Next →
              </button>

            </div>

            <p className="book-hint">
              ✦ Select a category or turn the page to explore more.
            </p>

          </div>
        )}
      </section>

      {/* CART + TWO-STEP CHECKOUT MODAL */}
      {showCart && (
        <div
          className="cart-overlay"
          onClick={() => {
            setShowCart(false);
            setCheckoutStep(1);
          }}
        >
          <div
            className="cart-modal"
            onClick={e => e.stopPropagation()}
            style={{ maxHeight: "85vh", overflowY: "auto" }}
          >

            <div className="cart-header">
              <h2>
                {checkoutStep === 1
                  ? "🛒 Your Cart"
                  : "🧾 Checkout Details"}
              </h2>

              <button
                className="close-btn"
                onClick={() => {
                  setShowCart(false);
                  setCheckoutStep(1);
                }}
                aria-label="Close checkout"
              >
                ×
              </button>
            </div>

            {cart.length === 0 ? (
              <p className="empty-cart">
                Your cart is empty. Explore our menu!
              </p>
            ) : checkoutStep === 1 ? (
              <>
                {/* STEP 1: REVIEW CART */}
                <div className="cart-items">
                  {cart.map(item => {
                    const foodId = item._id || item.id;

                    return (
                      <div className="cart-item" key={foodId}>
                        <div>
                          <h4>{item.name}</h4>

                          <p>
                            ₹{item.price} × {item.quantity}
                          </p>

                          <strong>
                            ₹{Number(item.price || 0) * Number(item.quantity || 0)}
                          </strong>
                        </div>

                        <div className="food-quantity">
                          <button
                            type="button"
                            onClick={() => decreaseQuantity(foodId)}
                            aria-label={`Decrease ${item.name} quantity`}
                          >
                            −
                          </button>

                          <span>{item.quantity}</span>

                          <button
                            type="button"
                            onClick={() => increaseQuantity(foodId)}
                            aria-label={`Increase ${item.name} quantity`}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="cart-total">
                  <h3>Total Amount</h3>
                  <h2>₹{cartTotal}</h2>
                </div>

                <button
                  type="button"
                  className="checkout-btn"
                  onClick={goToCheckoutDetails}
                >
                  Next →
                </button>
              </>
            ) : (
              <>
                {/* STEP 2: CUSTOMER DETAILS, ORDER SUMMARY AND PAYMENT */}
                <button
                  type="button"
                  onClick={() => setCheckoutStep(1)}
                  style={{
                    border: "1px solid #eadfd4",
                    background: "white",
                    color: "#2b1d14",
                    borderRadius: "8px",
                    padding: "9px 13px",
                    fontWeight: 700,
                    cursor: "pointer",
                    marginBottom: "14px"
                  }}
                >
                  ← Back to Cart
                </button>

                <div className="customer-details">
                  <h3>Customer Details</h3>

                  <input
                    type="text"
                    placeholder="Enter Your Name"
                    value={customerName}
                    onChange={e => setCustomerName(e.target.value)}
                    minLength={2}
                    maxLength={50}
                    required
                  />

                  <input
                    type="tel"
                    placeholder="WhatsApp Number (e.g. 9876543210)"
                    value={whatsappNumber}
                    onChange={e => setWhatsappNumber(e.target.value)}
                    required
                  />
                </div>

                <div
                  className="checkout-order-summary"
                  style={{
                    margin: "18px 0",
                    padding: "16px",
                    background: "#fffaf3",
                    border: "1px solid #eadfd4",
                    borderRadius: "12px"
                  }}
                >
                  <h3 style={{ marginBottom: "12px" }}>
                    Order Summary
                  </h3>

                  <p style={{ margin: "0 0 10px", color: "#756b63" }}>
                    Table {tableNumber}
                  </p>

                  {cart.map(item => (
                    <div
                      key={item._id || item.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "12px",
                        padding: "7px 0",
                        borderBottom: "1px solid #eadfd4"
                      }}
                    >
                      <span>
                        {item.name} × {item.quantity}
                      </span>

                      <strong>
                        ₹{Number(item.price || 0) * Number(item.quantity || 0)}
                      </strong>
                    </div>
                  ))}

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "12px",
                      marginTop: "12px",
                      fontSize: "18px"
                    }}
                  >
                    <strong>Total Amount</strong>
                    <strong>₹{cartTotal}</strong>
                  </div>
                </div>

                <div
                  className="payment-selection"
                  style={{
                    margin: "20px 0",
                    padding: "16px",
                    background: "#fffaf3",
                    border: "1px solid #eadfd4",
                    borderRadius: "12px"
                  }}
                >
                  <h3 style={{ marginBottom: "12px" }}>
                    Choose Payment Method
                  </h3>

                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "10px",
                      marginBottom: "8px",
                      border: paymentMethod === "UPI_DEMO"
                        ? "2px solid #2f9e44"
                        : "1px solid #eadfd4",
                      borderRadius: "8px",
                      cursor: "pointer"
                    }}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="UPI_DEMO"
                      checked={paymentMethod === "UPI_DEMO"}
                      onChange={() => setPaymentMethod("UPI_DEMO")}
                    />
                    <span>📱 UPI (Demo)</span>
                  </label>

                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "10px",
                      marginBottom: "8px",
                      border: paymentMethod === "CARD_DEMO"
                        ? "2px solid #2f9e44"
                        : "1px solid #eadfd4",
                      borderRadius: "8px",
                      cursor: "pointer"
                    }}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="CARD_DEMO"
                      checked={paymentMethod === "CARD_DEMO"}
                      onChange={() => setPaymentMethod("CARD_DEMO")}
                    />
                    <span>💳 Credit / Debit Card (Demo)</span>
                  </label>

                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "10px",
                      marginBottom: "8px",
                      border: paymentMethod === "PAY_AT_TABLE"
                        ? "2px solid #2f9e44"
                        : "1px solid #eadfd4",
                      borderRadius: "8px",
                      cursor: "pointer"
                    }}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="PAY_AT_TABLE"
                      checked={paymentMethod === "PAY_AT_TABLE"}
                      onChange={() => setPaymentMethod("PAY_AT_TABLE")}
                    />
                    <span>🍽️ Pay on Table</span>
                  </label>

                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "10px",
                      border: paymentMethod === "PAY_AT_COUNTER"
                        ? "2px solid #2f9e44"
                        : "1px solid #eadfd4",
                      borderRadius: "8px",
                      cursor: "pointer"
                    }}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="PAY_AT_COUNTER"
                      checked={paymentMethod === "PAY_AT_COUNTER"}
                      onChange={() => setPaymentMethod("PAY_AT_COUNTER")}
                    />
                    <span>🏪 Pay at Counter</span>
                  </label>

                  <p
                    style={{
                      marginTop: "12px",
                      color: "#756b63",
                      fontSize: "12px",
                      lineHeight: 1.5
                    }}
                  >
                    UPI and Card are demo simulations only; no real payment is processed. Pay on Table and Pay at Counter remain unpaid until staff confirms receipt.
                  </p>
                </div>

                <button
                  type="button"
                  className="checkout-btn"
                  onClick={handleCheckout}
                  disabled={isSubmittingOrder}
                >
                  {isSubmittingOrder
                    ? "Processing..."
                    : paymentMethod === "UPI_DEMO" || paymentMethod === "CARD_DEMO"
                      ? "Simulate Payment & Place Order →"
                      : "Place Order →"}
                </button>
              </>
            )}

          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="footer">
        <h2>🍽️ SmartDine</h2>

        <p>
          © 2026 SmartDine | QR Restaurant Management System
        </p>

        <p>Scan. Order. Enjoy.</p>
      </footer>

    </div>
  );
}

export default App;