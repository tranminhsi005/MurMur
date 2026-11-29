import { useEffect } from "react";

/**
 * Hiệu ứng bung tỏa hạt tim khi bấm Thích
 * (Phỏng theo hàm burst trong MurMur – Share your thoughts.html)
 */
export function createBurst(x, y) {
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  if (reducedMotion) return;

  for (let index = 0; index < 12; index += 1) {
    const particle = document.createElement("i");
    const angle = (index / 12) * Math.PI * 2;
    const radius = 30 + Math.random() * 32;
    particle.className = "murmur-burst";
    particle.style.cssText = `left:${x}px;top:${y}px;background:hsl(${340 + Math.random() * 40},95%,60%);--burst-x:${Math.cos(angle) * radius}px;--burst-y:${Math.sin(angle) * radius}px`;
    document.body.appendChild(particle);
    window.setTimeout(() => particle.remove(), 850);
  }
}

/**
 * Thông báo nổi Toast với lò xo nảy
 * (Phỏng theo hàm toast trong MurMur – Share your thoughts.html)
 */
export function showSampleToast(message) {
  document.querySelectorAll(".murmur-toast").forEach((toast) => toast.remove());
  const toast = document.createElement("div");
  toast.className = "murmur-toast";
  toast.textContent = message;
  document.body.appendChild(toast);
  window.setTimeout(() => toast.classList.add("is-leaving"), 2200);
  window.setTimeout(() => toast.remove(), 2550);
}

/**
 * Hiệu ứng đếm số mượt mà với đường cong Quartic Ease-out
 * (Phỏng theo hàm count trong MurMur – Share your thoughts.html)
 */
export function animateCount(element, to, duration = 1100) {
  if (!element) return;
  const t0 = performance.now();
  const target = Number(to) || 0;

  function frame(now) {
    const progress = Math.min(1, (now - t0) / duration);
    // 1 - Math.pow(1 - progress, 4): Quartic ease-out
    const current = Math.round(target * (1 - Math.pow(1 - progress, 4)));
    element.textContent = current.toLocaleString("vi-VN");
    if (progress < 1) {
      requestAnimationFrame(frame);
    }
  }

  requestAnimationFrame(frame);
}

/**
 * Hook kích hoạt ripple trên nút và observer cho [data-reveal]
 */
export function useSampleAnimations() {
  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // 1. Hiệu ứng gợn sóng (Ripple) khi click vào nút
    function ripple(event) {
      if (reducedMotion) return;
      const target = event.target.closest("button, [data-ripple]");
      if (!target || target.disabled || target.dataset.ripple === "off") return;

      const rect = target.getBoundingClientRect();
      const diameter = Math.max(rect.width, rect.height) * 2;
      const wave = document.createElement("span");
      wave.className = "murmur-ripple";
      wave.style.cssText = `width:${diameter}px;height:${diameter}px;left:${event.clientX - rect.left - diameter / 2}px;top:${event.clientY - rect.top - diameter / 2}px`;
      target.appendChild(wave);
      window.setTimeout(() => wave.remove(), 680);
    }

    // 2. IntersectionObserver cho các phần tử xuất hiện khi cuộn [data-reveal]
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed", "show");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 },
    );

    document
      .querySelectorAll("[data-reveal]")
      .forEach((element) => observer.observe(element));

    // Lắng nghe các phần tử mới được thêm động vào DOM (ví dụ bài viết mới, danh sách tìm kiếm)
    const mutationObserver = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            if (node.hasAttribute("data-reveal")) {
              observer.observe(node);
            }
            node
              .querySelectorAll?.("[data-reveal]")
              ?.forEach((el) => observer.observe(el));
          }
        });
      });
    });

    mutationObserver.observe(document.body, { childList: true, subtree: true });
    document.addEventListener("pointerdown", ripple);

    return () => {
      document.removeEventListener("pointerdown", ripple);
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, []);
}
