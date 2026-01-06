'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Icons } from '@/components/ui/icons'
import { cn } from '@/lib/utils'

type AuthMode = 'signin' | 'signup' | 'magic' | 'session'

interface UnifiedAuthProps {
  className?: string
  defaultMode?: AuthMode
  redirectTo?: string
}

export function UnifiedAuth({ className, defaultMode = 'signin', redirectTo = '/protected' }: UnifiedAuthProps) {
  const [mode, setMode] = useState<AuthMode>(defaultMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()

  useEffect(() => {
    // Check for existing session (mock or real)
    const checkSession = async () => {
      // First check for mock demo session
      if (typeof window !== 'undefined') {
        const mockSession = localStorage.getItem('demoSession')
        if (mockSession) {
          try {
            const user = JSON.parse(mockSession)
            setUser(user)
            setMode('session')
            return
          } catch (error) {
            localStorage.removeItem('demoSession')
          }
        }
      }
      
      // Then check for real Supabase session
      const supabase = createClient()
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.user) {
        setUser(session.user)
        setMode('session')
      }
    }
    checkSession()
  }, [])

  const createDemoSession = async () => {
    setLoading(true)
    setError(null)
    
    try {
      // Mock demo session - bypass Supabase for testing
      const mockUser = {
        id: 'demo-user-id',
        email: 'demo@example.com',
        user_metadata: {
          full_name: 'Demo User',
          onboarding_completed: true
        },
        created_at: new Date().toISOString(),
        aud: 'authenticated'
      }
      
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      setUser(mockUser)
      setMode('session')
      setSuccess(true)
      
      // Store mock session in localStorage for persistence
      if (typeof window !== 'undefined') {
        localStorage.setItem('demoSession', JSON.stringify(mockUser))
      }
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : 'Failed to create demo session')
    } finally {
      setLoading(false)
    }
  }

  const handleSignOut = async () => {
    setLoading(true)
    try {
      // Clear mock demo session
      if (typeof window !== 'undefined') {
        localStorage.removeItem('demoSession')
      }
      
      // Clear real Supabase session
      const supabase = createClient()
      await supabase.auth.signOut()
      
      setUser(null)
      setMode(defaultMode)
      setSuccess(false)
      resetForm()
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : 'Failed to sign out')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const supabase = createClient()

      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        })
        if (error) {
          // If Supabase is not configured, provide helpful error message
          if (error.message.includes('Invalid') || error.message.includes('configuration')) {
            setError('Supabase not configured. Use "Create Demo Session" for testing.')
          } else {
            throw error
          }
        } else {
          router.push(redirectTo)
        }
      } else if (mode === 'signup') {
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match')
        }
        
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName
            }
          }
        })
        if (error) {
          if (error.message.includes('Invalid') || error.message.includes('configuration')) {
            setError('Supabase not configured. Use "Create Demo Session" for testing.')
          } else {
            throw error
          }
        } else {
          setSuccess(true)
        }
      } else if (mode === 'magic') {
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: {
            emailRedirectTo: `${window.location.origin}${redirectTo}`
          }
        })
        if (error) {
          if (error.message.includes('Invalid') || error.message.includes('configuration')) {
            setError('Supabase not configured. Use "Create Demo Session" for testing.')
          } else {
            throw error
          }
        } else {
          setSuccess(true)
        }
      }
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setEmail('')
    setPassword('')
    setConfirmPassword('')
    setFullName('')
    setError(null)
    setSuccess(false)
  }

  const switchMode = (newMode: AuthMode) => {
    resetForm()
    setMode(newMode)
  }

  // If user has an active session, show session view
  if (user && mode === 'session') {
    return (
      <div className={cn('flex flex-col gap-6', className)}>
        <Card>
          <CardHeader>
            <CardTitle className="text-4xl text-center">
              Welcome Back!
            </CardTitle>
            <CardDescription className="text-center">
              You are signed in as {user.email}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="text-center">
                <div className="text-sm text-gray-600 mb-4">
                  User ID: {user.id.slice(0, 8)}...
                </div>
                <div className="text-sm text-gray-600 mb-4">
                  {user.user_metadata?.full_name || 'No name provided'}
                </div>
              </div>
              <Button 
                onClick={handleSignOut} 
                className="w-full"
                variant="outline"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />
                    Signing out...
                  </>
                ) : (
                  'Sign Out'
                )}
              </Button>
              <Button 
                onClick={() => router.push(redirectTo)} 
                className="w-full"
              >
                Continue to App
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (success) {
    return (
      <div className={cn('flex flex-col gap-6', className)}>
        <Card>
          <CardHeader>
            <CardTitle className="text-4xl text-center">
              {mode === 'magic' ? 'Check Your Email' : mode === 'session' ? 'Session Created!' : 'Success!'}
            </CardTitle>
            <CardDescription className="text-center">
              {mode === 'magic' 
                ? 'Magic link sent! Check your email to continue.'
                : mode === 'session'
                ? 'Demo session created successfully!'
                : mode === 'signup'
                ? 'Account created! You can now sign in.'
                : 'Successfully signed in!'
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {mode !== 'signin' && mode !== 'session' && (
                <Button 
                  onClick={() => switchMode('signin')} 
                  className="w-full"
                  variant="outline"
                >
                  Sign In
                </Button>
              )}
              {mode === 'session' && (
                <Button 
                  onClick={() => router.push(redirectTo)} 
                  className="w-full"
                >
                  Continue to App
                </Button>
              )}
              <Button 
                onClick={() => switchMode(defaultMode)} 
                className="w-full"
                variant="ghost"
              >
                Back to {defaultMode === 'signin' ? 'Sign In' : 'Sign Up'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className={cn('flex flex-col gap-6', className)}>
      <Card>
        <CardHeader>
          <CardTitle className="text-4xl">
            {mode === 'signin' && 'Sign In'}
            {mode === 'signup' && 'Create Account'}
            {mode === 'magic' && 'Magic Link'}
          </CardTitle>
          <CardDescription>
            {mode === 'signin' && 'Enter your credentials to access your account'}
            {mode === 'signup' && 'Create a new account to get started'}
            {mode === 'magic' && 'Enter your email to receive a magic link'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {mode === 'signup' && (
              <div className="grid gap-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="John Doe"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
            )}
            
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="m@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            {mode !== 'magic' && (
              <>
                <div className="grid gap-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pr-10"
                      required
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? (
                        <Icons.eyeOff className="h-4 w-4" />
                      ) : (
                        <Icons.eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                {mode === 'signup' && (
                  <div className="grid gap-2">
                    <Label htmlFor="confirmPassword">Confirm Password</Label>
                    <div className="relative">
                      <Input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="pr-10"
                        required
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                      >
                        {showConfirmPassword ? (
                          <Icons.eyeOff className="h-4 w-4" />
                        ) : (
                          <Icons.eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}

            {error && (
              <div className="text-sm text-red-500 bg-red-50 p-3 rounded-md">
                {error}
              </div>
            )}

            <div className="space-y-3">
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? (
                  <>
                    <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />
                    {mode === 'signin' && 'Signing in...'}
                    {mode === 'signup' && 'Creating account...'}
                    {mode === 'magic' && 'Sending magic link...'}
                  </>
                ) : (
                  <>
                    {mode === 'signin' && 'Sign In'}
                    {mode === 'signup' && 'Create Account'}
                    {mode === 'magic' && 'Send Magic Link'}
                  </>
                )}
              </Button>

              {/* Demo Session Button */}
              <Button 
                type="button"
                onClick={createDemoSession}
                className="w-full" 
                variant="secondary"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />
                    Creating session...
                  </>
                ) : (
                  <>
                    <Icons.user className="mr-2 h-4 w-4" />
                    Create Demo Session
                  </>
                )}
              </Button>
            </div>

            <div className="text-center text-sm space-y-2">
              <div className="flex justify-center space-x-4">
                {mode !== 'signin' && (
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="text-blue-600 hover:underline"
                  >
                    Sign In
                  </button>
                )}
                {mode !== 'signup' && (
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className="text-blue-600 hover:underline"
                  >
                    Sign Up
                  </button>
                )}
                {mode !== 'magic' && (
                  <button
                    type="button"
                    onClick={() => switchMode('magic')}
                    className="text-blue-600 hover:underline"
                  >
                    Magic Link
                  </button>
                )}
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
