const params = new URLSearchParams(window.location.search);
const data = params.get("data");

if (data) {
  const decoded = decodeURIComponent(data);
  document.getElementById("content").innerHTML = DOMPurify.sanitize(marked.parse(decoded), { USE_PROFILES: { html: true } });
}

document.getElementById("printBtn").addEventListener("click", () => {
  window.print();
});