import React, { useEffect, useState } from "react";

const API_URL = "https://smartdine-qr-restaurant-system.onrender.com";


function Admin() {
  const savedUser = JSON.parse(
    localStorage.getItem("smartdineUser") || "null"
  );

  const token = savedUser?.token;
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeNav, setActiveNav] = useState("dashboard");
const navigateToSection = (sectionId) => {
  setActiveNav(sectionId);

  if (sectionId === "location") {
    fetchRestaurantLocation();
  }

  if (window.innerWidth <= 760) setSidebarOpen(false);

  window.scrollTo({ top: 0, behavior: "smooth" });
};

  const handleAdminLogout = () => {
    const confirmed = window.confirm("Are you sure you want to logout?");
    if (!confirmed) return;
    localStorage.removeItem("smartdineUser");
    window.location.href = "/admin";
  };

  // =========================
  // ORDER STATES
  // =========================

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingOrder, setUpdatingOrder] = useState(null);
  const [updatingPayment, setUpdatingPayment] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  // SALES ANALYTICS STATES
  const [analytics, setAnalytics] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    averageOrderValue: 0,
    todaySales: 0,
    todayOrders: 0
  });
  const [analyticsError, setAnalyticsError] = useState("");
  const [analyticsPeriod, setAnalyticsPeriod] = useState("daily");
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [selectedTable, setSelectedTable] = useState(1);
  // RESTAURANT LOCATION STATES
const [restaurantLocation, setRestaurantLocation] = useState({
  latitude: "",
  longitude: "",
  radiusMeters: 200
});

const [locationLoading, setLocationLoading] = useState(false);
const [locationSaving, setLocationSaving] = useState(false);
const [locationMessage, setLocationMessage] = useState("");
// FETCH SAVED RESTAURANT LOCATION
const fetchRestaurantLocation = async () => {
  try {
    setLocationLoading(true);
    setLocationMessage("");

    const response = await fetch(
      `${API_URL}/api/settings/location`
    );

    const data = await response.json();

    if (!response.ok) {
      if (response.status === 404) {
        setLocationMessage("Restaurant location not configured yet.");
        return;
      }

      throw new Error(data.message || "Failed to fetch location");
    }

    setRestaurantLocation(data);

  } catch (error) {
    setLocationMessage(error.message);
  } finally {
    setLocationLoading(false);
  }
};

// GET CURRENT ADMIN DEVICE LOCATION
const setCurrentRestaurantLocation = () => {
  setLocationMessage("");

  if (!navigator.geolocation) {
    setLocationMessage("GPS is not supported by this browser.");
    return;
  }

  setLocationLoading(true);

  navigator.geolocation.getCurrentPosition(
    (position) => {
      setRestaurantLocation(prev => ({
        ...prev,
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      }));

      setLocationMessage("Current location captured successfully.");
      setLocationLoading(false);
    },
    (error) => {
      setLocationMessage(
        error.code === 1
          ? "Please allow location permission."
          : "Unable to get location. Please try again."
      );

      setLocationLoading(false);
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0
    }
  );
};

