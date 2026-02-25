'use client'

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  HiPlus,
  HiArrowLeft,
  HiSparkles,
  HiPaperAirplane,
  HiMagnifyingGlass,
  HiCheck,
  HiExclamationCircle,
  HiChatBubbleLeftRight,
} from 'react-icons/hi2'
import { Loader2, Clock, CheckCheck } from 'lucide-react'

// ============================================================
// TYPES
// ============================================================

interface Message {
  id: string
  text: string
  sender: 'me' | 'them'
  timestamp: Date
  status: 'sending' | 'sent' | 'delivered' | 'read' | 'failed'
}

interface Conversation {
  id: string
  contactName: string
  avatarInitials: string
  messages: Message[]
  unreadCount: number
  isOnline: boolean
  lastActivity: Date
}

interface SmartSuggestion {
  id: number
  text: string
  tone: string
}

// ============================================================
// CONSTANTS
// ============================================================

const AGENT_ID = '699eff4e8e9b6360376a8c84'

const RANDOM_NAMES = [
  'Alex Rivera', 'Jordan Lee', 'Morgan Chen', 'Taylor Kim',
  'Casey Brooks', 'Riley Patel', 'Quinn Foster', 'Avery Singh',
  'Dakota Wells', 'Sage Thompson',
]

const AUTO_REPLIES = [
  'That sounds great!',
  "I'll think about it and get back to you.",
  'Thanks for letting me know!',
  'Interesting, tell me more about that.',
  'Absolutely, count me in!',
  "Ha, that's hilarious!",
  'Good point, I hadn\'t thought of it that way.',
  'Sure, let me check and confirm.',
]

// ============================================================
// SAMPLE DATA
// ============================================================

function createSampleConversations(): Conversation[] {
  const now = new Date()
  return [
    {
      id: 'conv-1',
      contactName: 'Sarah Mitchell',
      avatarInitials: 'SM',
      isOnline: true,
      unreadCount: 2,
      lastActivity: new Date(now.getTime() - 2 * 60 * 1000),
      messages: [
        { id: 'm1-1', text: 'Hey! Are you coming to the team meeting today?', sender: 'them', timestamp: new Date(now.getTime() - 60 * 60 * 1000), status: 'read' },
        { id: 'm1-2', text: 'Yes, I\'ll be there at 3pm.', sender: 'me', timestamp: new Date(now.getTime() - 55 * 60 * 1000), status: 'read' },
        { id: 'm1-3', text: 'Perfect! Can you bring the Q4 report?', sender: 'them', timestamp: new Date(now.getTime() - 50 * 60 * 1000), status: 'read' },
        { id: 'm1-4', text: 'Sure, I\'ll have it ready.', sender: 'me', timestamp: new Date(now.getTime() - 45 * 60 * 1000), status: 'delivered' },
        { id: 'm1-5', text: 'Great, see you then!', sender: 'them', timestamp: new Date(now.getTime() - 5 * 60 * 1000), status: 'read' },
        { id: 'm1-6', text: 'Also, did you review the design mockups I sent?', sender: 'them', timestamp: new Date(now.getTime() - 2 * 60 * 1000), status: 'read' },
      ],
    },
    {
      id: 'conv-2',
      contactName: 'David Park',
      avatarInitials: 'DP',
      isOnline: false,
      unreadCount: 0,
      lastActivity: new Date(now.getTime() - 3 * 60 * 60 * 1000),
      messages: [
        { id: 'm2-1', text: 'Did you see the game last night?', sender: 'them', timestamp: new Date(now.getTime() - 5 * 60 * 60 * 1000), status: 'read' },
        { id: 'm2-2', text: 'Yes! What an incredible finish.', sender: 'me', timestamp: new Date(now.getTime() - 4.5 * 60 * 60 * 1000), status: 'read' },
        { id: 'm2-3', text: 'That last-minute goal was insane.', sender: 'them', timestamp: new Date(now.getTime() - 4 * 60 * 60 * 1000), status: 'read' },
        { id: 'm2-4', text: 'We should watch the next one together.', sender: 'me', timestamp: new Date(now.getTime() - 3 * 60 * 60 * 1000), status: 'delivered' },
      ],
    },
    {
      id: 'conv-3',
      contactName: 'Priya Sharma',
      avatarInitials: 'PS',
      isOnline: true,
      unreadCount: 1,
      lastActivity: new Date(now.getTime() - 30 * 60 * 1000),
      messages: [
        { id: 'm3-1', text: 'Happy birthday! Hope you have an amazing day!', sender: 'me', timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000), status: 'read' },
        { id: 'm3-2', text: 'Thank you so much! You\'re so sweet.', sender: 'them', timestamp: new Date(now.getTime() - 1.5 * 60 * 60 * 1000), status: 'read' },
        { id: 'm3-3', text: 'Are you free this weekend for a birthday dinner?', sender: 'them', timestamp: new Date(now.getTime() - 30 * 60 * 1000), status: 'read' },
      ],
    },
    {
      id: 'conv-4',
      contactName: 'James Wright',
      avatarInitials: 'JW',
      isOnline: false,
      unreadCount: 0,
      lastActivity: new Date(now.getTime() - 24 * 60 * 60 * 1000),
      messages: [
        { id: 'm4-1', text: 'The project deadline is next Friday.', sender: 'them', timestamp: new Date(now.getTime() - 26 * 60 * 60 * 1000), status: 'read' },
        { id: 'm4-2', text: 'Got it, I\'ll have my part done by Wednesday.', sender: 'me', timestamp: new Date(now.getTime() - 25 * 60 * 60 * 1000), status: 'read' },
        { id: 'm4-3', text: 'Sounds good. Let me know if you need anything.', sender: 'them', timestamp: new Date(now.getTime() - 24 * 60 * 60 * 1000), status: 'read' },
      ],
    },
  ]
}

