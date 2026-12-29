'use client'

import { motion } from 'framer-motion'
import { X, Check } from 'lucide-react'

const comparisons = [
  {
    chatbots: 'Respondem perguntas genéricas.',
    cortex: 'Executa tarefas administrativas completas.',
  },
  {
    chatbots: 'Passam recados para a recepção.',
    cortex: 'Agenda, confirma e registra.',
  },
  {
    chatbots: 'Dependem de fluxos rígidos.',
    cortex: 'Consulta contexto real via RAG.',
  },
  {
    chatbots: 'Geram mais mensagens para a equipe.',
    cortex: 'Reduz carga operacional.',
  },
  {
    chatbots: 'Não entendem regras específicas.',
    cortex: 'Opera com regras, convênios, profissionais e horários da clínica.',
  },
  {
    chatbots: 'Medem conversa.',
    cortex: 'Mede consulta agendada, resposta, conversão e ociosidade.',
  },
]

export default function ComparisonSection() {
  return (
    <section className="relative py-24 lg:py-32 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 gradient-mesh opacity-30" />
      
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-balance">
            Chatbots respondem.{' '}
            <span className="text-[#23D972]">ClinicCortex opera.</span>
          </h2>
        </motion.div>

        {/* Comparison Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="glass-card rounded-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="grid grid-cols-2 bg-muted/30">
            <div className="px-6 py-4 border-r border-border/50">
              <span className="text-sm font-medium text-muted-foreground">Chatbots comuns</span>
            </div>
            <div className="px-6 py-4">
              <span className="text-sm font-semibold text-[#23D972]">ClinicCortex</span>
            </div>
          </div>

          {/* Rows */}
          {comparisons.map((row, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -10 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className="grid grid-cols-2 border-t border-border/50"
            >
              <div className="px-6 py-5 border-r border-border/50 flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-destructive/10 flex items-center justify-center shrink-0 mt-0.5">
                  <X className="w-3 h-3 text-destructive" />
                </div>
                <p className="text-sm text-muted-foreground">{row.chatbots}</p>
              </div>
              <div className="px-6 py-5 flex items-start gap-3 bg-[#23D972]/[0.02]">
                <div className="w-5 h-5 rounded-full bg-[#23D972]/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-3 h-3 text-[#23D972]" />
                </div>
                <p className="text-sm">{row.cortex}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
