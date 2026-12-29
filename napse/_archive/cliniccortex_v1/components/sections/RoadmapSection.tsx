'use client'

import { motion } from 'framer-motion'
import { Calendar, Headphones, BarChart3, Settings, Layers } from 'lucide-react'

const phases = [
  {
    phase: '1',
    icon: Calendar,
    title: 'MVP Operacional',
    description: 'Agente de IA para agendamento, remarcação, confirmação e integração com Google Calendar.',
    status: 'current',
    badge: 'Atual',
  },
  {
    phase: '2',
    icon: Headphones,
    title: 'Recepção Inteligente',
    description: 'Pré-cadastro, lembretes, instruções de preparo, dúvidas frequentes e pós-consulta.',
    status: 'next',
    badge: 'Próximo',
  },
  {
    phase: '3',
    icon: BarChart3,
    title: 'Camada de Métricas',
    description: 'Dashboard com conversão de leads, tempo de resposta, no-show, horários ociosos e produtividade.',
    status: 'roadmap',
    badge: 'Roadmap',
  },
  {
    phase: '4',
    icon: Settings,
    title: 'SaaS Operacional',
    description: 'Painel para configurar regras, fluxos, profissionais, unidades, convênios e automações.',
    status: 'roadmap',
    badge: 'Roadmap',
  },
  {
    phase: '5',
    icon: Layers,
    title: 'CortexOS',
    description: 'Sistema operacional completo para clínicas, integrando atendimento, agenda, dados, receita, retenção e performance.',
    status: 'vision',
    badge: 'Visão',
  },
]

const statusStyles = {
  current: {
    card: 'border-[#23D972]/50 bg-[#23D972]/5',
    badge: 'bg-[#23D972] text-[#012611]',
    icon: 'bg-[#23D972]/20',
  },
  next: {
    card: 'border-[#23D972]/30',
    badge: 'bg-[#23D972]/20 text-[#23D972]',
    icon: 'bg-[#23D972]/10',
  },
  roadmap: {
    card: 'border-border/50',
    badge: 'bg-muted text-muted-foreground',
    icon: 'bg-muted',
  },
  vision: {
    card: 'border-border/30 opacity-80',
    badge: 'bg-muted/50 text-muted-foreground',
    icon: 'bg-muted/50',
  },
}

export default function RoadmapSection() {
  return (
    <section id="roadmap" className="relative py-24 lg:py-32 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 gradient-mesh opacity-30" />
      
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-balance">
            Da agenda inteligente ao{' '}
            <span className="text-[#23D972]">sistema operacional da clínica.</span>
          </h2>
          <p className="mt-6 text-lg text-muted-foreground text-pretty">
            O MVP começa pelo agendamento porque é onde conversa, receita e operação se encontram. 
            A partir daí, o ClinicCortex evolui para uma camada completa de inteligência operacional.
          </p>
        </motion.div>

        {/* Timeline */}
        <div className="relative">
          {/* Connecting Line */}
          <div className="hidden lg:block absolute top-1/2 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border to-transparent" />

          <div className="grid lg:grid-cols-5 gap-6">
            {phases.map((phase, index) => {
              const styles = statusStyles[phase.status as keyof typeof statusStyles]
              
              return (
                <motion.div
                  key={phase.phase}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className={`glass-card rounded-2xl p-6 ${styles.card} relative`}
                >
                  {/* Phase Number */}
                  <div className="absolute -top-3 left-6">
                    <span className="text-xs font-mono px-2 py-1 rounded-full bg-background border border-border">
                      Fase {phase.phase}
                    </span>
                  </div>

                  {/* Badge */}
                  <div className="flex justify-end mb-4">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${styles.badge}`}>
                      {phase.badge}
                    </span>
                  </div>

                  {/* Icon */}
                  <div className={`w-12 h-12 rounded-xl ${styles.icon} flex items-center justify-center mb-4`}>
                    <phase.icon className={`w-6 h-6 ${phase.status === 'current' || phase.status === 'next' ? 'text-[#23D972]' : 'text-muted-foreground'}`} />
                  </div>

                  {/* Content */}
                  <h3 className="text-lg font-semibold mb-2">{phase.title}</h3>
                  <p className="text-sm text-muted-foreground">{phase.description}</p>
                </motion.div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
