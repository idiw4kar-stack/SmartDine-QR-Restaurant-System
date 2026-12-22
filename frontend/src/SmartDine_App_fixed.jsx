import React, { useState, useEffect } from "react";
import QRCode from "qrcode";
import "./App.css";

const API_URL = "https://smartdine-qr-restaurant-system.onrender.com";
function App() {const [orderHistory, setOrderHistory] = useState(() => {
  try {
    return JSON.parse(
      localStorage.getItem("smartdineOrderHistory") || "[]"
    );
  } catch (error) {
    return [];
  }
});
  const [foods, setFoods] = useState([]);
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [qrCodes, setQrCodes] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Customer order tracking
  const [trackedOrder, setTrackedOrder] = useState(
    () => localStorage.getItem("smartdineTrackedOrder") || null
  );

  const [trackedOrderDetails, setTrackedOrderDetails] = useState(null);
  const [trackingError, setTrackingError] = useState("");

  const tables = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  const tableNumber = new URLSearchParams(
    window.location.search
  ).get("table");

  // FETCH FOOD ITEMS
  useEffect(() => {
    const fetchFoods = async () => {
      try {
        const response = await fetch(`${API_URL}/api/foods`);

        if (!response.ok) {
          throw new Error("Failed to fetch food items");
        }

        const data = await response.json();
        const foodList = Array.isArray(data) ? data : data.foods || [];

        setFoods(foodList.filter(food => food.available !== false));
        setError("");
      } catch (err) {
        setError("Unable to load menu. Please check your backend server.");
      } finally {
        setLoading(false);
      }
    };

    fetchFoods();
  }, []);
// FETCH ORDER HISTORY
useEffect(() => {
  const fetchOrderHistory = async () => {
    try {
      const response = await fetch(`${API_URL}/api/orders`);
      if (!response.ok) {
        throw new Error("Unable to fetch order history");
      }

      const data = await response.json();

      const currentTableNumber = Number(tableNumber);

const tableOrders = Array.isArray(data)
  ? data.filter(
      (order) =>
        Number(order.tableNumber) === currentTableNumber
    )
  : [];

setOrderHistory(tableOrders);

localStorage.setItem(
  "smartdineOrderHistory",
  JSON.stringify(tableOrders)
);
    } catch (error) {
      console.error("Order History Error:", error);
    }
  };

  fetchOrderHistory();
}, [tableNumber]);
  // CUSTOMER LIVE ORDER TRACKING
  useEffect(() => {
    if (!trackedOrder) {
      setTrackedOrderDetails(null);
      return;
    }

    // Do not show an order saved for another table (or for the home page).
    if (!tableNumber) {
      localStorage.removeItem("smartdineTrackedOrder");
      setTrackedOrder(null);
      setTrackedOrderDetails(null);
      setTrackingError("");
      return;
    }

    let isActive = true;
    setTrackedOrderDetails(null);

    const fetchTrackedOrder = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/orders/${trackedOrder}`
        );

        if (!response.ok) {
          throw new Error("Unable to fetch order status");
        }

        const data = await response.json();
        const order = data.order || data;

        if (!isActive) return;

        // If the saved order belongs to a different table, clear old tracking.
        if (Number(order.tableNumber) !== Number(tableNumber)) {
          localStorage.removeItem("smartdineTrackedOrder");
          setTrackedOrder(null);
          setTrackedOrderDetails(null);
          setTrackingError("");
          return;
        }

        setTrackedOrderDetails(order);
        setTrackingError("");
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

  // GENERATE QR CODES
  useEffect(() => {
    const generateQRCodes = async () => {
      const codes = {};

      for (const table of tables) {
        const url = `${window.location.origin}/?table=${table}`;
        try {
          codes[table] = await QRCode.toDataURL(url, {
            width: 250,
            margin: 2,
            color: {
              dark: "#08245c",
              light: "#ffffff"
            }
          });
        } catch (err) {
          console.error("QR generation failed:", err);
        }
      }

      setQrCodes(codes);
    };

    generateQRCodes();
  }, []);

  // ADD FOOD TO CART
  const addToCart = (food) => {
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

    try {
      const orderData = {
        tableNumber: Number(tableNumber),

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

      // SAVE ORDER ID FOR TRACKING
      if (data.order && data.order._id) {
        setTrackedOrder(data.order._id);

        localStorage.setItem(
          "smartdineTrackedOrder",
          data.order._id
        );

        setTrackedOrderDetails(data.order);
        const updatedHistory = [
  data.order,
  ...orderHistory.filter(
    (order) => order._id !== data.order._id
  )
];

setOrderHistory(updatedHistory);

localStorage.setItem(
  "smartdineOrderHistory",
  JSON.stringify(updatedHistory)
);
        setTrackingError("");
      }

      alert(
        `Order placed successfully!\nOrder Total: ₹${cartTotal}\nThank you for choosing SmartDine!`
      );

      setCart([]);
      setShowCart(false);

    } catch (error) {
      alert("Order failed: " + error.message);
    }
  };

  return (
    <div className="smartdine">

      {/* NAVBAR */}
      <nav className="navbar">
        <a href="#home" className="logo">
          🍽️ SmartDine
        </a>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#menu">Menu</a>
          <a href="#tables">Tables</a>

          <button
            className="cart-nav-btn"
            onClick={() => setShowCart(true)}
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

      {/* CUSTOMER LIVE ORDER TRACKING */}
      {trackedOrder && (
        <section
          className="order-tracking-section"
          style={{
            margin: "24px auto",
            padding: "22px",
            maxWidth: "850px",
            width: "90%",
            border: "1px solid #D9AD52",
            borderRadius: "16px",
            background: "#071A42",
            color: "#FFFFFF",
            textAlign: "center"
          }}
        >
          <h2 style={{ color: "#D9AD52", marginBottom: "12px" }}>
            📦 Track Your Order
          </h2>

          {trackedOrderDetails ? (
            <>
              <p>
                Order ID: <strong>{trackedOrderDetails._id}</strong>
              </p>

              <p>
                Table: <strong>{trackedOrderDetails.tableNumber}</strong>
              </p>

              <h3 style={{ margin: "14px 0", color: "#D9AD52" }}>
                Status: {trackedOrderDetails.status || "Pending"}
              </h3>

              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  flexWrap: "wrap",
                  gap: "8px",
                  margin: "16px 0"
                }}
              >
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
                        style={{
                          padding: "9px 12px",
                          borderRadius: "20px",
                          background:
                            index <= currentIndex
                              ? "#D9AD52"
                              : "#24395F",
                          color:
                            index <= currentIndex
                              ? "#080808"
                              : "#FFFFFF",
                          fontWeight: "bold",
                          fontSize: "13px"
                        }}
                      >
                        {status}
                      </span>
                    );
                  }
                )}
              </div>

              <p style={{ fontSize: "13px", opacity: 0.8 }}>
                Order status refreshes automatically every 5 seconds.
              </p>
            </>
          ) : (
            <p>Loading your order status...</p>
          )}

          {trackingError && (
            <p style={{ color: "#FFD27A" }}>
              {trackingError}
            </p>
          )}

          <button
            onClick={() => {
              setTrackedOrder(null);
              setTrackedOrderDetails(null);
              setTrackingError("");

              localStorage.removeItem("smartdineTrackedOrder"
                
              );
            }}
            style={{
              marginTop: "12px",
              padding: "9px 16px",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              background: "#D9AD52",
              color: "#080808",
              fontWeight: "bold"
            }}
          >
            Hide Tracking
          </button>
        </section>
      )}

{/* ORDER HISTORY SECTION */}
<section
  id="order-history"
  style={{
    padding: "40px 20px",
    background: "#0B2D70",
    color: "#FFFFFF",
    textAlign: "center",
  }}
>
  <h2 style={{ color: "#D9AD52", marginBottom: "20px" }}>
    📜 Your Order History
  </h2>

  {orderHistory.length === 0 ? (
    <p>No previous orders found.</p>
  ) : (
    <div
      style={{
        maxWidth: "800px",
        margin: "auto",
        display: "grid",
        gap: "15px",
      }}
    >
      {orderHistory.map((order, index) => (
        
        <div
          key={order._id || index}
          style={{
            background: "#FFFFFF",
            color: "#24395F",
            padding: "18px",
            borderRadius: "12px",
            textAlign: "left",
          }}
        >
          <h3>Order #{index + 1}</h3>

          <p>
            <strong>Order ID:</strong> {order._id}
          </p>
          <p>
  <strong>Order Date & Time:</strong>{" "}
  {order.createdAt
    ? new Date(order.createdAt).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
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

          <p><strong>Items:</strong></p>
         <details style={{ marginTop: "12px" }}>
  <summary
    style={{
      cursor: "pointer",
      color: "#D9AD52",
      fontWeight: "bold",
      padding: "8px 0"
    }}
  >
    View Details
  </summary>

  <p><strong>Items:</strong></p>

  {order.items?.map((item, itemIndex) => (
    <p key={item._id || itemIndex}>
      {item.name} × {item.quantity} — ₹
      {item.price * item.quantity}
    </p>
  ))}
</details>

        </div>
      ))}
    </div>
  )}
</section>

      {/* HERO SECTION */}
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

      {/* MENU SECTION */}
      <section className="menu-section" id="menu">
        <p className="section-tag">OUR SPECIALITIES</p>
        <h2>Explore Our Menu</h2>

        {loading && (
          <p className="status-message">
            Loading delicious food...
          </p>
        )}

        {error && (
          <p className="error-message">{error}</p>
        )}

        {!loading && !error && foods.length === 0 && (
          <p className="status-message">
            No food items available right now.
          </p>
        )}

        <div className="food-list">
          {foods.map(food => {
            const foodId = food._id || food.id;

            const cartItem = cart.find(
              item => (item._id || item.id) === foodId
            );

            const quantity = cartItem ? cartItem.quantity : 0;

            return (
              <div className="food-card" key={foodId}>
                <img
                  src={
                    food.image ||
                    "https://placehold.co/600x400/08245c/ffffff?text=SmartDine"
                  }
                  alt={food.name}
                  className="food-image"
                  onError={e => {
                    e.currentTarget.src =
                      "https://placehold.co/600x400/08245c/ffffff?text=SmartDine";
                  }}
                />

                <div className="food-info">
                  <p className="food-category">
                    {food.category || "Special"}
                  </p>

                  <h3>{food.name}</h3>

                  <p className="food-description">
                    {food.description ||
                      "Delicious food made fresh for you."}
                  </p>

                  <div className="food-bottom">
                    <h3 className="food-price">
                      ₹{food.price}
                    </h3>

                    {quantity === 0 ? (
                      <button
                        className="add-btn"
                        onClick={() => addToCart(food)}
                      >
                        + Add
                      </button>
                    ) : (
                      <div className="food-quantity">
                        <button
                          onClick={() => decreaseQuantity(foodId)}
                        >
                          −
                        </button>

                        <span>{quantity}</span>

                        <button
                          onClick={() => increaseQuantity(foodId)}
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* TABLE QR SECTION */}
      <section className="tables-section" id="tables">
        <p className="section-tag">SMART TABLE MANAGEMENT</p>

        <h2>Restaurant Table QR Codes</h2>

        <p className="table-description">
          Scan your table QR code to open the digital menu.
        </p>

        <div className="table-grid">
          {tables.map(table => (
            <div className="table-card" key={table}>
              <h3>Table {table}</h3>

              {qrCodes[table] ? (
                <img
                  src={qrCodes[table]}
                  alt={`Table ${table} QR Code`}
                  className="qr-image"
                />
              ) : (
                <p>Generating QR...</p>
              )}

              <p>Scan to Order</p>

              {qrCodes[table] && (
                <a
                  href={qrCodes[table]}
                  download={`SmartDine-Table-${table}.png`}
                  className="download-btn"
                >
                  Download QR
                </a>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* CART MODAL */}
      {showCart && (
        <div
          className="cart-overlay"
          onClick={() => setShowCart(false)}
        >
          <div
            className="cart-modal"
            onClick={e => e.stopPropagation()}
          >
            <div className="cart-header">
              <h2>🛒 Your Cart</h2>

              <button
                className="close-btn"
                onClick={() => setShowCart(false)}
              >
                ×
              </button>
            </div>

            {cart.length === 0 ? (
              <p className="empty-cart">
                Your cart is empty. Explore our menu!
              </p>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map(item => {
                    const foodId = item._id || item.id;

                    return (
                      <div
                        className="cart-item"
                        key={foodId}
                      >
                        <div>
                          <h4>{item.name}</h4>
                          <p>
                            ₹{item.price} × {item.quantity}
                          </p>
                        </div>

                        <div className="food-quantity">
                          <button
                            onClick={() => decreaseQuantity(foodId)}
                          >
                            −
                          </button>

                          <span>{item.quantity}</span>

                          <button
                            onClick={() => increaseQuantity(foodId)}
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
                  className="checkout-btn"
                  onClick={handleCheckout}
                >
                  Proceed to Checkout →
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