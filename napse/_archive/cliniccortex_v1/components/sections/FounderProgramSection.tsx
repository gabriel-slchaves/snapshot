'use client'

import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { 
  Rocket, 
  Wrench, 
  Users, 
  Zap, 
  MessageSquare, 
  Star,
  Building2,
  Calendar,
  MessageCircle,
  ClipboardList,
  Brain,
  BarChart3,
  ArrowRight
} from 'lucide-react'

const benefits = [
  { icon: Rocket, label: 'Acesso antecipado ao MVP operacional' },
  { icon: Wrench, label: 'Configuração assistida da base contextual da clínica' },
  { icon: Users, label: 'Acompanhamento na implantação' },
  { icon: Zap, label: 'Prioridade nas próximas integrações' },
  { icon: MessageSquare, label: 'Influência no roadmap' },
  { icon: Star, label: 'Condições especiais para migração futura ao SaaS ClinicCortex' },
]

const criteria = [
  { icon: Building2, label: 'Clínica privada ou de médio porte' },
  { icon: Calendar, label: 'Uso de agenda digital ou Google Calendar' },
  { icon: MessageCircle, label: 'Volume relevante de mensagens de pacientes' },
  { icon: ClipboardList, label: 'Processo de agendamento manual ou semi-manual' },
  { icon: Brain, label: 'Interesse em automação administrativa com IA' },
  { icon: BarChart3, label: 'Disposição para acompanhar métricas de conversão' },
]

export default function FounderProgramSection() {
  return (
    <section className="relative py-24 lg:py-32 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 gradient-mesh" />
      
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#23D972]/10 border border-[#23D972]/20 mb-6">
            <Star className="w-4 h-4 text-[#23D972]" />
            <span className="text-sm font-medium text-[#23D972]">Programa Fundador</span>
          </div>
          
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-balance">
            Entre no Programa Fundador do{' '}
            <span className="text-[#23D972]">ClinicCortex.</span>
          </h2>
          <p className="mt-6 text-lg text-muted-foreground text-pretty">
            Estamos selecionando clínicas para a primeira fase de implantação assistida do ClinicCortex. 
            As clínicas fundadoras terão acesso prioritário ao agente operacional, acompanhamento próximo 
            na configuração do contexto e participação direta na evolução do produto.
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Benefits */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="glass-card rounded-2xl p-8 border-[#23D972]/20"
          >
            <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#23D972]/10 flex items-center justify-center">
                <Star className="w-4 h-4 text-[#23D972]" />
              </div>
              Benefícios
            </h3>
            <div className="space-y-4">
              {benefits.map((benefit, index) => (
                <motion.div
                  key={benefit.label}
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                  className="flex items-center gap-3"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#23D972]/10 flex items-center justify-center shrink-0">
                    <benefit.icon className="w-4 h-4 text-[#23D972]" />
                  </div>
                  <span className="text-sm">{benefit.label}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Criteria */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="glass-card rounded-2xl p-8"
          >
            <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                <ClipboardList className="w-4 h-4 text-muted-foreground" />
              </div>
              Critérios ideais
            </h3>
            <div className="space-y-4">
              {criteria.map((item, index) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                  className="flex items-center gap-3"
                >
                  <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                    <item.icon className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <span className="text-sm text-muted-foreground">{item.label}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-12 flex flex-col sm:flex-row gap-4 justify-center"
        >
          <Button
            size="lg"
            className="bg-[#23D972] text-[#012611] hover:bg-[#23D972]/90 font-medium glow-green-subtle group"
          >
            Quero participar do Programa Fundador
            <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="border-[#23D972]/30 hover:bg-[#23D972]/10 hover:border-[#23D972]/50"
          >
            Solicitar auditoria de gargalos
          </Button>
        </motion.div>
      </div>
    </section>
  )
}
