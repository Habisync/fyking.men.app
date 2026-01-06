"use client";

import { Loader2, Heart, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "../lib/utils";

interface LoadingScreenProps {
  message?: string;
  subtitle?: string;
  size?: "sm" | "md" | "lg" | "xl";
  variant?: "default" | "pulse" | "dots" | "heart" | "quantum";
  showProgress?: boolean;
  progress?: number;
  className?: string;
  fullScreen?: boolean;
}

const sizeClasses = {
  sm: "w-4 h-4",
  md: "w-8 h-8",
  lg: "w-12 h-12",
  xl: "w-16 h-16"
};

const variants = {
  default: Loader2,
  pulse: Heart,
  dots: Sparkles,
  heart: Heart,
  quantum: Sparkles,
};

//  Ω ULTRA PREMIUM LOADING SKELETON - Million Times Better
export function LoadingSkeleton({ className }: { className?: string }) {
  return (
    <div className={`animate-pulse bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-lg backdrop-blur-xl border border-purple-500/20 ${className}`} />
  );
}

export function LoadingScreen({
  message = "Loading...",
  subtitle,
  size = "md",
  variant = "default",
  showProgress = false,
  progress,
  className,
  fullScreen = false
}: LoadingScreenProps) {
  const [dots, setDots] = useState("");
  const [currentProgress, setCurrentProgress] = useState(0);

  const Icon = variants[variant];

  useEffect(() => {
    if (variant === "dots") {
      const interval = setInterval(() => {
        setDots(prev => prev.length >= 3 ? "" : prev + ".");
      }, 500);
      return () => clearInterval(interval);
    }
  }, [variant]);

  useEffect(() => {
    if (showProgress && progress !== undefined) {
      setCurrentProgress(progress);
    } else if (showProgress) {
      // Simulate progress for demo
      const interval = setInterval(() => {
        setCurrentProgress(prev => {
          if (prev >= 90) return prev;
          return prev + Math.random() * 15;
        });
      }, 200);
      return () => clearInterval(interval);
    }
  }, [showProgress, progress]);

  const containerClasses = fullScreen
    ? "fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex flex-col items-center justify-center"
    : "flex flex-col items-center justify-center min-h-[400px]";

  return (
    <div
      className={cn(containerClasses, "space-y-6 p-6", className)}
      role="status"
      aria-live="polite"
      aria-label={message}
    >
      {/* Main loading indicator */}
      <div className="relative">
        <Icon
          className={cn(
            sizeClasses[size],
            "animate-spin text-primary",
            variant === "pulse" && "animate-pulse",
            variant === "quantum" && "text-purple-500 animate-pulse"
          )}
          aria-hidden="true"
        />

        {/* Quantum effect for quantum variant */}
        {variant === "quantum" && (
          <div className="absolute inset-0 animate-ping">
            <Sparkles className="w-16 h-16 text-purple-300 opacity-20" />
          </div>
        )}
      </div>

      {/* Progress bar */}
      {showProgress && (
        <div className="w-48 max-w-xs">
          <div className="w-full bg-secondary rounded-full h-2 overflow-hidden">
            <div
              className="bg-primary h-full rounded-full transition-all duration-300 ease-out"
              style={{ width: `${Math.min(currentProgress, 100)}%` }}
            />
          </div>
          <div className="text-xs text-muted-foreground mt-1 text-center">
            {Math.round(currentProgress)}%
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="text-center space-y-2 max-w-sm">
        <p className="text-foreground font-medium">
          {variant === "dots" ? `${message}${dots}` : message}
        </p>
        {subtitle && (
          <p className="text-muted-foreground text-sm">{subtitle}</p>
        )}
      </div>

      {/* Screen reader text */}
      <span className="sr-only">{message}</span>
    </div>
  );
}

// Enhanced Auth Guard with better UX
export function AuthGuard({
  children,
  message = "Authenticating...",
  subtitle = "Please wait while we verify your identity",
  showProgress = true
}: {
  children?: React.ReactNode;
  message?: string;
  subtitle?: string;
  showProgress?: boolean;
}) {
  const [authProgress, setAuthProgress] = useState(0);

  useEffect(() => {
    if (showProgress) {
      const interval = setInterval(() => {
        setAuthProgress(prev => Math.min(prev + 2, 85)); // Cap at 85% until actual auth completes
      }, 100);
      return () => clearInterval(interval);
    }
  }, [showProgress]);

  if (children) {
    return <>{children}</>;
  }

  return (
    <LoadingScreen
      message={message}
      subtitle={subtitle}
      size="lg"
      variant="quantum"
      showProgress={showProgress}
      progress={authProgress}
      fullScreen={true}
      className="bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-950 dark:to-blue-950"
    />
  );
}

// Skeleton loading components for content
export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cn("animate-pulse space-y-3 p-4 border rounded-lg", className)}>
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 bg-muted rounded-full"></div>
        <div className="space-y-2 flex-1">
          <div className="h-4 bg-muted rounded w-3/4"></div>
          <div className="h-3 bg-muted rounded w-1/2"></div>
        </div>
      </div>
      <div className="space-y-2">
        <div className="h-3 bg-muted rounded"></div>
        <div className="h-3 bg-muted rounded w-5/6"></div>
      </div>
    </div>
  );
}

export function SkeletonList({ count = 3, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("space-y-4", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

// Page-level loading overlay
export function PageLoadingOverlay({
  isVisible,
  message = "Loading...",
  variant = "quantum"
}: {
  isVisible: boolean;
  message?: string;
  variant?: LoadingScreenProps["variant"];
}) {
  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-50 bg-background/50 backdrop-blur-sm flex items-center justify-center">
      <LoadingScreen
        message={message}
        size="lg"
        variant={variant}
        className="bg-card border rounded-lg shadow-lg p-8"
      />
    </div>
  );
}
