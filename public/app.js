const API = "/api";
const serviceGrid = document.getElementById("serviceGrid");
const serviceSelect = document.getElementById("serviceSelect");
const serviceStatus = document.getElementById("serviceStatus");
const toast = document.getElementById("toast");
const fallbackServices = [
  { id: 1, name: "General Consultation", description: "Talk with a healthcare professional about common health concerns and next steps.", icon: "🩺" },
  { id: 2, name: "Health Screening", description: "Routine checks that help you stay informed about your general wellbeing.", icon: "🧪" },
  { id: 3, name: "Vaccination", description: "Learn about available vaccinations and arrange a visit with the care team.", icon: "💉" },
  { id: 4, name: "Wellness Guidance", description: "Get practical guidance for healthy habits, prevention, and everyday wellbeing.", icon: "🌿" }
];

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 3500);
}
function setStatus(id, message, isError = false) {
  const el = document.getElementById(id);
  el.textContent = message;
  el.classList.toggle("error", isError);
}
async function loadServices() {
  try {
    const response = await fetch(`${API}/services`);
    if (!response.ok) throw new Error("Could not load services");
    const services = await response.json();
    if (!Array.isArray(services) || services.length === 0) throw new Error("No services are available");
    renderServices(services, true);
    serviceStatus.textContent = "";
  } catch (error) {
    console.error("Could not load the live service list:", error);
    renderServices(fallbackServices, true);
    serviceStatus.textContent = "Showing general services because the live database is unavailable. Appointment requests will be enabled when the database is restored.";
  }
}
function renderServices(services, canBook) {
  serviceGrid.innerHTML = services.map(service => `
      <article class="service-card">
        <div class="service-icon">${escapeHtml(service.icon || "✚")}</div>
        <h3>${escapeHtml(service.name)}</h3>
        <p>${escapeHtml(service.description)}</p>
        ${canBook
          ? `<a href="#appointment" data-service="${escapeHtml(service.id)}">Request this service →</a>`
          : `<a href="#contact" data-service-inquiry="${escapeHtml(service.name)}">Ask us about this service →</a>`}
      </article>`).join("");
  serviceGrid.querySelectorAll("[data-service]").forEach(link => link.addEventListener("click", () => {
    serviceSelect.value = link.dataset.service;
  }));
  serviceGrid.querySelectorAll("[data-service-inquiry]").forEach(link => link.addEventListener("click", () => {
    document.querySelector('#contactForm [name="subject"]').value = `Question about ${link.dataset.serviceInquiry}`;
  }));
  if (canBook) {
    serviceSelect.innerHTML = '<option value="">Choose a service</option>' +
      services.map(service => `<option value="${escapeHtml(service.id)}">${escapeHtml(service.name)}</option>`).join("");
    serviceSelect.disabled = false;
  }
  observeReveals();
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}
async function submitForm(form, endpoint, statusId) {
  const button = form.querySelector('button[type="submit"]');
  const original = button.innerHTML;
  button.disabled = true;
  button.textContent = "Sending...";
  setStatus(statusId, "");
  try {
    const data = Object.fromEntries(new FormData(form).entries());
    const response = await fetch(`${API}/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || "Something went wrong.");
    setStatus(statusId, result.message);
    showToast(result.message);
    form.reset();
  } catch (error) {
    setStatus(statusId, error.message || "Unable to send. Please try again.", true);
  } finally {
    button.disabled = false;
    button.innerHTML = original;
  }
}
document.getElementById("appointmentForm").addEventListener("submit", event => {
  event.preventDefault();
  submitForm(event.currentTarget, "appointments", "appointmentStatus");
});
document.getElementById("contactForm").addEventListener("submit", event => {
  event.preventDefault();
  submitForm(event.currentTarget, "messages", "contactStatus");
});
const dateInput = document.getElementById("appointmentDate");
const localToday = new Date();
dateInput.min = `${localToday.getFullYear()}-${String(localToday.getMonth()+1).padStart(2,"0")}-${String(localToday.getDate()).padStart(2,"0")}`;
document.getElementById("year").textContent = new Date().getFullYear();

const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");
menuToggle.addEventListener("click", () => {
  const open = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
});
mainNav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  mainNav.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
}));
function observeReveals() {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  }), { threshold: .12 });
  document.querySelectorAll(".reveal:not(.visible)").forEach(el => observer.observe(el));
}
observeReveals();
loadServices();