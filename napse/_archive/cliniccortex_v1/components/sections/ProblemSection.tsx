'use client'

import { motion } from 'framer-motion'
import { Clock, CalendarX, MessageCircleX, AlertTriangle, BarChart3 } from 'lucide-react'

const painPoints = [
  {
    icon: Clock,
    title: 'Resposta lenta',
    description: 'Pacientes que não recebem retorno rápido tendem a procurar outra clínica.',
  },
  {
    icon: CalendarX,
    title: 'Agenda manual',
    description: 'Recepcionistas gastam tempo copiando horários, validando disponibilidade e repetindo informações.',
  },
  {
    icon: MessageCircleX,
    title: 'Conversas abandonadas',
    description: 'Leads interessados se perdem no WhatsApp antes de concluir o agendamento.',
  },
  {
    icon: AlertTriangle,
    title: 'Erros operacionais',
    description: 'Agendamentos incorretos, ausência de preparo e remarcações mal conduzidas geram ociosidade.',
  },
  {
    icon: BarChart3,
    title: 'Falta de dados',
    description: 'A clínica não sabe onde perde pacientes, quanto tempo demora para responder ou quais horários deixam receita na mesa.',
  },
]

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.5 }
  },
}

export default function ProblemSection() {
  return (
    <section id="problema" className="relative py-24 lg:py-32 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-background" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-[#23D972]/5 rounded-full blur-3xl" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-balance">
            O problema não é falta de demanda.{' '}
            <span className="text-[#23D972]">É perda de conversão operacional.</span>
          </h2>
          <p className="mt-6 text-lg text-muted-foreground text-pretty">
            Toda clínica recebe mensagens de pacientes interessados. O problema é que muitas 
            dessas conversas não viram consulta porque dependem de resposta manual, disponibilidade 
            da recepção, checagem de agenda, validação de convênio e envio de instruções.
          </p>
        </motion.div>

        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {painPoints.map((point, index) => (
            <motion.div
              key={point.title}
              variants={itemVariants}
              className={`glass-card rounded-2xl p-6 hover:border-[#23D972]/20 transition-colors group ${
                index === 4 ? 'lg:col-span-1 md:col-span-2 lg:mx-auto lg:max-w-md' : ''
              }`}
            >
              <div className="w-12 h-12 rounded-xl bg-[#23D972]/10 flex items-center justify-center mb-4 group-hover:bg-[#23D972]/20 transition-colors">
                <point.icon className="w-6 h-6 text-[#23D972]" />
              </div>
              <h3 className="text-xl font-semibold mb-2">{point.title}</h3>
              <p className="text-muted-foreground">{point.description}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
