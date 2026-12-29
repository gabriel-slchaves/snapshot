'use client'

import { motion } from 'framer-motion'
import { Brain, Database, Calendar, CheckCircle2, Plus, ArrowRight, Equal } from 'lucide-react'

const formulaSteps = [
  { icon: Brain, label: 'Entendimento de intenção' },
  { icon: Database, label: 'RAG contextual da clínica' },
  { icon: Calendar, label: 'Consulta de disponibilidade' },
  { icon: CheckCircle2, label: 'Execução no Google Calendar' },
]

export default function ValuePropositionSection() {
  return (
    <section className="relative py-24 lg:py-32 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 gradient-mesh opacity-50" />
      
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-balance">
            Um MVP com nexo causal direto:{' '}
            <span className="text-[#23D972]">contexto + agenda + execução.</span>
          </h2>
          <p className="mt-6 text-lg text-muted-foreground text-pretty">
            O ClinicCortex foi desenhado para entregar uma unidade de valor clara: 
            transformar uma intenção de agendamento em uma consulta marcada. Ele combina 
            RAG contextual, entendimento conversacional e integração com agenda para 
            operar o processo administrativo sem depender de uma interface complexa no início.
          </p>
        </motion.div>

        {/* Formula Visual */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="relative mb-20"
        >
          {/* Desktop Formula */}
          <div className="hidden lg:flex items-center justify-center gap-4">
            {formulaSteps.map((step, index) => (
              <motion.div
                key={step.label}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.15 }}
                className="flex items-center gap-4"
              >
                <div className="glass-card rounded-2xl p-6 flex flex-col items-center gap-3 min-w-[180px]">
                  <div className="w-14 h-14 rounded-xl bg-[#23D972]/10 flex items-center justify-center">
                    <step.icon className="w-7 h-7 text-[#23D972]" />
                  </div>
                  <span className="text-sm font-medium text-center">{step.label}</span>
                </div>
                {index < formulaSteps.length - 1 && (
                  <Plus className="w-6 h-6 text-[#23D972]" />
                )}
              </motion.div>
            ))}
            
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.7 }}
              className="flex items-center gap-4"
            >
              <Equal className="w-6 h-6 text-[#23D972]" />
              <div className="glass-card rounded-2xl p-6 flex flex-col items-center gap-3 border-[#23D972]/30 glow-green-subtle">
                <div className="w-14 h-14 rounded-xl bg-[#23D972]/20 flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7 text-[#23D972]" />
                </div>
                <span className="text-sm font-semibold text-[#23D972] text-center">
                  Consulta agendada
                </span>
              </div>
            </motion.div>
          </div>

          {/* Mobile Formula */}
          <div className="lg:hidden space-y-4">
            {formulaSteps.map((step, index) => (
              <motion.div
                key={step.label}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="flex items-center gap-4"
              >
                <div className="glass-card rounded-xl p-4 flex items-center gap-4 flex-1">
                  <div className="w-12 h-12 rounded-lg bg-[#23D972]/10 flex items-center justify-center shrink-0">
                    <step.icon className="w-6 h-6 text-[#23D972]" />
                  </div>
                  <span className="text-sm font-medium">{step.label}</span>
                </div>
                {index < formulaSteps.length - 1 && (
                  <ArrowRight className="w-5 h-5 text-[#23D972] rotate-90 shrink-0" />
                )}
              </motion.div>
            ))}
            
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.5 }}
              className="glass-card rounded-xl p-4 flex items-center gap-4 border-[#23D972]/30 glow-green-subtle"
            >
              <div className="w-12 h-12 rounded-lg bg-[#23D972]/20 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6 text-[#23D972]" />
              </div>
              <span className="text-sm font-semibold text-[#23D972]">Consulta agendada</span>
            </motion.div>
          </div>
        </motion.div>

        {/* Highlight Message */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <div className="inline-block glass-card rounded-2xl px-8 py-6 border-[#23D972]/20">
            <p className="text-xl lg:text-2xl font-semibold">
              {"\"Não é um chatbot que conversa. "}
              <span className="text-[#23D972]">É um agente que executa.</span>
              {'"'}
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
