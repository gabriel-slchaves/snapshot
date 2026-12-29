'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Database, CheckCircle2, Calendar, Send, Bot, User } from 'lucide-react'
import dynamic from 'next/dynamic'

const CalendarDemo = dynamic(() => import('@/components/demo/CalendarDemo'), {
  ssr: false,
  loading: () => (
    <div className="h-[400px] glass-card rounded-2xl flex items-center justify-center">
      <div className="w-12 h-12 border-2 border-[#23D972]/30 border-t-[#23D972] rounded-full animate-spin" />
    </div>
  ),
})

const chatMessages = [
  { role: 'patient' as const, message: 'Olá, gostaria de marcar uma consulta com dermatologista.', delay: 0 },
  { role: 'agent' as const, message: 'Claro. Você prefere atendimento particular ou convênio?', delay: 1000 },
  { role: 'patient' as const, message: 'Particular.', delay: 2000 },
  { role: 'agent' as const, message: 'Encontrei horários disponíveis na terça às 14h30 e quinta às 10h. Qual prefere?', delay: 3000 },
  { role: 'patient' as const, message: 'Quinta às 10h.', delay: 4000 },
  { role: 'agent' as const, message: 'Perfeito. Sua consulta foi agendada. Enviarei as instruções agora.', delay: 5000, isSuccess: true },
]

const statusCards = [
  { icon: Database, label: 'Contexto consultado', delay: 3200 },
  { icon: CheckCircle2, label: 'Slot validado', delay: 4200 },
  { icon: Calendar, label: 'Evento criado', delay: 5200 },
  { icon: Send, label: 'Confirmação enviada', delay: 5500 },
]

export default function ProductDemoSection() {
  const [visibleMessages, setVisibleMessages] = useState<number[]>([])
  const [visibleCards, setVisibleCards] = useState<number[]>([])
  const [showCalendarEvent, setShowCalendarEvent] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [hasStarted, setHasStarted] = useState(false)

  const startDemo = () => {
    if (isPlaying) return
    
    setIsPlaying(true)
    setHasStarted(true)
    setVisibleMessages([])
    setVisibleCards([])
    setShowCalendarEvent(false)

    chatMessages.forEach((msg, index) => {
      setTimeout(() => {
        setVisibleMessages(prev => [...prev, index])
        if (msg.isSuccess) {
          setShowCalendarEvent(true)
        }
      }, msg.delay)
    })

    statusCards.forEach((card, index) => {
      setTimeout(() => {
        setVisibleCards(prev => [...prev, index])
      }, card.delay)
    })

    setTimeout(() => {
      setIsPlaying(false)
    }, 6000)
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      startDemo()
    }, 1000)
    return () => clearTimeout(timer)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <section id="demo" className="relative py-24 lg:py-32 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-muted/10 to-background" />
      
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-balance">
            Veja o <span className="text-[#23D972]">ClinicCortex</span> em ação
          </h2>
          <p className="mt-6 text-lg text-muted-foreground">
            Da conversa ao agendamento em segundos.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-8 items-start">
          {/* Chat Simulation */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="glass-card rounded-2xl p-6 h-[500px] flex flex-col"
          >
            <div className="flex items-center justify-between mb-4 pb-4 border-b border-border/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#23D972]/10 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-[#23D972]" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm">ClinicCortex</h3>
                  <span className="text-xs text-muted-foreground">Agente Operacional</span>
                </div>
              </div>
              <button
                onClick={startDemo}
                disabled={isPlaying}
                className="px-3 py-1.5 text-xs font-medium bg-[#23D972]/10 text-[#23D972] rounded-lg hover:bg-[#23D972]/20 transition-colors disabled:opacity-50"
              >
                {isPlaying ? 'Executando...' : hasStarted ? 'Repetir' : 'Iniciar'}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-2">
              <AnimatePresence>
                {chatMessages.map((msg, index) => (
                  visibleMessages.includes(index) && (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                      className={`flex ${msg.role === 'patient' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`flex items-start gap-2 max-w-[85%] ${msg.role === 'patient' ? 'flex-row-reverse' : ''}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                          msg.role === 'patient' 
                            ? 'bg-muted' 
                            : 'bg-[#23D972]/10'
                        }`}>
                          {msg.role === 'patient' ? (
                            <User className="w-4 h-4 text-muted-foreground" />
                          ) : (
                            <Bot className="w-4 h-4 text-[#23D972]" />
                          )}
                        </div>
                        <div className={`rounded-2xl px-4 py-2.5 ${
                          msg.role === 'patient'
                            ? 'bg-[#23D972] text-[#012611]'
                            : msg.isSuccess
                              ? 'bg-[#23D972]/10 border border-[#23D972]/30'
                              : 'bg-muted'
                        }`}>
                          <p className="text-sm">{msg.message}</p>
                        </div>
                      </div>
                    </motion.div>
                  )
                ))}
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Calendar + Status Cards */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="space-y-4"
          >
            <CalendarDemo showEvent={showCalendarEvent} />
            
            <div className="grid grid-cols-2 gap-3">
              <AnimatePresence>
                {statusCards.map((card, index) => (
                  visibleCards.includes(index) && (
                    <motion.div
                      key={card.label}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.3 }}
                      className="glass-card rounded-xl px-4 py-3 flex items-center gap-3"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#23D972]/10 flex items-center justify-center">
                        <card.icon className="w-4 h-4 text-[#23D972]" />
                      </div>
                      <span className="text-sm font-medium">{card.label}</span>
                    </motion.div>
                  )
                ))}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
