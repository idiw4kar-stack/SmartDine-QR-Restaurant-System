import React, { useEffect, useState } from "react";

const API_URL = "https://smartdine-qr-restaurant-system.onrender.com";

function Kitchen() {
  // GET JWT TOKEN
  const savedUser = JSON.parse(
    localStorage.getItem("smartdineUser") || "null"
  );

  const token = savedUser?.token;

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingOrder, setUpdatingOrder] = useState(null);

  // FETCH ORDERS WITH JWT TOKEN
  const fetchOrders = async () => {
    try {
      const response = await fetch(`${API_URL}/api/orders`, {
  method: "GET",
  cache: "no-store",
  headers: {
    Authorization: `Bearer ${token}`,
    "Cache-Control": "no-cache"
  }
});
      if (!response.ok) {
        throw new Error("Failed to fetch orders");
      }

      const data = await response.json();

      setOrders(Array.isArray(data) ? data : []);
      setError("");

    } catch (error) {
      console.error("Kitchen order error:", error);
      setError("Unable to load orders. Check backend connection.");
    } finally {
      setLoading(false);
    }
  };

  // AUTOMATIC REFRESH
  useEffect(() => {
    fetchOrders();

    const interval = setInterval(fetchOrders, 10000);

    return () => clearInterval(interval);
  }, []);

  // UPDATE ORDER STATUS WITH JWT TOKEN
  const updateStatus = async (orderId, status) => {
    try {
      setUpdatingOrder(orderId);

      const response = await fetch(
        `${API_URL}/api/orders/${orderId}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ status })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Status update failed"
        );
      }

      await fetchOrders();

    } catch (error) {
      alert(error.message);
    } finally {
      setUpdatingOrder(null);
    }
  };

  // ACTIVE ORDERS
  const activeOrders = orders.filter(
    order =>
      order.status === "Pending" ||
      order.status === "Preparing" ||
      order.status === "Ready"
  );

  const pending = activeOrders.filter(
    order => order.status === "Pending"
  ).length;

  const preparing = activeOrders.filter(
    order => order.status === "Preparing"
  ).length;

  const ready = activeOrders.filter(
    order => order.status === "Ready"
  ).length;

  // STATUS COLOR
  const getStatusColor = (status) => {
    switch (status) {
      case "Pending":
        return "#d9480f";

      case "Preparing":
        return "#2b1d14";

      case "Ready":
        return "#2f9e44";

      case "Completed":
        return "#2f9e44";

      default:
        return "#777777";
    }
  };

  return (
    <div className="kitchen-dashboard">

      <style>{`

        * {
          box-sizing: border-box;
        }

        .kitchen-dashboard {
          min-height: 100vh;
          padding: 25px;
          background: #fffaf3;
          color: #2b1d14;
          font-family: Arial, sans-serif;
        }

        .kitchen-header {
          text-align: center;
          padding: 25px 10px;
          margin-bottom: 25px;
          background: linear-gradient(135deg, #ffffff, #fffaf3);
          border: 1px solid #eadfd4;
          border-radius: 16px;
        }

        .kitchen-header h1 {
          color: #d9480f;
          font-size: 36px;
          margin: 0 0 10px;
        }

        .kitchen-header p {
          color: #756b63;
          font-size: 16px;
          margin: 0;
        }

        .kitchen-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 15px;
          max-width: 1000px;
          margin: 0 auto 35px;
        }

        .kitchen-stat-card {
          background: #ffffff;
          padding: 22px 12px;
          text-align: center;
          border-radius: 14px;
          border: 1px solid #eadfd4;
        }

        .kitchen-stat-card h3 {
          color: #d9480f;
          font-size: 16px;
          margin: 8px 0;
        }

        .kitchen-stat-card h2 {
          font-size: 30px;
          margin: 5px 0;
          color: #2b1d14;
        }

        .kitchen-stat-icon {
          font-size: 28px;
        }

        .kitchen-orders-section {
          max-width: 1250px;
          margin: auto;
        }

        .kitchen-orders-section > h2 {
          color: #d9480f;
          text-align: center;
          font-size: 28px;
          margin-bottom: 25px;
        }

        .kitchen-orders {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 20px;
        }

        .kitchen-card {
          background: #ffffff;
          border: 1px solid #eadfd4;
          border-radius: 15px;
          padding: 22px;
          box-shadow: 0 5px 18px rgba(43,29,20,0.10);
        }

        .kitchen-card h2 {
          color: #d9480f;
          font-size: 22px;
          margin-top: 0;
        }

        .kitchen-card h3 {
          color: #2b1d14;
          font-size: 17px;
        }

        .kitchen-card p {
          color: #756b63;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }

        .kitchen-items {
          background: #fffaf3;
          border-radius: 10px;
          padding: 12px;
          margin: 15px 0;
        }

        .kitchen-items p {
          margin: 7px 0;
        }

        .kitchen-total {
          color: #d9480f !important;
          font-size: 20px;
          font-weight: bold;
        }

        .kitchen-status-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 15px;
        }

        .kitchen-status-badge {
          padding: 7px 13px;
          border-radius: 20px;
          color: #ffffff;
          font-size: 13px;
          font-weight: bold;
        }

        .kitchen-select {
          width: 100%;
          padding: 12px;
          margin-top: 12px;
          border-radius: 8px;
          border: 1px solid #eadfd4;
          background: #ffffff;
          color: #2b1d14;
          font-size: 15px;
          cursor: pointer;
        }

        .kitchen-select:disabled {
          opacity: 0.6;
          cursor: wait;
        }

        .kitchen-message {
          text-align: center;
          padding: 30px;
          color: #d9480f;
          font-size: 18px;
        }

        .kitchen-footer {
          text-align: center;
          color: #d9480f;
          padding: 30px 10px 10px;
          margin-top: 35px;
        }

        @media (max-width: 900px) {

          .kitchen-orders {
            grid-template-columns: 1fr;
          }

        }

        @media (max-width: 600px) {

          .kitchen-dashboard {
            padding: 12px;
          }

          .kitchen-header {
            padding: 22px 10px;
          }

          .kitchen-header h1 {
            font-size: 25px;
          }

          .kitchen-header p {
            font-size: 14px;
          }

          .kitchen-stats {
            grid-template-columns: repeat(3, 1fr);
            gap: 8px;
          }

          .kitchen-stat-card {
            padding: 14px 5px;
          }

          .kitchen-stat-card h3 {
            font-size: 12px;
          }

          .kitchen-stat-card h2 {
            font-size: 23px;
          }

          .kitchen-stat-icon {
            font-size: 21px;
          }

          .kitchen-orders-section > h2 {
            font-size: 23px;
          }

          .kitchen-card {
            padding: 16px;
          }

          .kitchen-card h2 {
            font-size: 19px;
          }

          .kitchen-card h3 {
            font-size: 15px;
          }

          .kitchen-card p {
            font-size: 14px;
          }

          .kitchen-total {
            font-size: 18px !important;
          }

          .kitchen-select {
            font-size: 14px;
          }

        }
.kitchen-customer-info {
  background: #fffaf3;
  border: 1px solid #eadfd4;
  border-radius: 10px;
  padding: 12px;
  margin: 12px 0;
  color: #2b1d14;
}

.kitchen-customer-info h4 {
  color: #d9480f;
  margin-bottom: 8px;
}

.kitchen-customer-info p {
  margin: 5px 0;
}
      `}</style>

      {/* HEADER */}
      <header className="kitchen-header">

        <h1>🍳 SmartDine Kitchen</h1>

        <p>Kitchen Order Management</p>

      </header>

      {/* KITCHEN STATISTICS */}
      <div className="kitchen-stats">

        <div className="kitchen-stat-card">

          <div className="kitchen-stat-icon">📦</div>

          <h3>Active Orders</h3>
        

          <h2>{activeOrders.length}</h2>

        </div>

        <div className="kitchen-stat-card">

          <div className="kitchen-stat-icon">⏳</div>

          <h3>Pending</h3>

          <h2>{pending}</h2>

        </div>

        <div className="kitchen-stat-card">

          <div className="kitchen-stat-icon">👨‍🍳</div>

          <h3>Preparing</h3>

          <h2>{preparing}</h2>

        </div>

      </div>

      {/* ACTIVE ORDERS */}
      <section className="kitchen-orders-section">

        <h2>🍽️ Active Kitchen Orders</h2>

        {loading ? (

          <p className="kitchen-message">
            Loading orders...
          </p>

        ) : error ? (

          <p className="kitchen-message">
            {error}
          </p>

        ) : activeOrders.length === 0 ? (

          <p className="kitchen-message">
            🎉 No active orders. All orders completed!
          </p>

        ) : (

          <div className="kitchen-orders">

            {activeOrders.map(order => (

              <div
                className="kitchen-card"
                key={order._id}
              >

                <h2>
                  Order #{order._id.slice(-6)}
                </h2>

                <h3>
                  🪑 Table: {order.tableNumber}
                </h3>
{/* CUSTOMER DETAILS */}
<div className="kitchen-customer-info">
  <h4>👤 Customer Details</h4>

  <p>
    <strong>Name:</strong>{" "}
    {order.customerName || "Not provided"}
  </p>

  <p>
    <strong>WhatsApp:</strong>{" "}
    {order.whatsappNumber || "Not provided"}
  </p>
</div>
                <div className="kitchen-items">

                  <strong>Order Items</strong>

                  {(order.items || []).map((item, index) => (

                    <p key={item._id || index}>
                      {item.name} × {item.quantity}
                    </p>

                  ))}

                </div>

                <p className="kitchen-total">
                  Total: ₹{order.totalAmount}
                </p>

                <div className="kitchen-status-row">

                  <strong>Status:</strong>

                  <span
                    className="kitchen-status-badge"
                    style={{
                      background: getStatusColor(order.status)
                    }}
                  >
                    {order.status}
                  </span>

                </div>

                <select
                  className="kitchen-select"
                  value={order.status}
                  disabled={updatingOrder === order._id}
                  onChange={e =>
                    updateStatus(order._id, e.target.value)
                  }
                >

                  <option value="Pending">
                    Pending
                  </option>

                  <option value="Preparing">
                    Preparing
                  </option>

                  <option value="Ready">
                    Ready
                  </option>

                  <option value="Completed">
                    Completed
                  </option>

                </select>

                {updatingOrder === order._id && (
                  <p>Updating order status...</p>
                )}

              </div>

            ))}

          </div>

        )}

      </section>

      {/* FOOTER */}
      <footer className="kitchen-footer">

        <h3>🍳 SmartDine Kitchen</h3>

        <p>
          © 2026 SmartDine | Kitchen Dashboard
        </p>

        <p>
          Fresh Food. Happy Customers.
        </p>

      </footer>

    </div>
  );
}

export default Kitchen;