'use client'

import { motion } from 'framer-motion'
import dynamic from 'next/dynamic'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ArrowRight, Calendar, MessageSquare, Brain, CheckCircle2 } from 'lucide-react'

const NeuralSphere = dynamic(() => import('@/components/three/NeuralSphere'), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="w-64 h-64 rounded-full bg-[#23D972]/5 animate-pulse" />
    </div>
  ),
})

const floatingCards = [
  { icon: MessageSquare, label: 'Mensagem recebida', delay: 0 },
  { icon: Brain, label: 'Contexto consultado', delay: 0.2 },
  { icon: Calendar, label: 'Horário encontrado', delay: 0.4 },
  { icon: CheckCircle2, label: 'Consulta agendada', delay: 0.6 },
]

export default function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20">
      {/* Background Effects */}
      <div className="absolute inset-0 gradient-mesh" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background" />
      
      {/* Grid Pattern */}
      <div 
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
          backgroundSize: '60px 60px'
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-8 items-center">
          {/* Left Content */}
          <div className="text-center lg:text-left">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Badge 
                variant="outline" 
                className="mb-6 px-4 py-1.5 border-[#23D972]/30 bg-[#23D972]/5 text-[#23D972] text-xs font-medium"
              >
                Programa Fundador • MVP Operacional em desenvolvimento estratégico
              </Badge>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight tracking-tight text-balance"
            >
              Transforme conversas em{' '}
              <span className="text-[#23D972] text-glow-green">consultas agendadas</span>{' '}
              com um Agente Operacional de IA.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mt-6 text-lg text-muted-foreground max-w-xl mx-auto lg:mx-0 text-pretty"
            >
              O ClinicCortex entende o contexto da sua clínica, consulta regras internas, 
              verifica disponibilidade e executa agendamentos diretamente no Google Calendar 
              — começando pela agenda, evoluindo para o sistema operacional completo da clínica.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="mt-8 flex flex-col sm:flex-row gap-4 justify-center lg:justify-start"
            >
              <Button
                size="lg"
                className="bg-[#23D972] text-[#012611] hover:bg-[#23D972]/90 font-medium glow-green-subtle group"
              >
                Solicitar demonstração operacional
                <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-[#23D972]/30 hover:bg-[#23D972]/10 hover:border-[#23D972]/50"
              >
                Entrar na lista de clínicas fundadoras
              </Button>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="mt-4 text-sm text-muted-foreground"
            >
              Primeira versão focada em agendamento, confirmação e remarcação assistida por IA.
            </motion.p>
          </div>

          {/* Right Content - 3D Sphere */}
          <div className="relative h-[400px] lg:h-[500px]">
            <NeuralSphere />
            
            {/* Floating Cards */}
            {floatingCards.map((card, index) => {
              const positions = [
                { top: '10%', left: '0%' },
                { top: '30%', right: '0%' },
                { bottom: '30%', left: '5%' },
                { bottom: '10%', right: '5%' },
              ]
              const pos = positions[index]
              
              return (
                <motion.div
                  key={card.label}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, delay: 0.5 + card.delay }}
                  className="absolute glass-card px-4 py-2.5 rounded-lg flex items-center gap-3 animate-float"
                  style={{ 
                    ...pos,
                    animationDelay: `${card.delay * 2}s`
                  }}
                >
                  <div className="w-8 h-8 rounded-lg bg-[#23D972]/10 flex items-center justify-center">
                    <card.icon className="w-4 h-4 text-[#23D972]" />
                  </div>
                  <span className="text-sm font-medium text-foreground whitespace-nowrap">
                    {card.label}
                  </span>
                </motion.div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1, duration: 0.5 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
      >
        <div className="flex flex-col items-center gap-2">
          <span className="text-xs text-muted-foreground">Role para explorar</span>
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="w-5 h-8 rounded-full border border-border flex items-start justify-center p-1"
          >
            <div className="w-1 h-2 bg-[#23D972] rounded-full" />
          </motion.div>
        </div>
      </motion.div>
    </section>
  )
}
