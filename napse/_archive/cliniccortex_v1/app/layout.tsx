import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ 
  subsets: ['latin'],
  variable: '--font-inter'
})

export const metadata: Metadata = {
  title: 'ClinicCortex | Agente Operacional de IA para Clínicas',
  description: 'Transforme conversas em consultas agendadas com um Agente Operacional de IA. O ClinicCortex entende o contexto da sua clínica, consulta regras internas, verifica disponibilidade e executa agendamentos diretamente no Google Calendar.',
  keywords: ['IA', 'clínica', 'agendamento', 'automação', 'saúde', 'Google Calendar', 'chatbot', 'RAG'],
  authors: [{ name: 'ClinicCortex' }],
  openGraph: {
    title: 'ClinicCortex | Agente Operacional de IA para Clínicas',
    description: 'Transforme conversas em consultas agendadas com um Agente Operacional de IA.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ClinicCortex | Agente Operacional de IA para Clínicas',
    description: 'Transforme conversas em consultas agendadas com um Agente Operacional de IA.',
  },
}

export const viewport: Viewport = {
  themeColor: '#012611',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-BR" className="bg-background">
      <body className={`${inter.variable} font-sans antialiased`}>
        {children}
      </body>
    </html>
  )
}
