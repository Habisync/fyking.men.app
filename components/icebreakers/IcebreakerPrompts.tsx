'use client'

import { useState } from 'react'
import { useIcebreakers, type IcebreakerQuestion, type IcebreakerAnswer } from '@/lib/hooks/use-icebreakers'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Lightbulb,
  MessageCircle,
  Heart,
  HelpCircle,
  Shuffle,
  Check,
  X,
  Edit,
  Eye,
  EyeOff,
  Trash2,
} from 'lucide-react'

interface IcebreakerPromptsProps {
  userId: string
  showAnswered?: boolean
}

export function IcebreakerPrompts({ userId, showAnswered = true }: IcebreakerPromptsProps) {
  const {
    questions,
    myAnswers,
    answerQuestion,
    deleteAnswer,
    toggleVisibility,
    getUnansweredQuestions,
    getRandomUnansweredQuestion,
    getQuestionsByCategory,
  } = useIcebreakers(userId)

  const [selectedQuestion, setSelectedQuestion] = useState<IcebreakerQuestion | null>(null)
  const [answer, setAnswer] = useState('')
  const [editingAnswerId, setEditingAnswerId] = useState<string | null>(null)
  const [editingText, setEditingText] = useState('')

  const getCategoryIcon = (category: IcebreakerQuestion['category']) => {
    switch (category) {
      case 'fun':
        return <Lightbulb className="h-4 w-4" />
      case 'deep':
        return <MessageCircle className="h-4 w-4" />
      case 'flirty':
        return <Heart className="h-4 w-4" />
      case 'would_you_rather':
        return <HelpCircle className="h-4 w-4" />
      default:
        return <Shuffle className="h-4 w-4" />
    }
  }

  const getCategoryColor = (category: IcebreakerQuestion['category']) => {
    switch (category) {
      case 'fun':
        return 'bg-amber-500'
      case 'deep':
        return 'bg-blue-500'
      case 'flirty':
        return 'bg-rose-500'
      case 'would_you_rather':
        return 'bg-purple-500'
      default:
        return 'bg-gray-500'
    }
  }

  const handleSubmitAnswer = async () => {
    if (!selectedQuestion || !answer.trim()) return
    
    await answerQuestion(selectedQuestion.id, answer.trim())
    setSelectedQuestion(null)
    setAnswer('')
  }

  const handleRandomQuestion = () => {
    const random = getRandomUnansweredQuestion()
    if (random) {
      setSelectedQuestion(random)
      setAnswer('')
    }
  }

  const handleEditAnswer = async (answerId: string, questionId: string) => {
    if (!editingText.trim()) return
    
    await answerQuestion(questionId, editingText.trim())
    setEditingAnswerId(null)
    setEditingText('')
  }

  const startEditing = (answer: IcebreakerAnswer) => {
    setEditingAnswerId(answer.id)
    setEditingText(answer.answer)
  }

  const unansweredQuestions = getUnansweredQuestions()

  return (
    <div className="space-y-6">
      {/* Answer new question */}
      {selectedQuestion ? (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <Badge className={`${getCategoryColor(selectedQuestion.category)} capitalize`}>
                {getCategoryIcon(selectedQuestion.category)}
                <span className="ml-1">{selectedQuestion.category.replace('_', ' ')}</span>
              </Badge>
              <Button variant="ghost" size="sm" onClick={() => setSelectedQuestion(null)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-lg font-medium">{selectedQuestion.question}</p>
            <Input
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Your answer..."
              maxLength={200}
            />
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">
                {answer.length}/200
              </span>
              <Button onClick={handleSubmitAnswer} disabled={!answer.trim()}>
                <Check className="h-4 w-4 mr-2" />
                Save Answer
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : unansweredQuestions.length > 0 ? (
        <Card className="bg-gradient-to-r from-primary/10 to-purple-500/10">
          <CardContent className="py-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">Add an Icebreaker</h3>
                <p className="text-sm text-muted-foreground">
                  {unansweredQuestions.length} questions available
                </p>
              </div>
              <Button onClick={handleRandomQuestion}>
                <Shuffle className="h-4 w-4 mr-2" />
                Random Question
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Unanswered questions by category */}
      {unansweredQuestions.length > 0 && !selectedQuestion && (
        <div className="space-y-3">
          <h4 className="font-medium">Browse Questions</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {unansweredQuestions.slice(0, 6).map((question) => (
              <button
                key={question.id}
                onClick={() => {
                  setSelectedQuestion(question)
                  setAnswer('')
                }}
                className="text-left p-3 rounded-lg border hover:border-primary hover:bg-accent transition-colors"
              >
                <Badge className={`${getCategoryColor(question.category)} mb-2 capitalize`}>
                  {getCategoryIcon(question.category)}
                  <span className="ml-1">{question.category.replace('_', ' ')}</span>
                </Badge>
                <p className="text-sm line-clamp-2">{question.question}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* My answers */}
      {showAnswered && myAnswers.length > 0 && (
        <div className="space-y-3">
          <h4 className="font-medium">Your Answers</h4>
          <div className="space-y-3">
            {myAnswers.map((item) => (
              <Card key={item.id} className={!item.is_visible ? 'opacity-60' : ''}>
                <CardContent className="py-4">
                  {editingAnswerId === item.id ? (
                    <div className="space-y-3">
                      <p className="text-sm text-muted-foreground">
                        {item.question?.question}
                      </p>
                      <Input
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        maxLength={200}
                      />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleEditAnswer(item.id, item.question_id)}
                        >
                          <Check className="h-4 w-4 mr-1" /> Save
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingAnswerId(null)
                            setEditingText('')
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-start justify-between mb-2">
                        <Badge className={`${getCategoryColor(item.question?.category || 'fun')} capitalize`}>
                          {item.question?.category?.replace('_', ' ')}
                        </Badge>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => toggleVisibility(item.id, !item.is_visible)}
                          >
                            {item.is_visible ? (
                              <Eye className="h-4 w-4" />
                            ) : (
                              <EyeOff className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => startEditing(item)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                            onClick={() => deleteAnswer(item.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        {item.question?.question}
                      </p>
                      <p className="font-medium">{item.answer}</p>
                      {!item.is_visible && (
                        <p className="text-xs text-muted-foreground mt-2">
                          Hidden from your profile
                        </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