// SAVE RESTAURANT LOCATION
const saveRestaurantLocation = async () => {
  try {
    setLocationSaving(true);
    setLocationMessage("");

    const response = await fetch(
      `${API_URL}/api/settings/location`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(restaurantLocation)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to save location");
    }

    setRestaurantLocation(data.settings);
    setLocationMessage("Restaurant location saved successfully!");

  } catch (error) {
    setLocationMessage(error.message);
  } finally {
    setLocationSaving(false);
  }
};

  // CUSTOMER FEEDBACK STATES
  const [feedback, setFeedback] = useState([]);
  const [feedbackSummary, setFeedbackSummary] = useState({
    totalFeedback: 0,
    averageRating: 0
  });
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");

  // =========================
  // FOOD STATES
  // =========================

  const [foods, setFoods] = useState([]);
  const [foodLoading, setFoodLoading] = useState(false);
  const [foodMessage, setFoodMessage] = useState("");
  const [addingFood, setAddingFood] = useState(false);
  const [editingFood, setEditingFood] = useState(null);
  const [updatingAvailability, setUpdatingAvailability] = useState(null);

  const [foodForm, setFoodForm] = useState({
    name: "",
    description: "",
    price: "",
    category: "Starter",
    foodType: "Veg",
    chefSpecial: false,
    image: ""
  });

  const [editForm, setEditForm] = useState({
    name: "",
    description: "",
    price: "",
    category: "Starter",
    foodType: "Veg",
    chefSpecial: false,
    image: ""
  });

  // =========================
  // FETCH FOODS
  // =========================

  const fetchFoods = async () => {
    try {
      setFoodLoading(true);

      const response = await fetch(`${API_URL}/api/foods`);

      if (!response.ok) {
        throw new Error("Failed to fetch foods");
      }

      const data = await response.json();

      setFoods(Array.isArray(data) ? data : []);

    } catch (error) {
      console.error("Food Fetch Error:", error);
      setFoodMessage(error.message);

    } finally {
      setFoodLoading(false);
    }
  };

  // =========================
  // ADD FOOD
  // =========================

  const addFood = async (e) => {
    e.preventDefault();

    if (
      !foodForm.name.trim() ||
      !foodForm.category.trim() ||
      !foodForm.price ||
      Number(foodForm.price) <= 0
    ) {
      setFoodMessage("Please enter valid food details.");
      return;
    }

    try {
      setAddingFood(true);
      setFoodMessage("");

      const response = await fetch(`${API_URL}/api/foods/add`, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },

        body: JSON.stringify({
          ...foodForm,
          name: foodForm.name.trim(),
          category: foodForm.category,
          foodType: foodForm.foodType,
          chefSpecial: Boolean(foodForm.chefSpecial),
          price: Number(foodForm.price),
          available: true
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Food could not be added");
      }

      setFoodMessage("Food added successfully!");

      setFoodForm({
        name: "",
        description: "",
        price: "",
        category: "Starter",
        foodType: "Veg",
        chefSpecial: false,
        image: ""
      });

      await fetchFoods();

    } catch (error) {
      setFoodMessage(error.message);

    } finally {
      setAddingFood(false);
    }
  };

  // =========================
  // OPEN EDIT FORM
  // =========================

  const startEditFood = (food) => {
    setEditingFood(food._id);

    setEditForm({
      name: food.name || "",
      description: food.description || "",
      price: food.price || "",
      category: ["Starter", "Main Course", "Dessert", "Drinks"].includes(food.category)
        ? food.category
        : "Starter",
      foodType: food.foodType === "Non-Veg" ? "Non-Veg" : "Veg",
      chefSpecial: Boolean(food.chefSpecial),
      image: food.image || ""
    });

    setFoodMessage("");
  };

  // =========================
  // UPDATE FOOD
  // =========================

  const updateFood = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(
        `${API_URL}/api/foods/${editingFood}`,
        {
          method: "PUT",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },

          body: JSON.stringify({
            ...editForm,
            price: Number(editForm.price),
            foodType: editForm.foodType,
            chefSpecial: Boolean(editForm.chefSpecial)
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Update failed");
      }

      setFoodMessage("Food updated successfully!");

      setEditingFood(null);

      await fetchFoods();

    } catch (error) {
      setFoodMessage(error.message);
    }
  };

  // =========================
  // DELETE FOOD
  // =========================

  const deleteFood = async (foodId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this food?"
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(
        `${API_URL}/api/foods/${foodId}`,
        {
          method: "DELETE",

          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Delete failed");
      }

      setFoodMessage("Food deleted successfully!");

      if (editingFood === foodId) {
        setEditingFood(null);
      }

      await fetchFoods();

    } catch (error) {
      setFoodMessage(error.message);
    }
  };

  // =========================
  // TOGGLE FOOD AVAILABILITY
  // =========================

  const toggleFoodAvailability = async (food) => {
    try {
      setUpdatingAvailability(food._id);

      const nextAvailable = food.available === false;

      const response = await fetch(
        `${API_URL}/api/foods/${food._id}/availability`,
        {
          method: "PATCH",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },

          body: JSON.stringify({
            available: nextAvailable
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Availability update failed"
        );
      }

      setFoodMessage(
        `${food.name} is now ${
          nextAvailable ? "Available" : "Unavailable"
        }`
      );

      await fetchFoods();

    } catch (error) {
      setFoodMessage(error.message);

    } finally {
      setUpdatingAvailability(null);
    }
  };

  // =========================
  // FETCH ORDERS
  // =========================

  const fetchOrders = async () => {
    try {
      const response = await fetch(`${API_URL}/api/orders`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error("Failed to fetch orders");
      }

      const data = await response.json();

      setOrders(Array.isArray(data) ? data : []);
      setError("");

    } catch (error) {
      console.error("Order loading error:", error);

      setError(
        "Unable to load orders. Check login or backend connection."
      );

    } finally {
      setLoading(false);
    }
  };

  // =========================
  // FETCH SALES ANALYTICS
  // =========================

  const fetchAnalytics = async () => {
    try {
      const response = await fetch(
        `${API_URL}/api/orders/analytics`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch sales analytics");
      }

      setAnalytics({
        totalRevenue: Number(data.totalRevenue || 0),
        totalOrders: Number(data.totalOrders || 0),
        averageOrderValue: Number(data.averageOrderValue || 0),
        todaySales: Number(data.todaySales || 0),
        todayOrders: Number(data.todayOrders || 0)
      });
      setAnalyticsError("");
    } catch (error) {
      console.error("Analytics loading error:", error);
      setAnalyticsError(error.message || "Unable to load sales analytics");
    }
  };

  // =========================
  // FETCH CUSTOMER FEEDBACK
  // =========================

  const fetchFeedback = async () => {
    try {
      setFeedbackLoading(true);
      setFeedbackError("");

      const response = await fetch(`${API_URL}/api/feedback`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch customer feedback");
      }

      setFeedback(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Feedback loading error:", error);
      setFeedbackError(error.message || "Unable to load customer feedback");
    } finally {
      setFeedbackLoading(false);
    }
  };

  const fetchFeedbackSummary = async () => {
    try {
      const response = await fetch(`${API_URL}/api/feedback/summary`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch feedback summary");
      }

      setFeedbackSummary({
        totalFeedback: Number(data.totalFeedback || 0),
        averageRating: Number(data.averageRating || 0)
      });
    } catch (error) {
      console.error("Feedback summary error:", error);
      setFeedbackError(error.message || "Unable to load feedback summary");
    }
  };

  // =========================
  // AUTO REFRESH
  // =========================

  useEffect(() => {
    fetchOrders();
    fetchFoods();
    fetchAnalytics();
    fetchFeedback();
    fetchFeedbackSummary();

    const interval = setInterval(() => {
      fetchOrders();
      fetchAnalytics();
      fetchFeedback();
      fetchFeedbackSummary();
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  // =========================
  // UPDATE ORDER STATUS
  // =========================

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
        throw new Error(data.message || "Status update failed");
      }

      await fetchOrders();

    } catch (error) {
      alert(error.message);

    } finally {
      setUpdatingOrder(null);
    }
  };

  // =========================
  // CONFIRM MANUAL PAYMENT
  // =========================

  const confirmPaymentReceived = async (orderId) => {
    const order = orders.find(item => item._id === orderId);
    if (!order) return;

    if (!["PAY_AT_TABLE", "PAY_AT_COUNTER"].includes(order.paymentMethod)) {
      alert("Only Pay on Table and Pay at Counter orders need manual confirmation.");
      return;
    }

    if (order.paymentStatus === "Paid") {
      alert("Payment is already marked as Paid.");
      return;
    }

    const collectionLocation = order.paymentMethod === "PAY_AT_TABLE"
      ? `Table ${order.tableNumber}`
      : "Counter";

    const confirmed = window.confirm(
      `Confirm that ₹${Number(order.totalAmount || 0).toFixed(2)} was received at ${collectionLocation}?`
    );
    if (!confirmed) return;

    try {
      setUpdatingPayment(orderId);

      const response = await fetch(`${API_URL}/api/orders/${orderId}/payment`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Payment confirmation failed");
      }

      await Promise.all([fetchOrders(), fetchAnalytics()]);
      alert("Payment confirmed successfully. Status is now Paid.");
    } catch (error) {
      alert(error.message || "Unable to confirm payment.");
    } finally {
      setUpdatingPayment(null);
    }
  };

  // =========================
  // ORDER STATISTICS
  // =========================

  const pending = orders.filter(
    o => o.status === "Pending"
  ).length;

  const preparing = orders.filter(
    o => o.status === "Preparing"
  ).length;

  const ready = orders.filter(
    o => o.status === "Ready"
  ).length;

  const completed = orders.filter(
    o => o.status === "Completed"
  ).length;

  const stats = [
    {
      title: "Total Orders",
      value: orders.length,
      icon: "📦"
    },
    {
      title: "Pending",
      value: pending,
      icon: "⏳"
    },
    {
      title: "Preparing",
      value: preparing,
      icon: "👨‍🍳"
    },
    {
      title: "Ready",
      value: ready,
      icon: "✅"
    },
    {
      title: "Completed",
      value: completed,
      icon: "🎉"
    }
  ];

  // =========================
  // DAILY / MONTHLY ANALYTICS FROM ORDER DATA
  // Revenue and best-selling item use completed orders.
  // =========================
  const completedOrders = orders.filter(order => order.status === "Completed");

  const periodOrders = completedOrders.filter(order => {
    const orderDate = new Date(order.createdAt);
    if (Number.isNaN(orderDate.getTime())) return false;
    if (analyticsPeriod === "daily") {
      return orderDate.toDateString() === new Date().toDateString();
    }
    const [year, month] = selectedMonth.split("-").map(Number);
    return orderDate.getFullYear() === year && orderDate.getMonth() === month - 1;
  });

  const periodRevenue = periodOrders.reduce(
    (sum, order) => sum + Number(order.totalAmount || 0), 0
  );
  const periodAverage = periodOrders.length ? periodRevenue / periodOrders.length : 0;

  const bestSellingItems = {};
  periodOrders.forEach(order => {
    (order.items || []).forEach(item => {
      const itemName = item.name || "Unknown item";
      bestSellingItems[itemName] =
        (bestSellingItems[itemName] || 0) + Number(item.quantity || 0);
    });
  });
  const bestSellingEntry = Object.entries(bestSellingItems).sort((a, b) => b[1] - a[1])[0];
  const bestSellingName = bestSellingEntry ? bestSellingEntry[0] : "—";
  const bestSellingQuantity = bestSellingEntry ? bestSellingEntry[1] : 0;

  // =========================
  // STATUS COLORS
  // =========================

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
// =========================
// QR CODE MANAGEMENT
// =========================
const tables = Array.from({ length: 10 }, (_, index) => index + 1);

const getTableUrl = (table) => {
  const baseUrl = window.location.hostname === "localhost"
    ? "http://10.211.61.84:5173"
    : window.location.origin;
  return `${baseUrl}/?table=${table}`;
};

const getQRCodeUrl = (table) =>
  `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(getTableUrl(table))}`;

const downloadQRCode = async (table) => {
  try {
    const response = await fetch(getQRCodeUrl(table));
    if (!response.ok) throw new Error("QR download failed");
    const blob = await response.blob();
    const imageUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = imageUrl;
    link.download = `SmartDine_Table_${table}_QR.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(imageUrl), 1000);
  } catch (error) {
    alert("QR download failed. Check your internet connection and try again.");
  }
};

const printAllQRCodes = () => {
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Please allow pop-ups to print QR codes.");
    return;
  }
  const qrCards = tables.map(table => `
    <div class="qr-card">
      <h2>SmartDine - Table ${table}</h2>
      <img src="${getQRCodeUrl(table)}" alt="Table ${table} QR">
      <p>Scan to view menu and place your order</p>
    </div>
  `).join("");
  printWindow.document.write(`<!DOCTYPE html><html><head><title>SmartDine QR Codes</title>
    <style>
      body{font-family:Arial;display:grid;grid-template-columns:repeat(2,1fr);gap:20px}
      .qr-card{text-align:center;border:1px solid #ddd;padding:14px;break-inside:avoid}
      img{width:190px;height:190px}
      @media print{body{margin:10mm}}
    </style></head><body>${qrCards}</body></html>`);
  printWindow.document.close();
  printWindow.onload = () => { printWindow.focus(); printWindow.print(); };
};

  // =========================
  // UI
  // =========================

  return (
    <div className={`admin-layout ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}>
      <aside className="admin-sidebar">
        <div className="sidebar-brand"><span className="brand-mark">🍽️</span><span className="brand-name">SmartDine</span></div>
        <div className="sidebar-caption">MANAGEMENT</div>
        <nav className="sidebar-nav">
          {[
            ["dashboard", "🏠", "Dashboard"],
            ["foods", "🍔", "Food Management"],
            ["qrcodes", "📱", "Table QR Codes"],
            ["orders", "📋", "Customer Orders"],
            ["analytics", "📊", "Sales Analytics"],
            ["feedback", "⭐", "Customer Feedback"],
            ["location", "📍", "Restaurant Location"]
          ].map(([id, icon, label]) => (
            <button key={id} type="button" className={`sidebar-link ${activeNav === id ? "active" : ""}`} onClick={() => navigateToSection(id)} title={label}>
              <span className="sidebar-icon">{icon}</span><span className="sidebar-label">{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-admin-info">
            <span className="sidebar-admin-dot">●</span>
            <span className="sidebar-label">Admin Panel</span>
          </div>
          <button type="button" className="sidebar-logout" onClick={handleAdminLogout} title="Logout">
            <span>↪</span><span className="sidebar-label">Logout</span>
          </button>
        </div>
      </aside>
      {sidebarOpen && window.innerWidth <= 760 && <button type="button" className="sidebar-overlay" aria-label="Close sidebar" onClick={() => setSidebarOpen(false)} />}
      <div className="admin-main-area">
        <div className="admin-topbar">
          <button type="button" className="sidebar-toggle" onClick={() => setSidebarOpen(v => !v)} aria-label="Toggle sidebar">☰</button>
          <div><strong>{({ dashboard: "Dashboard", foods: "Food Management", qrcodes: "Table QR Codes", orders: "Customer Orders", analytics: "Sales Analytics", feedback: "Customer Feedback" })[activeNav]}</strong><small>Manage your SmartDine restaurant</small></div>
          <span className="topbar-status">● System Online</span>
        </div>
    <div className="admin-dashboard">

      <style>{`
        * { box-sizing: border-box; }
        .admin-layout { min-height: 100vh; display: flex; background: #f6f2ec; color: #2b1d14; font-family: Arial, sans-serif; }
        .admin-sidebar { width: 260px; flex: 0 0 260px; min-height: 100vh; height: 100vh; position: sticky; top: 0; background: #211810; color: #fff; padding: 22px 14px; display: flex; flex-direction: column; transition: width .25s ease, flex-basis .25s ease; z-index: 1000; overflow: hidden; }
        .sidebar-closed .admin-sidebar { width: 78px; flex-basis: 78px; }
        .sidebar-brand { display:flex; align-items:center; gap:12px; padding: 8px 12px 28px; white-space:nowrap; font-size:21px; font-weight:800; color:#fff; }
        .brand-mark { width:36px; height:36px; display:grid; place-items:center; background:#d9480f; border-radius:11px; flex:none; }
        .sidebar-caption { color:#a99a8d; font-size:10px; letter-spacing:1.7px; padding: 8px 13px 12px; white-space:nowrap; }
        .sidebar-nav { display:grid; gap:7px; }
        .sidebar-link { width:100%; display:flex; align-items:center; gap:14px; border:0; border-radius:10px; padding:13px 12px; color:#d9cec4; background:transparent; cursor:pointer; text-align:left; font-size:14px; white-space:nowrap; transition:.2s; }
        .sidebar-link:hover, .sidebar-link.active { background:#d9480f; color:#fff; }
        .sidebar-icon { width:28px; text-align:center; font-size:19px; flex:none; }
        .sidebar-bottom { margin-top:auto; padding:14px 8px 4px; border-top:1px solid #49392d; display:flex; flex-direction:column; gap:10px; white-space:nowrap; }
        .sidebar-admin-info { display:flex; align-items:center; gap:12px; padding:7px 8px; color:#a9d6a9; font-size:12px; }
        .sidebar-admin-dot { font-size:11px; }
        .sidebar-logout { width:100%; display:flex; align-items:center; gap:12px; padding:10px 11px; border:1px solid #684334; border-radius:9px; background:#38251c; color:#ffd7c7; cursor:pointer; font-size:13px; text-align:left; }
        .sidebar-logout:hover { background:#d9480f; color:#fff; }
        .sidebar-logout span:first-child { width:28px; text-align:center; font-size:18px; }
        .admin-main-area { flex:1; min-width:0; }
        .sidebar-overlay { display:none; }
        .admin-content-empty { padding:24px; }
        @media (max-width:760px) { .sidebar-overlay { display:block; position:fixed; inset:0; background:rgba(0,0,0,.42); border:0; z-index:950; } }
        .admin-topbar { height:72px; background:#fff; border-bottom:1px solid #eadfd4; display:flex; align-items:center; gap:16px; padding:0 25px; position:sticky; top:0; z-index:900; box-shadow:0 2px 10px rgba(43,29,20,.04); }
        .sidebar-toggle { width:42px; height:42px; border:0; border-radius:10px; background:#fff0e8; color:#d9480f; font-size:23px; cursor:pointer; }
        .admin-topbar strong { display:block; font-size:15px; color:#2b1d14; }
        .admin-topbar small { display:block; color:#88796e; margin-top:3px; }
        .topbar-status { margin-left:auto; color:#2f9e44; font-size:12px; font-weight:700; white-space:nowrap; }
        .admin-dashboard { min-height:calc(100vh - 72px); }
        .admin-dashboard section[id], .admin-stats[id] { scroll-margin-top:90px; }
        .sidebar-closed .sidebar-brand { justify-content:center; padding-left:0; padding-right:0; }
        .sidebar-closed .brand-name, .sidebar-closed .sidebar-caption, .sidebar-closed .sidebar-label { display:none; }
        .sidebar-closed .sidebar-link { justify-content:center; padding-left:0; padding-right:0; }
        .sidebar-closed .sidebar-bottom { align-items:center; padding-left:0; padding-right:0; }
        .sidebar-closed .sidebar-admin-info { justify-content:center; padding-left:0; padding-right:0; }
        .sidebar-closed .sidebar-logout { justify-content:center; padding-left:0; padding-right:0; }

        .admin-dashboard {
          min-height: 100vh;
          padding: 25px;
          background: #fffaf3;
          color: #2b1d14;
          font-family: Arial, sans-serif;
        }

        .admin-header {
          text-align: center;
          padding: 25px 10px;
          margin-bottom: 25px;
          background: #2b1d14;
          border: 1px solid #d9480f;
          border-radius: 18px;
          box-shadow: 0 8px 24px rgba(43, 29, 20, 0.12);
        }
        .admin-header h1 {
          color: #ffffff;
          font-size: 36px;
          margin: 0 0 10px;
        }
        .admin-header p {
          color: #fffaf3;
          font-size: 16px;
          margin: 0;
        }

        .admin-stats {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 15px;
          margin-bottom: 35px;
        }
        .analytics-grid {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 15px;
          margin: 0 auto 35px;
          max-width: 1250px;
        }
        .analytics-card, .stat-card, .order-card, .food-card {
          background: #ffffff;
          border: 1px solid rgba(43, 29, 20, 0.12);
          border-radius: 15px;
          box-shadow: 0 5px 18px rgba(43, 29, 20, 0.07);
        }
        .analytics-card {
          padding: 20px 12px;
          text-align: center;
          min-width: 0;
          border-top: 4px solid #d9480f;
        }
        .analytics-card .analytics-icon { font-size: 27px; margin-bottom: 8px; }
        .analytics-card h3 {
          color: #2b1d14;
          font-size: 14px;
          margin: 5px 0 10px;
        }
        .analytics-card strong {
          display: block;
          color: #d9480f;
          font-size: 23px;
          overflow-wrap: anywhere;
        }
        .analytics-error {
          color: #d9480f;
          text-align: center;
          margin: -15px auto 25px;
        }

        .stat-card {
          padding: 22px 12px;
          text-align: center;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
          border-bottom: 4px solid #d9480f;
        }
        .stat-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 9px 22px rgba(43, 29, 20, 0.12);
        }
        .stat-card h3 {
          font-size: 15px;
          color: #2b1d14;
          margin: 8px 0;
        }
        .stat-card h2 {
          font-size: 30px;
          margin: 5px 0;
          color: #d9480f;
        }
        .stat-icon { font-size: 28px; }

        .section { max-width: 1250px; margin: 40px auto; }
        .section-title {
          color: #2b1d14;
          text-align: center;
          font-size: 28px;
          margin-bottom: 25px;
        }
        .data-table-wrap {
          width: 100%; overflow-x: auto; background: #ffffff;
          border: 1px solid #eadfd4; border-radius: 12px;
          box-shadow: 0 5px 18px rgba(43, 29, 20, 0.06);
        }
        .data-table { width: 100%; border-collapse: collapse; min-width: 760px; }
        .data-table th, .data-table td {
          padding: 13px 14px; border-bottom: 1px solid #eadfd4;
          text-align: left; color: #2b1d14; vertical-align: middle;
        }
        .data-table th { background: #2b1d14; color: #ffffff; white-space: nowrap; }
        .data-table tbody tr:hover { background: #fffaf3; }
        .table-action {
          border: 0; border-radius: 7px; padding: 8px 11px; margin: 3px;
          color: #ffffff; background: #d9480f; cursor: pointer; font-weight: 600;
        }
        .table-action.dark { background: #2b1d14; }
        .table-action.green { background: #2f9e44; }
        .qr-controls, .analytics-controls {
          max-width: 650px; margin: 0 auto 20px; display: flex;
          gap: 10px; align-items: center; justify-content: center; flex-wrap: wrap;
        }
        .qr-controls select, .analytics-controls select, .analytics-controls input {
          padding: 12px; border: 1px solid #d9480f; border-radius: 8px;
          background: #ffffff; color: #2b1d14; font-size: 15px;
        }
        .qr-preview {
          max-width: 360px; margin: 0 auto; padding: 22px; background: #ffffff;
          border: 1px solid #eadfd4; border-radius: 14px; text-align: center;
        }
        .qr-preview img { width: 240px; max-width: 100%; height: auto; }
        .orders-container {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 20px;
        }
        .order-card { padding: 22px; }
        .order-card h3 { color: #d9480f; margin-top: 0; }
        .order-card p {
          color: #2b1d14;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }
        .order-items {
          background: #fffaf3;
          border: 1px solid rgba(43, 29, 20, 0.10);
          border-radius: 10px;
          padding: 12px;
          margin: 15px 0;
          color: #2b1d14;
        }
        .order-items p { margin: 7px 0; }
        .order-total {
          font-size: 20px;
          color: #d9480f !important;
          font-weight: bold;
        }
        .status-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 15px;
        }
        .status-badge {
          padding: 7px 13px;
          border-radius: 20px;
          color: #ffffff;
          font-size: 13px;
          font-weight: bold;
        }
        .status-select {
          padding: 11px;
          border-radius: 8px;
          border: 1px solid #d9480f;
          background: #ffffff;
          color: #2b1d14;
          font-size: 14px;
          width: 100%;
          margin-top: 10px;
          cursor: pointer;
        }
        .admin-message {
          text-align: center;
          padding: 25px;
          color: #2b1d14;
          font-size: 17px;
        }

        .food-form {
          background: #ffffff;
          border: 1px solid rgba(43, 29, 20, 0.15);
          border-radius: 15px;
          padding: 25px;
          max-width: 750px;
          margin: 20px auto;
          box-shadow: 0 5px 18px rgba(43, 29, 20, 0.07);
        }
        .food-form input, .food-form textarea, .food-form select {
          width: 100%;
          padding: 13px;
          margin-bottom: 14px;
          border: 1px solid #e4d8cc;
          border-radius: 8px;
          background: #fffaf3;
          color: #2b1d14;
          font-size: 15px;
          outline: none;
        }
        .food-form select:focus {
          border-color: #d9480f;
          box-shadow: 0 0 0 3px rgba(217, 72, 15, 0.12);
        }
        .food-option-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          margin-bottom: 14px;
        }
        .food-option-row label {
          display: flex;
          align-items: center;
          gap: 9px;
          padding: 12px;
          border: 1px solid #e4d8cc;
          border-radius: 8px;
          background: #fffaf3;
          color: #2b1d14;
          font-weight: 600;
        }
        .food-option-row input[type="checkbox"] {
          width: 18px;
          height: 18px;
          margin: 0;
          accent-color: #d9480f;
        }
        .food-type-badge {
          display: inline-block;
          padding: 5px 9px;
          margin: 2px;
          border-radius: 14px;
          font-size: 12px;
          font-weight: 700;
          white-space: nowrap;
        }
        .veg-badge { color: #16733a; background: #e4f6e9; border: 1px solid #7bc994; }
        .nonveg-badge { color: #a52626; background: #fde8e8; border: 1px solid #e5a0a0; }
        .chef-badge { color: #8a4b00; background: #fff0ce; border: 1px solid #edc36b; }
        .food-form input:focus, .food-form textarea:focus,
        .status-select:focus {
          border-color: #d9480f;
          box-shadow: 0 0 0 3px rgba(217, 72, 15, 0.12);
        }
        .food-form input::placeholder, .food-form textarea::placeholder {
          color: #8a776b;
        }
        .food-form textarea { resize: vertical; min-height: 80px; }

        .gold-button {
          width: 100%;
          padding: 14px;
          border: none;
          border-radius: 8px;
          background: #d9480f;
          color: #ffffff;
          font-weight: bold;
          font-size: 16px;
          cursor: pointer;
          transition: background 0.2s ease, transform 0.2s ease;
        }
        .gold-button:hover { background: #b93808; transform: translateY(-1px); }
        .gold-button:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }
        .food-message {
          text-align: center;
          margin-top: 15px;
          color: #2f9e44;
          overflow-wrap: anywhere;
        }

        .food-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 18px;
        }
        .food-card { padding: 18px; overflow: hidden; }
        .food-card img {
          width: 100%;
          height: 170px;
          object-fit: cover;
          border-radius: 9px;
          margin-bottom: 12px;
        }
        .food-card h3 { color: #2b1d14; margin: 5px 0; }
        .food-card p { color: #5b4639; overflow-wrap: anywhere; }
        .food-price {
          color: #d9480f !important;
          font-size: 20px;
          font-weight: bold;
        }
        .available-badge, .unavailable-badge {
          display: inline-block;
          padding: 6px 12px;
          color: #ffffff;
          border-radius: 20px;
          font-size: 12px;
        }
        .available-badge { background: #2f9e44; }
        .unavailable-badge { background: #d9480f; }

        .food-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 15px;
        }
        .food-action-btn {
          flex: 1 1 100px;
          padding: 10px;
          border: none;
          border-radius: 7px;
          cursor: pointer;
          font-weight: bold;
        }
        .food-action-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .edit-btn { background: #d9480f; color: #ffffff; }
        .delete-btn { background: #2b1d14; color: #ffffff; }
        .admin-footer {
          text-align: center;
          color: #2b1d14;
          padding: 30px 10px 10px;
          margin-top: 35px;
        }
        .admin-footer h3 { color: #d9480f; }

        @media (max-width: 900px) {
          .admin-stats, .analytics-grid { grid-template-columns: repeat(3, 1fr); }
          .orders-container { grid-template-columns: 1fr; }
          .food-grid { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 600px) {
          .admin-dashboard { padding: 12px; }
          .admin-sidebar { width:260px; flex-basis:260px; position:fixed; left:0; top:0; box-shadow:12px 0 30px rgba(0,0,0,.2); }
          .sidebar-closed .admin-sidebar { width:0; flex-basis:0; padding-left:0; padding-right:0; }
          .sidebar-closed .admin-sidebar * { visibility:hidden; }
          .admin-topbar { padding:0 12px; }
          .topbar-status { font-size:10px; }
          .admin-header { padding: 22px 10px; }
          .admin-header h1 { font-size: 25px; }
          .admin-header p { font-size: 14px; }
          .admin-stats, .analytics-grid {
            grid-template-columns: repeat(2, 1fr);
            gap: 10px;
          }
          .analytics-card { padding: 16px 8px; }
          .analytics-card strong { font-size: 19px; }
          .stat-card { padding: 16px 8px; }
          .stat-card h3 { font-size: 13px; }
          .stat-card h2 { font-size: 25px; }
          .section-title { font-size: 23px; }
          .order-card { padding: 16px; }
          .order-card p { font-size: 14px; }
          .food-form { padding: 16px; }
          .food-grid { grid-template-columns: 1fr; }
        }
          .customer-info {
  background: #fffaf3;
  border: 1px solid #eadfd4;
  border-radius: 10px;
  padding: 12px;
  margin: 15px 0;
  color: #2b1d14;
}

.customer-info h4 {
  margin-bottom: 8px;
  color: #d9480f;
}

.customer-info p {
  margin: 5px 0;
}
      `}</style>

      {activeNav === "dashboard" && (
        <>
      {/* HEADER */}

      <header className="admin-header">
        <h1>🍽️ SmartDine Admin</h1>
        <p>Restaurant Order & Food Management</p>
      </header>

      {/* STATISTICS */}

      <div className="admin-stats" id="dashboard">
        {stats.map((stat, index) => (
          <div className="stat-card" key={index}>
            <div className="stat-icon">{stat.icon}</div>
            <h3>{stat.title}</h3>
            <h2>{stat.value}</h2>
          </div>
        ))}
      </div>

        </>
      )}

      {activeNav === "analytics" && (
        <>
      {/* SALES ANALYTICS */}
      <section className="section" id="analytics">
        <h2 className="section-title">📊 Sales Analytics</h2>
        {analyticsError && <p className="analytics-error">Analytics API: {analyticsError}</p>}

        <div className="analytics-controls">
          <select value={analyticsPeriod} onChange={e => setAnalyticsPeriod(e.target.value)}>
            <option value="daily">Daily Report</option>
            <option value="monthly">Monthly Report</option>
          </select>
          {analyticsPeriod === "monthly" && (
            <input type="month" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)} />
          )}
        </div>

        <div className="analytics-grid">
          <div className="analytics-card">
            <div className="analytics-icon">💰</div>
            <h3>{analyticsPeriod === "daily" ? "Today's Revenue" : "Monthly Revenue"}</h3>
            <strong>₹{periodRevenue.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong>
          </div>
          <div className="analytics-card">
            <div className="analytics-icon">🧾</div><h3>Completed Orders</h3>
            <strong>{periodOrders.length}</strong>
          </div>
          <div className="analytics-card">
            <div className="analytics-icon">📈</div><h3>Average Order Value</h3>
            <strong>₹{periodAverage.toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong>
          </div>
          <div className="analytics-card">
            <div className="analytics-icon">🏆</div><h3>Best-Selling Food</h3>
            <strong style={{ fontSize: "18px" }}>{bestSellingName}</strong>
            <small>{bestSellingQuantity ? `${bestSellingQuantity} sold` : "No completed sales"}</small>
          </div>
          <div className="analytics-card">
            <div className="analytics-icon">📦</div><h3>Total Orders</h3>
            <strong>{orders.filter(order => {
              const d = new Date(order.createdAt);
              if (Number.isNaN(d.getTime())) return false;
              if (analyticsPeriod === "daily") return d.toDateString() === new Date().toDateString();
              const [y, m] = selectedMonth.split("-").map(Number);
              return d.getFullYear() === y && d.getMonth() === m - 1;
            }).length}</strong>
          </div>
        </div>
        <p style={{ textAlign: "center", color: "#756b63", fontSize: "13px" }}>
          Revenue and best-selling food use completed orders from the loaded order records.
        </p>
      </section>

        </>
      )}

      {activeNav === "qrcodes" && (
        <>
      {/* QR CODE MANAGEMENT */}
      <section className="section" id="qrcodes">
        <h2 className="section-title">📱 Table QR Code Management</h2>
        <div className="qr-controls">
          <label htmlFor="table-qr-select"><strong>Select Table:</strong></label>
          <select id="table-qr-select" value={selectedTable}
            onChange={e => setSelectedTable(Number(e.target.value))}>
            {tables.map(table => <option key={table} value={table}>Table {table}</option>)}
          </select>
          <button type="button" className="table-action dark" onClick={printAllQRCodes}>
            🖨️ Print All QR
          </button>
        </div>
        <div className="qr-preview">
          <h3 style={{ color: "#d9480f" }}>Table {selectedTable}</h3>
          <img src={getQRCodeUrl(selectedTable)} alt={`SmartDine QR for Table ${selectedTable}`} />
          <p style={{ color: "#756b63" }}>Scan to open the menu for Table {selectedTable}</p>
          <button type="button" className="gold-button" onClick={() => downloadQRCode(selectedTable)}>
            ⬇ Download Table {selectedTable} QR
          </button>
        </div>
      </section>

        </>
      )}

      {activeNav === "foods" && (
        <>
      {/* FOOD MANAGEMENT */}

      <section className="section" id="foods">

        <h2 className="section-title">
          🍔 Food Management
        </h2>

        {/* ADD FOOD FORM */}

        <form className="food-form" onSubmit={addFood}>

          <h3 style={{ color: "#d9480f", textAlign: "center" }}>
            ➕ Add New Food
          </h3>

          <input
            type="text"
            placeholder="Food Name *"
            value={foodForm.name}
            onChange={e =>
              setFoodForm({
                ...foodForm,
                name: e.target.value
              })
            }
            required
          />

          <textarea
            placeholder="Food Description"
            value={foodForm.description}
            onChange={e =>
              setFoodForm({
                ...foodForm,
                description: e.target.value
              })
            }
          />

          <input
            type="number"
            placeholder="Price (₹) *"
            min="1"
            step="0.01"
            value={foodForm.price}
            onChange={e =>
              setFoodForm({
                ...foodForm,
                price: e.target.value
              })
            }
            required
          />

          <select
            value={foodForm.category}
            onChange={e => setFoodForm({ ...foodForm, category: e.target.value })}
            required
          >
            <option value="Starter">Starter</option>
            <option value="Main Course">Main Course</option>
            <option value="Dessert">Dessert</option>
            <option value="Drinks">Drinks</option>
          </select>

          <div className="food-option-row">
            <select
              aria-label="Food type"
              value={foodForm.foodType}
              onChange={e => setFoodForm({ ...foodForm, foodType: e.target.value })}
              required
            >
              <option value="Veg">🟢 Veg</option>
              <option value="Non-Veg">🔴 Non-Veg</option>
            </select>
            <label>
              <input
                type="checkbox"
                checked={foodForm.chefSpecial}
                onChange={e => setFoodForm({ ...foodForm, chefSpecial: e.target.checked })}
              />
              ⭐ Chef's Special
            </label>
          </div>

          <input
            type="text"
            placeholder="Image URL (optional)"
            value={foodForm.image}
            onChange={e =>
              setFoodForm({
                ...foodForm,
                image: e.target.value
              })
            }
          />

          <button
            className="gold-button"
            type="submit"
            disabled={addingFood}
          >
            {addingFood ? "Adding Food..." : "➕ Add Food"}
          </button>

          {foodMessage && (
            <p className="food-message">
              {foodMessage}
            </p>
          )}

        </form>

        {/* EDIT FOOD FORM */}

        {editingFood && (
          <form className="food-form" onSubmit={updateFood}>

            <h3 style={{ color: "#d9480f", textAlign: "center" }}>
              ✏️ Edit Food
            </h3>

            <input
              type="text"
              placeholder="Food Name"
              value={editForm.name}
              onChange={e =>
                setEditForm({
                  ...editForm,
                  name: e.target.value
                })
              }
              required
            />

            <textarea
              placeholder="Description"
              value={editForm.description}
              onChange={e =>
                setEditForm({
                  ...editForm,
                  description: e.target.value
                })
              }
            />

            <input
              type="number"
              placeholder="Price"
              min="0.01"
              step="0.01"
              value={editForm.price}
              onChange={e =>
                setEditForm({
                  ...editForm,
                  price: e.target.value
                })
              }
              required
            />

            <select
              value={editForm.category}
              onChange={e => setEditForm({ ...editForm, category: e.target.value })}
              required
            >
              <option value="Starter">Starter</option>
              <option value="Main Course">Main Course</option>
              <option value="Dessert">Dessert</option>
              <option value="Drinks">Drinks</option>
            </select>

            <div className="food-option-row">
              <select
                aria-label="Edit food type"
                value={editForm.foodType}
                onChange={e => setEditForm({ ...editForm, foodType: e.target.value })}
                required
              >
                <option value="Veg">🟢 Veg</option>
                <option value="Non-Veg">🔴 Non-Veg</option>
              </select>
              <label>
                <input
                  type="checkbox"
                  checked={editForm.chefSpecial}
                  onChange={e => setEditForm({ ...editForm, chefSpecial: e.target.checked })}
                />
                ⭐ Chef's Special
              </label>
            </div>

            <input
              type="text"
              placeholder="Image URL"
              value={editForm.image}
              onChange={e =>
                setEditForm({
                  ...editForm,
                  image: e.target.value
                })
              }
            />

            <button className="gold-button" type="submit">
              💾 Save Changes
            </button>

            <button
              type="button"
              className="gold-button"
              style={{ marginTop: 10 }}
              onClick={() => setEditingFood(null)}
            >
              Cancel
            </button>

          </form>
        )}

        {/* FOOD LIST - TABLE VIEW */}
        <h2 className="section-title" style={{ marginTop: 40 }}>📋 All Food Items</h2>
        {foodLoading ? (
          <p className="admin-message">Loading food items...</p>
        ) : foods.length === 0 ? (
          <p className="admin-message">No food items available.</p>
        ) : (
          <div className="data-table-wrap">
            <table className="data-table">
              <thead><tr><th>Food</th><th>Category</th><th>Food Type</th><th>Special</th><th>Price</th><th>Availability</th><th>Actions</th></tr></thead>
              <tbody>
                {foods.map(food => (
                  <tr key={food._id}>
                    <td><strong>{food.name}</strong>
                      {food.description && <div style={{ fontSize: "12px", color: "#756b63", marginTop: 4 }}>{food.description}</div>}
                    </td>
                    <td>{food.category}</td>
                    <td>
                      <span className={`food-type-badge ${food.foodType === "Non-Veg" ? "nonveg-badge" : "veg-badge"}`}>
                        {food.foodType === "Non-Veg" ? "🔴 Non-Veg" : "🟢 Veg"}
                      </span>
                    </td>
                    <td>
                      {food.chefSpecial
                        ? <span className="food-type-badge chef-badge">⭐ Chef's Special</span>
                        : "—"}
                    </td>
                    <td>₹{food.price}</td>
                    <td><span className={food.available === false ? "unavailable-badge" : "available-badge"}>
                      {food.available === false ? "Unavailable" : "Available"}
                    </span></td>
                    <td>
                      <button type="button" className="table-action" onClick={() => startEditFood(food)}>✏️ Edit</button>
                      <button type="button" className="table-action dark" onClick={() => deleteFood(food._id)}>🗑️ Delete</button>
                      <button type="button" className="table-action green" disabled={updatingAvailability === food._id}
                        onClick={() => toggleFoodAvailability(food)}>
                        {updatingAvailability === food._id ? "Updating..." : food.available === false ? "Make Available" : "Make Unavailable"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </section>

        </>
      )}


      {activeNav === "feedback" && (
        <>
          <section className="section" id="feedback">
            <h2 className="section-title">⭐ Customer Feedback</h2>

            <div className="analytics-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
              <div className="analytics-card">
                <div className="analytics-icon">📝</div>
                <h3>Total Reviews</h3>
                <strong>{feedbackSummary.totalFeedback}</strong>
              </div>
              <div className="analytics-card">
                <div className="analytics-icon">⭐</div>
                <h3>Average Rating</h3>
                <strong>{feedbackSummary.averageRating.toFixed(2)} / 5</strong>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "center", margin: "0 auto 20px", gap: "10px", flexWrap: "wrap" }}>
              <button
                type="button"
                className="table-action"
                onClick={() => {
                  fetchFeedback();
                  fetchFeedbackSummary();
                }}
                disabled={feedbackLoading}
              >
                {feedbackLoading ? "Refreshing..." : "↻ Refresh Feedback"}
              </button>
            </div>

            {feedbackError && (
              <p className="analytics-error">
                {feedbackError}
              </p>
            )}

            {feedbackLoading && feedback.length === 0 ? (
              <p className="admin-message">Loading customer feedback...</p>
            ) : feedback.length === 0 ? (
              <p className="admin-message">No customer feedback received yet.</p>
            ) : (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Customer</th>
                      <th>Table</th>
                      <th>Order ID</th>
                      <th>Overall</th>
                      <th>Food</th>
                      <th>Service</th>
                      <th>Experience</th>
                      <th>Comments</th>
                    </tr>
                  </thead>
                  <tbody>
                    {feedback.map((item) => (
                      <tr key={item._id}>
                        <td>
                          {item.createdAt
                            ? new Date(item.createdAt).toLocaleString("en-IN")
                            : "—"}
                        </td>
                        <td>{item.customerName || "Customer"}</td>
                        <td>{item.tableNumber ?? "—"}</td>
                        <td>{item.orderId?._id
                          ? `#${String(item.orderId._id).slice(-6)}`
                          : item.orderId
                            ? `#${String(item.orderId).slice(-6)}`
                            : "—"}</td>
                        <td>
                          <strong style={{ color: "#d9480f" }}>
                            {"★".repeat(Math.max(0, Math.min(5, Number(item.rating) || 0)))}
                            {"☆".repeat(5 - Math.max(0, Math.min(5, Number(item.rating) || 0)))}
                            {" "}
                            ({item.rating || 0}/5)
                          </strong>
                        </td>
                        <td>{item.foodRating ? `${item.foodRating}/5` : "—"}</td>
                        <td>{item.serviceRating ? `${item.serviceRating}/5` : "—"}</td>
                        <td>{item.experienceRating ? `${item.experienceRating}/5` : "—"}</td>
                        <td style={{ minWidth: "220px", whiteSpace: "normal" }}>
                          {item.comment || "No comment"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {activeNav === "orders" && (
        <>
            {/* CUSTOMER ORDERS */}

      <section className="section" id="orders">

        <h2 className="section-title">
          📋 Customer Orders
        </h2>

        {loading ? (
          <p className="admin-message">
            Loading orders...
          </p>
        ) : error ? (
          <p className="admin-message">
            {error}
          </p>
        ) : orders.length === 0 ? (
          <p className="admin-message">
            No orders available.
          </p>
        ) : (
<>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead><tr>
                <th>Order ID</th><th>Table</th><th>Customer</th><th>WhatsApp</th>
                <th>Items</th><th>Total</th><th>Time</th><th>Order Status</th><th>Update Status</th>
                <th>Payment Method</th><th>Payment Status</th><th>Payment Action</th>
              </tr></thead>
              <tbody>
                {orders.map(order => (
                  <tr key={order._id}>
                    <td><button type="button" className="table-action dark"
                      onClick={() => setSelectedOrder(selectedOrder === order._id ? null : order._id)}>
                      #{order._id.slice(-6)}
                    </button></td>
                    <td>{order.tableNumber}</td>
                    <td>{order.customerName || "Not provided"}</td>
                    <td>{order.whatsappNumber || "Not provided"}</td>
                    <td>{(order.items || []).reduce((sum, item) => sum + Number(item.quantity || 0), 0)}</td>
                    <td>₹{order.totalAmount}</td>
                    <td>{order.createdAt ? new Date(order.createdAt).toLocaleString("en-IN") : "—"}</td>
                    <td><span className="status-badge" style={{ background: getStatusColor(order.status) }}>{order.status}</span></td>
                    <td>
                      <select className="status-select" style={{ minWidth: "145px", marginTop: 0 }}
                        value={order.status} disabled={updatingOrder === order._id}
                        onChange={e => updateStatus(order._id, e.target.value)}>
                        <option value="Pending">Pending</option>
                        <option value="Preparing">Preparing</option>
                        <option value="Ready">Ready</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </td>
                    <td>
                      {order.paymentMethod === "UPI_DEMO" ? "UPI (Demo)" :
                        order.paymentMethod === "CARD_DEMO" ? "Card (Demo)" :
                        order.paymentMethod === "PAY_AT_TABLE" ? "Pay on Table" :
                        order.paymentMethod === "PAY_AT_COUNTER" ? "Pay at Counter" :
                        order.paymentMethod || "Not recorded"}
                    </td>
                    <td>
                      <span
                        className="status-badge"
                        style={{ background: order.paymentStatus === "Paid" ? "#2f9e44" : order.paymentStatus === "Failed" ? "#c92a2a" : "#d97706" }}
                      >
                        {order.paymentStatus || "Unpaid"}
                      </span>
                    </td>
                    <td>
                      {["PAY_AT_TABLE", "PAY_AT_COUNTER"].includes(order.paymentMethod) && order.paymentStatus !== "Paid" ? (
                        <div style={{ minWidth: "170px" }}>
                          <small style={{ display: "block", marginBottom: "6px" }}>
                            Collect at {order.paymentMethod === "PAY_AT_TABLE" ? `Table ${order.tableNumber}` : "Counter"}
                          </small>
                          <button
                            type="button"
                            className="table-action"
                            disabled={updatingPayment === order._id}
                            onClick={() => confirmPaymentReceived(order._id)}
                          >
                            {updatingPayment === order._id ? "Confirming..." : "Mark as Paid"}
                          </button>
                        </div>
                      ) : order.paymentStatus === "Paid" ? (
                        <span style={{ color: "#2f9e44", fontWeight: 700 }}>✓ Confirmed</span>
                      ) : (
                        <span>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {selectedOrder && (() => {
            const order = orders.find(item => item._id === selectedOrder);
            if (!order) return null;
            return (
              <div className="qr-preview" style={{ maxWidth: "700px", marginTop: "20px", textAlign: "left" }}>
                <h3 style={{ color: "#d9480f" }}>Order Details — #{order._id.slice(-6)}</h3>
                <p><strong>Customer:</strong> {order.customerName || "Not provided"}</p>
                <p><strong>WhatsApp:</strong> {order.whatsappNumber || "Not provided"}</p>
                <p><strong>Table:</strong> {order.tableNumber}</p>
                <p><strong>Order time:</strong> {order.createdAt ? new Date(order.createdAt).toLocaleString("en-IN") : "—"}</p>
                <p><strong>Payment method:</strong> {order.paymentMethod || "Not recorded"}</p>
                <p><strong>Payment status:</strong> {order.paymentStatus || "Unpaid"}</p>
                {order.paymentMethod === "PAY_AT_TABLE" && order.paymentStatus !== "Paid" && (
                  <p style={{ color: "#b45309", fontWeight: 700 }}>Collect payment at Table {order.tableNumber}.</p>
                )}
                {order.paymentMethod === "PAY_AT_COUNTER" && order.paymentStatus !== "Paid" && (
                  <p style={{ color: "#b45309", fontWeight: 700 }}>Collect payment at the counter.</p>
                )}
                {["PAY_AT_TABLE", "PAY_AT_COUNTER"].includes(order.paymentMethod) && order.paymentStatus !== "Paid" && (
                  <button
                    type="button"
                    className="table-action"
                    disabled={updatingPayment === order._id}
                    onClick={() => confirmPaymentReceived(order._id)}
                  >
                    {updatingPayment === order._id ? "Confirming..." : "Mark Payment as Paid"}
                  </button>
                )}
                <h4>Items</h4>
                {(order.items || []).map((item, index) => (
                  <p key={item._id || index}>{item.name} × {item.quantity} — ₹{Number(item.price) * Number(item.quantity)}</p>
                ))}
                <h3>Total: ₹{order.totalAmount}</h3>
                <button type="button" className="table-action dark" onClick={() => setSelectedOrder(null)}>Close Details</button>
              
              </div>
            );
          })()}
</>
        )}

      </section>

        </>
      )}
{/* RESTAURANT LOCATION SETTINGS */}

{activeNav === "location" && (
  <section className="section">
    <h2 className="section-title">
      📍 Restaurant Location Settings
    </h2>

    <div className="food-form">
      <h3>Restaurant GPS Configuration</h3>

      <p>
        Set the restaurant's permanent GPS location.
        Customer orders will be allowed within the configured radius.
      </p>

      <button
        type="button"
        className="food-action-btn edit-btn"
        onClick={setCurrentRestaurantLocation}
        disabled={locationLoading}
      >
        {locationLoading ? "Getting Location..." : "📍 Set Current Location"}
      </button>

      <div style={{ marginTop: "20px" }}>
        <label>Latitude</label>
        <input
          type="number"
          step="any"
          value={restaurantLocation.latitude}
          onChange={(e) =>
            setRestaurantLocation(prev => ({
              ...prev,
              latitude: e.target.value
            }))
          }
          placeholder="Restaurant latitude"
        />

        <label>Longitude</label>
        <input
          type="number"
          step="any"
          value={restaurantLocation.longitude}
          onChange={(e) =>
            setRestaurantLocation(prev => ({
              ...prev,
              longitude: e.target.value
            }))
          }
          placeholder="Restaurant longitude"
        />

        <label>Allowed Radius (Metres)</label>
        <input
          type="number"
          min="1"
          max="5000"
          value={restaurantLocation.radiusMeters}
          onChange={(e) =>
            setRestaurantLocation(prev => ({
              ...prev,
              radiusMeters: e.target.value
            }))
          }
        />

        <button
          type="button"
          className="food-action-btn edit-btn"
          onClick={saveRestaurantLocation}
          disabled={locationSaving}
          style={{ marginTop: "18px" }}
        >
          {locationSaving ? "Saving..." : "💾 Save Location"}
        </button>
      </div>

      {locationMessage && (
        <p style={{ marginTop: "15px", fontWeight: "bold" }}>
          {locationMessage}
        </p>
      )}
    </div>
  </section>
)}

    </div>
      </div>
    </div>
  );
}

export default Admin;