// Thông báo toast nổi cố định góc trên màn hình (thay thế thông báo cũ, không chồng chữ)

var toastDismissTimeout = null;

function showToast(message, type = "info", duration = 3000) {
    let container = document.getElementById("toastContainer");
    if (!container) {
        container = document.createElement("div");
        container.id = "toastContainer";
        container.className = "toast-container";
        document.body.appendChild(container);
    }

    // Nếu đã có thông báo trước đó: hủy hẹn giờ và dọn sạch thông báo cũ để tránh chồng chữ
    if (toastDismissTimeout) {
        clearTimeout(toastDismissTimeout);
        toastDismissTimeout = null;
    }
    container.innerHTML = "";

    const toast = document.createElement("div");
    // Hỗ trợ cả 2 class: custom-toast và toast-item để đồng bộ tuyệt đối CSS
    toast.className = `custom-toast toast-item toast-${type}`;
    toast.setAttribute("role", "alert");
    toast.setAttribute("aria-live", "assertive");
    
    // Icon SVG theo từng loại thông báo
    let iconSvg = '';
    if (type === 'success') {
        iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6L9 17l-5-5"/></svg>`;
    } else if (type === 'error') {
        iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`;
    } else if (type === 'warning') {
        iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;
    } else {
        // info
        iconSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
    }

    const safeMessage = typeof escapeHTML === 'function' ? escapeHTML(message) : message;

    toast.innerHTML = `
        <span class="toast-icon">${iconSvg}</span>
        <span class="toast-msg">${safeMessage}</span>
    `;

    // Nhấp chuột để tắt nhanh thông báo
    toast.style.cursor = "pointer";
    toast.title = "Nhấp để đóng thông báo";
    toast.onclick = () => {
        if (toastDismissTimeout) {
            clearTimeout(toastDismissTimeout);
            toastDismissTimeout = null;
        }
        toast.classList.remove("show");
        setTimeout(() => {
            if (toast.parentNode) toast.parentNode.removeChild(toast);
        }, 220);
    };

    container.appendChild(toast);
    
    // Kích hoạt hiệu ứng xuất hiện
    requestAnimationFrame(() => {
        toast.classList.add("show");
    });

    // Tự động ẩn sau thời gian quy định
    toastDismissTimeout = setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 250);
    }, duration);
}

if (typeof window !== 'undefined') {
    window.showToast = showToast;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { showToast };
}
