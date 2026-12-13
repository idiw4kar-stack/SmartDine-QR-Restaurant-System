import React, { useEffect, useState } from "react";
import WaitingZone from "./WaitingZone";

const API_URL = "https://smartdine-qr-restaurant-system.onrender.com";

export default function GamesPage() {
  const queryTable = new URLSearchParams(
    window.location.search
  ).get("table");

  const tableNumber =
    queryTable || localStorage.getItem("smartdineTrackedTable");

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const orderId = localStorage.getItem("smartdineTrackedOrder");
    const trackingToken = localStorage.getItem("smartdineTrackingToken");
    const savedTable = localStorage.getItem("smartdineTrackedTable");

    if (
      !orderId ||
      !trackingToken ||
      !tableNumber ||
      savedTable !== String(tableNumber)
    ) {
      setError("No active order found. Please place an order first.");
      setLoading(false);
      return;
    }

    let active = true;

    const fetchOrder = async () => {
      try {
        const response = await fetch(
          `${API_URL}/api/orders/${orderId}`,
          {
            headers: {
              "x-order-tracking-token": trackingToken
            }
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to fetch order status.");
        }

        const latestOrder = data.order || data;

        if (
          Number(latestOrder.tableNumber) !== Number(tableNumber)
        ) {
          throw new Error("Order does not belong to this table.");
        }

        if (active) {
          setOrder(latestOrder);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchOrder();

    const interval = setInterval(fetchOrder, 5000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [tableNumber]);

  return (
    <div style={{ minHeight: "100vh", padding: "20px" }}>
      <button
        onClick={() => {
          window.location.href = tableNumber
            ? `/?table=${encodeURIComponent(tableNumber)}`
            : "/";
        }}
        style={{
          padding: "10px 18px",
          borderRadius: "8px",
          border: "none",
          cursor: "pointer",
          marginBottom: "20px"
        }}
      >
        ← Back to Menu
      </button>

      <h1 style={{ textAlign: "center" }}>🎮 SmartDine Games</h1>

      {loading && <p>Loading your order...</p>}

      {!loading && error && (
        <p style={{ textAlign: "center", color: "red" }}>
          {error}
        </p>
      )}

      {order && (
        <WaitingZone
          orderStatus={order.status}
          tableNumber={tableNumber}
        />
      )}
    </div>
  );
}