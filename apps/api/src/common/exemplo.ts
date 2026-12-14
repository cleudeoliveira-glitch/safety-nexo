import { AsyncLocalStorage } from 'node:async_hooks';
import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { PrismaService } from '../prisma/prisma.service';

// Empresa de demonstração: a requisição que mexe nela carrega essa marca até o PDF,
// que sai com a faixa "EXEMPLO FICTÍCIO, SEM VALOR" em todas as páginas.
const contexto = new AsyncLocalStorage<{ exemplo: boolean }>();
export const emEmpresaExemplo = () => contexto.getStore()?.exemplo === true;
export const rodarComoExemplo = <T>(exemplo: boolean, fn: () => T) => contexto.run({ exemplo }, fn);

export const TEXTO_FAIXA_EXEMPLO = 'EXEMPLO FICTÍCIO, SEM VALOR';

// Marca d'água fixa: no PDF do Chromium, o que é position:fixed se repete em cada página.
// A tarja vermelha fica no começo do documento, sem cobrir texto.
export function comFaixaExemplo(html: string): string {
  const estilo = `<style>.sn-faixa-exemplo{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-30deg);white-space:nowrap;font:700 44px/1 Arial,sans-serif;color:rgba(220,38,38,.18);letter-spacing:3px;z-index:9999;pointer-events:none}
.sn-faixa-exemplo-topo{background:#dc2626;color:#fff;text-align:center;font:700 12px/2 Arial,sans-serif;margin-bottom:8px;-webkit-print-color-adjust:exact;print-color-adjust:exact}</style>`;
  const faixa = `<div class="sn-faixa-exemplo" aria-hidden="true">${TEXTO_FAIXA_EXEMPLO}</div><div class="sn-faixa-exemplo-topo">${TEXTO_FAIXA_EXEMPLO}</div>`;
  let saida = html.includes('</head>') ? html.replace('</head>', `${estilo}</head>`) : estilo + html;
  saida = /<body[^>]*>/.test(saida) ? saida.replace(/<body[^>]*>/, (b) => b + faixa) : faixa + saida;
  return saida;
}

const CACHE_MS = 60_000;

@Injectable()
export class ExemploInterceptor implements NestInterceptor {
  private cache = new Map<string, { exemplo: boolean; ate: number }>();
  constructor(private readonly prisma: PrismaService) {}

  private async ehExemplo(empresaId: string): Promise<boolean> {
    const c = this.cache.get(empresaId);
    if (c && c.ate > Date.now()) return c.exemplo;
    const e = await this.prisma.empresa.findUnique({ where: { id: empresaId }, select: { exemplo: true } }).catch(() => null);
    const exemplo = e?.exemplo === true;
    if (this.cache.size > 5000) this.cache.clear();
    this.cache.set(empresaId, { exemplo, ate: Date.now() + CACHE_MS });
    return exemplo;
  }

  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (ctx.getType() !== 'http') return next.handle();
    const req = ctx.switchToHttp().getRequest();
    const empresaId: string | undefined = req.params?.empresaId ?? req.params?.e ?? String(req.path ?? '').match(/^\/empresas\/([^/]+)/)?.[1];
    if (!empresaId) return next.handle();
    return new Observable((assinante) => {
      let sub: { unsubscribe(): void } | undefined;
      this.ehExemplo(empresaId).then((exemplo) => {
        sub = rodarComoExemplo(exemplo, () => next.handle().subscribe(assinante));
      }, (e) => assinante.error(e));
      return () => sub?.unsubscribe();
    });
  }
}
