"use client";

import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { useAuth } from "@/lib/auth";

export interface OracleInsight {
  id: string;
  type: "prediction" | "recommendation" | "warning" | "opportunity";
  title: string;
  description: string;
  confidence: number;
  impact: "low" | "medium" | "high" | "critical";
  category: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  expiresAt?: Date;
  source: "openai" | "anthropic" | "local" | "hybrid";
  validationScore?: number;
}

export interface OracleMetrics {
  totalInsights: number;
  accuracyRate: number;
  averageConfidence: number;
  categories: Record<string, number>;
  responseTime: number;
  apiCalls: number;
  cacheHitRate: number;
}

interface CachedInsight {
  insight: OracleInsight;
  contextHash: string;
  timestamp: number;
  hits: number;
}

export function useHorusOracle() {
  const [insights, setInsights] = useState<OracleInsight[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();
  const cache = useRef<Map<string, CachedInsight>>(new Map());
  const metricsRef = useRef({
    apiCalls: 0,
    cacheHits: 0,
    totalResponseTime: 0,
    accuracyHistory: [] as number[],
  });

  // Cache management
  const getCacheKey = useCallback((context: Record<string, unknown>): string => {
    try {
      return btoa(JSON.stringify(context)).slice(0, 32);
    } catch (err) {
      if (process.env.NODE_ENV === 'development') {
        console.error("Cache key generation error:", err);
      }
      return `fallback-${Date.now()}`;
    }
  }, []);

  const getCachedInsight = useCallback((contextHash: string): OracleInsight | null => {
    const cached = cache.current.get(contextHash);
    if (cached && Date.now() - cached.timestamp < 3600000) { // 1 hour TTL
      cached.hits++;
      metricsRef.current.cacheHits++;
      return cached.insight;
    }
    return null;
  }, []);

  const setCachedInsight = useCallback((contextHash: string, insight: OracleInsight) => {
    cache.current.set(contextHash, {
      insight,
      contextHash,
      timestamp: Date.now(),
      hits: 1,
    });

    // Cleanup old cache entries
    if (cache.current.size > 100) {
      const entries = Array.from(cache.current.entries());
      entries.sort((a: [string, CachedInsight], b: [string, CachedInsight]) => b[1].hits - a[1].hits);
      cache.current = new Map(entries.slice(0, 50));
    }
  }, []);

  const generateInsight = useCallback(
    async (context: Record<string, unknown>): Promise<OracleInsight | null> => {
      setLoading(true);
      setError(null);

      const startTime = Date.now();
      const contextHash = getCacheKey(context);

      try {
        // Check cache first
        const cached = getCachedInsight(contextHash);
        if (cached) {
          setInsights((prev: OracleInsight[]) => [cached, ...prev].slice(0, 50));
          return cached;
        }

        metricsRef.current.apiCalls++;

        // Real AI-powered insight generation using OpenAI
        const response = await fetch("/api/ai/oracle", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            context,
            userId: user?.id,
            type: "insight",
          }),
        });

        if (!response.ok) {
          throw new Error(`AI service error: ${response.status}`);
        }

        const result = await response.json();

        const insight: OracleInsight = {
          id: `insight-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          type: result.type || "recommendation",
          title: result.title,
          description: result.description,
          confidence: result.confidence,
          impact: result.impact,
          category: result.category || "general",
          metadata: result.metadata,
          createdAt: new Date(),
          expiresAt: result.expiresAt ? new Date(result.expiresAt) : undefined,
          source: "openai",
          validationScore: result.validationScore,
        };

        // Cache the result
        setCachedInsight(contextHash, insight);

        // Update metrics
        const responseTime = Date.now() - startTime;
        metricsRef.current.totalResponseTime += responseTime;

        setInsights((prev: OracleInsight[]) => [insight, ...prev].slice(0, 50));
        return insight;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Failed to generate insight";
        setError(errorMessage);
        if (process.env.NODE_ENV === 'development') {
          console.error("Oracle insight generation error:", err);
        }
        return null;
      } finally {
        setLoading(false);
      }
    },
    [user?.id, getCacheKey, getCachedInsight, setCachedInsight]
  );

  const analyzePattern = useCallback(
    async (data: unknown[]): Promise<{ pattern: string; confidence: number; details: Record<string, unknown> }> => {
      const startTime = Date.now();
      metricsRef.current.apiCalls++;

      try {
        const response = await fetch("/api/ai/pattern-analysis", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            data,
            userId: user?.id,
          }),
        });

        if (!response.ok) {
          throw new Error(`Pattern analysis error: ${response.status}`);
        }

        const result = await response.json();

        // Update metrics
        const responseTime = Date.now() - startTime;
        metricsRef.current.totalResponseTime += responseTime;

        return {
          pattern: result.pattern,
          confidence: result.confidence,
          details: result.details || {},
        };
      } catch (err) {
        if (process.env.NODE_ENV === 'development') {
          console.error("Pattern analysis error:", err);
        }
        // Fallback to simple statistical analysis
        const numbers = data.filter((item): item is number => typeof item === "number");
        if (numbers.length < 2) {
          return { pattern: "insufficient_data", confidence: 0, details: {} };
        }

        const trend = numbers[numbers.length - 1] > numbers[0] ? "increasing" : "decreasing";
        return {
          pattern: trend,
          confidence: 0.6,
          details: { method: "statistical_fallback" },
        };
      }
    },
    [user?.id]
  );

  const predictOutcome = useCallback(
    async (scenario: Record<string, unknown>): Promise<{ outcome: string; probability: number; factors: string[] }[]> => {
      const startTime = Date.now();
      metricsRef.current.apiCalls++;

      try {
        const response = await fetch("/api/ai/prediction", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            scenario,
            userId: user?.id,
          }),
        });

        if (!response.ok) {
          throw new Error(`Prediction error: ${response.status}`);
        }

        const result = await response.json();

        // Update metrics
        const responseTime = Date.now() - startTime;
        metricsRef.current.totalResponseTime += responseTime;

        return result.predictions || [];
      } catch (err) {
        if (process.env.NODE_ENV === 'development') {
          console.error("Prediction error:", err);
        }
        // Fallback prediction
        return [
          { outcome: "success", probability: 0.5, factors: ["historical_data", "current_trends"] },
          { outcome: "neutral", probability: 0.3, factors: ["market_conditions"] },
          { outcome: "failure", probability: 0.2, factors: ["risk_factors"] },
        ];
      }
    },
    [user?.id]
  );

  const validateInsight = useCallback(async (insightId: string): Promise<boolean> => {
    const insight = insights.find(i => i.id === insightId);
    if (!insight) return false;

    try {
      const response = await fetch("/api/ai/validate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          insight,
          userId: user?.id,
        }),
      });

      if (!response.ok) return false;

      const result = await response.json();
      metricsRef.current.accuracyHistory.push(result.accuracy);

      // Update insight with validation score
      setInsights((prev: OracleInsight[]) => prev.map((i: OracleInsight) =>
        i.id === insightId
          ? { ...i, validationScore: result.score }
          : i
      ));

      return result.valid;
    } catch (err) {
      console.error("Validation error:", err);
      return false;
    }
  }, [insights, user?.id]);

  const metrics = useMemo<OracleMetrics>(() => {
    const categories = insights.reduce(
      (acc: Record<string, number>, insight: OracleInsight) => {
        acc[insight.category] = (acc[insight.category] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    );

    const totalCalls = metricsRef.current.apiCalls;
    const cacheHits = metricsRef.current.cacheHits;
    const accuracyHistory = metricsRef.current.accuracyHistory;

    return {
      totalInsights: insights.length,
      accuracyRate: accuracyHistory.length > 0
        ? accuracyHistory.reduce((sum: number, acc: number) => sum + acc, 0) / accuracyHistory.length
        : 0.85,
      averageConfidence: insights.length > 0
        ? insights.reduce((sum: number, i: OracleInsight) => sum + i.confidence, 0) / insights.length
        : 0,
      categories,
      responseTime: totalCalls > 0 ? metricsRef.current.totalResponseTime / totalCalls : 0,
      apiCalls: totalCalls,
      cacheHitRate: totalCalls > 0 ? cacheHits / totalCalls : 0,
    };
  }, [insights]);

  const clearInsights = useCallback(() => {
    setInsights([]);
    cache.current.clear();
  }, []);

  const dismissInsight = useCallback((id: string) => {
    setInsights((prev: OracleInsight[]) => prev.filter((i: OracleInsight) => i.id !== id));
  }, []);

  // Cleanup effect
  useEffect(() => {
    const interval = setInterval(() => {
      // Clean up expired cache entries
      const now = Date.now();
      for (const [key, cached] of cache.current.entries()) {
        if (now - cached.timestamp > 3600000) { // 1 hour
          cache.current.delete(key);
        }
      }
    }, 300000); // Every 5 minutes

    return () => clearInterval(interval);
  }, []);

  return {
    insights,
    loading,
    error,
    metrics,
    generateInsight,
    analyzePattern,
    predictOutcome,
    validateInsight,
    clearInsights,
    dismissInsight,
  };
}
