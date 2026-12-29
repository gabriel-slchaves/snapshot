'use client'

import { motion } from 'framer-motion'
import { 
  MessageSquare, 
  ClipboardList, 
  Database, 
  Calendar,
  Clock,
  UserCheck,
  CalendarCheck,
  Send,
  FileText,
  Users
} from 'lucide-react'

const steps = [
  {
    number: '01',
    icon: MessageSquare,
    title: 'Identificação de intenção',
    description: 'O agente entende se o paciente quer marcar, remarcar, confirmar ou tirar uma dúvida administrativa.',
  },
  {
    number: '02',
    icon: ClipboardList,
    title: 'Coleta de dados',
    description: 'Solicita informações essenciais de forma natural e progressiva.',
  },
  {
    number: '03',
    icon: Database,
    title: 'Consulta de contexto',
    description: 'Usa RAG para acessar regras da clínica, especialidades, convênios, preparos e duração dos procedimentos.',
  },
  {
    number: '04',
    icon: Calendar,
    title: 'Verificação de agenda',
    description: 'Consulta slots disponíveis na agenda integrada.',
  },
  {
    number: '05',
    icon: Clock,
    title: 'Oferta de horários',
    description: 'Apresenta opções compatíveis com as regras da clínica.',
  },
  {
    number: '06',
    icon: UserCheck,
    title: 'Confirmação do paciente',
    description: 'Valida a escolha antes de executar.',
  },
  {
    number: '07',
    icon: CalendarCheck,
    title: 'Agendamento',
    description: 'Cria o evento diretamente no Google Calendar.',
  },
  {
    number: '08',
    icon: Send,
    title: 'Instruções e confirmação',
    description: 'Envia dados do agendamento e orientações necessárias.',
  },
  {
    number: '09',
    icon: FileText,
    title: 'Registro auditável',
    description: 'Armazena o histórico da operação.',
  },
  {
    number: '10',
    icon: Users,
    title: 'Escalonamento inteligente',
    description: 'Encaminha casos complexos para atendimento humano.',
  },
]

export default function HowItWorksSection() {
  return (
    <section id="como-funciona" className="relative py-24 lg:py-32 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-muted/20 to-background" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-balance">
            Da primeira mensagem ao{' '}
            <span className="text-[#23D972]">agendamento confirmado.</span>
          </h2>
        </motion.div>

        {/* Timeline */}
        <div className="relative">
          {/* Vertical Line */}
          <div className="absolute left-4 lg:left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-[#23D972]/30 to-transparent lg:-translate-x-px" />

          <div className="space-y-8 lg:space-y-12">
            {steps.map((step, index) => (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: index * 0.05 }}
                className={`relative flex items-start gap-6 lg:gap-12 ${
                  index % 2 === 0 ? 'lg:flex-row' : 'lg:flex-row-reverse'
                }`}
              >
                {/* Number Badge */}
                <div className="absolute left-0 lg:left-1/2 lg:-translate-x-1/2 z-10">
                  <div className="w-8 h-8 rounded-full bg-background border-2 border-[#23D972]/50 flex items-center justify-center">
                    <span className="text-xs font-mono text-[#23D972]">{step.number}</span>
                  </div>
                </div>

                {/* Content Card */}
                <div className={`ml-12 lg:ml-0 lg:w-1/2 ${index % 2 === 0 ? 'lg:pr-16' : 'lg:pl-16'}`}>
                  <div className="glass-card rounded-2xl p-6 hover:border-[#23D972]/20 transition-colors group">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-[#23D972]/10 flex items-center justify-center shrink-0 group-hover:bg-[#23D972]/20 transition-colors">
                        <step.icon className="w-6 h-6 text-[#23D972]" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold mb-1">{step.title}</h3>
                        <p className="text-muted-foreground text-sm">{step.description}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Spacer for alternating layout */}
                <div className="hidden lg:block lg:w-1/2" />
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
