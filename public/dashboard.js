const dashboardStatus = document.getElementById("dashboardStatus");
const refreshButton = document.getElementById("refreshDashboard");
const summaryFields = [
  "totalAppointments",
  "pendingAppointments",
  "totalMessages",
  "totalServices"
];
const appointmentStatuses = [
  { field: "pendingAppointments", id: "pending" },
  { field: "confirmedAppointments", id: "confirmed" },
  { field: "completedAppointments", id: "completed" },
  { field: "cancelledAppointments", id: "cancelled" }
];

async function loadDashboardSummary() {
  dashboardStatus.classList.remove("error");
  dashboardStatus.textContent = "Loading summary...";

  try {
    const response = await fetch("/api/dashboard/summary", { cache: "no-store" });
    const summary = await response.json();
    if (!response.ok) throw new Error(summary.message || "Unable to load dashboard summary.");

    summaryFields.forEach(field => {
      const count = Number(summary[field]);
      if (!Number.isSafeInteger(count) || count < 0) {
        throw new Error("The dashboard returned an invalid summary.");
      }
      document.getElementById(field).textContent = count.toLocaleString();
    });
    const totalAppointments = Number(summary.totalAppointments);
    document.getElementById("appointmentBreakdownTotal").textContent = totalAppointments.toLocaleString();
    appointmentStatuses.forEach(({ field, id }) => {
      const count = Number(summary[field]);
      if (!Number.isSafeInteger(count) || count < 0) {
        throw new Error("The dashboard returned an invalid appointment summary.");
      }
      const percentage = totalAppointments === 0 ? 0 : Math.round((count / totalAppointments) * 100);
      document.getElementById(`${id}Count`).textContent = count.toLocaleString();
      document.getElementById(`${id}Percent`).textContent = `${percentage}%`;
      document.getElementById(`${id}Bar`).style.width = `${percentage}%`;
      document.getElementById(`${id}Meter`).setAttribute("aria-valuenow", String(percentage));
    });
    dashboardStatus.textContent = `Updated ${new Date().toLocaleTimeString()}`;
  } catch (error) {
    console.error("Could not load dashboard summary:", error);
    dashboardStatus.textContent = error.message || "Unable to load dashboard summary.";
    dashboardStatus.classList.add("error");
  }
}

async function loadDashboardServices() {
  const serviceList = document.getElementById("dashboardServices");
  const serviceStatus = document.getElementById("dashboardServicesStatus");
  serviceStatus.textContent = "";

  try {
    const response = await fetch("/api/services", { cache: "no-store" });
    const services = await response.json();
    if (!response.ok) throw new Error(services.message || "Unable to load services.");
    if (!Array.isArray(services)) throw new Error("The service list response is invalid.");

    serviceList.replaceChildren();
    if (services.length === 0) {
      serviceStatus.textContent = "No services are currently listed.";
      return;
    }

    services.forEach(service => {
      const item = document.createElement("a");
      item.className = "dashboard-service-item";
      item.href = "/#services";

      const icon = document.createElement("span");
      icon.className = "dashboard-service-icon";
      icon.textContent = service.icon || "✚";

      const name = document.createElement("span");
      name.className = "dashboard-service-name";
      name.textContent = service.name;

      const arrow = document.createElement("span");
      arrow.className = "dashboard-service-arrow";
      arrow.textContent = "→";

      item.append(icon, name, arrow);
      serviceList.append(item);
    });
  } catch (error) {
    console.error("Could not load dashboard services:", error);
    serviceStatus.textContent = error.message || "Unable to load services.";
  }
}

refreshButton.addEventListener("click", async () => {
  refreshButton.disabled = true;
  await Promise.all([loadDashboardSummary(), loadDashboardServices()]);
  refreshButton.disabled = false;
});

Promise.all([loadDashboardSummary(), loadDashboardServices()]);
