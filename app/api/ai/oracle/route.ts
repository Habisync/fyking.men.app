import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { openai, isAIAvailable } from "@/lib/ai/openai";
import { z } from "zod";

const OracleRequestSchema = z.object({
  context: z.record(z.string(), z.unknown()),
  userId: z.string().optional(),
  type: z.enum(["insight", "prediction", "pattern"]),
});

export async function POST(request: NextRequest) {
  try {
    // Check if AI is available
    if (!isAIAvailable()) {
      return NextResponse.json({
        success: false,
        error: "AI service not available. Please configure OPENAI_API_KEY.",
        fallback: {
          type: "recommendation",
          title: "AI Service Unavailable",
          description: "AI insights are currently unavailable. Please check your configuration.",
          confidence: 0,
          impact: "low",
          category: "system",
          metadata: { reason: "missing_api_key" },
          validation_score: 0
        }
      }, { status: 503 });
    }

    const supabase = await createServiceClient();
    const body = await request.json();
    const { context, userId, type } = OracleRequestSchema.parse(body);

    // Enterprise AI-powered insight generation
    const prompt = `As an enterprise oracle AI, analyze the following context and provide actionable insights:

Context: ${JSON.stringify(context, null, 2)}
User ID: ${userId}
Request Type: ${type}

Provide a structured response with:
1. Type: prediction, recommendation, warning, or opportunity
2. Title: Brief, impactful title
3. Description: Detailed explanation
4. Confidence: 0-100 confidence score
5. Impact: low, medium, high, or critical
6. Category: relevant category
7. Metadata: additional context
8. Validation score: self-assessed accuracy

Respond in JSON format.`;

    const completion = await openai!.chat.completions.create({
      model: "gpt-4-turbo-preview",
      messages: [
        {
          role: "system",
          content: "You are an enterprise-grade AI oracle providing predictive insights and recommendations. Always respond with valid JSON.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.3,
      max_tokens: 1000,
      response_format: { type: "json_object" },
    });

    const result = JSON.parse(completion.choices[0].message.content || "{}");

    // Log analytics for enterprise tracking
    if (userId) {
      try {
        // Use the RPC function for analytics tracking
        const { error: analyticsError } = await supabase.rpc('track_user_analytics', {
          p_user_id: userId,
          p_event_type: 'oracle_insight_generated',
          p_event_data: {
            type,
            context_keys: Object.keys(context),
            confidence: result.confidence,
            impact: result.impact,
          },
          p_session_id: request.headers.get('x-session-id') || undefined,
          p_ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || undefined,
          p_user_agent: request.headers.get('user-agent') || undefined,
          p_referrer: request.headers.get('referer') || undefined,
        });

        if (analyticsError && process.env.NODE_ENV === 'development') {
          console.error('Analytics logging error:', analyticsError);
        }
      } catch (err) {
        if (process.env.NODE_ENV === 'development') {
          console.error('Analytics insertion failed:', err);
        }
      }
    }

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error("Oracle API error:", error);
    }
    return NextResponse.json(
      { error: "Failed to generate insight", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
