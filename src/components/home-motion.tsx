"use client";

import { useEffect } from "react";

export function HomeMotion() {
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.classList.add("home-entered");
        observer.unobserve(target);
      }
    }, { rootMargin: "0px 0px -36px 0px" });

    document.querySelectorAll(".home-page .home-reveal").forEach((element) => {
      observer.observe(element);
    });

    return () => observer.disconnect();
  }, []);

  return null;
}
