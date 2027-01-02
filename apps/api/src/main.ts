import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { errosEmPortugues } from './common/validacao';
import { caixaPlano } from './common/plano';
import { cabecalhosSeguranca, limiteDePedidos } from './common/protecao';
import { FiltroDeFalhas, ligarCadernoDeFalhas, vigiarChamadas } from './diagnostico/falhas';
import { PrismaService } from './prisma/prisma.service';
import { PushService } from './push/push';

// Rede de segurança: um erro solto em segundo plano (ex.: o banco piscou) vira aviso no log, não derruba o motor.
process.on('unhandledRejection', (motivo) => {
  console.error('[motor] erro solto em segundo plano:', motivo instanceof Error ? motivo.message : motivo);
});

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Cada pedido ganha uma caixa onde o AuthGuard guarda o plano (usada no PDF: marca d'água e logos).
  // "X-Previa: 1" marca o pedido como pré-visualização do documento (ver emPrevia).
  app.use((req: { headers: Record<string, unknown>; originalUrl?: string; url?: string }, _res: unknown, next: () => void) => caixaPlano.run({ previa: req.headers['x-previa'] === '1', rota: String(req.originalUrl ?? req.url ?? '') }, next));
  app.useBodyParser('json', { limit: '1mb' }); // o desenho da assinatura vem como imagem
  app.set('trust proxy', 1); // IP real de quem assina, atrás do servidor de hospedagem
  app.disable('x-powered-by');
  // Liberação do site vem antes do limite de tentativas: assim o aviso "espere 5 minutos" chega ao navegador.
  // WEB_ORIGIN aceita mais de um endereço separado por vírgula (o primeiro é o usado nos QR codes).
  const origens = (process.env.WEB_ORIGIN ?? 'http://localhost:3000').split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean);
  app.enableCors({ origin: origens });
  // Proteção contra invasão: cabeçalhos de segurança e limite de tentativas (ver common/protecao.ts).
  app.use(cabecalhosSeguranca);
  app.use(limiteDePedidos);
  // Diagnóstico do Painel ADM: anota os erros que os clientes viram e as chamadas do Asaas e das tarefas agendadas.
  ligarCadernoDeFalhas(app.get(PrismaService), app.get(PushService));
  app.use(vigiarChamadas);
  app.useGlobalFilters(new FiltroDeFalhas(app.get(HttpAdapterHost).httpAdapter));
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, exceptionFactory: errosEmPortugues }));
  await app.listen(process.env.PORT ?? 3001);
}

bootstrap();
