"use client";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      type="button"
      aria-label="Đổi giao diện sáng tối"
      title="Đổi giao diện sáng tối"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="icon-button"
    >
      <Sun className="sun-icon" size={17} />
      <Moon className="moon-icon" size={17} />
    </button>
  );
}