// ============================================================
// HELPERS
// ============================================================

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays}d ago`
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function formatMessageTime(date: Date): string {
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

function shouldShowDateSeparator(current: Date, previous: Date | null): boolean {
  if (!previous) return true
  return current.toDateString() !== previous.toDateString()
}

function formatDateSeparator(date: Date): string {
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  if (date.toDateString() === today.toDateString()) return 'Today'
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
}

// ============================================================
// ERROR BOUNDARY
// ============================================================

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-sm text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============================================================
// SUB-COMPONENTS
// ============================================================

function MessageStatusIcon({ status }: { status: Message['status'] }) {
  switch (status) {
    case 'sending':
      return <Clock className="h-3 w-3 text-muted-foreground" />
    case 'sent':
      return <HiCheck className="h-3 w-3 text-muted-foreground" />
    case 'delivered':
      return <CheckCheck className="h-3 w-3 text-muted-foreground" />
    case 'read':
      return <CheckCheck className="h-3 w-3 text-blue-400" />
    case 'failed':
      return <HiExclamationCircle className="h-3 w-3 text-red-500" />
    default:
      return null
  }
}

function Avatar({ initials, isOnline, size = 'md' }: { initials: string; isOnline?: boolean; size?: 'sm' | 'md' | 'lg' }) {
  const sizeClasses = size === 'sm' ? 'h-8 w-8 text-xs' : size === 'lg' ? 'h-12 w-12 text-base' : 'h-10 w-10 text-sm'
  return (
    <div className="relative flex-shrink-0">
      <div className={cn('rounded-full bg-accent flex items-center justify-center font-mono font-semibold tracking-wide text-foreground', sizeClasses)}>
        {initials}
      </div>
      {isOnline !== undefined && (
        <div className={cn('absolute bottom-0 right-0 rounded-full border-2 border-background', isOnline ? 'bg-green-500' : 'bg-muted-foreground', size === 'sm' ? 'h-2.5 w-2.5' : 'h-3 w-3')} />
      )}
    </div>
  )
}

function TypingIndicator() {
  return (
    <div className="flex items-end gap-2 px-4 pb-2">
      <div className="bg-secondary rounded-sm rounded-bl-none px-4 py-3 flex gap-1 items-center">
        <span className="block h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '0ms' }} />
        <span className="block h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '150ms' }} />
        <span className="block h-1.5 w-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
    </div>
  )
}

function EmptyConversations({ onNewChat }: { onNewChat: () => void }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
      <div className="h-16 w-16 rounded-full bg-accent flex items-center justify-center mb-4">
        <HiChatBubbleLeftRight className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold tracking-wide mb-2">Start your first conversation</h3>
      <p className="text-sm text-muted-foreground mb-6 max-w-xs">Send messages and get AI-powered smart reply suggestions to keep the conversation flowing.</p>
      <Button onClick={onNewChat} className="rounded-sm tracking-wide">
        <HiPlus className="h-4 w-4 mr-2" />
        New Chat
      </Button>
    </div>
  )
}

function ConversationCard({
  conversation,
  onSelect,
}: {
  conversation: Conversation
  onSelect: () => void
}) {
  const lastMessage = conversation.messages.length > 0 ? conversation.messages[conversation.messages.length - 1] : null
  const preview = lastMessage ? (lastMessage.sender === 'me' ? `You: ${lastMessage.text}` : lastMessage.text) : 'No messages yet'
  const truncated = preview.length > 45 ? preview.slice(0, 45) + '...' : preview

  return (
    <button onClick={onSelect} className="w-full flex items-center gap-3 px-4 py-3 hover:bg-accent/50 transition-colors text-left border-b border-border">
      <Avatar initials={conversation.avatarInitials} isOnline={conversation.isOnline} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold tracking-wide truncate">{conversation.contactName}</span>
          <span className="text-xs font-mono text-muted-foreground flex-shrink-0 ml-2">
            {formatRelativeTime(conversation.lastActivity)}
          </span>
        </div>
        <div className="flex items-center justify-between mt-0.5">
          <span className="text-xs text-muted-foreground truncate">{truncated}</span>
          {conversation.unreadCount > 0 && (
            <Badge className="ml-2 h-5 min-w-[20px] flex items-center justify-center text-[10px] rounded-full bg-blue-500 text-white border-none">
              {conversation.unreadCount}
            </Badge>
          )}
        </div>
      </div>
    </button>
  )
}

function MessageBubble({
  message,
  onRetry,
}: {
  message: Message
  onRetry?: () => void
}) {
  const isMe = message.sender === 'me'

  return (
    <div className={cn('flex px-4 mb-1', isMe ? 'justify-end' : 'justify-start')}>
      <div className={cn('max-w-[75%] relative group')}>
        <div className={cn('px-3 py-2 text-sm leading-relaxed', isMe ? 'bg-primary text-primary-foreground rounded-sm rounded-br-none' : 'bg-secondary text-secondary-foreground rounded-sm rounded-bl-none')}>
          {message.text}
        </div>
        <div className={cn('flex items-center gap-1 mt-0.5', isMe ? 'justify-end' : 'justify-start')}>
          <span className="text-[10px] font-mono text-muted-foreground">
            {formatMessageTime(message.timestamp)}
          </span>
          {isMe && <MessageStatusIcon status={message.status} />}
        </div>
        {message.status === 'failed' && onRetry && (
          <button onClick={onRetry} className="text-[10px] text-red-400 hover:text-red-300 mt-0.5 block text-right w-full tracking-wide">
            Retry
          </button>
        )}
      </div>
    </div>
  )
}

function SmartReplyChips({
  suggestions,
  onSelect,
  onDismiss,
}: {
  suggestions: SmartSuggestion[]
  onSelect: (text: string) => void
  onDismiss: () => void
}) {
  if (!Array.isArray(suggestions) || suggestions.length === 0) return null

  return (
    <div className="px-4 py-2 border-t border-border bg-card">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Smart Replies</span>
        <button onClick={onDismiss} className="text-[10px] text-muted-foreground hover:text-foreground tracking-wide">Dismiss</button>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {suggestions.map((s) => (
          <button
            key={s?.id ?? Math.random()}
            onClick={() => onSelect(s?.text ?? '')}
            className="flex-shrink-0 border border-border bg-accent/50 hover:bg-accent text-accent-foreground text-xs px-3 py-1.5 rounded-sm transition-colors tracking-wide"
            title={s?.tone ? `Tone: ${s.tone}` : undefined}
          >
            {s?.text ?? ''}
          </button>
        ))}
      </div>
    </div>
  )
}

function AgentInfoPanel({ activeAgentId }: { activeAgentId: string | null }) {
  return (
    <div className="px-4 py-3 border-t border-border bg-card">
      <div className="flex items-center gap-2">
        <div className={cn('h-2 w-2 rounded-full flex-shrink-0', activeAgentId ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground')} />
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Chat Assistant Agent</span>
        <span className="text-[10px] font-mono text-muted-foreground ml-auto">{activeAgentId ? 'Processing...' : 'Ready'}</span>
      </div>
      <p className="text-[10px] text-muted-foreground mt-1">Generates smart reply suggestions based on conversation context.</p>
    </div>
  )
}

// ============================================================
// MAIN PAGE
// ============================================================

export default function Page() {
  // View state
  const [currentView, setCurrentView] = useState<'list' | 'chat'>('list')
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  // Data state
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [inputText, setInputText] = useState('')

  // Smart reply state
  const [suggestions, setSuggestions] = useState<SmartSuggestion[]>([])
  const [smartReplyLoading, setSmartReplyLoading] = useState(false)
  const [smartReplyError, setSmartReplyError] = useState<string | null>(null)

  // Typing indicator
  const [isTyping, setIsTyping] = useState(false)

  // Agent activity
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Sample data toggle
  const [sampleDataOn, setSampleDataOn] = useState(false)

  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Initialize with empty state
  useEffect(() => {
    if (sampleDataOn) {
      setConversations(createSampleConversations())
    } else {
      setConversations([])
      setCurrentView('list')
      setActiveConversationId(null)
    }
  }, [sampleDataOn])

  // Scroll to bottom when messages change
  const activeConversation = useMemo(() => {
    return conversations.find((c) => c.id === activeConversationId) ?? null
  }, [conversations, activeConversationId])

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [activeConversation?.messages?.length, isTyping])

  // Filtered conversations
  const filteredConversations = useMemo(() => {
    const sorted = [...conversations].sort((a, b) => b.lastActivity.getTime() - a.lastActivity.getTime())
    if (!searchQuery.trim()) return sorted
    return sorted.filter((c) => c.contactName.toLowerCase().includes(searchQuery.toLowerCase()))
  }, [conversations, searchQuery])

  // Open conversation
  const openConversation = useCallback((id: string) => {
    setActiveConversationId(id)
    setCurrentView('chat')
    setSuggestions([])
    setSmartReplyError(null)
    setInputText('')
    // Clear unread
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
    )
  }, [])

  // Go back to list
  const goBack = useCallback(() => {
    setCurrentView('list')
    setActiveConversationId(null)
    setSuggestions([])
    setSmartReplyError(null)
    setInputText('')
    setIsTyping(false)
  }, [])

  // Create new chat
  const createNewChat = useCallback(() => {
    const name = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)]
    const newConv: Conversation = {
      id: `conv-${Date.now()}`,
      contactName: name,
      avatarInitials: getInitials(name),
      messages: [],
      unreadCount: 0,
      isOnline: Math.random() > 0.4,
      lastActivity: new Date(),
    }
    setConversations((prev) => [newConv, ...prev])
    openConversation(newConv.id)
  }, [openConversation])

  // Send message
  const sendMessage = useCallback(() => {
    if (!inputText.trim() || !activeConversationId) return

    const msgId = `msg-${Date.now()}`
    const newMsg: Message = {
      id: msgId,
      text: inputText.trim(),
      sender: 'me',
      timestamp: new Date(),
      status: 'sending',
    }

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversationId
          ? { ...c, messages: [...c.messages, newMsg], lastActivity: new Date() }
          : c
      )
    )
    setInputText('')
    setSuggestions([])
    setSmartReplyError(null)

    // Simulate status progression
    setTimeout(() => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversationId
            ? {
                ...c,
                messages: c.messages.map((m) => (m.id === msgId ? { ...m, status: 'sent' as const } : m)),
              }
            : c
        )
      )
    }, 500)

    setTimeout(() => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversationId
            ? {
                ...c,
                messages: c.messages.map((m) => (m.id === msgId ? { ...m, status: 'delivered' as const } : m)),
              }
            : c
        )
      )
    }, 1200)

    // Simulate typing and auto-reply
    const replyDelay = 2000 + Math.random() * 1500
    setTimeout(() => {
      setIsTyping(true)
    }, 1500)

    setTimeout(() => {
      setIsTyping(false)
      const replyText = AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)]
      const replyMsg: Message = {
        id: `msg-${Date.now()}-reply`,
        text: replyText,
        sender: 'them',
        timestamp: new Date(),
        status: 'read',
      }
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversationId
            ? {
                ...c,
                messages: [
                  ...c.messages.map((m) => (m.id === msgId ? { ...m, status: 'read' as const } : m)),
                  replyMsg,
                ],
                lastActivity: new Date(),
              }
            : c
        )
      )
    }, replyDelay + 1500)
  }, [inputText, activeConversationId])

  // Retry failed message
  const retryMessage = useCallback((msgId: string) => {
    if (!activeConversationId) return
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversationId
          ? {
              ...c,
              messages: c.messages.map((m) => (m.id === msgId ? { ...m, status: 'sending' as const } : m)),
            }
          : c
      )
    )
    setTimeout(() => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversationId
            ? {
                ...c,
                messages: c.messages.map((m) => (m.id === msgId ? { ...m, status: 'delivered' as const } : m)),
              }
            : c
        )
      )
    }, 1000)
  }, [activeConversationId])

  // Smart reply
  const handleSmartReply = useCallback(async () => {
    if (!activeConversation || smartReplyLoading) return

    const recentMessages = (activeConversation.messages ?? []).slice(-10)
    if (recentMessages.length === 0) {
      setSmartReplyError('No conversation context to analyze.')
      return
    }

    const context = recentMessages
      .map((m) => `${m.sender === 'me' ? 'Me' : activeConversation.contactName}: ${m.text}`)
      .join('\n')

    setSmartReplyLoading(true)
    setSmartReplyError(null)
    setSuggestions([])
    setActiveAgentId(AGENT_ID)

    try {
      const result = await callAIAgent(
        `Here is the recent conversation:\n${context}\n\nGenerate 3 smart reply suggestions with different tones.`,
        AGENT_ID
      )

      setActiveAgentId(null)

      if (result.success) {
        let parsed = result?.response?.result
        // If result is a string, try to parse it
        if (typeof parsed === 'string') {
          try {
            parsed = JSON.parse(parsed)
          } catch {
            // leave as-is
          }
        }
        const sug = parsed?.suggestions
        if (Array.isArray(sug) && sug.length > 0) {
          setSuggestions(sug.slice(0, 3).map((s: any, i: number) => ({
            id: s?.id ?? i,
            text: s?.text ?? '',
            tone: s?.tone ?? '',
          })))
        } else {
          setSmartReplyError('No suggestions were generated. Try again.')
        }
      } else {
        setSmartReplyError(result?.error ?? 'Failed to generate suggestions.')
      }
    } catch {
      setActiveAgentId(null)
      setSmartReplyError('Network error. Please try again.')
    } finally {
      setSmartReplyLoading(false)
    }
  }, [activeConversation, smartReplyLoading])

  // Select smart reply chip
  const selectSuggestion = useCallback((text: string) => {
    setInputText(text)
    setSuggestions([])
    inputRef.current?.focus()
  }, [])

  // Dismiss suggestions
  const dismissSuggestions = useCallback(() => {
    setSuggestions([])
  }, [])

  // Handle input change (dismiss suggestions on manual typing)
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value)
    if (suggestions.length > 0 && e.target.value !== inputText) {
      // Keep suggestions visible so user can still tap them
    }
  }, [suggestions.length, inputText])

  // Handle Enter key
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }, [sendMessage])

  // ============================================================
  // RENDER: Conversations List
  // ============================================================
  function renderConversationsList() {
    return (
      <div className="flex flex-col h-screen bg-background">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card sticky top-0 z-10">
          <h1 className="text-lg font-semibold tracking-wide font-sans">SimpleChat</h1>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Sample Data</span>
              <Switch checked={sampleDataOn} onCheckedChange={setSampleDataOn} />
            </div>
            <Button variant="ghost" size="icon" onClick={createNewChat} className="h-8 w-8 rounded-sm">
              <HiPlus className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="px-4 py-2 border-b border-border bg-card">
          <div className="relative">
            <HiMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search conversations..."
              className="pl-9 h-9 text-sm bg-background border-border rounded-sm tracking-wide"
            />
          </div>
        </div>

        {/* Conversation List */}
        {filteredConversations.length === 0 && conversations.length === 0 ? (
          <EmptyConversations onNewChat={createNewChat} />
        ) : filteredConversations.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-sm text-muted-foreground tracking-wide">No conversations match your search.</p>
          </div>
        ) : (
          <ScrollArea className="flex-1">
            <div>
              {filteredConversations.map((conv) => (
                <ConversationCard key={conv.id} conversation={conv} onSelect={() => openConversation(conv.id)} />
              ))}
            </div>
          </ScrollArea>
        )}

        {/* Agent Info */}
        <AgentInfoPanel activeAgentId={activeAgentId} />
      </div>
    )
  }

  // ============================================================
  // RENDER: Chat Interface
  // ============================================================
  function renderChatInterface() {
    if (!activeConversation) return null

    const messages = Array.isArray(activeConversation.messages) ? activeConversation.messages : []

    return (
      <div className="flex flex-col h-screen bg-background">
        {/* Chat Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card sticky top-0 z-10">
          <Button variant="ghost" size="icon" onClick={goBack} className="h-8 w-8 rounded-sm flex-shrink-0">
            <HiArrowLeft className="h-5 w-5" />
          </Button>
          <Avatar initials={activeConversation.avatarInitials} isOnline={activeConversation.isOnline} size="sm" />
          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-semibold tracking-wide truncate">{activeConversation.contactName}</h2>
            <p className="text-[10px] text-muted-foreground tracking-wide">
              {activeConversation.isOnline ? 'Online' : 'Offline'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Sample Data</span>
            <Switch checked={sampleDataOn} onCheckedChange={setSampleDataOn} />
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto py-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center px-6">
              <div className="h-12 w-12 rounded-full bg-accent flex items-center justify-center mb-3">
                <HiChatBubbleLeftRight className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground tracking-wide">No messages yet. Say hello!</p>
            </div>
          )}
          {messages.map((msg, idx) => {
            const prevMsg = idx > 0 ? messages[idx - 1] : null
            const showDate = shouldShowDateSeparator(msg.timestamp, prevMsg?.timestamp ?? null)

            return (
              <React.Fragment key={msg.id}>
                {showDate && (
                  <div className="flex justify-center my-3">
                    <span className="text-[10px] font-mono text-muted-foreground bg-accent/50 px-3 py-1 rounded-sm tracking-wide">
                      {formatDateSeparator(msg.timestamp)}
                    </span>
                  </div>
                )}
                <MessageBubble
                  message={msg}
                  onRetry={msg.status === 'failed' ? () => retryMessage(msg.id) : undefined}
                />
              </React.Fragment>
            )
          })}

          {isTyping && <TypingIndicator />}
          <div ref={messagesEndRef} />
        </div>

        {/* Smart Reply Error */}
        {smartReplyError && (
          <div className="px-4 py-2 border-t border-border bg-card">
            <p className="text-xs text-red-400 tracking-wide">{smartReplyError}</p>
          </div>
        )}

        {/* Smart Reply Chips */}
        <SmartReplyChips
          suggestions={suggestions}
          onSelect={selectSuggestion}
          onDismiss={dismissSuggestions}
        />

        {/* Input Bar */}
        <div className="flex items-center gap-2 px-4 py-3 border-t border-border bg-card sticky bottom-0">
          <Input
            ref={inputRef}
            value={inputText}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="flex-1 h-10 text-sm bg-background border-border rounded-sm tracking-wide"
          />
          <Button
            variant="ghost"
            size="icon"
            onClick={handleSmartReply}
            disabled={smartReplyLoading || messages.length === 0}
            className="h-10 w-10 rounded-sm flex-shrink-0"
            title="Smart Reply"
          >
            {smartReplyLoading ? (
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            ) : (
              <HiSparkles className="h-5 w-5 text-muted-foreground hover:text-foreground" />
            )}
          </Button>
          <Button
            size="icon"
            onClick={sendMessage}
            disabled={!inputText.trim()}
            className="h-10 w-10 rounded-sm flex-shrink-0"
          >
            <HiPaperAirplane className="h-5 w-5" />
          </Button>
        </div>
      </div>
    )
  }

  // ============================================================
  // MAIN RENDER
  // ============================================================

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground max-w-lg mx-auto border-x border-border">
        {currentView === 'list' ? renderConversationsList() : renderChatInterface()}
      </div>
    </ErrorBoundary>
  )
}
