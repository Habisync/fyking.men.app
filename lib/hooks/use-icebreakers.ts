'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'

export interface IcebreakerQuestion {
  id: string
  question: string
  category: 'fun' | 'deep' | 'flirty' | 'random' | 'would_you_rather'
  is_active: boolean
}

export interface IcebreakerAnswer {
  id: string
  user_id: string
  question_id: string
  answer: string
  is_visible: boolean
  created_at: string
  question?: IcebreakerQuestion
}

export function useIcebreakers(userId: string) {
  const supabase = createClient()
  const [questions, setQuestions] = useState<IcebreakerQuestion[]>([])
  const [myAnswers, setMyAnswers] = useState<IcebreakerAnswer[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch all questions
  const fetchQuestions = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('icebreaker_questions')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false })

      if (error) throw error
      setQuestions(data || [])
    } catch (err: any) {
      console.error('Failed to fetch questions:', err)
    }
  }, [])

  // Fetch user's answers
  const fetchMyAnswers = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('user_icebreaker_answers')
        .select(`
          *,
          question:icebreaker_questions(*)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })

      if (error) throw error
      setMyAnswers(data || [])
    } catch (err: any) {
      console.error('Failed to fetch answers:', err)
    }
  }, [userId])

  // Initial fetch
  useEffect(() => {
    setIsLoading(true)
    Promise.all([fetchQuestions(), fetchMyAnswers()]).finally(() => setIsLoading(false))
  }, [fetchQuestions, fetchMyAnswers])

  // Get user's answers for a specific user (for profile viewing)
  const getUserAnswers = useCallback(async (targetUserId: string): Promise<IcebreakerAnswer[]> => {
    try {
      const { data, error } = await supabase
        .from('user_icebreaker_answers')
        .select(`
          *,
          question:icebreaker_questions(*)
        `)
        .eq('user_id', targetUserId)
        .eq('is_visible', true)
        .order('created_at', { ascending: false })

      if (error) throw error
      return data || []
    } catch (err: any) {
      console.error('Failed to fetch user answers:', err)
      return []
    }
  }, [])

  // Answer a question
  const answerQuestion = useCallback(async (
    questionId: string,
    answer: string,
    isVisible: boolean = true
  ) => {
    setError(null)

    try {
      const { data, error } = await supabase
        .from('user_icebreaker_answers')
        .upsert({
          user_id: userId,
          question_id: questionId,
          answer,
          is_visible: isVisible,
        })
        .select(`
          *,
          question:icebreaker_questions(*)
        `)
        .single()

      if (error) throw error

      setMyAnswers(prev => {
        const existing = prev.findIndex(a => a.question_id === questionId)
        if (existing >= 0) {
          const updated = [...prev]
          updated[existing] = data
          return updated
        }
        return [data, ...prev]
      })

      return data
    } catch (err: any) {
      setError(err.message || 'Failed to save answer')
      return null
    }
  }, [userId])

  // Delete an answer
  const deleteAnswer = useCallback(async (answerId: string) => {
    try {
      const { error } = await supabase
        .from('user_icebreaker_answers')
        .delete()
        .eq('id', answerId)
        .eq('user_id', userId)

      if (error) throw error

      setMyAnswers(prev => prev.filter(a => a.id !== answerId))
      return true
    } catch (err: any) {
      setError(err.message || 'Failed to delete answer')
      return false
    }
  }, [userId])

  // Toggle answer visibility
  const toggleVisibility = useCallback(async (answerId: string, isVisible: boolean) => {
    try {
      const { error } = await supabase
        .from('user_icebreaker_answers')
        .update({ is_visible: isVisible })
        .eq('id', answerId)
        .eq('user_id', userId)

      if (error) throw error

      setMyAnswers(prev =>
        prev.map(a => (a.id === answerId ? { ...a, is_visible: isVisible } : a))
      )

      return true
    } catch (err: any) {
      setError(err.message || 'Failed to update visibility')
      return false
    }
  }, [userId])

  // Get unanswered questions
  const getUnansweredQuestions = useCallback(() => {
    const answeredIds = new Set(myAnswers.map(a => a.question_id))
    return questions.filter(q => !answeredIds.has(q.id))
  }, [questions, myAnswers])

  // Get questions by category
  const getQuestionsByCategory = useCallback((category: IcebreakerQuestion['category']) => {
    return questions.filter(q => q.category === category)
  }, [questions])

  // Get random unanswered question
  const getRandomUnansweredQuestion = useCallback((): IcebreakerQuestion | null => {
    const unanswered = getUnansweredQuestions()
    if (unanswered.length === 0) return null
    return unanswered[Math.floor(Math.random() * unanswered.length)]
  }, [getUnansweredQuestions])

  // Get conversation starters between two users
  const getConversationStarters = useCallback(async (
    otherUserId: string
  ): Promise<{ question: IcebreakerQuestion; myAnswer?: string; theirAnswer?: string }[]> => {
    try {
      const theirAnswers = await getUserAnswers(otherUserId)
      const theirAnswerMap = new Map(theirAnswers.map(a => [a.question_id, a.answer]))

      const starters = questions
        .filter(q => {
          const myAnswer = myAnswers.find(a => a.question_id === q.id)
          const theirAnswer = theirAnswerMap.get(q.id)
          return myAnswer || theirAnswer
        })
        .map(q => ({
          question: q,
          myAnswer: myAnswers.find(a => a.question_id === q.id)?.answer,
          theirAnswer: theirAnswerMap.get(q.id),
        }))

      return starters
    } catch (err) {
      console.error('Failed to get conversation starters:', err)
      return []
    }
  }, [questions, myAnswers, getUserAnswers])

  return {
    questions,
    myAnswers,
    isLoading,
    error,
    answerQuestion,
    deleteAnswer,
    toggleVisibility,
    getUserAnswers,
    getUnansweredQuestions,
    getQuestionsByCategory,
    getRandomUnansweredQuestion,
    getConversationStarters,
    refresh: () => Promise.all([fetchQuestions(), fetchMyAnswers()]),
  }
}
