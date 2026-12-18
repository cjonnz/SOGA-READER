"use client";

import { useState, useRef, useEffect, type ReactNode } from "react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";

export interface DeleteButtonProps {
  onDelete: () => void | Promise<void>;
  label?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  variant?: "danger" | "ghost" | "subtle";
  disabled?: boolean;
}

export function DeleteButton({
  onDelete,
  label = "Excluir",
  className,
  size = "md",
  disabled = false,
}: DeleteButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleConfirm = async () => {
    try {
      setIsLoading(true);
      await onDelete();
      setIsOpen(false);
    } catch {
      // Keep open on error so user knows it wasn't completed
    } finally {
      setIsLoading(false);
    }
  };

  const sizeClasses = {
    sm: "h-8 text-xs px-2.5 gap-1.5",
    md: "h-9 text-sm px-3 gap-2",
    lg: "h-11 text-base px-4 gap-2.5",
  };

  const iconSizes = {
    sm: "size-3.5",
    md: "size-4",
    lg: "size-5",
  };

  return (
    <div
      ref={containerRef}
      className={cn("relative inline-flex items-center", className)}
    >
      <AnimatePresence mode="wait">
        {!isOpen ? (
          <motion.button
            key="delete-trigger"
            type="button"
            disabled={disabled}
            onClick={() => setIsOpen(true)}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: "spring", stiffness: 450, damping: 28 }}
            className={cn(
              "group relative inline-flex items-center justify-center font-medium rounded-xl transition-all cursor-pointer select-none",
              "bg-red-500/10 hover:bg-red-500/20 text-red-500 hover:text-red-400 border border-red-500/20 hover:border-red-500/30",
              "disabled:opacity-40 disabled:pointer-events-none disabled:cursor-not-allowed",
              sizeClasses[size]
            )}
            title={label}
          >
            {/* Trash icon with animated lid */}
            <div className={cn("relative shrink-0 flex items-center justify-center", iconSizes[size])}>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-full h-full overflow-visible"
              >
                {/* Trash Lid */}
                <motion.g
                  animate={{ rotate: 0, y: 0 }}
                  whileHover={{ rotate: -16, y: -2 }}
                  transition={{ type: "spring", stiffness: 400, damping: 22 }}
                  style={{ transformOrigin: "4px 6px" }}
                >
                  <path d="M3 6h18" />
                  <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </motion.g>
                {/* Trash Body */}
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
            </div>
            {label && <span className="truncate">{label}</span>}
          </motion.button>
        ) : (
          /* Confirmation Tray */
          <motion.div
            key="confirm-tray"
            initial={{ opacity: 0, scale: 0.88, width: "auto" }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.88 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
            className={cn(
              "relative inline-flex items-center gap-1.5 p-1 rounded-2xl bg-zinc-900 border border-red-500/30 shadow-xl shadow-red-950/20 text-white select-none backdrop-blur-md"
            )}
          >
            {/* Open Trash Indicator with raised lid */}
            <div className="flex items-center justify-center pl-2 pr-1 text-red-400">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className={cn("overflow-visible", iconSizes[size])}
              >
                <motion.g
                  animate={{ rotate: -36, y: -3.5 }}
                  transition={{ type: "spring", stiffness: 450, damping: 20 }}
                  style={{ transformOrigin: "4px 6px" }}
                >
                  <path d="M3 6h18" />
                  <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </motion.g>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
            </div>

            <span className="text-xs text-zinc-300 font-medium px-1">
              Confirmar?
            </span>

            {/* Confirm circle button (✓) */}
            <motion.button
              type="button"
              disabled={isLoading}
              onClick={handleConfirm}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.92 }}
              transition={{ type: "spring", stiffness: 600, damping: 25 }}
              aria-label="Confirmar exclusão"
              className={cn(
                "relative flex items-center justify-center rounded-xl bg-red-600 hover:bg-red-500 text-white cursor-pointer shadow-md shadow-red-900/40 transition-colors",
                size === "sm" ? "size-6" : size === "lg" ? "size-8" : "size-7"
              )}
            >
              {isLoading ? (
                <svg
                  viewBox="0 0 24 24"
                  className="size-3.5 animate-spin"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.75}
                  strokeLinecap="round"
                >
                  <circle cx="12" cy="12" r="8" strokeOpacity={0.25} />
                  <path d="M12 4a8 8 0 0 1 8 8" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  className="size-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </motion.button>

            {/* Cancel circle button (✕) */}
            <motion.button
              type="button"
              disabled={isLoading}
              onClick={() => setIsOpen(false)}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.92 }}
              transition={{ type: "spring", stiffness: 600, damping: 25 }}
              aria-label="Cancelar exclusão"
              className={cn(
                "relative flex items-center justify-center rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white cursor-pointer transition-colors",
                size === "sm" ? "size-6" : size === "lg" ? "size-8" : "size-7"
              )}
            >
              <svg
                viewBox="0 0 24 24"
                className="size-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.75}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
